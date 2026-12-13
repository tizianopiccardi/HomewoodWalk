import {socialRoom} from './social.mjs'
import {WebSocketServer,WebSocket} from 'ws'
import {randomInt} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {inRing} from '../src/geo.js'
import {danceNames,cheerDuration,firework,fireworkCooldown,mobMove} from '../src/protocol.js'
import {cleanName,interval,packPose,unpackPose,poseBytes,recordBytes,jumpFlag,warpFlag,toss,confettiCooldown} from '../src/protocol.js'

const border=JSON.parse(readFileSync(new URL('../public/data/border.json',import.meta.url)))
const describe=p=>[p.id,p.name,p.style]
const limit=256
// One continuous campus broadcast. Anchor the loop to server UTC once,
// then advance on the monotonic clock, even when the room is empty.
const music={src:'/assets/jay-blue.mp3',durationMs:386670.295}
const hasTrack=['public','dist'].some(dir=>existsSync(new URL('../'+dir+music.src,import.meta.url)))
const epoch=-(performance.timeOrigin%music.durationMs)
const playhead=now=>(now-epoch)%music.durationMs
// A single transient room. No client-supplied IDs or
// per-visitor simulation loops. Only players who have sent a pose count.
export function attachRoom(server,activity,walk){
 const sockets=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false})
 const players=new Map(),pending=new Set()
 let seed,serial=0,style=randomInt(65536)
 function send(ws,data){
  if(ws.readyState!==WebSocket.OPEN)return
  if(ws.bufferedAmount>65536){ws.terminate();return}
  ws.send(data)
 }
 function announce(data,except){
  const msg=JSON.stringify(data)
  for(const p of players.values())if(p!==except)send(p.ws,msg)
 }
 function snapshot(items){
  const buf=Buffer.allocUnsafe(8+recordBytes*items.size)
  const view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength)
  view.setFloat64(0,performance.now(),true)
  let i=8
  for(const p of items.values()){
   view.setUint16(i,p.id,true)
   packPose(p.pose,view,i+2)
   i+=recordBytes
  }
  return buf
 }
 function danceEvent(p){
  return {type:'dance',id:p.id,clip:p.clip,at:p.since,mob:p.mob,moves:p.moves}
 }
 function dance(p,clip,at,mob,except){
  if(p.mob===mob&&(mob!==undefined||p.clip===clip))return
  if(p.clip>=0)activity?.record('stop')
  if(clip>=0)activity?.record('dances')
  walk?.action(p,clip<0?'dance_stopped':mob===undefined?'dance_started':'mob_joined',null,{clip})
  if(p.mob!==undefined&&mob===undefined)walk?.action(p,'mob_left')
  p.moves=mob===undefined?undefined:social.routine()
  if(p.moves){
   clip=p.moves[mobMove(at-mob)]
   // Send the same score to its dancer and to observers, just once.
   except=undefined
  }
  p.clip=clip;p.since=at;p.mob=mob
  announce(danceEvent(p),except)
 }
 const social=socialRoom(players,send,announce,(p,at)=>dance(p,-1,at),walk)
 const distant=new Set()
 let cycle=0
 function flush(){
  social.tick(performance.now()-epoch)
  if(!pending.size&&!distant.size)return
  // Encode once, coalesce superseded input and skip echo when alone.
  if(players.size>1){
   const full=++cycle%5===0||players.size<16
   if(full){
    for(const peer of distant)pending.add(peer)
    distant.clear()
    const frame=snapshot(pending)
    for(const p of players.values())if(pending.size>1||!pending.has(p))send(p.ws,frame)
   }else if(pending.size){
    const cells=new Map()
    let all
    for(const q of pending)distant.add(q)
    for(const p of players.values()){
     const cx=Math.round(p.pose.x/96)*96,cz=Math.round(p.pose.z/96)*96
     const k=cx*4096+cz
     if(!cells.has(k)){
      const local=new Set()
      for(const q of pending){
       if(q.pose.flags&warpFlag||(q.pose.x-cx)**2+(q.pose.z-cz)**2<215**2)local.add(q)
      }
      const bytes=local.size===pending.size?(all??=snapshot(pending)):local.size?snapshot(local):null
      cells.set(k,bytes)
     }
     const bytes=cells.get(k)
     if(bytes&&(pending.size>1||!pending.has(p)))send(p.ws,bytes)
    }
   }
  }
  for(const p of pending)p.pose.flags&=~warpFlag
  pending.clear()
 }
 const tick=setInterval(flush,interval)
 const heartbeat=setInterval(()=>{
  for(const ws of sockets.clients){
   if(!ws.alive){ws.terminate();continue}
   ws.alive=false;ws.ping()
  }
 },15000)
 function upgrade(req,socket,head){
  if(req.url!=='/live'){socket.destroy();return}
  let same=false
  try{
   const origin=new URL(req.headers.origin)
   same=origin.origin===req.headers.origin&&origin.host===req.headers.host&&
    (origin.protocol==='https:'||origin.protocol==='http:'&&!process.env.CREDENTIALS_DIRECTORY)
  }catch{}
  if(!same||sockets.clients.size>=limit){
   socket.end('HTTP/1.1 '+(same?'503 Service Unavailable':'403 Forbidden')+'\r\nConnection: close\r\n\r\n')
   return
  }
  sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws,walk?.digest(req)))
 }
 server.on('upgrade',upgrade)
 sockets.on('connection',(ws,key)=>{
  ws.alive=true
  ws.on('pong',()=>{ws.alive=true})
  ws.on('error',()=>ws.terminate())
  const deadline=setTimeout(()=>ws.terminate(),8000)
  let p,name,nextDance=0,tokens=50,then=performance.now()
  const reject=()=>ws.close(1008,'Invalid update')
  ws.on('message',(buf,binary)=>{
   const now=performance.now()
   tokens=Math.min(50,tokens+(now-then)*.025)-1;then=now
   if(tokens<0)return reject()
   if(!name){
    if(binary)return reject()
    try{name=cleanName(JSON.parse(buf.toString())?.name)}catch{return reject()}
    if(!name)return reject()
    return
   }
   if(!binary&&p){
    let event
    try{event=JSON.parse(buf.toString())}catch{return reject()}
    if(event?.type==='signal'){walk?.signal(p,event);return}
    if(event?.type==='musicSync'){
     if(!Number.isSafeInteger(event.seq))return reject()
     // A visitor can request a time sample, never set playback for others.
     send(ws,JSON.stringify({type:'musicSync',seq:event.seq,positionMs:playhead(now)}))
     return
    }
    if(event?.type==='chat'||event?.type==='globalChat')
     return social.chat(p,event.text,now-epoch,event.type==='globalChat')
    if(event?.type==='photo')return social.photo(p,now-epoch)
    if(event?.type==='dance'){
     const {clip}=event
     if(!Number.isInteger(clip)||clip< -1||clip>=danceNames.length)return reject()
     const mob=social.mob,time=now-epoch
     if(event.mob!==undefined&&(event.mob!==mob.at||time<mob.at||time>=mob.until||clip<0))return
     if(now<nextDance)return
     nextDance=now+200
     dance(p,clip,time,event.mob,p)
     return
    }
    if(event?.type==='cheer'){
     if(now-epoch-p.cheered<cheerDuration)return
     p.cheered=now-epoch
     walk?.action(p,'cheer')
     activity?.record('cheers')
     announce({type:'cheer',id:p.id,at:p.cheered},p)
     return
    }
    if(event?.type==='firework'){
     if(now-p.lastSpark<fireworkCooldown)return
     p.lastSpark=now
     walk?.action(p,'firework')
     activity?.record('fireworks')
     const shot=JSON.stringify(firework(p,randomInt(65536),now-epoch))
     for(const {ws,pose} of players.values()){
      if((pose.x-p.pose.x)**2+(pose.z-p.pose.z)**2<155**2)send(ws,shot)
     }
     return
    }
    if(event?.type!=='confetti')return reject()
    if(now-p.lastToss<confettiCooldown)return
    p.lastToss=now
    activity?.record('confetti')
    const result=toss(p,players.values())
    walk?.action(p,'confetti_thrown')
    if(result.target)walk?.action(p,'confetti_hit',players.get(result.target))
    if(result.target)social.hit(p,result.target,now-epoch)
    const shot=JSON.stringify({...result,seed:randomInt(65536)})
    for(const {ws,pose} of players.values()){
     if((pose.x-p.pose.x)**2+(pose.z-p.pose.z)**2<48*48)send(ws,shot)
    }
    return
   }
   if(!binary||buf.length!==poseBytes)return reject()
   const pose=unpackPose(new DataView(buf.buffer,buf.byteOffset,buf.length))
   if(pose.flags&~(jumpFlag|warpFlag)||Math.abs(pose.yaw)>Math.PI+.0001||pose.y< -30||pose.y>85||!inRing(pose.x,pose.z,border))return reject()
   if(!p){
    clearTimeout(deadline)
    do{serial=serial%65535+1}while(players.has(serial))
    const taken=new Set(Array.from(players.values(),p=>p.name.toLowerCase()))
    const requested=name
    for(let i=2;taken.has(name.toLowerCase());i++)name=Array.from(requested).slice(0,16).join('')+' '+i
    if(!players.size){seed=randomInt(1,2147483647);social.begin(seed,now-epoch)}
    p={ws,name,id:serial,style:style++%65536,pose,lastChat:-Infinity,lastPhoto:-Infinity,lastToss:-Infinity,lastSpark:-Infinity,clip:-1,cheered:-Infinity}
    // Preserve the phase for somebody arriving halfway through a move.
    const actions=[]
    for(const q of players.values()){
     if(q.clip>=0)actions.push(danceEvent(q))
     if(now-epoch-q.cheered<cheerDuration)actions.push({type:'cheer',id:q.id,at:q.cheered})
    }
    send(ws,JSON.stringify({type:'welcome',seed,elapsed:now-epoch,mob:social.mob,
     music:hasTrack?{...music,positionMs:playhead(now)}:undefined,
     self:describe(p),peers:Array.from(players.values(),describe),actions}))
    if(players.size)send(ws,snapshot(players))
    players.set(p.id,p)
    walk?.join(p,key)
    activity?.record('sessions')
    announce({type:'join',player:describe(p)},p)
   }
   if((pose.flags&jumpFlag)&&!(p.pose.flags&jumpFlag)){activity?.record('jumps');walk?.action(p,'jump')}
   pose.flags|=p.pose.flags&warpFlag
   activity?.locate(p,pose)
   p.pose=pose
   walk?.update(p)
   pending.add(p)
  })
  ws.on('close',()=>{
   clearTimeout(deadline)
   if(!p)return
   pending.delete(p);distant.delete(p)
   walk?.leave(p)
   players.delete(p.id);social.leave(p)
   if(p.clip>=0)activity?.record('stop')
   activity?.locate(p,null)
   activity?.record('leave')
   announce({type:'leave',id:p.id})
  })
 })
 return ()=>{
  clearInterval(tick);clearInterval(heartbeat)
  server.off('upgrade',upgrade)
  for(const ws of sockets.clients)ws.terminate()
  sockets.close()
 }
}
