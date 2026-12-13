import {test} from 'node:test'
import assert from 'node:assert/strict'
import {socialRoom} from '../server/social.mjs'
import {cleanChat,chatCooldown,photoDelay,battleMs,mobDuration,mobInterval,danceNames,syncRoutine,phraseMs} from '../src/protocol.js'
import {groupFrame} from '../src/portrait.js'
import {gestures,setDance} from '../src/gestures.js'

function setup(){
 const players=new Map()
 const add=(id,x,y=0)=>{
  const p={id,name:'Jay '+id,pose:{x,y,z:0},ws:[],lastChat:-Infinity,lastPhoto:-Infinity}
  players.set(id,p)
  return p
 }
 const a=add(1,0),b=add(2,8),c=add(3,18),d=add(4,18.01),e=add(5,17,10)
 const events=[],stops=[]
 const room=socialRoom(players,(ws,msg)=>ws.push(JSON.parse(msg)),msg=>events.push({...msg}),p=>stops.push(p.id))
 return {players,room,a,b,c,d,e,events,stops}
}
test('Nearby text is bounded in 3D, transient, sender-limited and Unicode-safe',()=>{
 const {room,a,b,c,d,e}=setup()
 room.chat(a,'  Hi\n   friends!\u202e',0)
 room.chat(a,'again',100)
 for(const p of [a,b,c])assert.deepEqual(p.ws,[{type:'chat',id:1,text:'Hi friends!'}])
 for(const p of [d,e])assert.equal(p.ws.length,0)
 room.chat(a,'🎵'.repeat(300),chatCooldown)
 assert.equal(b.ws.at(-1).text,'🎵'.repeat(140))
 assert.equal(cleanChat({text:'no'}),'')
 room.photo(a,2000)
 assert.deepEqual(b.ws.at(-1),{type:'photo',at:2000+photoDelay,id:1})
 assert.equal(c.ws.length,2)
})
test('Global chat uses the room broadcast and shares the nearby cooldown',()=>{
 const {room,a,b,events}=setup()
 room.chat(a,'Hello\n   campus!',0,true)
 assert.deepEqual(events,[{type:'globalChat',id:a.id,text:'Hello campus!'}])
 room.chat(a,'early',chatCooldown-1)
 assert.deepEqual(b.ws,[])
 room.chat(a,'local only',chatCooldown)
 assert.equal(b.ws[0].type,'chat')
 room.chat(a,'early again',chatCooldown+1,true)
 assert.equal(events.length,1)
})
test('Flash mob keeps one shared host, stops only participants and changes site',()=>{
 const {room,a,events,stops}=setup()
 room.begin(34452,999)
 const {at,until,site}=room.mob
 a.mob=at
 assert.equal(at%3750,0)
 assert.equal(mobInterval,600000)
 assert.equal(until-at,mobDuration)
 room.tick(until-1)
 assert.equal(events.length,0)
 room.tick(until)
 assert.equal(events[0].at-at,mobInterval)
 assert.notEqual(events[0].site,site)
 assert.deepEqual(stops,[1])
})
test('Emptying the room does not restart the ten-minute clock',()=>{
 const {room,players,a}=setup()
 room.begin(78,9000)
 const {at,until}=room.mob
 players.clear()
 room.leave(a)
 room.tick(until)
 room.begin(32,until+30000)
 assert.equal(room.mob.at,at+600000)
 room.tick(until+600000)
 assert.equal(room.mob.at,at+1200000)
})
test('Confetti scores coalesce, handle draws and reset for a fresh round',()=>{
 const {room,a,b,c}=setup()
 room.hit(a,b.id,100)
 room.hit(b,a.id,101)
 room.tick(110)
 assert.equal(a.ws.length,1)
 assert.equal(b.ws[0].hits,1)
 assert.equal(a.ws[0].tie,true)
 assert.equal(c.ws.length,0)
 room.hit(a,b.id,2100)
 room.tick(100+battleMs)
 assert.equal(b.ws.at(-1).leader,a.name)
 assert.equal(b.ws.at(-1).high,2)
 assert.equal(a.ws.at(-1).final,true)
 room.hit(b,a.id,70000)
 room.tick(70020)
 assert.equal(a.ws.at(-1).hits,0)
 assert.equal(a.ws.at(-1).final,false)
})
test('Flash mob assigns different sequences, uses all seven clips and recycles vacated spots',()=>{
 const {room,players}=setup()
 room.begin(234,1000)
 players.clear()
 const group=[]
 for(let i=0;i<50;i++){
  const moves=room.routine()
  players.set(i,{moves})
  group.push(moves)
  assert.deepEqual(moves.slice().sort(),danceNames.map((_,j)=>j))
 }
 assert.equal(new Set(group.map(row=>row.join())).size,50)
 for(let i=0;i<7;i++){
  const counts=danceNames.map((_,j)=>group.filter(row=>row[i]===j).length)
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1)
 }
 players.delete(1)
 assert.deepEqual(room.routine(),group[1])
})
test('Late observers see the same moves and each lasts 16 or 24 beats',()=>{
 const {room}=setup()
 room.begin(11,1500)
 const moves=room.routine(),early=gestures(),start=room.mob.at
 setDance(early,moves[0],start,moves)
 const beats=new Map()
 for(let t=0;t<mobDuration;t+=phraseMs){
  const late=gestures()
  setDance(late,moves[0],start,JSON.parse(JSON.stringify(moves)))
  syncRoutine(late,start+t+40)
  syncRoutine(early,start+t)
  assert.equal(late.clip,early.clip)
  beats.set(early.clip,8+(beats.get(early.clip)||0))
 }
 assert.deepEqual([...beats.keys()],moves)
 assert.ok([...beats.values()].every(n=>n===16||n===24))
 setDance(early,2,start+mobDuration)
 syncRoutine(early,start+mobDuration+10000)
 assert.equal(early.clip,2)
 assert.equal(early.outgoing,undefined)
})
test('Selfie framing separates two visitors standing in line on desktop and mobile',()=>{
 for(const aspect of [1.65,.46]){
  const frame=groupFrame({x:0,y:0,z:0,yaw:0},[{x:0,y:0,z:4.1}],{aspect,fov:69})
  assert.ok(Math.abs(frame.pan)>.25)
  assert.equal(frame.z,2.05)
  assert.ok(frame.distance<9)
 }
})
