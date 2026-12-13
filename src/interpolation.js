import {warpFlag,wrap,jumpFlag} from './protocol.js'
// Present remote movement a little behind the server clock so adjacent
// updates can be interpolated even with delivery jitter. Never predict
// movement through a wall when a packet stops arriving.
export class Track{
 samples=[]
 add(p,t){
  const q=this.samples.at(-1)
  if(q){
   const gap=t-q.t
   if(gap<=0||p.flags&warpFlag||Math.hypot(p.x-q.x,p.z-q.z)>3||Math.abs(p.y-q.y)>2)this.samples.length=0
   else if(gap>180)this.samples.push({...q,t:t-70})
  }
  this.samples.push({...p,t})
  if(this.samples.length>12)this.samples.splice(0,this.samples.length-12)
 }
 at(t){
  const a=this.samples
  if(!a.length)return
  while(a.length>1&&a[1].t<=t)a.shift()
  const [p,q]=a
  if(!q||t<p.t)return {...p,speed:0,air:!!(p.flags&jumpFlag)}
  const dt=q.t-p.t,f=(t-p.t)/dt
  return {x:p.x+f*(q.x-p.x),z:p.z+f*(q.z-p.z),y:p.y+f*(q.y-p.y),
   flags:(f<.5?p:q).flags,yaw:p.yaw+f*wrap(q.yaw-p.yaw),air:!!((f<.5?p:q).flags&jumpFlag),
   speed:Math.min(6.3,1000*Math.hypot(q.x-p.x,q.z-p.z)/dt)}
 }
}
