import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:860,height:530},reducedMotion:'reduce'})
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 page.on('request',r=>{if(r.url().endsWith('birdsong.mp3'))requests.push(r.url())})
 // Capture the actual stereo master before the speaker, including its
 // distance filters, moving sources, fades and pauses.
 await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  window.phrases=[]
  AudioNode.prototype.connect=function(target,...args){
   if(target instanceof AudioDestinationNode){
    window.ctx=this.context
    // Collect PCM directly so the encoder cannot skip quiet intervals.
    const tapSource=`class Tap extends AudioWorkletProcessor{
     constructor(){
      super()
      this.data=new Int16Array(2*Math.round(sampleRate*17))
      this.at=0
     }
     process(inputs,outputs){
      const [l=outputs[0][0],r=l]=inputs[0]
      for(let i=0;i<l.length;i++){
       this.data[this.at++]=32767*l[i]
       this.data[this.at++]=32767*r[i]
       if(this.at===this.data.length){
        this.port.postMessage(this.data.buffer,[this.data.buffer])
        return false
       }
      }
      return true
     }
    }
    registerProcessor('tap',Tap)`
    const url=URL.createObjectURL(new Blob([tapSource],{type:'application/javascript'}))
    window.recorded=ctx.audioWorklet.addModule(url).then(()=>new Promise(resolve=>{
     URL.revokeObjectURL(url)
     const tap=new AudioWorkletNode(ctx,'tap')
     window.tap=tap
     tap.onprocessorerror=e=>console.error('Audio capture failed',e)
     tap.port.onmessage=e=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob([e.data]))
     }
     connect.call(this,tap)
     connect.call(tap,target)
    }))
    const silence=ctx.createGain()
    silence.gain.value=0
    connect.call(silence,target)
    return connect.call(this,silence,...args)
   }
   return connect.call(this,target,...args)
  }
  AudioBufferSourceNode.prototype.start=function(when,offset,duration){
   phrases.push({when,offset,duration,loop:this.loop,end:this.buffer.duration})
   return start.call(this,when,offset,duration)
  }
 })
 await page.goto(process.env.URL||'http://127.0.0.1:5187/')
 assert.equal(requests.length,0)
 await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached'})
 const button=page.locator('#sound')
 await page.waitForFunction(()=>phrases.length>=1)
 const {encoded,phrases,rate}=await page.evaluate(async()=>{
  const timeout=new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio capture timed out')),26000))
  const encoded=await Promise.race([window.recorded,timeout])
  return {encoded,phrases:window.phrases,rate:window.ctx.sampleRate}
 })
 assert.ok(phrases.length>=2)
 assert.equal(new Set(phrases.map(p=>p.offset)).size,phrases.length)
 assert.ok(phrases.every(p=>!p.loop&&p.duration>1&&p.offset+p.duration<=p.end))
 const pcm=Buffer.from(encoded,'base64')
 assert.equal(pcm.length,rate*17*4)
 const wav=Buffer.alloc(44)
 wav.write('RIFF');wav.writeUInt32LE(36+pcm.length,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28)
 wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length,40)
 let peak=0,stereo=0
 for(let i=0;i<pcm.length;i+=4){
  peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)),Math.abs(pcm.readInt16LE(i+2)))
  if(pcm.readInt16LE(i)!==pcm.readInt16LE(i+2))stereo++
 }
 assert.ok(peak>100&&peak<32000&&stereo>500)
 writeFileSync('/tmp/homewood-birds.wav',Buffer.concat([wav,pcm]))
 await button.click()
 await page.waitForFunction(()=>ctx.state==='suspended')
 await page.evaluate(()=>{
  const toggle=document.querySelector('#sound')
  toggle.click();toggle.click();toggle.click()
 })
 await page.waitForFunction(()=>ctx.state==='running'&&!document.querySelector('#sound').hasAttribute('aria-busy'))
 await button.click()
 await page.waitForFunction(()=>ctx.state==='suspended')
 assert.equal(await button.getAttribute('aria-pressed'),'false')
 assert.equal(requests.length,1)
 assert.deepEqual(errors,[])
 console.log('Audio on entry, single load, mute and fast toggling passed. Stereo sample',phrases)
}finally{await browser.close()}
