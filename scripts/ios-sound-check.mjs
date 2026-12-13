// Run after building. This uses real Chrome decoders and touch input, with
// the iOS session API and an initially blocked audio context simulated.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {testRoom} from './test-room.mjs'

const room=await testRoom()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({
  viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0.7151.79 Mobile/15E148 Safari/604.1'
 })
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
  window.probe={blocked:true,starts:[]}
  window.AudioContext=class extends AudioContext{
   constructor(options){
    super(options)
    probe.ctx=this
    probe.initial=[navigator.userActivation.isActive,navigator.audioSession.type]
    super.suspend()
   }
   resume(){
    if(probe.blocked)return new Promise(()=>{})
    return super.resume()
   }
  }
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  AudioNode.prototype.connect=function(target,...rest){
   if(target instanceof AudioDestinationNode){
    // Measure the complete mix but keep the test inaudible.
    const sink=this.context.createGain()
    sink.gain.value=0
    connect.call(sink,target)
    if(this instanceof GainNode){
     probe.meter=this.context.createAnalyser()
     connect.call(this,probe.meter)
    }
    return connect.call(this,sink)
   }
   return connect.call(this,target,...rest)
  }
  AudioBufferSourceNode.prototype.start=function(...args){
   probe.starts.push(this.buffer.duration)
   return start.apply(this,args)
  }
  probe.audible=()=>{
   const samples=new Float32Array(2048)
   probe.meter.getFloatTimeDomainData(samples)
   return samples.some(x=>Math.abs(x)>.001)
  }
 })
 await page.goto(room.url+'/?walk=jay')
 await page.tap('#enter')
 await page.waitForFunction(()=>document.body.dataset.ready&&window.probe.meter)
 assert.deepEqual(await page.evaluate(()=>probe.initial),[true,'playback'])
 const sound=page.locator('#sound')
 assert.equal(await sound.getAttribute('aria-pressed'),'false')
 await page.evaluate(()=>{probe.blocked=false})
 await sound.tap()
 await page.waitForFunction(()=>probe.starts.some(d=>d>10&&d<16)&&probe.starts.some(d=>d>16)&&probe.audible())
 assert.equal(await sound.getAttribute('aria-pressed'),'true')
 console.log('One tap recovered a blocked context. Music and birds started and the master has signal.')
 await sound.tap()
 await page.waitForFunction(()=>probe.ctx.state==='suspended'&&navigator.audioSession.type==='auto')
 await page.tap('#mapBtn')
 await page.tap('#close')
 assert.equal(await page.evaluate(()=>probe.ctx.state),'suspended')
 await sound.tap()
 await page.waitForFunction(()=>probe.ctx.state==='running'&&navigator.audioSession.type==='playback'&&probe.audible())
 await page.evaluate(()=>probe.ctx.suspend())
 await page.waitForFunction(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='false')
 await page.tap('#mapBtn')
 await page.waitForFunction(()=>probe.ctx.state==='running'&&probe.audible())
 assert.deepEqual(errors,[])
 console.log('Mute, session release, unmute and touch recovery after interruption passed.')
}finally{
 await browser.close()
 room.close()
}
