import {entranceSlabs,recPaving} from './entrance-sites.js'
import {servicePaving} from './service-courts.js'
import {gilmanSlabs} from './terraces.js'
import {northCuts} from './north-walk.js'
import {stairCut,fanMasks,wymanApron} from './breezeway.js'
import * as T from 'three'

// Small, moving high-resolution map shared by the ground shader and the
// individual tufts. Keep texels and every mip aligned to campus coordinates.
// Red = mulch, green = paving, blue = ground lift in mm or 255 at buildings.
const extent=64, density=16, size=extent*density
const snap=8
export function coverOrigin(x,z){
 return [Math.round(x/snap)*snap-extent/2,Math.round(z/snap)*snap-extent/2]
}

export function groundCover(data,meshes=[]){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
 const texture=new T.CanvasTexture(canvas)
 texture.flipY=false
 const origin=new T.Vector2(Infinity,Infinity)
 const shapes=[]
 function add(outer,holes,color,width=0,rule='evenodd'){
  const p=new Path2D()
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const ring of [outer,...holes]){
   for(const [i,[x,z]] of ring.entries()){
    if(i)p.lineTo(x,z)
    else p.moveTo(x,z)
    x0=Math.min(x0,x);z0=Math.min(z0,z)
    x1=Math.max(x1,x);z1=Math.max(z1,z)
   }
   if(!width||(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1]))p.closePath()
  }
  shapes.push({p,color,width,rule,x0:x0-width,x1:x1+width,z0:z0-width,z1:z1+width})
 }
 const natural=new Set(['wood','lawn','garden'])
 data.land.forEach(([p,holes,k],i)=>{
  if(natural.has(k))add(p,holes,'rgb(0,0,'+Math.round((12+.3*i)*.24)+')')
 })
 const overlap=shapes.length
 for(const ring of [...servicePaving,recPaving,wymanApron,data.field])if(ring)add(ring,[],'#00ff00')
 for(const [p,holes] of data.beds)add(p,holes,'#ff0000')
 for(const [p,holes,k] of data.land)if(!natural.has(k))add(p,holes,'#00ff00')
 for(const [p,w,k] of data.paths)if(k!=='brick')add(p,[],'#00ff00',k==='arterial'?w+.85:w)
 // Rasterize one nonzero-winding path per tile. Adjacent triangles then
 // share coverage at their edges, including filled gaps between walks.
 const tiles=new Map()
 const vertices=data.paving.vertices.map(([u,v])=>[u*.001,v*.001])
 for(const list of Object.values(data.paving.faces))for(let i=0;i<list.length;i+=3){
  const a=vertices[list[i]],b=vertices[list[i+1]],c=vertices[list[i+2]]
  const key=Math.floor(a[0]/32)+','+Math.floor(a[1]/32)
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push([a,b,c])
 }
 for(const [ring,...faces] of tiles.values())add(ring,faces,'#00ff00',0)

 for(const [p,holes] of data.buildings)add(p,holes,'#0000ff')
 // Modelled paving is independent of the path graph. Its triangles
 // face up, so nonzero fill also covers shared edges and overlaps.
 for(const mesh of meshes){
  if(!mesh.userData.hardscape)continue
  const p=mesh.geometry.attributes.position,faces=[]
  for(let i=0;i<p.count;i+=3)faces.push([i,i+1,i+2].map(n=>[p.getX(n),p.getZ(n)]))
  if(faces.length)add(faces[0],faces.slice(1),'#00ff00',0,'nonzero')
 }
 for(const outline of [...entranceSlabs,...gilmanSlabs,...fanMasks,stairCut.outline,...northCuts.map(c=>c.outline)])add(outline,[],'#00ff00')
 let pixels
 function update(x,z){
  // Hysteresis avoids a redraw when turning around on a tile boundary.
  if(Math.max(Math.abs(x-origin.x-32),Math.abs(z-origin.y-32))<7)return
  const [u,v]=coverOrigin(x,z)
  origin.set(u,v)
  ctx.resetTransform()
  ctx.globalCompositeOperation='source-over'
  ctx.fillStyle='black';ctx.fillRect(0,0,size,size)
  ctx.setTransform(density,0,0,density,-u*density,-v*density)
  ctx.lineCap='butt';ctx.lineJoin='miter';ctx.miterLimit=2
  for(let i=0;i<shapes.length;i++){
   if(i===overlap)ctx.globalCompositeOperation='lighten'
   const {p,color,width,rule,x0,x1,z0,z1}=shapes[i]
   if(x1<u||z1<v||x0>u+extent||z0>v+extent)continue
   if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(p)}
   else{ctx.fillStyle=color;ctx.fill(p,rule)}
  }
  pixels=ctx.getImageData(0,0,size,size).data
  texture.needsUpdate=true
 }
 // Only the CPU tufts read the unsmoothed coverage. The shader blends
 // several scales and breaks the boundary up with grass and wood-chip detail.
 function tuftHeight(x,z,random){
  const i=Math.floor((x-origin.x)*density),j=Math.floor((z-origin.y)*density)
  const k=(j*size+i)*4
  if(pixels[k+1]>65||pixels[k+2]>70||pixels[k]>random*235+8)return -1
  return pixels[k+2]*.001
 }
 return {origin,texture,update,tuftHeight}
}
