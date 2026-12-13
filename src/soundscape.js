import {pyrotechnics} from './firework-audio.js'
import calls from './calls.json' with {type:'json'}
import {appleTouch,jayMusic} from './jay-music.js'

// Without a media element, iOS can route Web Audio as ambient sound and
// silence the entire mix when the ringer is off. Claim playback only while
// campus sound is enabled and the page is visible.
function playbackSession(active){
 if(!appleTouch())return
 try{
  const session=navigator.audioSession
  const type=active?'playback':'auto'
  if(session&&session.type!==type)session.type=type
 }catch{/* Some WebKit hosts expose a read-only session. */}
}

export function campusAudioContext(){
 const mobile=appleTouch()
 playbackSession(true)
 let context
 try{context=new AudioContext({latencyHint:mobile?'balanced':'interactive'})}
 catch(error){playbackSession(false);throw error}
 // Start the output graph inside the tap, before scene loading and the
 // room handshake. The first real music source can arrive much later.
 context.resume().catch(()=>{})
 if(mobile){
  const prime=context.createBufferSource()
  prime.buffer=context.createBuffer(1,1,context.sampleRate)
  prime.connect(context.destination)
  prime.onended=()=>prime.disconnect()
  prime.start()
 }
 return context
}

// Each pass through the recordings has a different order. Space related
// phrases apart, including across the boundary between consecutive passes.
export function songbook(random=Math.random) {
 let remaining=[],previous='',recent=[]
 return ()=>{
  if(!remaining.length)remaining=calls.slice()
  const fresh=remaining.filter(c=>!recent.includes(c))
  const choices=fresh.filter(c=>c[0]!==previous)
  const pool=choices.length?choices:fresh
  const call=pool[Math.floor(random()*pool.length)]
  remaining.splice(remaining.indexOf(call),1)
  recent=[...recent.slice(-7),call]
  previous=call[0]
  return call
 }
}

// Listener right in world space is (cos yaw, -sin yaw). Re-evaluate as the
// walker turns, keeping a singing bird fixed in the actual campus canopy.
export function acousticView(tree,{x,z,yaw}){
 const dx=tree[0]-x,dz=tree[1]-z
 const range=Math.hypot(dx,dz),distance=Math.hypot(range,Math.min(7,tree[2]*.5))
 const pan=.81*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,range)
 const behind=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/Math.max(3,range)
 const level=14/(distance+10)*Math.max(0,Math.min(1,(68-distance)/23))
 return {pan,level,cutoff:Math.max(2350,7550-distance*72-Math.max(0,behind)*1190)}
}

