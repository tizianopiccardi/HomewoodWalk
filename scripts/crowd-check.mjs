import {chromium} from 'playwright-core'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {packPose,unpackPose,danceNames} from '../src/protocol.js'
import assert from 'node:assert/strict'
import {testRoom} from './test-room.mjs'
const test=await testRoom()
const origin=test.url,tag=process.env.RUN||'crowd'
const count=Number(process.env.CROWD||48),bots=[],errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
 let timer,bytes=0,bursts=0,cheers=0
try{
 const page=await browser.newPage({viewport:{width:1513,height:921}})
 await page.addInitScript(()=>{
  window.calls=0
  const gl=WebGL2RenderingContext.prototype
  const get=gl.getExtension,seen=new WeakSet()
  gl.getExtension=function(name){
   const ext=get.call(this,name)
   if(name==='WEBGL_multi_draw'&&ext&&!seen.has(ext)){
    seen.add(ext)
    for(const key of ['multiDrawArraysWEBGL','multiDrawElementsWEBGL']){
     const draw=ext[key]
     ext[key]=function(...args){window.calls++;return draw.apply(this,args)}
    }
   }
   return ext
  }
  for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
   const draw=gl[key]
   gl[key]=function(...args){window.calls++;return draw.apply(this,args)}
  }
 })
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,220));errors.push(m.text())}})
 let position
 page.on('websocket',ws=>{
  if(ws.url().endsWith('/live'))ws.on('framesent',({payload})=>{
   if(payload.length===13&&Buffer.isBuffer(payload))position=unpackPose(new DataView(payload.buffer,payload.byteOffset,payload.length))
  })
 })
 const start=performance.now()
 await page.goto(origin+'/?light=morning')
 await page.click('#enter')
 await page.waitForSelector('[data-live=true]')
 const baseline=await page.locator('#onlineCount').textContent()
 console.log('Join ms',Math.round(performance.now()-start),'peers',baseline,position)
 const measure=async(label,n=180)=>{
  const result=await page.evaluate(async n=>{
   const dt=[]
   let last=await new Promise(requestAnimationFrame)
   window.calls=0
   for(let i=0;i<n;i++){
    let t=await new Promise(requestAnimationFrame)
    dt.push(t-last);last=t
   }
   dt.sort((a,b)=>a-b)
   const calls=Math.round(window.calls/n)
   return {calls,fps:+(1000*n/dt.reduce((a,b)=>a+b)).toFixed(1),p95:+dt[Math.floor(n*.95)].toFixed(1),max:+dt.at(-1).toFixed(1),slow:dt.filter(x=>x>35).length,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),MB:+(performance.getEntriesByType('resource').reduce((v,r)=>v+r.encodedBodySize,0)/1e6).toFixed(2)}
  },n)
  console.log(label,result)
 }
 await page.waitForTimeout(1000)
 await page.keyboard.down('a');await measure('solo',65);await page.keyboard.up('a')
 const startZ=position.z
 function update(i,t,flags=0){
  const row=Math.floor(i/8)
  return packPose({x:39-row*3.12+.52*Math.sin(2.4*t+i),z:startZ+(i%8-3.5)*(1.2+row*.54)+.42*Math.cos(3.14*t+i),yaw:-1.57+.84*Math.sin(3*t+i),y:position.y,flags})
 }
 const connections=Array.from({length:count},async(_,i)=>{
  const ws=new WebSocket(origin.replace('http:','ws:')+'/live',{origin})
  ws.on('error',e=>errors.push(e.message))
  ws.on('message',(b,binary)=>{
   bytes+=b.length
   if(!binary){
    const event=JSON.parse(b)
    if(event.type==='confetti')bursts++
    if(event.type==='cheer')cheers++
   }
  })
  await once(ws,'open')
  ws.send(JSON.stringify({name:'Walker '+(i+1)}));ws.send(update(i,0,2));bots[i]=ws
  if(process.env.DANCE&&i%2===0)ws.send(JSON.stringify({type:'dance',clip:i/2%danceNames.length}))
 })
 await Promise.all(connections)
 let frame=0
 timer=setInterval(()=>{
  frame++
  bots.forEach((w,i)=>{
   if(w.readyState!==1)return
   if(!process.env.DANCE||i%2)w.send(update(i,frame/15))
   if(process.env.DANCE&&frame%34===i%34)w.send('{"type":"cheer"}')
   if(process.env.PARTY&&frame%24===2)w.send(JSON.stringify({type:'confetti'}))
  })
 },67)
 await page.waitForFunction(c=>parseInt(document.querySelector('#onlineCount').textContent)===c,count+parseInt(baseline))
 await page.keyboard.down('d')
 await measure('arrival',70)
 await page.keyboard.up('d');await page.keyboard.down('s')
 const then=performance.now();bytes=0
 if(process.env.PARTY)await page.keyboard.press('c')
 await measure('crowd',200)
 console.log('KB/s per bot',Math.round(bytes/count/(performance.now()-then)), 'confetti receipts',bursts)
 await page.keyboard.up('s')
 await page.screenshot({path:'/tmp/'+tag+'.jpg',quality:94})
 assert.ok(bots.every(w=>w.readyState===1))
 assert.deepEqual(errors,[])
 if(process.env.PARTY)assert.ok(bursts>=count,'broadcast')
 if(process.env.DANCE){console.log('cheer receipts',cheers);assert.ok(cheers>=count)}
}finally{clearInterval(timer);for(const ws of bots)ws?.close();await browser.close();test.close()}
