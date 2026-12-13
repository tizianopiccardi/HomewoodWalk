import {photoDelay} from './protocol.js'
// Choose a framing once on opening or recentering. Moving visitors must
// not pull the shot around. Prefer clear silhouettes and a frontal view.
export function groupFrame(p,peers,camera){
 const people=[p,...peers].filter(q=>Math.hypot(p.x-q.x,p.z-q.z)<6&&Math.abs(p.y-q.y)<1.5).slice(0,12)
 const half=Math.tan(camera.fov*Math.PI/360)*camera.aspect*.87
 let best,price=Infinity
 const X=people.map(q=>q.x),Z=people.map(q=>q.z)
 const x=(Math.min(...X)+Math.max(...X))/2,z=(Math.min(...Z)+Math.max(...Z))/2
 for(let i=-6;i<=6;i++){
  const pan=i*Math.PI/12,a=p.yaw+Math.PI+pan,s=Math.sin(a),c=Math.cos(a)
  const points=people.map(q=>[(q.x-x)*c-(q.z-z)*s,(q.x-x)*s+(q.z-z)*c])
  const distance=Math.max(...points.map(([u,v])=>v+Math.max(2.62,(Math.abs(u)+.64)/half)))
  const cols=points.map(([u,v])=>u/(distance-v)).sort((a,b)=>a-b)
  let cost=Math.abs(pan)*.24+distance*.052+Math.max(0,distance-9)*2
  for(let j=1;j<cols.length;j++)cost+=Math.max(0,1.36-(cols[j]-cols[j-1])*distance)
  if(cost<price){price=cost;best={x,z,pan,distance}}
 }
 return best
}
const $=id=>document.getElementById(id)
export function portrait(canvas,release,clear,notify,nearby){
 let open=false,pan=0,tilt=0,when=0,serial=0,url
 const distance=$('distance'),review=$('review'),shutter=$('shutter')
 let group
 function reset(){pan=tilt=0;group=null}
 function retake(){
  if(url)URL.revokeObjectURL(url)
  url=null;review.hidden=true;$('print').removeAttribute('src');$('savePhoto').removeAttribute('href')
 }
 function toggle(){
  release();retake();serial++;open=!open;when=0
  reset()
  $('studio').hidden=!open
  $('photo').setAttribute('aria-pressed',String(open))
  document.body.classList.toggle('taking',open)
  $('countdown').hidden=true
  shutter.disabled=false
 }
 function shoot(){
  if(!open||when||!review.hidden||shutter.disabled)return
  const now=performance.now()
  when=now+photoDelay;shutter.disabled=true
  notify()
 }
 // Only read the WebGL frame on the shutter tick, before the browser
 // discards the buffer. No HUD, chat, name sprites or image upload.
 function afterRender(time){
  if(!when)return
  const left=Math.ceil((when-time)/1000)
  $('countdown').hidden=left<=0
  if(left>0){$('countdown').textContent=left;return}
  when=0
  const shot=serial
  canvas.toBlob(blob=>{
   if(shot!==serial)return
   shutter.disabled=false
   if(!blob){$('countdown').textContent='Try again';$('countdown').hidden=false;return}
   url=URL.createObjectURL(blob)
   $('print').src=$('savePhoto').href=url
   $('savePhoto').download='Homewood-'+Date.now()+'.png'
   review.hidden=false
  },'image/png')
 }
 $('again').onclick=retake
 $('resetView').onclick=reset
 shutter.onclick=shoot
 let lastKey,angle,radius
 function frame(camera,p){
  if(!group){
   group=groupFrame(p,nearby(),camera)
   pan=group.pan;distance.value=Math.ceil(group.distance*10)
  }
  const x=group.x,z=group.z
  const length=Number(distance.value)/10
  const base=p.yaw+Math.PI+pan
  // Only trace when the framing changes. Prefer the requested angle,
  // then swing to the nearest clear side at a wall or in a narrow passage.
  const key=[x,z,base,length,p.y].join('/')
  if(lastKey!==key){
   lastKey=key
   let score=-Infinity
   for(let i=0;i<24;i++){
    const offset=Math.ceil(i/2)*.262*(i%2?1:-1),a=base+offset
    let d=.24
    while(d<length){
     const t=Math.min(length,d+.24)
     if(!clear(x+t*Math.sin(a),z+t*Math.cos(a),p.y))break
     d=t
    }
    if(d-Math.abs(offset)*.74>score){angle=a;radius=d;score=d-Math.abs(offset)*.74}
    if(score>=length-.01)break
   }
  }
  const h=1.7+tilt
  camera.position.set(x+radius*Math.sin(angle),p.y+h,z+radius*Math.cos(angle))
  camera.rotation.set(-Math.atan2(h-1.29,radius),angle,0,'YXZ')
  camera.updateMatrixWorld()
 }
 return {toggle,reset,shoot,frame,afterRender,
  get open(){return open},
  get reviewing(){return !review.hidden},
  turn(dx,dy){pan+=dx;tilt=Math.min(2.4,Math.max(-.55,tilt+dy*2))}
 }
}
