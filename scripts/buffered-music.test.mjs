import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,statSync} from 'node:fs'
import {Station} from '../src/station.js'
import {bufferedMusic,pieceSeconds} from '../src/buffered-music.js'

const durationMs=386670.295
const decoded=()=>new Promise(resolve=>setImmediate(resolve))
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,`${actual} vs ${expected}`)

// Advance the audio clock separately from the shared broadcast and inspect
// the times scheduled on the Web Audio nodes, including during frame stalls.
function player(t,positionMs=13000){
 const sources=[],requests=[],station=new Station()
 station.tune({durationMs,positionMs,src:'/assets/jay-blue.mp3'},0,0)
 t.mock.method(globalThis,'fetch',async url=>{
  requests.push(url)
  return {ok:true,arrayBuffer:async()=>url}
 })
 const node={connect(target){return target},disconnect(){}}
 const pan={setTargetAtTime(v){this.value=v}}
 const context={
  state:'running',currentTime:0,
  createStereoPanner:()=>({...node,pan}),
  createGain:()=>({...node,gain:{setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){}}}),
  decodeAudioData:async bytes=>bytes,
  createBufferSource:()=>({...node,
   start(when,offset){sources.push(this);this.when=when;this.offset=offset},
   stop(time){this.end=time}
  })
 }
 const music=bufferedMusic(context,{},station)
 const camera={position:{x:0,y:0,z:0},matrixWorld:{elements:[1,0,0]}}
 function tick(seconds,x=3){
  context.currentTime=seconds
  music.update(seconds*1000,x?[x,0,0]:null,Math.abs(x),.28,camera)
 }
 return {tick,sources,requests,context,pan,station}
}

test('Late decode tunes in at the live position and queues the next piece before a frame stall',async t=>{
 const {tick,sources,requests,pan}=player(t)
 tick(0,0)
 assert.equal(requests.length,0)
 tick(0)
 await decoded()
 tick(.6)
 assert.deepEqual(requests,['/assets/jay-blue-v1/0.mp3','/assets/jay-blue-v1/1.mp3'])
 close(sources[0].offset,13.645)
 close(sources[1].when,2.03)
 close(sources[0].end-sources[1].when,.04)
 assert.ok(pan.value>0)
 tick(1.7,-3)
 assert.ok(pan.value<0)
 tick(2.32)
 await decoded()
 tick(2.5)
 assert.equal(sources.length,3)
 close(sources[2].when,17.03)
 close(sources[2].offset,.03)
})

test('The short final piece crossfades into the beginning on the shared loop boundary',async t=>{
 const {tick,sources}=player(t,durationMs-1070)
 tick(0)
 await decoded()
 tick(.15)
 assert.equal(sources[0].buffer,'/assets/jay-blue-v1/25.mp3')
 assert.equal(sources[1].buffer,'/assets/jay-blue-v1/0.mp3')
 close(sources[1].when,1.1)
 close(sources[0].end-sources[1].when,.04)
})

test('Every locally supplied mobile segment has audio data',{
 skip:existsSync(new URL('../public/assets/jay-blue-v1/',import.meta.url))?false:'Music is excluded from Git'
},()=>{
 for(let i=0;i<Math.ceil(durationMs/1000/pieceSeconds);i++){
  assert.ok(statSync(new URL('../public/assets/jay-blue-v1/'+i+'.mp3',import.meta.url)).size>0)
 }
})

test('Ignore transient clock errors, retune only after sustained drift',async t=>{
 const {tick,sources,station}=player(t,4000)
 tick(0)
 await decoded()
 tick(.1)
 station.start-=400
 tick(.6)
 station.start+=400
 tick(1.1)
 station.start-=600
 tick(1.7)
 tick(2.25)
 assert.equal(sources.length,2)
 tick(2.8)
 assert.equal(sources.length,4)
 close(sources[2].offset,7.445)
})

test('Leaving earshot or interrupting the context stops both sources and re-entry rejoins live',async t=>{
 const {tick,sources,context,station}=player(t,3000)
 tick(0)
 await decoded()
 tick(.1)
 tick(.3,0)
 tick(.7,0)
 for(const source of sources)close(source.end,.745)
 tick(.8)
 context.state='interrupted'
 tick(1)
 for(const source of sources.slice(2))close(source.end,1.045)
 station.start-=2400
 context.state='running'
 tick(1.1)
 assert.equal(sources.length,6)
 close(sources[4].offset,6.545)
})
