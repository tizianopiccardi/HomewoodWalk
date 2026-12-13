import {groundAxes} from './terrain-drape.js'

// A straight edge rasterizes slightly differently when only one side
// has extra vertices. Give both faces the same stations at cuts and at
// coarse/fine boundaries. Unaffected cells keep their two triangles.
export function terrainMesh(terrain,axes,cut){
 const coords=[],indices=[]
 function append(grid,[xs,zs]){
  const {width,height,sample,skip}=grid
  const offset=coords.length/3
  for(let j=0;j<height;j++)for(let i=0;i<width;i++)coords.push(xs[i],sample(i,j),zs[j])
  const pieces=new Map(),splits=new Map()
  function add(cell,p){
   if(!splits.has(cell))splits.set(cell,[])
   splits.get(cell).push(p)
  }
  if(grid===terrain)for(const detail of terrain.details){
   const {left,top,dx,dz,i0,i1,j0,j1}=detail
   const n=(detail.width-1)/(i1-i0)
   for(let i=i0;i<i1;i++)for(let k=1;k<n;k++){
    const x=left+dx*((i-i0)*n+k)
    add((j0-1)*width+i,[x,zs[j0]])
    add(j1*width+i,[x,zs[j1]])
   }
   for(let j=j0;j<j1;j++)for(let k=1;k<n;k++){
    const z=top+dz*((j-j0)*n+k)
    add(j*width+i0-1,[xs[i0],z])
    add(j*width+i1,[xs[i1],z])
   }
  }
  const faces=(i,j)=>{
   const nw=[xs[i],zs[j]],ne=[xs[i+1],zs[j]],sw=[xs[i],zs[j+1]],se=[xs[i+1],zs[j+1]]
   return [[nw,sw,ne],[ne,sw,se]]
  }
  // Only the small bounding boxes of the openings need polygon clipping.
  for(const [l,t,r,b] of cut.bounds){
   const x0=Math.max(0,Math.floor((l-grid.left)/grid.dx))
   const x1=Math.min(width-2,Math.floor((r-grid.left)/grid.dx))
   const z0=Math.max(0,Math.floor((t-grid.top)/grid.dz))
   const z1=Math.min(height-2,Math.floor((b-grid.top)/grid.dz))
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
    const cell=j*width+i
    if(pieces.has(cell)||skip?.(i,j))continue
    const parts=faces(i,j).flatMap(cut.outside)
    pieces.set(cell,parts)
    for(const part of parts)for(const p of part){
     const [x,z]=p
     const di=Math.abs(x-xs[i])<1e-7?-1:Math.abs(x-xs[i+1])<1e-7?1:0
     const dj=Math.abs(z-zs[j])<1e-7?-width:Math.abs(z-zs[j+1])<1e-7?width:0
     if(di&&dj)continue
     add(cell,p)
     if(di||dj)add(cell+di+dj,p)
    }
   }
  }
  for(let j=0;j<height-1;j++)for(let i=0;i<width-1;i++){
   if(skip?.(i,j))continue
   const cell=j*width+i,a=offset+cell
   const clipped=pieces.get(cell),extra=splits.get(cell)
   if(!clipped&&!extra){
    indices.push(a,a+width,a+1,a+1,a+width,a+width+1)
    continue
   }
   for(const part of clipped||faces(i,j)){
    const ring=extra?stitch(part,extra):part
    const first=coords.length/3
    for(const [x,z] of ring)coords.push(x,terrain.y(x,z),z)
    if(ring.length===part.length){
     for(let k=1;k+1<ring.length;k++)indices.push(first,first+k,first+k+1)
    }else{
     // Fan from the interior so that no collinear split is discarded.
     const center=first+ring.length
     const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length
     coords.push(x,terrain.y(x,z),z)
     for(let k=0;k<ring.length;k++)indices.push(center,first+k,first+(k+1)%ring.length)
    }
    if(clipped)cut.returns(ring,(a,b,[x,z],[u,v])=>{
     const end=coords.length/3
     coords.push(x,coords[3*(first+a)+1]-.035,z,u,coords[3*(first+b)+1]-.035,v)
     indices.push(first+b,first+a,end,end,end+1,first+b)
    })
   }
  }
 }
 append(terrain,axes)
 for(const d of terrain.details)append(d,groundAxes(d,[d.left,d.top,d.right,d.bottom]))
 return {coords,indices}
}

function stitch(polygon,points){
 const ring=[]
 for(const [i,a] of polygon.entries()){
  ring.push(a)
  const b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dz=b[1]-a[1]
  const length=dx*dx+dz*dz,inside=[]
  for(const p of points){
   const x=p[0]-a[0],z=p[1]-a[1],d=x*dx+z*dz
   if(d>1e-10&&d<length-1e-10&&Math.abs(x*dz-z*dx)<1e-10)inside.push({d,p})
  }
  inside.sort((a,b)=>a.d-b.d)
  let last=0
  for(const {d,p} of inside)if(d-last>1e-10){ring.push(p);last=d}
 }
 return ring
}
