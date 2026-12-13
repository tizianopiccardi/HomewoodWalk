import {paint} from './geometry.js'
import {inRing} from './geo.js'
import {roofFrame} from './colonnade.js'
import {windowPane} from './windows.js'

// Corrections derived from the roof lines in the Maryland reference frames.
// Leave the mapped footprint and its true north orientation intact.
const pitched=new Set(['w180508471','w180508477','w180508489','w180563675','w180563676','w51724700'])
export function roofSurvey(id,original){
 if(['r13354736','w180508501','w180508453','w180508454','w271583785','w180508503','w51724698','w337096270','w167364633'].includes(id))return ['flat','flat',0,null,'white']
 if(pitched.has(id))return ['hipped','slate',3.15]
 if(id==='w51724694')return ['flat','copper']
 if(id==='w337107477')return ['gabled','glass',1.74]
 if(id==='w337107478')return ['hipped','slate',2.18]
 if(id==='w180508465')return ['hipped','slate',3.88]
 return original
}
const banks=new Set(['w1312934764','w180508506','w51724699'])
const decks=new Set(['w51724691','w180508482'])
const vents=new Set(['w134681371','w180508455','w180508485','w51724697','w51724698','w336385474','w271583785','w180508507'])
const dormers={w1075100235:5,w134681110:5,w180508465:8,w180508472:0,w180508473:0,w180563676:7,w1024881080:6,w1075100234:6}
const trim=paint('#e6dfd2'),grey=paint('#adafa9'),dark=paint('#4e5458'),clay=paint('#ffe4d7')
export function fittings(B,id,ring,holes,top,roof,wall,cap,clip){
 const arched=id in dormers
 if(!banks.has(id)&&!decks.has(id)&&!vents.has(id)&&!arched&&!['r13354736','w180508501','w180508503','w180508453','w180508454','w337096270','w167364633','w180508479','w180508468','w51724694'].includes(id))return
 const f=roofFrame(ring),[l,a]=f.low,[r,b]=f.high,mid=(a+b)/2,m=(l+r)/2
 const local=ring.map(f.local)
 const pt=(u,v,y)=>{const [x,z]=f.world([u,v]);return [x,y,z]}
 const inside=(u,v)=>inRing(u,v,local)&&!holes.some(h=>inRing(...f.world([u,v]),h))
 const box=(x,y,x1,y1)=>[[x,y],[x1,y],[x1,y1],[x,y1]].map(f.world)
 const cuboid=(p,low,high,tint,kind='solid')=>{
  wall(B[kind],p,low,high,tint,kind)
  B.solid.quad(...p.map(([x,z])=>[x,high,z]),tint)
 }
 if(id==='r13354736'){
  // The original hospital has a long principal ridge, short crossing
  // range and a white octagonal drum directly over the central bay.
  cap(B,box(l+.12,a+.12,r-.12,a+15.5),[],top+.02,['hipped','slate',3.64])
  cap(B,box(352.39,375.6,369.18,426.9),[],top+.025,['hipped','slate',3.67])
  const ring=radius=>Array.from({length:8},(_,i)=>f.world([361.6+radius*Math.sin((i+.5)*Math.PI/4),369.83+radius*Math.cos((i+.5)*Math.PI/4)]))
  const layer=(r,y,h,color)=>wall(B.solid,ring(r),top+y,top+h,color,'solid')
  layer(4.32,0,4.08,trim);layer(4.48,4.08,4.47,grey)
  layer(3.84,4.47,7.98,dark)
  for(const [x,z] of ring(3.88)){
   const q=[[x-.22,z-.22],[x-.22,z+.22],[x+.22,z+.22],[x+.22,z-.22]]
   cuboid(q,top+4.44,top+8.06,trim)
  }
  layer(4.21,7.98,8.35,trim)
  for(const [n,y] of [[4.48,4.47],[4.21,8.35]])cap(B,ring(n),[],top+y,['flat','flat',0,null,'white'])
  cap(B,ring(4.09),[],top+8.37,['dome','metal',3.5])
  layer(.31,11.68,13.84,trim)
 }
 if(id==='w180508501'){
  cap(B,box(l+.14,b-19.13,r-.14,b-.14),[],top+.032,['hipped','slate',4.15])
  for(const u of [l+6.58,r-6.58])cuboid(box(u-4.3,a+1.83,u+4.3,a+13.7),top,top+.55,grey)
 }
 if(id==='w180508503'){
  const quad=clip(local,r-18,a,r,b)
  if(quad.length>2)cap(B,quad.map(f.world),[],top+.039,['hipped','slate',3.24])
 }
 if(id==='w180508454'||id==='w180508453'||id==='w337096270'){
  const library=id==='w180508454'
  const u0=library?l+4:id==='w180508453'?-408:l+2
  const u1=library?r-4:id==='w180508453'?-390:r-2
  const v0=library?a+1.54:id==='w180508453'?-398:a+2
  const v1=library?b-1.54:id==='w180508453'?-381:b-2
  const n=library?3:1
  for(let i=0;i<n;i++){
   const start=u0+(u1-u0)*i/n,end=u0+(u1-u0)*(i+1)/n
   const p=box(start+.17,v0,end-.17,v1)
   cuboid(p,top,top+.41,trim)
   cap(B,box(start+.48,v0+.31,end-.48,v1-.31),[],top+.428,['flat','metal'])
  }
 }
 if(arched){
  const rise=roof[2]??Math.min(f.h*.25,5.2)
  const h=top+rise+.69
  for(const u of [l+f.w*.27,r-f.w*.27]){
   if(!inside(u,mid))continue
   cuboid(box(u-.79,mid-.86,u+.79,mid+.86),top,h,clay,'brick')
   cuboid(box(u-.87,mid-.93,u+.87,mid+.93),h-.26,h-.18,trim)
   cuboid(box(u-.86,mid-.92,u+.86,mid+.92),h,h+.23,dark)
   cuboid(box(u-.95,mid-1,u+.95,mid+1),h+.23,h+.39,trim)
  }
  const n=dormers[id]
  for(const s of [-1,1])for(let i=0;i<n;i++){
   const v=s===1?a+1.27:b-1.27
   const u=l+f.w*(id==='w180508465'?(i%4*.044+.139+(i>=4?.45:0)):(.165+.67*i/(n-1)))
   if(!inside(u,v)||!inside(u,v+s*3.8))continue
   const y=top+.52
   const p=box(u-.692,v,u+.692,v+s*3.6)
   cuboid(p,y,y+1.16,trim)
   cap(B,p,[],y+1.16,['round','slate',.72])
   const face=(d,t)=>pt(u+d,v-s*.045,y+t)
   windowPane(B.sash,(d,t)=>face((d-.5)*1.17,.067+t*1.084),u+v)
   for(let j=0;j<12;j++){
    const arc=(k,r)=>face(Math.cos(k*Math.PI/12)*r,1.152+r*Math.sin(k*Math.PI/12))
    B.solid.triangle(face(0,1.152),arc(j,.561),arc(j+1,.561),dark)
    B.solid.quad(arc(j,.561),arc(j+1,.561),arc(j+1,.7),arc(j,.7),trim)
   }
  }
 }
 if(banks.has(id)||id==='w167364633'){
  const skylight=id==='w167364633'
  const n=skylight?3:Math.floor((f.h-1)/2.35)
  for(let i=0;i<n;i++){
   const v=a+1.2+i*(f.h-2)/n
   if(id==='w180508506'&&Math.abs(v-mid)<7)continue
   for(let x=l+1.5;x<r-4;x+=11.7){
    const poly=clip(local,x,v,Math.min(x+11.21,r-1.4),v+(skylight?2:1.94))
    if(poly.length<3)continue
    const p=poly.map(f.world)
    wall(B.solid,p,top,top+.25,grey,'solid')
    cap(B,p,[],top+.25,['flat',skylight?'glass':'solar'])
   }
  }
 }
 if(vents.has(id)||id==='w180508479'||id==='w180508468'){
  for(const t of (id==='w180508479'||id==='w180508468'?[.5]:[.24,.385,.53,.675])){
   const u=l+t*f.w
   if(!inside(u,mid)||!inside(u+2,mid+1.5)||!inside(u-2,mid-1.5))continue
   const y=id==='w180508468'?top+Math.min(f.h*.25,5.2):top
   cuboid(box(u-2,mid-1.54,u+2,mid+1.54),top,y+1.18,grey)
   for(let j=1;j<7;j++)cuboid(box(u-2.05,mid-1.59,u+2.05,mid+1.59),y+.16*j,y+.16*j+.063,dark)
   cuboid(box(u-2.1,mid-1.62,u+2.1,mid+1.62),y+1.17,y+1.27,trim)
  }
 }
 if(decks.has(id)){
  for(const v of [a+1,mid-4.8,mid+1,b-6])for(let u=l+2;u<r-2;u+=2.66){
   if(inside(u,v)&&inside(u,v+4.87))B.solid.quad(pt(u,v,top+.03),pt(u+.1,v,top+.03),pt(u+.1,v+4.87,top+.03),pt(u,v+4.87,top+.03),trim)
  }
  for(const v of [a+.2,b-.2]){
   for(let u=l;u<r-.3;u+=4.5)if(inside(u,v))cuboid(box(u,v-.08,u+.15,v+.08),top,top+.99,grey)
   for(const y of [.48,.95])cuboid(box(l,v-.08,r,v+.08),top+y,top+y+.072,grey)
  }
 }
 if(id==='w51724694'){
  const circle=Array.from({length:24},(_,i)=>[-132.7+5.4*Math.cos(i*Math.PI/12),-225.12+5.4*Math.sin(i*Math.PI/12)])
  wall(B.solid,circle,top,top+1.56,trim,'solid')
  cap(B,circle,[],top+1.56,['dome','metal',4.94])
 }
}

