import {Quaternion,Euler,MathUtils} from 'three'
import {danceNames,cheerDuration,danceRate,syncRoutine} from './protocol.js'

const {smoothstep}=MathUtils
const samples=120,stride=75
let frames
export function decodeDances(buffer){
 const data=new Int16Array(buffer)
 if(data.length!==danceNames.length*samples*stride)throw Error('Incomplete player animation bank')
 frames=Float32Array.from(data,v=>v/32767)
 // Quantization can put the dot product of near-identical samples
 // above 1, making a small foot correction snap during interpolation.
 const q=new Quaternion()
 for(let i=0;i<frames.length;i+=stride)
  for(let j=i+3;j<i+stride;j+=4)q.fromArray(frames,j).normalize().toArray(frames,j)
}
export function gestures(){
 return {clip:-1,since:-Infinity,until:-Infinity,cheered:-Infinity}
}
export function setDance(state,clip,time,moves){
 state.moves=moves
 state.outgoing=undefined
 if(clip>=0){
  state.clip=clip;state.since=time;state.until=Infinity
 }else state.until=time
}
const a=new Quaternion(),b=new Quaternion(),out=new Quaternion(),e=new Euler()
function pose(bone,x,y,z,amount){
 bone.quaternion.slerp(a.setFromEuler(e.set(x,y,z)),amount)
}
// Evaluate in local joint space. The body can keep stepping while a
// short cheer temporarily controls the upper body and hands.
export function perform(rig,state,now){
 const {pelvis,tracks,limbs,head,spine}=rig
 syncRoutine(state,now)
 const elapsed=now-state.since
 const dance=frames&&state.clip>=0?smoothstep(elapsed,0,230)*(1-smoothstep(now-state.until,0,220)):0
 if(dance>0){
  const t=(elapsed*.03*danceRate)%samples,f=Math.floor(t),start=state.clip*samples
  let i=(start+f)*stride,j=(start+(f+1)%samples)*stride
  // Crossfade only at a change, sampling both clips on the same beat.
  const blend=state.outgoing===undefined?1:smoothstep(now-state.transition,0,360)
  const offset=blend<1?(state.outgoing-state.clip)*samples*stride:0
  for(const axis of ['x','y','z']){
   let value=MathUtils.lerp(frames[i],frames[j],t-f)
   if(offset)value=MathUtils.lerp(MathUtils.lerp(frames[i+offset],frames[j+offset],t-f),value,blend)
   pelvis.position[axis]+=dance*value
   i++;j++
  }
  for(const bone of tracks){
   a.fromArray(frames,i).slerp(b.fromArray(frames,j),t-f)
   if(offset)a.slerp(out.fromArray(frames,i+offset).slerp(b.fromArray(frames,j+offset),t-f),1-blend)
   bone.quaternion.slerp(a,dance)
   i+=4;j+=4
  }
 }
 const time=now-state.cheered
 const cheer=smoothstep(time,0,300)*(1-smoothstep(time,cheerDuration-370,cheerDuration))
 if(!dance&&!cheer)return
 const beat=Math.sin((time-177)*Math.PI/260)
 if(cheer){
  pose(spine,.045*beat,0,.04*Math.cos(time*.01),cheer)
  pose(head,.21+.09*beat,.08*Math.sin(time*.008),-.055*beat,cheer)
 }
 for(const {s,upper,fore,hand,clavicle,fingers} of limbs){
  if(cheer){
   const pump=.5+.5*Math.sin((time-177)*Math.PI/260+s*.38)
   pose(clavicle,0,0,s*.19,cheer)
   pose(upper,.12,0,s*(1.78+.64*pump),cheer)
   pose(fore,.17+.19*(1-pump),0,s*(1.33-1.03*pump),cheer)
   pose(hand,0,.17*s,-s*.16,cheer)
  }
  for(const [i,digit] of fingers.entries()){
   const point=state.clip===3&&i===1
   const curl=dance*(point?0:.51+.14*Math.sin(elapsed*.012+i*.12))
   digit.rotation.z=-s*MathUtils.lerp(curl,1.35,cheer)*(i===0?.55:1)
  }
 }
}
