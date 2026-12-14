import * as T from 'three'
import {paint,Batch} from './geometry.js'

// Builder for site details in a local metre frame. Share the hall materials
// and world-space paving shader, including normals and shadows.
export function masonryKit(B,point,tiles){
 const stone=paint('#eee8dc'),clay=paint('#ffe1cd'),iron=paint('#343531')
 const floors={}
 function at(x,t,h){
  const [u,v]=point(x,t)
  return [u,h,v]
 }
 function quad(kind,points,color,uv){
  const face=points.map(p=>at(...p))
  if(kind==='pavers'||kind==='court'){
   if(!floors[kind]){
    const id=tiles.features.push({kind:kind==='court'?'running':'brick',id:kind})-1
    floors[kind]={batch:new Batch(),id}
   }
   const color=paint('#fff').setRGB(.99875,-.05,0)
   for(const [a,b,c] of [[face[0],face[1],face[2]],[face[2],face[3],face[0]]]){
    const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    if(Math.abs(up)>1e-8)floors[kind].batch.triangle(a,up>0?b:c,up>0?c:b,color)
   }
   return
  }
  if(!color)color=kind==='brick'?clay:stone
  if(!uv&&kind!=='solid'){
   const k=kind==='brick'?1.09:1.6
   const [x,t,h]=points[0],[a,b]=points[1]
   const len=Math.hypot(a-x,b-t)||1
   const upright=points.some(p=>Math.abs(p[2]-h)>.001)&&Math.abs(points[2][0]-a)+Math.abs(points[2][1]-b)<.001
   uv=points.map(([u,v,y])=>[(u*(a-x)+v*(b-t))/len/k,upright?y/k:(v*(a-x)-u*(b-t))/len/k])
  }
  B[kind].quad(...face,color,uv)
 }
 const wall=(a,b,low,high,kind='brick',color)=>quad(kind,[[...a,low],[...b,low],[...b,high],[...a,high]],color)
 const flat=(a,b,c,d,y,kind='plinth',color)=>quad(kind,[a,b,c,d].map(p=>[...p,y]),color)
 function slab(corners,low,high,kind='plinth',color){
  for(let i=0;i<4;i++)wall(corners[i],corners[(i+1)%4],low,high,kind,color)
  flat(...corners,high,kind,color)
  if(kind==='plinth')flat(...corners,low,'solid',color)
 }
 const rect=(l,r,a,b)=>[[l,a],[l,b],[r,b],[r,a]]
 const block=(l,r,a,b,y,h,kind,color)=>slab(rect(l,r,a,b),y,h,kind,color)
 // A paving mesh only has a top face. Close all four edges down to
 // the foundation, even where a terrain cut is a few cm below the lip.
 function floor(l,r,a,b,h,bottom=h-.36){
  const corners=rect(l,r,a,b)
  for(let i=0;i<4;i++)wall(corners[i],corners[(i+1)%4],bottom,h)
  flat(...corners,h,'pavers')
 }
 function rod(a,b,r=.021,color=iron,n=6,r2=r){
  const p=new T.Vector3(...at(...a)),q=new T.Vector3(...at(...b))
  const v=q.clone().sub(p).normalize(),m=new T.Vector3(v.y,-v.x,0)
  if(m.lengthSq()<.00001)m.set(1,0,0)
  m.normalize()
  const z=new T.Vector3().crossVectors(v,m)
  const vertex=(center,i,r)=>center.clone().addScaledVector(m,r*Math.cos(2*Math.PI*i/n)).addScaledVector(z,r*Math.sin(2*Math.PI*i/n)).toArray()
  for(let i=0;i<n;i++)B.solid.quad(vertex(p,i,r),vertex(p,i+1,r),vertex(q,i+1,r2),vertex(q,i,r2),color)
 }
 function rail(point,n,height=.96){
  let prev
  for(let i=0;i<=n;i++){
   const [x,t,h]=point(i/n),p=[x,t,h+height]
   rod([x,t,h-.11],p,i%9===0?.023:.012)
   if(prev)rod(prev,p,.029)
   prev=p
  }
 }
 function finish(){
  for(const {batch,id} of Object.values(floors)){
   const mesh=batch.mesh()
   mesh.receiveShadow=true
   mesh.userData.hardscape=true
   mesh.userData.groundFeatures=new Uint16Array(batch.count).fill(id)
   tiles.meshes.push(mesh)
  }
 }
 return {at,quad,block,wall,slab,flat,rod,rail,floor,finish,stone,iron,clay}
}

// Follow the ground at each stanchion. Short chords give the loose chain
// a shallow sag without a separate mesh or material for every link.
export function chainFence(kit,posts,height=.54){
 const {rod,iron}=kit
 let last
 for(const [u,v,y] of posts){
  const h=y+height
  rod([u,v,y-.1],[u,v,h+.025],.017)
  rod([u,v,h+.025],[u,v,h+.061],.032,iron,6,.006)
  if(last){
   const [x,z,a]=last
   let start=last
   for(let i=1;i<=6;i++){
    const t=i/6,end=[x+(u-x)*t,z+(v-z)*t,a+(h-a)*t-.57*t*(1-t)]
    rod(start,end,.008,iron,4)
    start=end
   }
  }
  last=[u,v,h]
 }
}