export const stands=new Set(['w455637568','w51724390','w51724391'])
export function grandstand(B,id,p,surface,wall){
 // The long front of each stand faces its own field. The baseball
 // backstop consists of three angled banks with a shared rear walkway.
 function bank(start,end,span,rows){
  const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz)
  const pt=(u,v)=>[start[0]+(dx*u-dz*v)/length,start[1]+(dz*u+dx*v)/length]
  const base=Math.max(surface(...start),surface(...end))+.33
  const rect=(l,r,a,b,h,t,col)=>{
   const q=[pt(l,a),pt(l,b),pt(r,b),pt(r,a)]
   wall(B.solid,q,h,t,col,'solid')
   B.solid.quad(...q.map(([x,z])=>[x,t,z]),col)
  }
  const n=Math.ceil(length/14),step=span/rows,w=length/n
  for(let j=0;j<rows;j++){
   const y=base+j*.318,v=step*j
   rect(0,length,v,v+step,base-4,y,grey)
   for(let k=0;k<n;k++){
    const start=k*w+.61
    rect(start,start+w-1.22,v+.16,v+.47,y,y+.263,dark)
    rect(start-.03,start+w-1.19,v+.095,v+.5,y+.262,y+.326,id==='w51724391'?paint('#62879b'):trim)
   }
  }
  const top=base+(rows-1)*.318
  for(let u=.1;u<length;u+=2.3)rect(u,u+.062,span-.14,span-.07,top,top+1.07,dark)
  for(const height of [.5,1.02])rect(0,length,span-.14,span-.07,top+height,top+height+.07,dark)
  if(id==='w51724390'){
   const m=length/2
   rect(m-13,m+13,span-4.5,span,top,top+1.19,trim)
   rect(m-13,m+13,span-4.5,span,top+1.19,top+3.28,paint('#24405a'))
   for(let u=-12;u<=12;u+=2)rect(m+u-.07,m+u+.07,span-4.59,span-4.41,top+1.1,top+3.32,grey)
   rect(m-13.44,m+13.44,span-5,span+.18,top+3.27,top+3.55,trim)
  }
 }
 if(id==='w455637568'){
  bank(p[0],p[14],4.13,6);bank(p[14],p[13],5.21,7);bank(p[13],p[12],4.26,6)
 }else{
  const f=roofFrame(p),[l,a]=f.low,[r,b]=f.high
  if(f.local([28.35,-425.95])[1]<a)bank(f.world([l,a]),f.world([r,a]),f.h,Math.round(f.h/.83))
  else bank(f.world([r,b]),f.world([l,b]),f.h,Math.round(f.h/.83))
 }
}
