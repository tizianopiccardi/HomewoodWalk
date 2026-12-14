import {LOD,Object3D} from 'three'
import {paint} from './geometry.js'
import {masonryKit,chainFence} from './site-masonry.js'

// The short end facing the AMR walk. Derive the axes from the surveyed
// corners; the extra point on the long wall isn't a fifth roof corner.
export const privyID='w336379456'
const sign=[194.06,-81.12]
const posts=Array.from({length:8},(_,i)=>[194.62+.097*i,-88.4+1.47*i])
posts.push([195.33,-76.65],[195.68,-74.99],[196.1,-73.32],[196.7,-71.61],[196.96,-70.3])
export function privy(B,outline,surface,roof,scene,ink){
 const [a,,,b,d]=outline
 const width=Math.hypot(b[0]-d[0],b[1]-d[1]),w=width/2
 const depth=Math.hypot(a[0]-d[0],a[1]-d[1])
 const c=(b[0]-d[0])/width,s=(d[1]-b[1])/width
 const point=(u,v)=>[d[0]+c*(u+w)+s*v,d[1]-s*(u+w)+c*v]
 const kit=masonryKit(B,point)
 const {block,quad,rod,stone}=kit
 const base=surface(...point(0,0))+.035
 const white=paint('#fff4d9'),door=paint('#232324'),glass=paint('#1c2933'),slate=paint('#554b43')
 const box=(l,r,a,b,y,h,color=white)=>block(l,r,a,b,base+y,base+h,'solid',color)
 block(-w,w,-depth,0,base-.5,base+2.64,'brick')
 for(const [over,y,h,color] of [[.07,2.58,2.67,stone],[.13,2.67,2.75,white],[.23,2.75,2.81,white],[.25,2.81,2.855,slate]])
  box(-w-over,w+over,-depth-over,over,y,h,color)
 const hip=(v,r,t,y,h)=>roof(B,[[r,v+t],[-r,v+t],[-r,v-t],[r,v-t]].map(p=>point(...p)),[],base+y,['hipped','slate',h])
 hip(-depth/2,w+.25,depth/2+.25,2.85,.83)
 const mid=-depth/2
 box(-.16,.16,mid-.16,mid+.16,3.52,4.01)
 for(let j=0;j<4;j++)box(-.101,.101,mid+.16,mid+.171,3.78+j*.042,3.8+j*.042,slate)
 box(-.194,.194,mid-.194,mid+.194,4,4.05)
 hip(mid,.22,.22,4.05,.136)
 rod([0,mid,base+4.17],[0,mid,base+4.265],.043,stone,8,.012)

 // Three round-headed bays with a projecting wood surround and individual
 // brick voussoirs. Keep the arch faces coplanar with the rectangular panes.
 for(const x of [-1.13,0,1.13]){
  const r=x?.325:.405,y=x?1.24:.014,t=1.92,fill=x?glass:door
  box(x-r,x+r,-.015,.044,y,t,fill)
  for(const side of [-1,1]){
   const u=x+side*(r+.043)
   box(u-.043,u+.043,0,.095,y,t)
  }
  const arc=(i,r,v)=>[x+Math.cos(i*Math.PI/18)*r,v,base+t+Math.sin(i*Math.PI/18)*r]
  for(let i=0;i<18;i++){
   const band=(a,b,v,color,gap=0)=>quad('solid',[arc(i,a,v),arc(i,b,v),arc(i+1-gap,b,v),arc(i+1-gap,a,v)],color)
   band(0,r,.044,fill)
   band(r,r+.086,.095,white)
   band(r+.086,r+.214,.012,stone)
   band(r+.093,r+.205,.017,paint(i%3?'#814436':'#63372f'),.12)
   quad('solid',[arc(i,r,.044),arc(i,r,.095),arc(i+1,r,.095),arc(i+1,r,.044)],white)
   quad('solid',[arc(i,r+.086,0),arc(i,r+.086,.095),arc(i+1,r+.086,.095),arc(i+1,r+.086,0)],stone)
  }
  if(x){
   box(x-r-.13,x+r+.13,0,.145,y-.085,y)
   box(x-.013,x+.013,.044,.076,y,t+r)
   for(const h of [1.29,1.61,t])box(x-r,x+r,.044,.076,h-.015,h+.015)
  }else{
   for(const u of [-.18,.18])for(const h of [.13,.91,1.67])box(u-.137,u+.137,.044,.067,h,h+(h>1.6?.18:.65),paint('#302e2a'))
   rod([-.31,.044,base+.92],[-.31,.125,base+.92],.033,paint('#a48854'))
   box(-.5,.5,0,.235,-.065,.026,stone)
  }
 }
 const lawn=masonryKit(B,(x,z)=>[x,z])
 chainFence(lawn,posts.map(p=>[...p,surface(...p)]),.46)
 const [x,z]=sign,h=surface(x,z)+.94
 for(const side of [-1,1]){
  const a=x+.31*side
  lawn.rod([a,z,h-1.16],[a,z,h-.046],.025)
  lawn.rod([a,z-.16,h-.112],[a,z+.16,h+.032],.022)
 }
 lawn.rod([x-.31,z,h-.28],[x+.31,z,h-.28],.018)
 const corners=[[-.45,.22],[-.45,-.22],[.45,-.22],[.45,.22]]
 const panel=(u,v,y)=>[x+u,z+v,h+v*.45+y]
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4]
  lawn.quad('solid',[panel(...a,0),panel(...b,0),panel(...b,-.035),panel(...a,-.035)],lawn.iron)
 }
 lawn.quad('solid',corners.map(p=>panel(...p,0)),lawn.iron)
 const lod=new LOD()
 lod.position.set(x,h+.009,z)
 // A small elevation drawing instead of inventing the unreadable plaque text.
 const title=ink(lod,.835,.416,0,0,0,ctx=>{
  ctx.scale(1,.375)
  ctx.fillStyle='#eee5cb';ctx.fillRect(-1024,-512,2048,1024)
  ctx.fillStyle='#403830';ctx.fillRect(-1024,-512,2048,230)
  ctx.fillStyle='#fff5db';ctx.font='146px Georgia';ctx.fillText('HOMEWOOD PRIVY',0,-390)
  ctx.strokeStyle=ctx.fillStyle='#53483c';ctx.lineWidth=8
  ctx.strokeRect(-810,-21,712,448)
  ctx.beginPath();ctx.moveTo(-860,-21);ctx.lineTo(-550,-173)
  ctx.lineTo(-358,-173);ctx.lineTo(-48,-21);ctx.closePath();ctx.stroke()
  ctx.strokeRect(-485,-238,62,65)
  for(const u of [-670,-454,-238]){
   const base=u===-454?427:271
   ctx.beginPath();ctx.moveTo(u-76,base);ctx.arc(u,139,76,Math.PI,2*Math.PI)
   ctx.lineTo(u+76,base);ctx.closePath();ctx.stroke()
  }
  ctx.font='89px Georgia';ctx.fillText('Homewood',480,45)
  ctx.fillText('Museum',480,164)
 })
 title.rotation.set(-Math.PI/2+Math.atan(.45),Math.PI,0,'YXZ')
 lod.addLevel(title,0);lod.addLevel(new Object3D(),24);scene.add(lod)
}
export function privyObstacle(x,z){
 if(x<193||x>198||z< -89||z> -69)return false
 return (Math.abs(x-sign[0])<.6&&Math.abs(z-sign[1])<.39)||
  posts.some(([a,b])=>(x-a)**2+(z-b)**2<.053)
}
