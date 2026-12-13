import * as T from 'three'
import {convexCut} from './garage.js'
import {masonryKit} from './site-masonry.js'
import {Batch,paint} from './geometry.js'


// OSM w193901039. These endpoints are also vertices of both upper arcades.
// t increases northwards. A walk below the quad is a different layer from
// the upper terrace even where their plan coordinates are identical.
export const length=Math.hypot(4.59,88.39)
const c=88.39/length,s=4.59/length
export const tunnelPoint=(u,t)=>[-.28+c*u-s*t,118.01-s*u-c*t]
export const tunnelLocal=(x,z)=>[c*(x+.28)-s*(z-118.01),-s*(x+.28)-c*(z-118.01)]
export const arcades=new Set(['w966518387','w966518389'])
const half=1.93
export const deck=21.88
const grade=t=>16.32+1.08*t/length
const ends=[t=>t,t=>length-t]
export const tunnelCuts=ends.flatMap((at,i)=>[[2.2,-6,0],[11.84,0,5.05]].map(([r,a,b])=>{
 const points=[[-r,b],[r,b],[r,a],[-r,a]].map(([u,t])=>tunnelPoint(u,at(t)))
 return convexCut(i?points.reverse():points)
}))
function floorAt(u,t,surface){
 const d=Math.min(t,length-t)
 if(d>=0)return grade(t)
 const end=t<0?0:length
 const lip=surface(...tunnelPoint(u,t<0?-6:length+6))+.06
 return grade(end)+(lip-grade(end))*Math.min(1,-d/6)
}
export function tunnelFloor(x,z,inside,surface){
 const [u,t]=tunnelLocal(x,z),d=Math.min(t,length-t)
 if(inside||d<0&&d>=-6&&Math.abs(u)<2.2)return floorAt(u,t,surface)
 return -Infinity
}
export function arcadeHeight(x,z){
 const [u,t]=tunnelLocal(x,z),d=Math.min(t,length-t)
 return d>=0&&d<=5.05&&Math.abs(u)<=11.85?deck:-Infinity
}
// 0 = impassable, 1 = exterior level, 2 = tunnel. Entry is possible only
// across an open mouth. The building footprint and upper piers stay solid.
export function passage(x,z,X,Z,inside,free){
 const [q,t]=tunnelLocal(X,Z),u=Math.abs(q),d=Math.min(t,length-t)
 if(inside){
  if(u>half-.32)return 0
  return d>=0?2:1
 }
 if(u<12.07&&d>=-.31&&d<=.26){
  const from=tunnelLocal(x,z)[1]
  if(u<half-.32&&(from<0||from>length))return d>=0?2:1
  return 0
 }
 if(d>=-6&&d<0&&Math.abs(u-2.12)<.26)return 0
 if(d<0&&d>=-6&&u<1.86)return 1
 return free(X,Z)?1:0
}