export function soundscape(button,wave,trees,listener,context,station){
 const next=songbook()
 let effects,master,music,loading,enabled=!!context,voice=null,timer,serial=0
 const random=(a,b)=>a+Math.random()*(b-a)
 const audible=()=>enabled&&!document.hidden
 const ramp=(node,value,seconds=.075)=>node.setTargetAtTime(value,context.currentTime,seconds)
 const playing=()=>enabled&&context?.state==='running'
 function icon(){
  const on=playing()
  button.setAttribute('aria-pressed',String(on))
  button.title=on?'Mute campus audio':'Enable campus audio'
  wave.setAttribute('d',on?'M16 8q4 4 0 8m3-11q7 7 0 14':'m16 9 6 6m0-6-6 6')
 }
 function perch({x,z}){
  const nearby=[]
  let best,nearest=Infinity
  for(const tree of trees){
   const distance=Math.hypot(tree[0]-x,tree[1]-z)
   if(distance<nearest){best=tree;nearest=distance}
   if(distance>6&&distance<29&&tree[2]>3)nearby.push(tree)
  }
  return nearby[Math.floor(Math.random()*nearby.length)]||best
 }
 function position(instant=false){
  if(!voice)return
  const {pan,level,cutoff}=acousticView(voice.tree,listener())
  for(const [param,v] of [[voice.pan.pan,pan],[voice.gain.gain,voice.strength*level],[voice.filter.frequency,cutoff]]){
   if(instant)param.value=v
   else ramp(param,v)
  }
 }
 function play(buffer){
  if(!audible())return
  const state=listener()
  const [species,offset,length]=next()
  const src=context.createBufferSource(),gain=context.createGain()
  const pan=context.createStereoPanner(),filter=context.createBiquadFilter()
  filter.type='lowpass';filter.Q.value=-.5
  src.buffer=buffer
  src.playbackRate.value=random(.965,1.032)
  src.connect(filter).connect(gain).connect(pan).connect(master)
  const strength=random(.206,.306)*(species==='wren'?.73:1)*(state.light===3?.78:1)
  voice={tree:perch(state),gain,pan,filter,src,strength}
  position(true)
  src.onended=()=>{
   src.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()
   if(voice?.src===src)voice=null
  }
  src.start(context.currentTime+.02,offset,length)
  const gap=[random(1.65,5.8),random(2.9,8.8),random(3,8),random(5.6,13)][state.light]
  timer=setTimeout(()=>play(buffer),1000*(length/src.playbackRate.value+gap+.1))
 }
 async function sync(){
  const ticket=++serial
  clearTimeout(timer)
  icon()
  if(voice){
   ramp(voice.gain.gain,0,.017)
   voice.src.stop(context.currentTime+.115)
   voice=null
  }
  if(!audible()){
   effects?.stop()
   button.removeAttribute('aria-busy')
   if(context){
    if(master)ramp(master.gain,0,.019)
    timer=setTimeout(()=>{
     music?.stop()
     context.suspend().catch(()=>{})
     playbackSession(false)
    },145)
   }
   return
  }
  try{
   if(context)playbackSession(true)
   if(!master){
    context??=campusAudioContext()
    master=context.createGain()
    master.gain.value=0
    master.connect(context.destination)
    music=jayMusic(context,master,station)
    context.addEventListener('statechange',()=>{
     icon()
     if(context.state!=='running')music.stop()
    })
    if(appleTouch()){
     // A call or route change can interrupt audio without hiding the tab.
     // Drop queued parts and let the next gesture unlock WebKit if needed.
     const recover=event=>{
      // The sound button handles its own tap, including when blocked.
      if(!audible()||playing()||event.composedPath().includes(button))return
      sync()
     }
     window.addEventListener('pageshow',recover)
     document.addEventListener('touchend',recover,{passive:true,capture:true})
     document.addEventListener('keydown',recover,true)
    }
   }
   // Queue the fade on the audio clock even if WebKit leaves the first
   // resume promise pending until a later user gesture.
   ramp(master.gain,1,.086)
   if(context.state!=='running')await context.resume()
   if(ticket!==serial||!audible())return
   icon()
   if(!playing())return
   button.setAttribute('aria-busy','true')
   loading??=fetch('/assets/birdsong.mp3').then(r=>{
    if(!r.ok)throw new Error('Birdsong unavailable')
    return r.arrayBuffer()
   }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{loading=null;throw error})
   const buffer=await loading
   if(ticket!==serial||!audible())return
   button.removeAttribute('aria-busy')
   play(buffer)
  }catch(error){
   if(ticket!==serial)return
   if(!music){enabled=false;playbackSession(false)}
   icon()
   button.removeAttribute('aria-busy')
   if(!playing())button.title='Audio unavailable. Tap to retry.'
   console.warn(error)
  }
 }
 if(enabled)sync()
 else icon()
 button.onclick=()=>{enabled=!playing();sync()}
 document.addEventListener('visibilitychange',()=>{if(enabled)sync()})
 let last=0
 function listen(time,sites,camera){
  if(audible())music?.update(time,sites,camera)
  if(time-last>=65){last=time;position();effects?.update()}
 }
 listen.fire=(...args)=>{
  if(!audible()||!playing()||!master)return
  effects??=pyrotechnics(context,master,listener)
  effects.shoot(...args)
 }
 return listen
}
