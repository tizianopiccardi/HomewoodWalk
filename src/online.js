import {fireworks} from './fireworks.js'
import {firework,fireworkCooldown} from './protocol.js'
import {playerDots} from './minimap.js'
import {confetti,confettiCoats} from './confetti.js'
import {Vector3,Matrix4,Frustum,Sphere} from 'three'
import {packPose,unpackPose,cleanName,interval,recordBytes,warpFlag,jumpFlag,wrap,confettiCooldown,toss} from './protocol.js'
import {Track} from './interpolation.js'
import {visitor,visitorShadows} from './visitor.js'
import {gestures,setDance} from './gestures.js'
import {danceNames,cheerDuration} from './protocol.js'

const random=a=>a[crypto.getRandomValues(new Uint32Array(1))[0]%a.length]
const defaultName=()=>random(['Cedar','Amber','Silver','Indigo','Cobalt','Sunny','Golden','Quiet','Scarlet','Maple'])+
 ' '+random(['Jay','Finch','Sparrow','Robin','Raven','Wren','Heron','Hawk','Cardinal','Falcon'])+' '+random('123456789')
const $=id=>document.getElementById(id)
export function playerName(pass){
 const form=$('join'),field=$('playerName')
 const shuffle=()=>{field.value=defaultName();field.select()}
 field.value=defaultName()
 $('shuffle').onclick=shuffle
 field.onfocus=()=>field.select()
 return new Promise(resolve=>{
  form.onsubmit=e=>{
   e.preventDefault()
   const name=cleanName(field.value)||defaultName()
   field.blur()
   $('welcome').hidden=true
   document.body.classList.remove('choosing')
   pass.join(name).finally(()=>resolve(name))
  }
 })
}
export function connect(scene,name,spawn,arrange,camera,reduced,station,sound,social,pass){
 const shadows=visitorShadows(scene),coats=confettiCoats(scene)
 const dots=playerDots($('dots')),party=confetti(scene,reduced),volume=new Frustum(),projection=new Matrix4()
 const hull=new Sphere(new Vector3(),1.46),point=new Vector3()
 const visible=[],labels=[]
 let changed=false
 let lastThrow=-Infinity
 const button=$('confetti')
 function launch(){
  const now=performance.now()
  if(!pose||now-lastThrow<confettiCooldown)return
  lastThrow=now
  button.classList.add('cooling')
  setTimeout(()=>button.classList.remove('cooling'),confettiCooldown)
  if(id&&socket?.readyState===1){
   next=0;send(now)
   socket.send('{"type":"confetti"}')
  }else party.burst({...toss({pose},[]),seed:now})
 }
 button.onclick=e=>{e.currentTarget.blur();launch()}

 const sparks=fireworks(scene,reduced,sound)
 let lastSpark=-Infinity
 function fire(){
  const now=performance.now()
  if(!pose||now-lastSpark<fireworkCooldown)return
  lastSpark=now
  $('firework').classList.add('cooling')
  setTimeout(()=>$('firework').classList.remove('cooling'),fireworkCooldown)
  if(id&&socket?.readyState===1){
   next=0;send(now);broadcast({type:'firework'})
  }else sparks.burst(firework({pose},Math.floor(Math.random()*65536),0),now)
 }
 $('firework').onclick=e=>{e.currentTarget.blur();fire()}

 const peers=new Map(),status=$('online'),counter=$('onlineCount')
 const self=gestures()
 let epoch=0,local,style=0
 function broadcast(event){
  if(id&&socket?.readyState===1)socket.send(JSON.stringify(event))
 }
 function gesture({id:who,clip,at,type,mob,moves}){
  // Ignore a late join acknowledgement if we have already left.
  if(who===id&&self.mob!==mob)return
  const action=who===id?self:peers.get(who)?.action
  if(!action)return
  if(type==='dance'){
   action.mob=mob
   setDance(action,clip,epoch+(mob??at),moves)
  }
  if(type==='cheer')action.cheered=epoch+at
 }
 function dance(clip,mob){
  self.mob=mob
  setDance(self,clip,performance.now())
  if(clip<0&&local)local.root.visible=false
  broadcast({type:'dance',clip,mob})
 }
 let socket,id,retry,attempt=0,closed=false,pose,previous,next=0,warp=true,offset=Infinity,joining=false
 function count(state){
  counter.textContent=state||((1+peers.size)+' online')
  status.dataset.live=String(!state)
 }
 function add([id,name,style]){
  peers.set(id,{name,style,track:new Track(),action:gestures()})
 }
 function remove(id){
  social.forgetPeer(peers.get(id))
  peers.get(id)?.actor?.dispose()
  peers.delete(id);changed=true
 }
 function send(time){
  if(!pose||!id||socket.readyState!==1||socket.bufferedAmount>4096||time<next&&!warp)return
  const last=previous
  if(!warp&&last&&Math.abs(last.x-pose.x)+Math.abs(last.z-pose.z)+Math.abs(last.y-pose.y)<.005&&
   Math.abs(wrap(pose.yaw-last.yaw))<.001&&pose.flags===last.flags)return
  socket.send(packPose({...pose,flags:pose.flags|(warp?warpFlag:0)}))
  previous=pose;next=time+interval-1;warp=false
 }
 function open(){
  if(closed||socket)return
  retry=undefined
  count(attempt?'Reconnecting':'Connecting')
  const url=new URL('/live',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  const ws=socket=new WebSocket(url)
  let sent,seq=0,timer
  function sample(){
   clearTimeout(timer)
   if(!id||ws.readyState!==1||document.hidden)return
   sent=performance.now()
   ws.send(JSON.stringify({type:'musicSync',seq:++seq}))
   timer=setTimeout(sample,12000)
  }
  ws.binaryType='arraybuffer'
  ws.onopen=()=>{
   sent=performance.now()
   ws.send(JSON.stringify({name}))
   ws.send(packPose({...pose,flags:warpFlag}))
  }
  ws.onmessage=({data})=>{
   if(typeof data==='string'){
    const msg=JSON.parse(data)
    if(msg.type==='passport'){pass.receive(msg,broadcast);return}
    if(msg.type==='welcome'){
     ;[id,name,style]=msg.self
     const now=performance.now()
     epoch=now-msg.elapsed-Math.min(150,(now-sent)/2)
     social.connect(msg,epoch,broadcast)
     if(msg.music){
      station.tune(msg.music,sent,now)
      document.addEventListener('visibilitychange',sample)
      sample()
     }
     local?.dispose();local=null
     if(msg.seed)arrange({seed:msg.seed,elapsed:now-epoch})
     status.title='Walking as '+name
     attempt=0
     for(const peer of msg.peers)add(peer)
     for(const action of msg.actions||[])gesture(action)
     joining=msg.peers.length>0&&self.until!==Infinity
     if(self.until===Infinity)dance(self.clip)
    }else if(msg.type==='musicSync'){
     if(msg.seq===seq)station.sample(msg.positionMs,sent,performance.now())
     return
    }else if(msg.type==='dance'||msg.type==='cheer'){
     gesture(msg);return
    }else if(['chat','globalChat','photo','mob','battle'].includes(msg.type)){
     social.event(msg,id,peers);return
    }else if(msg.type==='confetti'||msg.type==='firework'){
     if(msg.target){
      social.event(msg,id,peers)
      const action=msg.target===id?self:peers.get(msg.target)?.action
      if(action){action.tag=performance.now()+410;action.seed=msg.seed}
     }
     if(!document.hidden&&!document.querySelector('dialog[open]')){
      if(msg.type==='firework')sparks.burst(msg,epoch+msg.at)
      else party.burst(msg)
      peers.get(msg.id)?.actor?.toss(performance.now())
      if(msg.id===id)local?.toss(performance.now())
     }
     return
    }else if(msg.type==='join')add(msg.player)
    else if(msg.type==='leave')remove(msg.id)
    count();return
   }
   const view=new DataView(data),stamp=view.getFloat64(0,true)
   offset=Math.min(offset,performance.now()-stamp)
   for(let i=8;i+recordBytes<=data.byteLength;i+=recordBytes){
    const peer=peers.get(view.getUint16(i,true))
    if(peer)peer.track.add(unpackPose(view,i+2),stamp)
   }
   if(joining){
    joining=false
    spawn([...peers.values()].map(p=>p.track.samples.at(-1)).filter(Boolean))
   }
  }
  ws.onclose=()=>{
   pass.disconnect()
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',sample)
   social.reset()
   socket=null;id=undefined;offset=Infinity;warp=true
   for(const key of peers.keys())remove(key)
   if(!closed){
    count('Offline')
    retry=setTimeout(open,Math.min(20000,900*2**attempt++)+Math.random()*400)
   }
  }
 }
 window.addEventListener('pagehide',()=>{closed=true;clearTimeout(retry);socket?.close()})
 window.addEventListener('pageshow',()=>{if(closed){closed=false;open()}})
 return {
  launch,fire,
  photo(){broadcast({type:'photo'})},
  nearby(){return Array.from(peers.values(),peer=>peer.p).filter(Boolean)},
  occupied(x,z,r){
   for(const peer of peers.values()){
    const p=peer.p||peer.track.samples.at(-1)
    if(p&&Math.hypot(x-p.x,z-p.z)<r)return true
   }
   return false
  },
  get inMob(){return self.mob!==undefined},
  get danceName(){return danceNames[self.clip]},
  get playerID(){return id||0},
  dance(mob){
   const clip=random(danceNames.map((_,i)=>i).filter(i=>i!==self.clip))
   dance(clip,mob)
   return danceNames[clip]
  },
  stop(){dance(-1)},
  cheer(){
   const now=performance.now()
   if(now-self.cheered<cheerDuration)return false
   self.cheered=now
   broadcast({type:'cheer'})
   return true
  },
  travel(){warp=true},
  update(x,z,y,yaw,air,time,dt,photo){
   pose={x,z,y,yaw,flags:air?jumpFlag:0}
   social.tick(time,self.mob!==undefined)
   if(!socket&&!retry)open()
   send(time)
   const third=photo||self.until===Infinity
   if(third){
    local??=visitor(scene,name,style,shadows,true)
    const face=photo&&self.until!==Infinity
    local.update({...pose,yaw:face?Math.atan2(x-camera.position.x,z-camera.position.z):yaw,air:false,speed:0},2.6,time,dt,self)
    if(time>=self.tag&&time<self.tag+5500)coats.add(local,5500+self.tag-time,self.seed)
   }else if(local)local.root.visible=false
   const lit=sparks.update(time)
   let moving=party.update(time)||lit||changed;changed=false
   if(!peers.size){if(!photo)social.bubbles(camera,pose,local);coats.flush();shadows.flush();dots(peers,x,z,time);return moving}
   volume.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   visible.length=0;labels.length=0
   for(const peer of peers.values()){
    const p=peer.track.at(time-offset-110)
    if(!p)continue
    peer.p=p
    const d=Math.hypot(p.x-x,p.z-z,p.y-y)
    if(d>126||!volume.intersectsSphere(hull.set(point.set(p.x,p.y+1,p.z),1.46))||
       third&&camera.position.distanceToSquared(point)<.6){
     if(peer.actor?.root.visible){peer.actor.root.visible=false;moving=true}
     continue
    }
    peer.d=d
    visible.push(peer)
   }
   // Admit a large group gradually. Prioritize the closest visitors.
   dots(peers,x,z,time)
   visible.sort((a,b)=>a.d-b.d)
   const deadline=performance.now()+2.3
   for(const peer of visible){
    const {p,d}=peer
    if(!peer.actor){
     if(performance.now()>deadline)continue
     peer.actor=visitor(scene,peer.name,peer.style,shadows)
    }
    moving=true
    const face=photo&&d<9&&p.speed<.15&&peer.action.until!==Infinity
    const frame=face?{...p,yaw:Math.atan2(p.x-camera.position.x,p.z-camera.position.z)}:p
    peer.actor.update(frame,d,time,dt,peer.action)
    const tagged=time-peer.action.tag
    if(tagged>=0&&tagged<5500&&d<26&&peer.actor.root.visible)coats.add(peer.actor,5500-tagged,peer.action.seed)
    const label=peer.actor.label
    if(photo){label.visible=false;continue}
    if(!label.visible)continue
    // Keep nearer names readable when silhouettes overlap.
    point.set(p.x,p.y+label.position.y*peer.actor.root.scale.y,p.z).applyMatrix4(projection)
    const w=label.scale.x*camera.projectionMatrix.elements[0]/d*.55,h=label.scale.y*camera.projectionMatrix.elements[5]/d*.57
    const u=point.x,v=point.y
    if(labels.some(l=>Math.abs(l.u-u)<w+l.w&&Math.abs(l.v-v)<h+l.h))label.visible=false
    else labels.push({u,v,w,h})
   }
   if(!photo)social.bubbles(camera,pose,local)
   coats.flush();shadows.flush()
   return moving
  }
 }
}
