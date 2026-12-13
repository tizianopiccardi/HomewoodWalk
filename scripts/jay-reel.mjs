// Film the whole shuffled round at Gilman, or show every stop at beat one.
// Freeze realtime control only in this recording tab.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const sequence=process.argv.includes('--sequence')
const loops=sequence?17:7
const output=sequence?'previews/jay-sequence.mp4':'previews/jay-dance.mp4'
let encoder
try{
 const p=await b.newPage({viewport:{width:1120,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  const body=(await response.text())
   .replaceAll('requestAnimationFrame(step)','if(!window.fixed)requestAnimationFrame(step)')
   .replace('jays?.update(camera,performance.now())','if(!window.fixed)jays?.update(camera,performance.now())')
  await route.fulfill({response,body:body+`
  window.take=(i,n,sequence)=>{
   const s=data.dancers[sequence?0:i]
   if(n===0&&(!sequence||i===0)){
    window.fixed=true
    const [x,z,a]=s.view
    walk(x-1.23*Math.sin(a),z-1.23*Math.cos(a),a,-.21)
    jays.arrange(room.seed,0)
    window.reelStart=performance.now()+.1
   }
   jays.update(camera,window.reelStart+((sequence?i*90:0)+n)*1000/24)
   breeze.value+=1/24
   render()
   return canvas.toDataURL('image/jpeg',.95).split(',')[1]
  }
  window.seven=()=>room&&data.dancers?.length===7
  `})
 })
 await p.goto('http://127.0.0.1:5187/?walk=jay&light=morning')
 await p.click('#enter')
 await p.waitForFunction(()=>window.seven?.())
 await p.waitForTimeout(1300)
 encoder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate','24','-i','-','-i','references/audio/blue-original.mp3','-map','0:v','-map','1:a','-af',`volume=0.32,afade=t=out:st=${loops*3.75-.75}:d=0.75`,'-shortest','-c:a','aac','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit']})
 const done=once(encoder,'exit')
 const seen=new Set(),lengths=[]
 let last
 for(let i=0;i<loops;i++){
  for(let n=0;n<90;n++){
   const image=Buffer.from(await p.evaluate(args=>take(...args),[i,n,sequence]),'base64')
   assert.ok(image.length>9000)
   if(!encoder.stdin.write(image))await once(encoder.stdin,'drain')
  }
  const title=await p.locator('#places button').allTextContents().then(rows=>rows.filter(x=>x.startsWith('Jay · '))[sequence?0:i])
  console.log('Recorded',title)
  if(title!==last)lengths.push(0)
  last=title
  lengths[lengths.length-1]+=8
  seen.add(title.split(' · ').at(-1))
 }
 encoder.stdin.end()
 assert.equal((await done)[0],0)
 assert.equal(seen.size,7)
 if(sequence)assert.deepEqual(lengths.sort(),[16,16,16,16,24,24,24])
 assert.deepEqual(errors,[])
}finally{encoder?.stdin.end();await b.close()}
