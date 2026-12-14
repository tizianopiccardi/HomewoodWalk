import {paint,jitter} from './geometry.js'
import {masonryKit} from './site-masonry.js'
import {center,doors,roofs,walls,lampSites,tables,seat,lower,upper} from './bloomberg-site.js'

const silver=paint('#c0cbd4'),charcoal=paint('#21272d'),timber=paint('#c49364')
const rect=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]]

// RGB carries the finish, room offset and eave height. UV coordinates measure
// glass bays and storeys, so neighbouring volumes share a continuous sill.
const finish={glass:0,door:.08,metal:.25,screen:.5,light:.75,sign:1}
function panel(kit,a,b,y,h,kind,columns=1){
 const pane=kind<=finish.screen
 const v=pane?(y-lower)/(upper-lower):0,w=pane?(h-lower)/(upper-lower):1
 const tinted=paint('#fff').setRGB(kind,jitter(...a),w)
 kit.quad('center',[[...a,y],[...b,y],[...b,h],[...a,h]],tinted,[[0,v],[columns,v],[columns,w],[0,w]])
}

function canopy(kit,l,r,a,b,y,depth){
 const corners=rect(l,r,a,b)
 kit.flat(...corners,y,'solid',silver)
 kit.flat(...corners,y-depth,'solid',timber)
 for(const [i,p] of corners.entries()){
  const q=corners[(i+1)%4]
  kit.wall(p,q,y-depth,y,'solid',silver)
  kit.wall(p,q,y-depth-.032,y-depth,'solid',charcoal)
 }
}

function entrance(B,[u,v,du,dv,h]){
 const point=(x,d)=>center.point(u+dv*x+du*d,v-du*x+dv*d)
 const kit=masonryKit(B,point),{block,rod}=kit
 const bar=(l,r,y,t,d,color)=>block(l,r,d,d+.056,h+y,h+t,'solid',color)
 canopy(kit,-3.16,3.16,-.04,1.86,h+3.55,.31)
 bar(-2.23,2.23,2.57,3.25,.026,charcoal)
 panel(kit,[-2.2,.091],[2.2,.091],h+2.6,h+3.23,finish.sign)
 bar(-2.23,2.23,2.49,2.59,.068,silver)
 for(let i=0;i<=4;i++){
  const x=(i-2)*1.095
  bar(x-.048,x+.048,-.045,2.52,.08,silver)
  if(i===4)break
  panel(kit,[x+1.05,.05],[x+.045,.05],h,h+2.5,finish.door)
  bar(x+.048,x+1.047,0,.14,.074,silver)
  rod([x+.14,.181,h+.94],[x+.955,.181,h+.94],.022,silver)
  for(const k of [.14,.955])rod([x+k,.081,h+.94],[x+k,.181,h+.94],.022,silver)
 }
}

function furnishings(B,surface){
 const kit=masonryKit(B,(x,z)=>[x,z])
 for(const [x,z] of lampSites){
  const y=surface(x,z)
  kit.rod([x,z,y-.13],[x,z,y+.11],.147,silver,8)
  kit.rod([x,z,y+.09],[x,z,y+3.56],.075,charcoal,8)
  const side=i=>[x+.078*Math.cos(i*Math.PI/3),z+.078*Math.sin(i*Math.PI/3)]
  for(let i=0;i<6;i++)panel(kit,side(i),side(i+1),y+3.56,y+4.18,finish.light)
  kit.rod([x,z,y+4.18],[x,z,y+4.25],.083,charcoal,8)
 }
 const court=masonryKit(B,center.point)
 // Low curved seat along the inside of the bend.
 for(let i=-6;i<6;i++){
  const a=i*.054,b=a+.054,p=seat(a,18.25)
  const h=surface(...center.point(...p))+.38
  court.slab([seat(a,18),seat(b,18),seat(b,18.55),seat(a,18.55)],h-.76,h,'plinth')
 }
 // Short black chain posts along the exposed side of the upper walk.
 let previous
 for(let i=0;i<7;i++){
  const u=-21+2.7*i,v=41.25+.04*u,h=surface(...center.point(u,v))
  court.rod([u,v,h-.08],[u,v,h+.79],.037,charcoal)
  if(previous){
   let from=previous
   for(let j=1;j<=6;j++){
    const t=j/6
    const to=[u-2.7*(1-t),v-.108*(1-t),previous[2]*(1-t)+(h+.73)*t-.97*t*(1-t)]
    court.rod(from,to,.016,charcoal,4)
    from=to
   }
  }
  previous=[u,v,h+.73]
 }
 const navy=paint('#213861')
 for(const [u,v,h] of tables){
  court.rod([u,v,h-.13],[u,v,h+2.58],.036,charcoal)
  court.rod([u,v,h+.68],[u,v,h+.75],.68,timber,10)
  court.rod([u,v,h+2.19],[u,v,h+2.51],1.36,navy,8,.09)
  const at=(i,r,t)=>court.at(u+r*Math.cos(i*Math.PI/4),v+r*Math.sin(i*Math.PI/4),h+t)
  for(let i=0;i<8;i++){
   B.solid.triangle(at(i,1.36,2.19),at(i+1,1.36,2.19),court.at(u,v,h+2.5),navy)
   B.solid.triangle(at(i,.68,.75),at(i+1,.68,.75),court.at(u,v,h+.75),timber)
  }
 }
}

export function bloomberg(B,surface,drawRoof){
 const kit=masonryKit(B,center.point)
 for(const {a,b,base,top} of walls){
  const length=Math.hypot(a[0]-b[0],a[1]-b[1])
  const returns=!base&&length<5.1
  const screen=a[1]===73&&b[1]===73&&a[0]<=42.6
  const kind=returns?finish.metal:screen?finish.screen:finish.glass
  const bays=Math.max(1,Math.round(length/1.56))
  if(!base||top-base>.4)panel(kit,a,b,base||3.5,top-(base?.4:.53),kind,bays)
  if(!base)kit.wall(a,b,top-.53,top-.38,'solid',charcoal)
 }
 for(const [l,r,a,b,top] of roofs){
  const e=1.22
  canopy(kit,l-e,r+e,a-e,b+e,top,.4)
  const array=rect(l+.68,r-.68,a+.68,b-.68).map(p=>center.point(...p))
  drawRoof(B,array,[],top+.055,['flat','solar'])
 }
 doors.forEach(door=>entrance(B,door))
 furnishings(B,surface)
}