export function gilmanTunnel(B,tiles,surface,scene,ink,texture){
 const {block,wall,quad,rod,rail,floor,stone,clay,finish}=masonryKit(B,tunnelPoint,tiles)
 const light=paint('#fbe8bd'),grille=paint('#494b47')
 const toWorld=(u,t,h)=>{const [x,z]=tunnelPoint(u,t);return [x,h,z]}
 const cladding=new Batch(),paving=new Batch(),liner=new Batch(),fixtures=new Batch()
 // Fixed, warm pools of light baked into vertices. No point lights in
 // the outdoor pass. Reveals, kerbs and the periodic ceiling lamps give
 // readable scale as eyes adjust in either direction.
 const bays=14,pitch=length/bays
 for(let j=0;j<bays*12;j++){
  const a=j*pitch/12,b=(j+1)*pitch/12
  const p=(u,t,y)=>toWorld(u,t,grade(t)+y)
  const mix=(k,shade=1)=>{
   const t=k*pitch/12
   const end=Math.max(0,1-Math.min(t,length-t)/9)
   const lamp=Math.pow(.5-.5*Math.cos(k*Math.PI/6),2)
   const e=(.24+.4*lamp+1.27*end)*shade
   return new T.Color(e,e*(.84+end*.11),e*(.67+end*.24))
  }
  const litQuad=(batch,v,uv,d)=>{
   batch.quad(...v,mix(j,d),uv)
   for(let i=0;i<6;i++)mix(j+([1,2,3].includes(i)?1:0),d).toArray(batch.colors,batch.colors.length-18+3*i)
  }
  const uv=(u,v)=>[[u,a],[u,b],[v,b],[v,a]]
  litQuad(paving,[p(-half,a,0),p(-half,b,0),p(half,b,0),p(half,a,0)],uv(-half,half).map(pair=>pair.map(x=>x*.473)),1.24)
  if(a<1.05||b>length-1.05)continue
  for(const side of [-1,1]){
   const u=side*half
   for(const [h,H,tint] of [[0,.22,.44],[.22,1.15,.79],[1.15,2.8,.93]])
    litQuad(cladding,[p(u,a,h),p(u,b,h),p(u,b,H),p(u,a,H)],uv(h,H).map(([y,t])=>[t/1.09,y/1.09]),tint)
   block(u-.1,u+.1,a,b,grade(a)-.03,grade(a)+.117)
  }
  litQuad(liner,[p(-half,a,2.8),p(-half,b,2.8),p(half,b,2.8),p(half,a,2.8)],uv(-half,half),.34)
  if(j%12===6){
   fixtures.quad(p(-.45,a,2.763),p(.45,a,2.763),p(.45,a+.21,2.763),p(-.45,a+.21,2.763),light)
   block(-half,half,a-.03,a+.261,grade(a)+2.774,grade(a)+2.81,'solid',grille)
  }
 }
 for(const [batch,name] of [[cladding,'brick'],[paving,'herringbone_pavement'],[liner],[fixtures]]){
  const mesh=batch.mesh(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  if(name)mesh.material.map=texture(name==='brick'?'red_brick_03':name)
  mesh.userData.tunnelSurface=name
  scene.add(mesh)
 }
 for(const [i,at] of ends.entries()){
  const y=grade(at(0)),spring=y+2.58
  const piece=(l,r,a,b,h,H,k='brick',color)=>block(l,r,at(a),at(b),h,H,k,color)
  for(const side of [-1,1]){
   piece(side*half,side*11.85,0,5,13,deck-.17)
   piece(side*(half-.034),side*11.86,-.08,.07,13,spring,'plinth')
   piece(side*(half-.08),side*(half+.2),-.14,1.67,y-.21,spring,'plinth')
   piece(side*1.89,side*2.21,.03,2,y-.32,spring+.1)
   // Side returns cover the rising banks on both sides of each approach.
   for(let j=0;j<12;j++){
    const d=-6+j*.5
    const top=Math.max(surface(...tunnelPoint(side*2.22,at(d+.5)))+.12,y+.075)
    piece(side*2.03,side*2.25,d,d+.501,14,top,'plinth')
   }
   piece(side*half,side*11.85,5,5.05,13,deck-.17)
  }
  const arc=(angle,r,d)=>[r*Math.cos(angle),at(d),spring+r*.812*Math.sin(angle)]
  for(let j=0;j<36;j++){
   const a=j*Math.PI/36,b=(j+1)*Math.PI/36
   const A=arc(a,half,0),P=arc(b,half,0)
   quad('brick',[A,P,[P[0],at(0),deck-.11],[A[0],at(0),deck-.11]],clay,[A,P,[P[0],0,deck-.11],[A[0],0,deck-.11]].map(p=>[p[0]/1.09,p[2]/1.09]))
   quad('brick',[A,P,arc(b,half,1.55),arc(a,half,1.55)],clay,[[a*1.7,0],[b*1.7,0],[b*1.7,1.4],[a*1.7,1.4]])
   quad('brick',[arc(a,half,-.053),arc(b,half,-.053),arc(b,half+.286,-.053),arc(a,half+.286,-.053)],clay,[[0,0],[0,.073],[.28,.073],[.28,0]])
   quad('plinth',[arc(a,half-.025,1.32),arc(b,half-.025,1.32),arc(b,half+.04,1.32),arc(a,half+.04,1.32)])
   const x=A[0],u=P[0]
   quad('solid',[arc(a,half,1.46),arc(b,half,1.46),[u,at(1.46),y+2.79],[x,at(1.46),y+2.79]],stone)
  }
  piece(-.18,.18,-.12,0,spring+1.54,Math.min(deck-.035,spring+1.91),'plinth')
  for(let j=0;j<8;j++)piece(-1.03,1.03,1.35,1.45,y+3+j*.103,y+3.066+j*.103,'solid',grille)
  piece(-.56,.56,1.21,1.38,y+2.79,y+3.172,'solid',stone)
  const label=new T.Group()
  label.position.set(...toWorld(0,at(1.20),y+2.98));label.rotation.y=Math.atan2(s,c)+i*Math.PI
  ink(label,1.06,.31,0,0,0,ctx=>{
   ctx.font='bold 153px sans-serif';ctx.fillStyle='#383632'
   ctx.fillText('CLEARANCE',0,-76);ctx.fillText('9 FEET',0,85)
  })
  scene.add(label)
  piece(-11.89,11.89,-.11,5.05,deck-.225,deck-.027,'plinth')
  const strip=(u,v,a,b)=>floor(u,v,Math.min(at(a),at(b)),Math.max(at(a),at(b)),deck,deck-.045)
  strip(-11.85,11.85,0,5.05)
  rail(f=>[-11.78+23.56*f,at(.31),deck+.025],154,1.03)
  for(let k=0;k<7;k++){
   const x=(k-3)*3.29
   for(const sign of [-1,1])rod([x-sign*.91,at(.31),deck+.075],[x+sign*.91,at(.31),deck+.98],.015)
   piece(x-.113,x+.113,-.104,.15,deck+3.86,deck+4.21,'plinth')
  }
  const apron=at(-6)
  for(let k=-5;k<=4;k++){
   const x=.444*k,r=x+.444
   const pt=u=>[u,apron,floorAt(u,apron,surface)]
   quad('solid',[pt(x),pt(r),[r,apron,y-1],[x,apron,y-1]],stone)
  }
  // Square threshold behind the splayed stone reveals.
  piece(-2.23,2.23,-.18,.18,y-.32,y-.038,'plinth')
  for(const sign of [-1,1])piece(half*sign,2.25*sign,.03,1.72,y-.25,y+.04,'plinth')
  for(let j=0;j<12;j++){
   const a=at(-6+j*.5),b=at(-5.5+j*.5)
   const edge=(u,t)=>[u,t,floorAt(u,t,surface)]
   quad('pavers',[edge(-2.22,a),edge(-2.22,b),edge(2.22,b),edge(2.22,a)])
  }
 }
 finish()
}
