import * as THREE from 'three';
import { Batch, paint } from './geometry.js';
import { clipPolygon } from './terrain-drape.js';

function drivewayFrame([a,b]) {
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
  return (along,side)=>[b[0]+(dx*along-dz*side)/length,b[1]+(dz*along+dx*side)/length];
}

export function garageCut([line,width]) {
  const at = drivewayFrame(line);
  const left = width/2;
  const outline = [at(-22,-left*.78),at(.15,-left),at(.15,left),at(-22,left*.78)];
  return convexCut(outline)
}

// Counterclockwise convex cutout, shared by terrain and every draped overlay.
export function convexCut(outline) {
  const bounds = [Math.min(...outline.map(p=>p[0])),Math.min(...outline.map(p=>p[1])),
                  Math.max(...outline.map(p=>p[0])),Math.max(...outline.map(p=>p[1]))];
  const edges=outline.map(([x,z],i)=>{
    const [u,v]=outline[(i+1)%outline.length],length=Math.hypot(u-x,v-z)
    const nx=(z-v)/length,nz=(u-x)/length
    return {nx,nz,distance:([a,b])=>(a-x)*nx+(b-z)*nz}
  })
  // Miter the returns at corners. Projecting each side independently
  // would push the ends back out through an acute corner.
  function inset(p,edge){
    let x=p[0]+edge.nx*.02,z=p[1]+edge.nz*.02
    for(const other of edges){
      if(other===edge)continue
      const d=other.distance([x,z])
      if(d>=.02)continue
      const dot=edge.nx*other.nx+edge.nz*other.nz
      const s=(.02-d)/Math.max(1e-8,1-dot*dot)
      x+=s*(other.nx-dot*edge.nx)
      z+=s*(other.nz-dot*edge.nz)
    }
    return [x,z]
  }
  function outside(triangle) {
    // Avoid splitting a whole grid cell on the extension of an edge.
    if(edges.some(({distance})=>triangle.every(p=>distance(p)<=0)))return [triangle]
    let remaining=triangle;
    const pieces=[];
    for (const {distance} of edges) {
      if(remaining.length<3)break
      if(remaining.every(p=>distance(p)>=-1e-9))continue
      const piece = clipPolygon(remaining,p=>-distance(p));
      if (piece.length>=3) pieces.push(piece);
      remaining = clipPolygon(remaining,distance);
    }
    return pieces;
  }
  return {outline,bounds,outside,edges,inset};
}

export function buildGarages(data,surface,cut) {
  const dark = paint('#343b36'), asphalt = paint('#7b8078'), brick = paint('#a86c57'), stone = paint('#d4c4a7');
  const slab = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const place = ([x,z],y)=>[x,y,z];
  const meshFor = (batch,id,name)=>{
    const mesh = batch.mesh(slab);
    mesh.receiveShadow = true;
    mesh.userData.feature = {id,name,kind:'garage'};
    return mesh;
  };

  const [, ,id,name] = data.garageRamp;
  const [a,b,c,d] = cut.outline;
  const entrance = surface(...data.garageRamp[0].at(-1));
  const low = entrance-2.65;
  const top = p=>surface(...p)+.07;
  const floor = new Batch();
  floor.quad(place(a,top(a)),place(b,low),place(c,low),place(d,top(d)),asphalt);
  floor.quad(place(d,top(d)),place(a,top(a)),place(a,low),place(d,low),asphalt);
  floor.quad(place(b,low),place(c,low),place(c,top(c)+.37),place(b,top(b)+.37),dark);
  for (const [front,back] of [[a,b],[d,c]]) {
    floor.quad(place(front,low),place(back,low),place(back,top(back)+.42),place(front,top(front)+.15),brick);
    floor.quad(place(front,top(front)+.04),place(back,top(back)+.30),place(back,top(back)+.46),place(front,top(front)+.18),stone);
  }
  const mix = (p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  for (const [l,r] of [[.495,.505],[.26,.27],[.73,.74]]) {
    floor.quad(place(mix(a,d,l), (top(a)+top(d))*.5+.025),place(mix(b,c,l),low+.025),
      place(mix(b,c,r),low+.025),place(mix(a,d,r),(top(a)+top(d))*.5+.025),stone);
  }
  const meshes = [meshFor(floor,id,name)];

  for (const [line,width,portalId,portalName] of data.garagePortals) {
    const at = drivewayFrame(line);
    const left=at(-.24,-width/2), right=at(-.24,width/2);
    const base = surface(...line.at(-1));
    const batch = new Batch();
    batch.quad(place(left,base),place(right,base),place(right,base+2.45),place(left,base+2.45),dark);
    batch.quad(place(left,base+2.43),place(right,base+2.43),place(right,base+2.65),place(left,base+2.65),stone);
    meshes.push(meshFor(batch,portalId,portalName));
  }
  return meshes;
}

// Split only triangles within the local footprint of an opening.
export function combineCuts(cuts){
 const intersects=([a,b,c,d])=>cuts.some(({bounds:[l,t,r,h]})=>a<r&&c>l&&b<h&&d>t)
 function outside(face){
  let polygons=[face]
  const x=face.map(p=>p[0]),z=face.map(p=>p[1])
  const west=Math.min(...x),east=Math.max(...x),north=Math.min(...z),south=Math.max(...z)
  for(const cut of cuts){
   const [l,t,r,h]=cut.bounds
   if(west<r&&east>l&&north<h&&south>t)
    polygons=polygons.flatMap(cut.outside)
  }
  return polygons
 }
 // Cut edges can meet a long masonry face between its vertices. Lap the
 // soil under that face so subpixel rounding cannot open a line of sky.
 // Only extend exposed edges, never a shared boundary between two cuts.
 function returns(polygon,emit){
  for(let i=0;i<polygon.length;i++){
   const a=polygon[i],b=polygon[(i+1)%polygon.length]
   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
   for(const {bounds:[l,t,r,h],edges,inset} of cuts){
    if(x<l-1e-7||x>r+1e-7||z<t-1e-7||z>h+1e-7)continue
    const edge=edges.find(e=>Math.abs(e.distance(a))<1e-7&&Math.abs(e.distance(b))<1e-7)
    if(edge&&(b[0]-a[0])*edge.nz-(b[1]-a[1])*edge.nx>1e-8&&
       edges.every(e=>e.distance([x,z])>=-1e-7)){
     emit(i,(i+1)%polygon.length,inset(a,edge),inset(b,edge))
     break
    }
   }
  }
 }
 return {intersects,outside,returns,bounds:cuts.map(c=>c.bounds)}
}
