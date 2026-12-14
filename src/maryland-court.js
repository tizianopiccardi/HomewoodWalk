import {masonryKit,chainFence} from './site-masonry.js'
import {gardenEdges,racks,bollards,bedLevel} from './maryland-walk.js'
import {paint,jitter} from './geometry.js'
import {windowPane} from './windows.js'
import {site} from './entrance-sites.js'
import {marylandID} from './forecourts.js'

const silver=paint('#aeb4bc'),dark=paint('#333438'),warm=paint('#fff6d9')
const stone=paint('#ded9d1'),granite=paint('#afa9a5'),soil=paint('#493c29')

export function drawMarylandWalk(B,f,surface){
 const {point,half:w,start,level,n,bottom:y,length}=f
 const kit=masonryKit(B,point)
 const {block,rod,slab,quad}=kit
 const ground=(u,v)=>surface(...point(u,v))+.04
 for(let i=0;i<n;i++){
  const a=start(i),b=start(i+1),h=level(i)
  const span=i===n-1?w+.18:w
  block(-span,span,a,b,h-1.2,h-.052,'plinth',granite)
  block(-span,span,a,b+.022,h-.052,h,'plinth',stone)
 }
 // Continuous rail with a horizontal section above the enlarged tread.
 const middle=n/2
 for(const [i,j] of [[0,middle],[middle,middle+1],[middle+1,n]]){
  const a=start(i),b=start(j),lo=level(i)+.93,hi=level(j===middle?middle:j-1)+.93
  rod([0,a,lo],[0,b,hi],.031,silver,8)
  for(let k=i;k<j;k+=5){
   const v=start(k)+.06
   rod([0,v,level(k)-.012],[0,v,lo+(hi-lo)*(v-a)/(b-a)],.023,silver)
  }
 }
 const cap=(l,r,a,b,h)=>{
  block(l,r,a,b,y-.56,h-.098,'brick')
  block(l-.029,r+.029,a-.012,b+.012,h-.098,h,'plinth',stone)
 }
 for(const side of [-1,1]){
  const u=(w+.19)*side
  const stops=[0,4,8,12,16,19,n]
  for(let i=0;i<stops.length-1;i++){
   const k=stops[i],a=start(k),b=start(stops[i+1]),h=level(k)+.56
   cap(u-.19,u+.19,a,b,h)
   if(i%2===0){
    const v=a+.25,t=level(k)+.29
    block(u-.206,u+.206,v,v+.19,t,t+.091,'solid',warm)
   }
  }
 }
 cap(-2.39,-w-.38,8.39,8.96,y+1.49)
 cap(w+.38,10.94,8.39,8.96,y+1.49)
 cap(2.88,9.27,9,9.93,y+.39)
 // Planting soil stays above the graded hillside and ends behind the cap.
 quad('solid',[[1.72,0],[1.72,8.42],[10.93,8.42],[10.93,0]].map(([u,v])=>[u,v,bedLevel(f,v)]),soil)
 const flowers=['#efc448','#b26992','#ebabb8','#e8e3cd'].map(paint)
 for(let i=0;i<123;i++){
  const u=3+jitter(i,6)*6.12,v=9.14+jitter(i,2)*.73,h=y+.6+jitter(i,5)*.2
  const r=.025+.018*jitter(i,11)
  rod([u+.025,v,y+.37],[u,v,h],.006,paint('#647339'),3)
  quad('solid',[[u-r,v,h],[u,v-r,h+r],[u+r,v,h],[u,v+r,h-r]],flowers[i%4])
 }
 for(const edge of gardenEdges){
  for(let i=1;i<edge.length;i++){
   const [u,v]=edge[i-1],[x,z]=edge[i],d=Math.hypot(x-u,z-v)
   const corners=r=>[[u,v],[x,z],[x,z],[u,v]].map(([a,b],j)=>{
    const k=(j<2?r:-r)/d
    return [a+k*(v-z),b+k*(x-u)]
   })
   const h=Math.max(y+.42,ground(u,v)+.32,ground(x,z)+.32)
   slab(corners(.135),y-.76,h-.085,'brick')
   slab(corners(.17),h-.085,h,'plinth',stone)
  }
 }
 for(const [u,v] of bollards){
  const h=ground(u,v)
  const pole=(a,b,r,c,r2=r)=>rod([u,v,h+a],[u,v,h+b],r,c,10,r2)
  pole(-.11,.04,.113,dark)
  pole(.04,.78,.084,dark)
  pole(.78,.98,.08,warm)
  pole(.98,1.053,.08,warm,.012)
  for(const t of [.78,.88,.975])pole(t,t+.014,.09,dark)
  for(let j=0;j<4;j++){
   const x=u+.082*Math.cos(j*Math.PI/2),z=v+.082*Math.sin(j*Math.PI/2)
   rod([x,z,h+.78],[x,z,h+.99],.008,dark,4)
   rod([x,z,h+.99],[u,v,h+1.061],.008,dark,4)
  }
 }
 chainFence(kit,Array.from({length:11},(_,i)=>{
  const v=12.68+i*1.81,u=-1.38+.015*(v-length)
  return [u,v,ground(u,v)]
 }),.41)
 for(const [u,v] of racks){
  const h=ground(u,v)
  let prev
  for(let j=0;j<=10;j++){
   const a=j*Math.PI/10,p=[u,v+.39*Math.cos(a),h+.52+.39*Math.sin(a)]
   if(prev)rod(prev,p,.026,silver)
   if(!j||j===10)rod([u,p[1],h-.16],p,.026,silver)
   prev=p
  }
 }
}

