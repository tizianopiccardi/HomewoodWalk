import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:780}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(process.env.URL||'http://127.0.0.1:4187/')
 await p.click('#enter')
 await p.waitForSelector('[data-ready]',{state:'attached'})
 await p.click('#mapBtn');await p.locator('#places button').first().click()
 await p.waitForTimeout(1600)
 const shot=async n=>{await p.waitForTimeout(885);return p.screenshot({path:'/tmp/motion'+n+'.png'})}
 assert.ok(!(await shot(1)).equals(await shot(2)),'Animated foliage should move')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForTimeout(250)
 const still=(await shot(3)).equals(await shot(4))
 assert.ok(still,'Reduced motion must stop the wind')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.selectOption('#lighting','2');await p.waitForSelector('#lighting:not([aria-busy])')
 await p.mouse.move(700,350);await p.mouse.down();await p.mouse.move(810,378);await p.mouse.up()
 if(process.env.RECORD){
  const encoded=await p.evaluate(async()=>{
   const stream=document.querySelector('canvas').captureStream(30)
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:11000000})
   const chunks=[]
   recorder.ondataavailable=e=>chunks.push(e.data)
   const finished=new Promise(r=>recorder.onstop=r)
   recorder.start()
   const pause=ms=>new Promise(r=>setTimeout(r,ms))
   await pause(1350)
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
   await pause(5200)
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
   await pause(800);recorder.stop();await finished
   const reader=new FileReader()
   return new Promise(r=>{reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))})
  })
  writeFileSync('/tmp/homewood-motion.webm',Buffer.from(encoded,'base64'))
 }
 assert.deepEqual(errors,[])
 console.log('Wind animation and reduced motion passed')
}finally{await browser.close()}
