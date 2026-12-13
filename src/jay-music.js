import {drift} from './station.js'
import {bufferedMusic} from './buffered-music.js'

// Sites are at least 42 m apart. Only one speaker can be audible, even
// with all seven in view. Share one playback graph across the campus.
export const radius=21
export function musicLevel(distance){
 const t=Math.max(0,1-distance/radius)
 return .56*t*t/(1+distance*.054)
}
export function nearestSpeaker(sites,eye){
 let source,distance=radius
 for(const site of sites||[]){
  const p=site.speaker.source
  const d=Math.hypot(p[0]-eye.x,p[1]-eye.y,p[2]-eye.z)
  if(d<distance){distance=d;source=p}
 }
 return {source,distance}
}

export function appleTouch(){
 return /iPhone|iPad|iPod|CriOS\//.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
}

export function jayMusic(context,master,station){
 const listener=context.listener,useBuffers=appleTouch()
 let buffered
 let media,panner,gain,source,stopped=true,quietAt=0,last=-Infinity,checkAt=0
 function align(start=false){
  if(stopped||!Number.isFinite(media.duration)||media.duration<=0)return
  const now=performance.now()
  if(!start&&(media.seeking||media.readyState<3||now<checkAt))return
  const target=station.seconds(now)
  const error=drift(target,media.currentTime,station.durationMs/1000)
  // Tune into the broadcast after silence or a stall. For small errors
  // trim speed gently instead of repeatedly interrupting the decoder.
  if(start||Math.abs(error)>.16){
   media.playbackRate=1
   media.currentTime=target
   checkAt=now+500
  }else{
   const rate=Math.abs(error)<.022?1:1+Math.max(-.025,Math.min(.025,error*.55))
   if(media.playbackRate!==rate)media.playbackRate=rate
   checkAt=now+400
  }
 }
 function create(){
  media=new Audio()
  media.loop=true
  media.preload='none'
  media.addEventListener('loadedmetadata',()=>align(true))
  panner=context.createPanner()
  panner.panningModel='HRTF'
  panner.rolloffFactor=0 // musicLevel owns the entire distance curve
  gain=context.createGain()
  gain.gain.value=0
  context.createMediaElementSource(media).connect(panner).connect(gain).connect(master)
  media.src=station.src
 }
 function stop(){
  buffered?.stop()
  if(!stopped){
   media.pause()
   gain.gain.cancelScheduledValues(context.currentTime)
   gain.gain.value=0
  }
  stopped=true;source=null;quietAt=0
 }
 function update(now,sites,camera){
  if(!station.src||now-last<25)return
  last=now
  const eye=camera.position
  const nearest=nearestSpeaker(sites,eye)
  if(useBuffers&&station.src==='/assets/jay-blue.mp3'){
   // iOS WebKit can stall its media element on every clock correction.
   // Start the audio-clock queue only once we are in earshot.
   if(nearest.source)buffered??=bufferedMusic(context,master,station)
   buffered?.update(performance.now(),nearest.source,nearest.distance,musicLevel(nearest.distance),camera)
   return
  }
  if(!nearest.source){
   if(stopped)return
   if(!quietAt){
    gain.gain.setTargetAtTime(0,context.currentTime,.043)
    quietAt=now
   }
   if(now-quietAt>330)stop()
   return
  }
  quietAt=0
  if(!media)create()
  const t=context.currentTime
  if(source!==nearest.source){
   source=nearest.source
   panner.positionX.value=source[0]
   panner.positionY.value=source[1]
   panner.positionZ.value=source[2]
  }
  // Three.js camera looks along local -Z with +Y up. Its world matrix
  // includes pitch, jumping, stairs and the dance orbit.
  const m=camera.matrixWorld.elements
  listener.positionX.value=eye.x;listener.positionY.value=eye.y;listener.positionZ.value=eye.z
  listener.forwardX.value=-m[8];listener.forwardY.value=-m[9];listener.forwardZ.value=-m[10]
  listener.upX.value=m[4];listener.upY.value=m[5];listener.upZ.value=m[6]
  gain.gain.setTargetAtTime(musicLevel(nearest.distance),t,.062)
  if(!stopped){
   if(now>=checkAt)align()
   return
  }
  stopped=false
  align(true)
  media.play().catch(error=>{
   if(error.name==='AbortError')return
   stop()
   last=performance.now()+2000
   console.warn('Music playback unavailable',error)
  })
 }
 return {update,stop}
}
