// Local Vite test. Inspect the camera and skinned actor only in this tab.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 if(process.env.RECORD)await page.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(node,...args){
   if(node instanceof AudioDestinationNode){
    window.mix=this.context.createMediaStreamDestination()
    return connect.call(this,mix)
   }
   return connect.call(this,node,...args)
  }
 })
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text())+`
  window.inspectDance=()=>{
   const actor=scene.getObjectByName('Visitor · Indigo')
   return {view:camera.position.toArray(),rotation:camera.quaternion.toArray(),pose:[x,floor,z,yaw,pitch],
    local:!!actor?.visible,bones:actor?.children[0].skeleton.bones.length,
    at:actor?.position.toArray(),distance:Math.hypot(camera.position.x-x,camera.position.z-z),
    move:danceName}
  }`})
 })
 await page.goto('http://127.0.0.1:5187/?walk=jay&light=morning')
 await page.fill('#playerName','Indigo');await page.click('#enter')
 await page.waitForSelector('[data-live=true]')
 const read=()=>page.evaluate(()=>inspectDance())
 const press=key=>page.keyboard.press(key)
 const pause=ms=>page.waitForTimeout(ms)
 await pause(720)
 const start=await read()
 if(process.env.RECORD)await page.evaluate(()=>{
  const stream=document.querySelector('#view').captureStream(30)
  stream.addTrack(mix.stream.getAudioTracks()[0])
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:11000000})
  const chunks=[]
  recorder.ondataavailable=e=>chunks.push(e.data)
  const stop=new Promise(r=>recorder.onstop=r)
  window.finish=async()=>{
   recorder.stop()
   await stop
   const reader=new FileReader()
   return new Promise(r=>{reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))})
  }
  recorder.start()
 })
 await pause(440)
 await press('b');await pause(650)
 const a=await read()
 console.log('Dance view',a)
 assert.ok(a.local&&a.distance>2&&a.bones===31)
 assert.deepEqual(a.pose,start.pose)
 await page.screenshot({path:'/tmp/human-dance.jpg',quality:96})
 await pause(780)
 const b=await read()
 assert.ok(Math.hypot(...a.view.map((x,i)=>x-b.view[i]))>.18)
 assert.deepEqual(b.at,a.at)
 await press('v');await pause(531)
 await page.screenshot({path:'/tmp/human-cheer.jpg',quality:96})
 if(process.env.RECORD){await pause(1480);await press('c');await pause(7880)}
 await press('b');await pause(360)
 const end=await read()
 assert.equal(end.local,false)
 assert.deepEqual(end.pose,start.pose)
 assert.deepEqual(end.view,start.view)
 assert.deepEqual(end.rotation,start.rotation)
 if(process.env.RECORD){
  await pause(360)
  writeFileSync('/tmp/player.webm',Buffer.from(await page.evaluate(()=>finish()),'base64'))
 }
 await press('b');await pause(440)
 assert.notEqual((await read()).move,a.move)
 await page.keyboard.down('w');await pause(270);await page.keyboard.up('w')
 assert.equal((await read()).local,false)
 await press('b');await pause(260);await press('Space');await pause(150)
 assert.equal((await read()).local,false)
 await pause(880)
 await press('b');await pause(200)
 await press('m')
 await page.fill('#search','breezeway');await page.press('#search','Enter')
 assert.equal((await read()).local,false)
 await page.emulateMedia({reducedMotion:'reduce'})
 await press('b');await pause(280)
 const reduced=await read()
 await pause(490)
 assert.equal(reduced.local,true)
 assert.deepEqual((await read()).view,reduced.view)
 await press('b');await pause(200)
 assert.deepEqual(errors,[])
 console.log('Orbit, repeat selection, exact first-person restore, movement, jump, travel and reduced motion passed')
}finally{await browser.close()}
