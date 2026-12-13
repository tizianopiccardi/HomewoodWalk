import {chatRadius,chatCooldown,cleanChat,photoDelay,battleMs,mobInterval,mobDuration,danceNames,phraseMs} from '../src/protocol.js'

// No transcripts or player profiles. The only round state lives in this room.
export function socialRoom(players,send,announce,stopDance,walk){
 let mob,round
 const routines=[]
 function routine(){
  // Fill released slots first. A shuffled order and its cyclic shifts
  // cover all seven clips at every change without duplicating a dancer.
  const taken=new Set(Array.from(players.values(),p=>p.moves))
  const available=routines.find(moves=>!taken.has(moves))
  if(available)return available
  const order=danceNames.map((_,i)=>i)
  do{
   for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
   }
  }while(routines.some(moves=>moves.every((v,i)=>v===order[i])))
  for(let shift=0;shift<order.length;shift++){
   routines.push(order.map((_,i)=>order[(i+shift)%order.length]))
  }
  return routines[routines.length-order.length]
 }
 function nearby(p,r,event){
  const {x,y,z}=p.pose,msg=JSON.stringify(event)
  for(const q of players.values()){
   if((q.pose.x-x)**2+(q.pose.z-z)**2+(q.pose.y-y)**2<=r*r)send(q.ws,msg)
  }
 }
 function chat(p,text,time,global=false){
  text=cleanChat(text)
  if(!text||time-p.lastChat<chatCooldown)return
  p.lastChat=time
  if(walk){
   let audience=0
   for(const q of players.values())if(q!==p&&(global||Math.hypot(q.pose.x-p.pose.x,q.pose.y-p.pose.y,q.pose.z-p.pose.z)<=chatRadius)){
    audience++
    if(!global)walk.action(q,'chat_delivered',p)
   }
   walk.action(p,global?'global_chat_sent':'local_chat_sent',null,{audience})
  }
  if(global)return announce({type:'globalChat',id:p.id,text})
  nearby(p,chatRadius,{type:'chat',id:p.id,text})
 }
 function photo(p,time){
  if(time-p.lastPhoto<photoDelay)return
  p.lastPhoto=time
  if(walk)walk.action(p,'selfie',null,{audience:[...players.values()].filter(q=>Math.hypot(q.pose.x-p.pose.x,q.pose.z-p.pose.z)<=9).length})
  nearby(p,9,{type:'photo',id:p.id,at:time+photoDelay})
 }
 function score(final){
  let high=0,leaders=[]
  for(const [p,n] of round.points){
   if(n>high){high=n;leaders=[p.name]}
   else if(n===high)leaders.push(p.name)
  }
  const status={type:'battle',until:round.until,high,leader:leaders[0],tie:leaders.length>1,final}
  for(const [p,hits] of round.points)send(p.ws,JSON.stringify({...status,hits}))
 }
 function hit(p,id,time){
  const target=players.get(id)
  if(!target)return
  if(round&&time>=round.until){score(true);round=null}
  round??={until:time+battleMs,points:new Map(),next:0}
  round.points.set(p,(round.points.get(p)||0)+1)
  if(!round.points.has(target))round.points.set(target,0)
  round.dirty=true
 }
 function begin(seed,time){
  // Start once. Emptying and refilling the room must not retrigger
  // the invitation or change the ten-minute cadence.
  if(mob)return
  mob={type:'mob',at:Math.ceil((time+30000)/phraseMs)*phraseMs,site:seed%7}
  mob.until=mob.at+mobDuration
 }
 function tick(time){
  if(round&&time>=round.until){score(true);round=null}
  // Coalesce simultaneous tags. Even a busy battle needs at most five
  // score refreshes per second, independent of particle and pose traffic.
  if(round?.dirty&&time>=round.next){
   score(false);round.next=time+200;round.dirty=false
  }
  if(!mob||time<mob.until)return
  for(const p of players.values())if(p.mob)stopDance(p,time)
  routines.length=0
  do{
   mob.at+=mobInterval
   mob.until=mob.at+mobDuration
   mob.site=(mob.site+1+Math.floor(Math.random()*6))%7
  }while(time>=mob.until)
  announce(mob)
 }
 function leave(p){
  if(!players.size){round=null;return}
  if(round?.points.delete(p)){
   if(!round.points.size)round=null
   else round.dirty=true
  }
 }
 return {begin,tick,chat,photo,hit,leave,routine,get mob(){return mob}}
}
