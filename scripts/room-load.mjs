// Measure one local room in a separate process so the bots don't count
// towards server CPU or memory. Never send synthetic traffic to a live room.
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
import {interval,packPose} from '../src/protocol.js'
import {testRoom} from './test-room.mjs'

if(process.send){
 const room=await testRoom()
 process.on('message',()=>process.send({cpu:process.cpuUsage(),rss:process.memoryUsage().rss,time:performance.now()}))
 process.on('disconnect',()=>room.close())
 process.send(room.url)
}else{
 for(const count of [50,100])await measure(count)
}

async function measure(count){
 const server=fork(new URL(import.meta.url))
 const clients=[],frames=new Uint32Array(count)
 let tick,bytes=0
 async function stats(){
  server.send('stats')
  return (await once(server,'message'))[0]
 }
 try{
  const [origin]=await once(server,'message')
  function pose(i,t){
   return packPose({x:35+4*Math.sin(i+t),z:72+4*Math.cos(i+t),y:21.15,yaw:i+t,flags:0})
  }
  await Promise.all(Array.from({length:count},async(_,i)=>{
   const ws=new WebSocket(origin.replace('http:','ws:')+'/live',{origin})
   clients[i]=ws
   ws.on('message',(data,binary)=>{
    bytes+=data.length
    if(binary)frames[i]++
   })
   await once(ws,'open')
   ws.send(JSON.stringify({name:'Visitor '+i}))
   ws.send(pose(i,0))
  }))
  tick=setInterval(()=>{
   const t=performance.now()/2000
   clients.forEach((ws,i)=>ws.send(pose(i,t)))
  },interval)
  await wait(1500)
  const start=await stats()
  bytes=0
  frames.fill(0)
  await wait(15000)
  const end=await stats()
  const ms=end.time-start.time
  const cpuMicros=end.cpu.user+end.cpu.system-start.cpu.user-start.cpu.system
  assert.ok(clients.every(ws=>ws.readyState===WebSocket.OPEN))
  assert.ok(Math.min(...frames)>ms/interval*.9,'snapshot delivery below 90%')
  console.log({players:count,seconds:ms/1000,minUpdatesPerSec:Math.min(...frames)*1000/ms,
   cpuPercentOfOneCore:cpuMicros/(10*ms),serverMiB:end.rss/1048576,
   totalPayloadMbps:bytes*8/ms/1000,GBPerHour:bytes/ms*.0036})
 }finally{
  clearInterval(tick)
  for(const ws of clients)ws.terminate()
  server.disconnect()
 }
}
