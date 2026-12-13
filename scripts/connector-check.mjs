import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

// Turn towards the central passage and walk through both rows of piers.
// Record the rendered canvas and real-time stereo mix on the same clock.
const hall=process.env.SPOT==='hackerman-hall'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:780}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
 await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(node,...args){
   if(node instanceof AudioDestinationNode){
    const ctx=this.context
    window.track=ctx.createMediaStreamDestination()
    const zero=ctx.createConstantSource()
    zero.offset.value=0;zero.connect(track);zero.start()
    return connect.call(this,track,...args)
   }
   return connect.call(this,node,...args)
  }
 })
 const url=new URL(process.env.URL||'http://127.0.0.1:4187/')
 url.search='?walk='+(hall?'hackerman-hall':'malone-hall')+'&light='+(process.env.LIGHT||(hall?'golden':'morning'))
 await page.goto(url.href)
 await page.click('#enter')
 await page.waitForSelector('body[data-ready]',{state:'attached'})
 await page.waitForTimeout(1800)
 await page.waitForSelector('#sound[aria-pressed=true]:not([aria-busy])')
 await page.keyboard.press('h')
 await page.mouse.move(545,430);await page.mouse.down()
 const {data,fps}=await page.evaluate(async hall=>{
  const canvas=document.querySelector('#view')
  const stream=canvas.captureStream(30)
  stream.addTrack(window.track.stream.getAudioTracks()[0])
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:9900000})
  const chunks=[]
  recorder.ondataavailable=e=>chunks.push(e.data)
  const finished=new Promise(resolve=>recorder.onstop=resolve)
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
  recorder.start()
  await pause(1580)
  // Dispatch movement through the same pointer drag handler used in the tour.
  const pointer=(type,t)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',clientX:545-(hall?0:t*159),clientY:430+t*(hall?-68:59),buttons:1}))

  let start=performance.now()
  while(true){
   const t=Math.min(1,(await new Promise(requestAnimationFrame)-start)/1950)
   pointer('pointermove',t*t*(3-2*t))
   if(t>=1)break
  }
  pointer('pointerup',1)
  if(!hall){key('KeyD',true);await pause(408);key('KeyD',false)}
  key('KeyW',true)
  let frames=0
  start=performance.now()
  while(performance.now()-start<(hall?16950:8910)){await new Promise(requestAnimationFrame);frames++}
  const fps=frames*1000/(performance.now()-start)
  key('KeyW',false)
  await pause(1150)
  recorder.stop();await finished
  const reader=new FileReader()
  const data=await new Promise(resolve=>{reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))})
  return {data,fps}
 },hall)
 await page.mouse.up()
 assert.deepEqual(errors,[])
 console.log(hall?'Hackerman walk':'Malone connector',fps)
 writeFileSync(hall?'/tmp/hackerman-walk.webm':'/tmp/malone-walk.webm',Buffer.from(data,'base64'))
 await page.screenshot({path:hall?'/tmp/hackerman-end.jpg':'/tmp/connector-end.jpg'})
}finally{await browser.close()}
