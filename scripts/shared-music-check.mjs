// Exercise the built site and real audio decoders in two independent Chrome
// contexts. Both the test room and clients are local, with no public traffic.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {testRoom} from './test-room.mjs'
import {drift} from '../src/station.js'
const room=await testRoom()
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
async function join(name){
 const page=await browser.newPage({viewport:{width:800,height:520}})
 page.on('pageerror',e=>errors.push(e.message))
 const events=[]
 page.on('websocket',socket=>socket.on('framereceived',({payload})=>{
  if(typeof payload==='string'){
   const event=JSON.parse(payload)
   if(event.type==='welcome'||event.type==='musicSync')events.push(event)
  }
 }))
 await page.addInitScript(()=>{
  const connect=AudioContext.prototype.createMediaElementSource
  AudioContext.prototype.createMediaElementSource=function(el){
   window.song=el
   return connect.call(this,el)
  }
 })
 await page.goto(room.url+'/?walk=jay')
 await page.fill('#playerName',name)
 await page.click('#enter')
 await page.waitForFunction(()=>window.song&&!song.paused&&song.readyState>=3)
 assert.ok(events[0].music)
 const {src,durationMs}=events[0].music
 const media=await page.evaluate(()=>[new URL(song.src).pathname,song.duration*1000])
 assert.equal(src,media[0])
 assert.ok(Math.abs(durationMs-media[1])<1)
 return {page,events,durationMs}
}
async function compare(label,...listeners){
 await listeners[0].page.waitForTimeout(1550)
 const offsets=await Promise.all(listeners.map(async({page,durationMs})=>{
  const {time,utc,playing}=await page.evaluate(()=>({
   time:song.currentTime*1000,utc:performance.timeOrigin+performance.now(),
   playing:!song.paused&&!song.seeking&&song.readyState>=3
  }))
  assert.ok(playing)
  return drift(time,utc%durationMs,durationMs)
 }))
 console.log(label,'offsets from server in ms',offsets.map(Math.round))
 assert.ok(offsets.every(d=>Math.abs(d)<135))
 assert.ok(Math.max(...offsets)-Math.min(...offsets)<135)
}
try{
 const a=await join('River')
 await a.page.waitForTimeout(1900)
 const b=await join('Cedar')
 await compare('Late arrival',a,b)
 await a.page.click('#sound')
 await a.page.waitForFunction(()=>song.paused)
 await compare('Only one listener muted',b)
 await a.page.click('#sound')
 await compare('Return from mute',a,b)
 await b.page.click('#mapBtn')
 await b.page.fill('#search','Jay')
 await b.page.locator('#places button:visible').nth(1).click()
 await compare('Different speakers',a,b)
 await b.page.evaluate(()=>{song.currentTime=(song.currentTime+7)%song.duration})
 await compare('Recovery after a seven-second playback error',a,b)
 assert.ok(a.events.filter(e=>e.type==='musicSync').length>=2)
 await a.page.close()
 await b.page.close()
 await new Promise(resolve=>setTimeout(resolve,700))
 const c=await join('Wren')
 assert.equal(c.events[0].peers.length,0)
 await compare('After the room emptied',c)
 assert.deepEqual(errors,[])
}finally{await browser.close();room.close()}