// Real window spacing on the north side of Croft, and Shaffer's blank
// return. The generic elevation otherwise puts a door over the slope.
export function walkFacade(B,id,top,wing){
 if(id==='w134681110'){
  const {block}=masonryKit(B,site(100.91,255.37,19.05,-.93).point)
  block(0,19.08,-.16,.06,13.49,13.76)
  block(0,19.12,-.21,.07,top-.24,top)
  const end=masonryKit(B,site(119.96,254.44,.23,4.68).point)
  end.block(0,4.68,-.082,.16,13.49,13.76)
  end.block(0,4.68,-.082,.16,top-.24,top)
  end.block(1.93,3.76,-.045,.06,10.12,12.49,'solid',dark)
  for(let i=0;i<7;i++)end.block(.95,1.5,-.1,.02,12.07+i*.08,12.13+i*.08,'solid',dark)
  return (a,b)=>Math.max(a[1],b[1])<259.2
 }
 if(id==='w134681371'){
  const {at,block}=masonryKit(B,site(120.19,259.12,29.93,-1.46).point)
  block(0,30,-.22,.07,top-.28,top)
  for(let row=0;row<4;row++)for(let i=0;i<11;i++){
   const x=1.32+i*2.73,y=10.36+row*3.81
   block(x-.79,x+.79,-.07,.035,y,y+2.32,'solid',stone)
   windowPane(B.sash,(u,v)=>at(x-.724+1.448*u,-.08,y+.06+2.2*v),x+y)
  }
  return (a,b)=>Math.max(a[1],b[1])<259.2
 }
 if(id!==marylandID||wing?.low)return
 const {block,quad,at}=masonryKit(B,site(106.56,241.69,43.34,-2.12).point)
 // The high wing's last bay facing Shaffer has a pierced brick porch.
 const base=13.61
 for(const s of [-1,1])for(const v of [.22,1.97])block(s*.86-.21,s*.86+.21,v-.21,v+.21,base-.33,base+2.09,'brick')
 for(let i=0;i<16;i++){
  const p=j=>[.652*Math.cos(j*Math.PI/16),base+2.08+.652*Math.sin(j*Math.PI/16)]
  const [x,a]=p(i),[z,b]=p(i+1)
  for(const convert of [(x,v,h)=>[x,1.97+v,h],(x,v,h)=>[.86+v,1.095+x,h],(x,v,h)=>[-.86+v,1.095+x,h]]){
   for(const d of [-.21,.21])quad('brick',[convert(x,d,a),convert(z,d,b),convert(z,d,base+2.88),convert(x,d,base+2.88)])
   quad('solid',[convert(x,-.21,a),convert(x,.21,a),convert(z,.21,b),convert(z,-.21,b)],granite)
  }
 }
 block(-1.07,1.07,-.09,2.18,base+2.86,base+3.09,'brick')
 block(-1.23,1.23,-.09,2.31,base+3.09,base+3.3)
 block(-1.09,1.09,0,2.23,base-.39,base+.04)
 block(-.68,.68,0,.11,base,base+2.61,'solid',paint('#543824'))
 block(-6.47,9.31,-.09,.14,13.19,13.48)
 block(-6.47,9.31,-.09,.14,top-.21,top)
 for(const u of [-4.25,0,4.25,7.72])for(const h of [13.97,17.94,21.86]){
  if(!u&&h<14)continue
  block(u-.91,u+.91,-.06,.081,h,h+2.77,'solid',stone)
  windowPane(B.sash,(a,b)=>at(u-.82+1.64*a,.09,h+.08+b*2.61),u+h)
 }
 return (a,b)=>Math.min(a[1],b[1])>240.9&&Math.max(a[0],b[0])<117
}
