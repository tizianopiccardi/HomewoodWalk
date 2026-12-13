import {drift} from './station.js'

// Keep the current piece and its successor decoded. The overlapping ends
// are rendered by scripts/mobile-music.mjs from the original mono mix.
export const pieceSeconds=15
// Leave the decoder's leading padding out of the crossfade. The two
// copies of the song overlap for 80 ms, so blend from +30 to +70 ms.
const padding=.03,fade=.04,lead=.045

export function speakerPan(source,camera,distance){
 const m=camera.matrixWorld.elements,p=camera.position
 // First column is camera right, including the orbit and selfie view.
 const dot=(source[0]-p.x)*m[0]+(source[1]-p.y)*m[1]+(source[2]-p.z)*m[2]
 return .93*dot/Math.max(1,distance)
}

export function bufferedMusic(context,master,station){
 const pan=context.createStereoPanner(),volume=context.createGain()
 volume.gain.value=0
 pan.connect(volume).connect(master)
 const cache=new Map(),playing=new Map()
 let origin,quietAt,lastPan,lastGain,checkAt=0,offSince
 function load(i){
  let entry=cache.get(i)
  if(entry&&(!entry.retry||performance.now()<entry.retry))return entry.buffer
  entry={controller:new AbortController()}
  cache.set(i,entry)
  fetch('/assets/jay-blue-v1/'+i+'.mp3',{signal:entry.controller.signal})
   .then(r=>{
    if(!r.ok)throw Error('Music download '+r.status)
    return r.arrayBuffer()
   }).then(bytes=>context.decodeAudioData(bytes))
   .then(buffer=>{entry.buffer=buffer})
   .catch(error=>{
    if(error.name==='AbortError')return
    entry.retry=performance.now()+1500
    console.warn('Will retry Jay music',error)
   })
 }
 function queue(i,start,end,t){
  const buffer=load(i)
  if(!buffer||playing.has(i))return
  // Recompute the offset after decoding. A late fetch must never replay
  // audio from an earlier position on the shared broadcast.
  const when=Math.max(start+padding,t+lead)
  end+=padding
  if(when+fade>=end)return
  const node=context.createBufferSource(),level=context.createGain()
  node.buffer=buffer
  node.connect(level).connect(pan)
  level.gain.setValueAtTime(0,when)
  level.gain.linearRampToValueAtTime(1,when+fade)
  level.gain.setValueAtTime(1,end)
  level.gain.linearRampToValueAtTime(0,end+fade)
  playing.set(i,node)
  node.onended=()=>{
   node.disconnect();level.disconnect()
   if(playing.get(i)===node)playing.delete(i)
  }
  node.start(when,when-start)
  node.stop(end+fade)
 }
 function stop(){
  const t=context.currentTime
  volume.gain.cancelScheduledValues(t)
  volume.gain.setTargetAtTime(0,t,.009)
  for(const node of playing.values())node.stop(t+lead)
  playing.clear()
  for(const [i,entry] of cache)if(!entry.buffer){
   entry.controller.abort()
   cache.delete(i)
  }
  origin=quietAt=lastGain=lastPan=offSince=undefined
 }
 function update(now,source,distance,gain,camera){
  if(context.state!=='running'){
   if(origin!==undefined)stop()
   return
  }
  const t=context.currentTime
  if(!source){
   if(origin===undefined)return
   if(quietAt===undefined){
    quietAt=now;lastGain=0
    volume.gain.setTargetAtTime(0,t,.043)
   }
   if(now-quietAt>330)stop()
   return
  }
  quietAt=undefined
  const duration=station.durationMs/1000
  // Once started, use audio time even if rendering stalls. Require a
  // persistent clock discrepancy before retuning after an interruption.
  if(origin===undefined||now>=checkAt){
   const target=station.seconds(now)
   const offClock=origin!==undefined&&Math.abs(drift(target,t-origin,duration))>.25
   if(!offClock)offSince=undefined
   else if(offSince===undefined)offSince=now
   else if(now-offSince>=900)stop()
   if(origin===undefined)origin=t-target
   checkAt=now+500
  }
  const side=speakerPan(source,camera,distance)
  if(lastPan===undefined||Math.abs(side-lastPan)>.004){
   pan.pan.setTargetAtTime(side,t,.045);lastPan=side
  }
  if(lastGain===undefined||Math.abs(gain-lastGain)>.0002){
   volume.gain.setTargetAtTime(gain,t,.062);lastGain=gain
  }
  const clock=t+lead-origin,cycle=Math.floor(clock/duration)
  const i=Math.floor((clock-cycle*duration)/pieceSeconds)
  const start=origin+cycle*duration+i*pieceSeconds
  const endOfLoop=origin+(cycle+1)*duration
  const end=Math.min(start+pieceSeconds,endOfLoop)
  const next=end===endOfLoop?0:i+1
  for(const [index,entry] of cache){
   if(index===i||index===next)continue
   entry.controller.abort();cache.delete(index)
  }
  queue(i,start,end,t)
  queue(next,end,next?Math.min(end+pieceSeconds,endOfLoop):end+pieceSeconds,t)
 }
 return {update,stop}
}
