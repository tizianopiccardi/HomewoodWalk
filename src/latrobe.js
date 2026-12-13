import {latrobe,foot,turn,rampHeight} from './entrance-sites.js'
import {masonryKit} from './site-masonry.js'
import {paint} from './geometry.js'

// West approach, seen in both the August 2013 and September 2017 views.
// All elevations use the existing east stair and west brick walk as datums.
export function drawLatrobe(B,tiles){
 const {quad,rod,rail,block,wall,floor,iron,finish}=masonryKit(B,latrobe.point,tiles)
 const concrete=paint('#e3dece'),cap=paint('#f4eee1')
 const deck=(l,r,a,b,h,color)=>quad('plinth',[
  [l,a,rampHeight(l)+h],[l,b,rampHeight(l)+h],
  [r,b,rampHeight(r)+h],[r,a,rampHeight(r)+h]
 ],color)
 function face(l,r,v,bottom,top,kind){
  const y=rampHeight(l),z=rampHeight(r)
  const a=bottom==null?13:y+bottom,b=bottom==null?13:z+bottom
  quad(kind,[[l,v,a],[r,v,b],[r,v,z+top],[l,v,y+top]],undefined,[[l,a],[r,b],[r,z+top],[l,y+top]])
 }
 // Slab panels and their fine expansion joints share the same slope.
 for(let i=0;i<10;i++){
  const a=foot+(turn-foot)*i/10,b=foot+(turn-foot)*(i+1)/10
  deck(a,b-.011,-.81,.81,0,concrete)
  deck(b-.011,b,-.81,.81,0,paint('#a39e92'))
 }
 // Match all three edges of the sloping panel at the level landing.
 for(const [a,b] of [[-1,-.81],[-.81,.81],[.81,1]])deck(turn,0,a,b,0,concrete)
 block(turn-.12,turn+.12,-1,1,13.3,15.15)
 wall([foot,-1],[foot,1],13,rampHeight(foot),'plinth')
 wall([0,-1],[0,1],13,15.18,'plinth')
 for(const s of [-1,1]){
  const a=.8*s,b=1.02*s,v=.91*s
  for(const [l,r] of s<0?[[foot,turn],[turn,0]]:[[foot,turn]]){
   for(const side of [a,b]){
    face(l,r,side,null,.136,'brick')
    face(l,r,side,.136,.202,'plinth')
   }
   deck(l,r,a,b,.202,cap)
   for(const u of [l,r]){
    wall([u,a],[u,b],13,rampHeight(u)+.136)
    wall([u,a],[u,b],rampHeight(u)+.136,rampHeight(u)+.202,'plinth')
   }
   if(s<0)rail(t=>{
    const u=l+t*(r-l)
    return [u,v,rampHeight(u)+.202]
   },Math.ceil((r-l)/.137),.87)
   // A continuous lower grip returns down at both ends.
   const grip=u=>[u,.747*s,rampHeight(u)+.91]
   rod(grip(l),grip(r),.026)
   for(let i=0,n=Math.ceil((r-l)/1.54);i<=n;i++){
    const u=l+(r-l)*i/n
    rod([u,.747*s,rampHeight(u)-.012],grip(u),.02)
   }
  }
  if(s<0)continue
  const u=turn-.1
  block(u-.09,u+.09,1,2.77,13,15.34,'brick')
  block(u-.12,u+.12,1,2.77,15.34,15.405)
  rod([u,1,16.09],[u,2.76,16.09],.026)
  for(const v of [1,2.76])rod([u,v,15.35],[u,v,16.09])
 }
 // The turn meets the brick walk to the doors. Keep the exit to the
 // eight existing steps open across the entire end of the concrete pad.
 floor(turn,0,1,2.96,15.18,13)
 // Close the cheek between the first two risers and the facade.
 block(-.012,1.23,1,2.87,13.2,15.09,'brick')
 block(-.015,1.26,1,2.91,15.09,15.184)
 const soil=paint('#4c3829')
 block(foot,turn,2.8,3.59,14.03,15.126,'solid',soil)
 block(foot,foot+.85,3.59,11.59,14.03,15.126,'solid',soil)
 finish()
 rail(t=>[-.08,1+1.95*t,15.18],14)
 // Low railing on the existing masonry return along the side walk.
 // Preserve the mapped approach grade where the view ends.
 rail(t=>[-18.17,5.64+5.94*t,14.64-.075*t],42,.58)
 rod([-16.1,5.5,15.05],[-16.1,11.4,14.95],.026)
 for(let i=0;i<=4;i++){
  const v=5.5+5.9*i/4
  rod([-16.1,v,15.05-.025*i],[foot,v,15.05-.025*i])
 }
 // Retaining wall with two pale bands around a weathered projecting course.
 for(const [bottom,top,over,kind,color] of [
  [12.9,14.52,0,'brick'],[14.52,14.78,.014,'plinth'],
  [14.78,14.88,.062,'plinth',paint('#99988c')],[14.88,15.12,.018,'plinth'],
  [15.12,15.66,0,'brick'],[15.66,15.72,.03,'plinth',paint('#a19b8e')]
 ]){
  const w=.19+over
  block(foot-w,turn,2.76-w,2.76+w,bottom,top,kind,color)
  block(foot-w,foot+w,2.76+w,11.6,bottom,top,kind,color)
 }
 for(const [x,z,dx,dz] of [[foot,2.76,turn-foot,0],[foot,2.76,0,8.84]]){
  const p=(t,h)=>[x+t*dx,z+t*dz,15.72+h]
  const n=Math.ceil(Math.hypot(dx,dz)/.145)
  for(let i=0;i<=n;i++)rod(p(i/n,0),p(i/n,.39),i%9?.009:.018,iron,4)
  for(const h of [.045,.29,.39])rod(p(0,h),p(1,h),.015)
 }
}
