import {paint,Batch} from './geometry.js'
import {masonryKit} from './site-masonry.js'
import {CatmullRomCurve3,Vector3} from 'three'

// The lidar is a bare earth model. A road or bridge draped on it would
// descend into the stream. Use the mapped alignments and tie the deck
// into the sampled banks. Garage access ends at the upper stair house.
export const bridgeIds=new Set(['w442592151','w465199259','w193901076'])
const paving=paint('#d7d3c9'),concrete=paint('#bdb8ac'),steel=paint('#704334'),dark=paint('#363837')
export function crossings(paths,surface){
 const spans=[]
 for(const [p,w,,id] of paths){
  if(!bridgeIds.has(id))continue
  const road=id==='w465199259',garage=id==='w193901076'
  const half=road?3.2:garage?1.13:1.59
  const curve=new CatmullRomCurve3(p.map(([x,z])=>new Vector3(x,0,z)))
  const n=Math.ceil(curve.getLength()/1.9),points=curve.getSpacedPoints(n)
  const start=garage?12.53:surface(...p[0])+.06,end=surface(...p.at(-1))+.06
  const sections=points.map(({x,z},i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(n,i+1)]
   const l=Math.hypot(b.z-a.z,b.x-a.x)
   const u=(b.z-a.z)/l,v=(a.x-b.x)/l
   const h=start+(end-start)*i/n+(road?.57:garage?.08:.12)*Math.sin(Math.PI*i/n)
   const y=Math.max(h,surface(x,z)+.064)
   return {x,z,u,v,y}
  })
  // Relax isolated high samples into short vertical transition curves.
  for(let k=0;k<5;k++)for(let i=1;i<n;i++){
   const a=sections[i]
   a.y=Math.max(a.y,(sections[i-1].y+sections[i+1].y)*.5)
  }
  for(const a of sections)a.at=(r,dy=0)=>[a.x+a.u*r,a.z+a.v*r,a.y+dy]
  spans.push({sections,id,half,road,garage})
 }
 function at(x,z){
  if(x< -218||x> -136||z< -115||z>177)return
  let near=Infinity,hit
  for(const {sections,half} of spans)for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],u=b.x-a.x,v=b.z-a.z
   if(Math.abs(x-a.x)>6||Math.abs(z-a.z)>6)continue
   const f=((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)
   if(i===1&&f<0||i===sections.length-1&&f>1)continue
   const t=Math.max(0,Math.min(1,f)),d=Math.hypot(x-a.x-u*t,z-a.z-v*t)
   if(d<near&&d<=half+.22){
    near=d;hit={y:a.y+(b.y-a.y)*t,edge:half-d}
   }
  }
  return hit
 }
 // A person below a span remains below it, including under the garage
 // link. Only enter the walking surface at grade, from an open end.
 function level(x,z,eye){
  const hit=at(x,z)
  return hit&&Math.abs(hit.y-eye)<.85?hit.y:-Infinity
 }
 function blocked(x,z,eye){
  const hit=at(x,z)
  return !!hit&&hit.edge<.31&&eye>hit.y-1.98
 }
 return {spans,level,blocked}
}
export function drawSpan(B,{sections,half,road,garage,id},surface,tiles){
 const deck=new Batch(false)
 const {quad,rod}=masonryKit(B,(x,z)=>[x,z])
 const edge=half-.09
 const beam=garage?concrete:steel
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i]
  const across=(r,s,y,k,tint)=>quad(k,[a.at(r,y),b.at(r,y),b.at(s,y),a.at(s,y)],tint)
  const corner=(row,r)=>[row.x+r*row.u,row.y,row.z+r*row.v]
  deck.quad(corner(a,-half),corner(b,-half),corner(b,half),corner(a,half),paving)
  across(half,-half,-.21,'solid',concrete)
  if(!road){
   const seam=r=>a.at(r,.003).map((v,k)=>v+.005*(b.at(r,.003)[k]-v))
   quad('solid',[a.at(-edge,.003),seam(-edge),seam(edge),a.at(edge,.003)],dark)
  }
  for(const s of [-1,1]){
   const side=(r,lo,hi,color)=>quad('solid',[a.at(r,lo),b.at(r,lo),b.at(r,hi),a.at(r,hi)],color)
   side(s*half,-.21,.085,concrete)
   side(s*(half-.17),0,.085,concrete)
   across(s*half,s*(half-.17),.085,'plinth',concrete)
   const r=s*edge
   side(r*.83,-.62,-.2,beam)
   across(r*.83-.106,r*.83+.106,-.62,'solid',beam)
   for(const y of [.16,.98,1.127])rod(a.at(r,y),b.at(r,y),y>1?.044:.026,dark,6)
   const count=road?5:13
   for(let j=0;j<count;j++){
    const f=j/count
    const p=a.at(r,.074).map((v,k)=>v+(b.at(r,.074)[k]-v)*f)
    rod(p,[p[0],p[1],p[2]+1.054],j===0?.041:.012,dark,j===0?8:4)
   }
   if(i===sections.length-1)rod(b.at(r,.076),b.at(r,1.12),.041,dark)
  }
  if(i%5===2&&a.y-surface(a.x,a.z)>.72){
   const r=edge*.72
   rod(a.at(-edge,-.51),a.at(edge,-.51),.18,beam,8)
   for(const sign of [-1,1]){
    const p=a.at(r*sign),foot=surface(p[0],p[1])-a.y
    if(foot>=-.52)continue
    const low=a.at(r*sign,foot-.38)
    rod(low,a.at(r*sign,-.42),road?.42:.159,beam,10)
    if(!road)rod(low,a.at(-r*sign,-.62),.069,beam,6)
    rod(low,a.at(r*sign,foot+.18),road?.62:.334,concrete,12)
   }
  }
  if(!road&&!garage&&i%10===6){
   const r=edge*(i%20===6?1:-1)
   rod(a.at(r,.06),a.at(r,3.37),.068,dark,10,.042)
   rod(a.at(r,3.35),a.at(r,3.42),.21,dark,10)
   rod(a.at(r,3.41),a.at(r,3.86),.113,paint('#fff6d3'),8,.19)
   rod(a.at(r,3.85),a.at(r,4.12),.26,dark,10,.025)
  }
 }
 const mesh=deck.mesh()
 mesh.receiveShadow=mesh.castShadow=true
 const type=tiles.features.push({kind:road?'roadDeck':'walkDeck',id})-1
 mesh.userData.groundFeatures=new Uint16Array(deck.count).fill(type)
 tiles.meshes.push(mesh)
}
