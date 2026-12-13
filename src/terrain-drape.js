import * as THREE from 'three';
import { Batch } from './geometry.js';


export function groundAxes(terrain, [west,north,east,south]) {
  const { left,top,dx,dz,width,height } = terrain;
  const axis = (start,step,count,min,max) => Array.from({length:count},(_,i)=>
    i===0 ? min : i===count-1 ? max : start+i*step);
  return [axis(left,dx,width,west,east),axis(top,dz,height,north,south)];
}

// Clip a planar polygon to a half-plane described by signed distances.
// Keeping exact terrain cell edges here avoids gaps on steep faces.
export function clipPolygon(polygon, distance) {
  const result = [];
  let from = polygon.at(-1), a = distance(from);
  for (const to of polygon) {
    const b = distance(to);
    if ((a>=0)!==(b>=0)) {
      const t = a/(a-b);
      result.push([from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1])]);
    }
    if (b>=0) result.push(to);
    from = to;
    a = b;
  }
  return result;
}

export function terrainDraper(terrain, axes, cut, instances) {
  // With multi-draw, smaller patches tighten culling without adding GL calls.
  const tileSize = instances?.multiDraw ? 7 : 32;
  const patches=(terrain.details||[]).map(d=>[d,groundAxes(d,[d.left,d.top,d.right,d.bottom])]);
  const tiles = new Map();
  const tile = (i,j) => {
    const key = Math.floor(i/tileSize)+','+Math.floor(j/tileSize);
    if (!tiles.has(key)) tiles.set(key,{batch:new Batch(),faceFeatures:[]});
    return tiles.get(key);
  };


  function triangle(vertices,color,lift,feature) {
    const xs = vertices.map(p=>p[0]), zs = vertices.map(p=>p[1]);
    if (cut?.intersects([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)])) {
      for (const part of cut.outside(vertices)) for (let i=1;i+1<part.length;i++) {
        drapeTriangle([part[0],part[i],part[i+1]],color,lift,feature);
      }
      return;
    }
    drapeTriangle(vertices,color,lift,feature);
  }

  function drapeTriangle(triangle, color, lift, feature) {
    drapeGrid(triangle,color,lift,feature,terrain,axes)
    for(const [d,axis] of patches){
      if(triangle.every(p=>p[0]<d.left)||triangle.every(p=>p[0]>d.right)||
         triangle.every(p=>p[1]<d.top)||triangle.every(p=>p[1]>d.bottom))continue
      drapeGrid(triangle,color,lift,feature,d,axis)
    }
  }

  function drapeGrid(triangle,color,lift,feature,{sample,width,height,left,top,dx,dz,skip},[xs,zs]){
    const x = triangle.map(p=>p[0]), z = triangle.map(p=>p[1]);
    const minX = Math.min(...x), maxX = Math.max(...x), minZ = Math.min(...z), maxZ = Math.max(...z);
    if (maxX<xs[0] || minX>xs.at(-1) || maxZ<zs[0] || minZ>zs.at(-1)) return;
    const column = x=>Math.min(width-2,Math.max(0,Math.floor((x-left)/dx)));
    const rowIndex = z=>Math.min(height-2,Math.max(0,Math.floor((z-top)/dz)));
    const i0 = column(minX), i1 = column(maxX);
    const j0 = rowIndex(minZ), j1 = rowIndex(maxZ);
    for (let j=j0;j<=j1;j++) {
      const n = zs[j], s = zs[j+1];
      let row = minZ<n ? clipPolygon(triangle,p=>p[1]-n) : triangle;
      if (row.length<3) continue;
      if (maxZ>s) row = clipPolygon(row,p=>s-p[1]);
      if (row.length<3) continue;
      for (let i=i0;i<=i1;i++) {
        if(skip?.(i,j))continue;
        const w = xs[i], e = xs[i+1];
        let cell = minX<w ? clipPolygon(row,p=>p[0]-w) : row;
        if (cell.length<3) continue;
        if (maxX>e) cell = clipPolygon(cell,p=>e-p[0]);
        if (cell.length<3) continue;

        const u = p=>(p[0]-w)/(e-w), v = p=>(p[1]-n)/(s-n);
        const diagonal = p=>1-u(p)-v(p);
        const northwest = sample(i,j), northeast = sample(i+1,j);
        const southwest = sample(i,j+1), southeast = sample(i+1,j+1);
        for (const lower of [true,false]) {
          const face = clipPolygon(cell,lower ? diagonal : p=>-diagonal(p));
          if (face.length<3) continue;
          const {batch,faceFeatures} = tile((w-terrain.left)/terrain.dx,(n-terrain.top)/terrain.dz);
          const elevated = face.map(p=>{
            const a = u(p), b = v(p);
            const y = lower ? northwest*(1-a-b)+northeast*a+southwest*b :
              southeast*(a+b-1)+northeast*(1-b)+southwest*(1-a);
            return [p[0],y+lift*.24,p[1]];
          });
          const a = elevated[0];
          for (let k=1;k+1<elevated.length;k++) {
            const b = elevated[k], c = elevated[k+1];
            const winding = (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
            if (Math.abs(winding)<1e-7) continue;
            batch.triangle(a,winding>0 ? b : c,winding>0 ? c : b,color);
            faceFeatures.push(feature);
          }
        }
      }
    }
  }

  function meshes() {
    const material = new THREE.MeshLambertMaterial({vertexColors:true,color:'#ececde'});
    const parts=[...tiles.values()].filter(tile=>tile.batch.count)
    if(instances?.multiDraw && parts.length){
      const faces=parts.reduce((sum,p)=>sum+p.batch.count,0)
      const mesh=instances.groundBatch(parts.length,faces*3,0,material)
      // Retain face order for the surface picker.
      const features=mesh.userData.groundFeatures=new Uint16Array(faces)
      let index=0
      for(const {batch,faceFeatures} of parts){
        const {geometry}=batch.mesh(material)
        geometry.computeBoundingBox()
        const id=mesh.addInstance(mesh.addGeometry(geometry))
        instances.groundTile(mesh,geometry.boundingBox,id)
        features.set(faceFeatures,index)
        index+=faceFeatures.length
      }
      return [mesh]
    }
    return parts.map(({batch,faceFeatures})=>{
      const mesh = batch.mesh(material);
      mesh.receiveShadow = true;
      mesh.userData.groundFeatures = Uint16Array.from(faceFeatures);
      return mesh;
    });
  }
  return {triangle,meshes};
}
