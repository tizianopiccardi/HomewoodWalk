// One shared time per frame, one unsigned 16-bit ID per changed pose.
// World coordinates are centimetres. Y is relative to the survey datum.
export const poseBytes=13,recordBytes=2+poseBytes,interval=1000/15
export const jumpFlag=1,warpFlag=2
export const chatRadius=18,chatCooldown=1300,chatLength=140,photoDelay=3000
export const mobInterval=600000,mobDuration=60000,battleMs=60000
export function cleanChat(value){
 if(typeof value!=='string')return ''
 return Array.from(value.normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ')
  .replace(/\s+/gu,' ').trim()).slice(0,chatLength).join('').trim()
}
export const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t))
export function packPose({x,z,y,yaw,flags},view=new DataView(new ArrayBuffer(poseBytes)),i=0){
 view.setInt32(i,Math.round(x*100),true)
 view.setInt32(i+4,Math.round(z*100),true)
 view.setInt16(i+8,Math.round(y*100),true)
 view.setInt16(i+10,Math.round(wrap(yaw)*10000),true)
 view.setUint8(i+12,flags)
 return view
}
export function unpackPose(view,i=0){
 return {x:view.getInt32(i,true)/100,z:view.getInt32(i+4,true)/100,
  y:view.getInt16(i+8,true)/100,yaw:view.getInt16(i+10,true)/10000,flags:view.getUint8(i+12)}
}
export function cleanName(text){
 if(typeof text!=='string')return ''
 return Array.from(text.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} .'’_-]/gu,'').replace(/ +/g,' ').trim()).slice(0,20).join('').trim()
}

// Aim towards a visitor in a 56 degree cone. Prefer the closest to the
// centre of the view, breaking ties by distance. Free throws work solo.
export const confettiCooldown=1100
export const fireworkCooldown=2200
export function firework({id,pose:{x,y,z,yaw}},seed,at){
 return {type:'firework',id,seed,at,from:[x,y+1.1,z],yaw}
}
export function toss(source,players){
 const {x,y,z,yaw}=source.pose,dx=-Math.sin(yaw),dz=-Math.cos(yaw)
 let best=Infinity,target=null
 for(const other of players){
  if(other===source)continue
  const q=other.pose,u=q.x-x,v=q.z-z,d=Math.hypot(u,v)
  if(d<.4||d>12||Math.abs(q.y-y)>2.1)continue
  const dot=(u*dx+v*dz)/d
  if(dot<.883)continue
  const score=1-dot+d*.004
  if(score<best){target=other;best=score}
 }
 const end=target?.pose||{x:x+dx*4,y,z:z+dz*4}
 return {type:'confetti',id:source.id,target:target?.id,from:[x+.39*dx-.24*dz,y+1.27,z+.39*dz+.24*dx],to:[end.x,end.y+1.68,end.z]}
}

// Keep this order in sync with art/jay/player_clips.py.
export const danceNames=['Keyser Shuffle','Wing Wave','Kick Step','Disco Point','Side Sweep','Shoulder Rock','Cross Step']
export const cheerDuration=1850
// Eight counts in four seconds at the original animation tempo.
export const danceRate=128/120
// Seven moves cover the minute in 16- or 24-beat stretches at 128 BPM.
export const phraseMs=4000/danceRate
const starts=[0,2,5,7,9,12,14].map(n=>n*phraseMs)
export function mobMove(elapsed){
 let i=starts.length-1
 while(i>0&&elapsed<starts[i])i--
 return i
}
export function syncRoutine(action,time){
 if(!action.moves)return
 const elapsed=time-action.since,i=mobMove(elapsed)
 action.clip=action.moves[i]
 action.outgoing=i>0? action.moves[i-1]:undefined
 action.transition=action.since+starts[i]
}
