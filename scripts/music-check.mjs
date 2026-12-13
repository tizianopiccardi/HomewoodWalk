// Inspect the actual Web Audio graph and speaker positions in a Vite
// tab. Capture channel energy downstream of the HRTF and volume stages.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 const errors=[],requests=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,360));if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(r.url().includes('jay-blue'))requests.push(r.url())})
 await p.addInitScript(()=>{
  window.players=0
  const connect=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(node,...args){
   if(this instanceof MediaElementAudioSourceNode){window.song=this.mediaElement;players++}
   if(this instanceof PannerNode){
    window.speaker=this
    window.level=node
    const split=this.context.createChannelSplitter(2)
    connect.call(node,split)
    window.channels=[0,1].map(i=>{
     const analyser=this.context.createAnalyser()
     analyser.fftSize=4096
     connect.call(split,analyser,i)
     return analyser
    })
   }
   return connect.call(this,node,...args)
  }
  window.energy=async()=>{
   const total=[0,0],samples=new Float32Array(4096)
   for(let i=0;i<28;i++){
    await new Promise(r=>setTimeout(r,24))
    for(const [i,n] of channels.entries()){
     n.getFloatTimeDomainData(samples)
     total[i]+=samples.reduce((sum,x)=>sum+x*x,0)
    }
   }
   return total.map(v=>Math.sqrt(v/(28*4096)))
  }
 })
 await p.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text())+`
  window.station={
   loop:()=>{
    // Move both the simulated broadcast and its decoder to the boundary.
    station.start=performance.now()-station.durationMs+270
    song.currentTime=song.duration-.27
   },
   away:()=>walk(...start),
   count:()=>data.dancers?.length,
   visit:i=>walk(...data.dancers[i].view),
   source:i=>data.dancers[i].speaker.source,
   visual:i=>data.dancers[i].root.getObjectByName('Portable speaker').localToWorld(new T.Vector3(0,.19,-.147)).toArray(),
   close:()=>{const s=data.dancers[0].speaker;walk(s.x-1.44*Math.sin(s.angle),s.z-1.44*Math.cos(s.angle),s.angle-Math.PI,-.8)},
   eye:(d,off=0)=>{
    const [u,h,v]=data.dancers[0].speaker.source
    const a=data.dancers[0].angle
    x=u+d*Math.sin(a);z=v+d*Math.cos(a)
    camera.position.set(x,h,z)
    yaw=a+off;pitch=0;render()
   }
  }
  const start=[x,z,yaw,pitch]`})
 })
 await p.goto('http://127.0.0.1:5187/?walk=gilman-tunnel')
 await p.waitForSelector('[data-loaded]',{state:'attached'})
 console.log('Loaded')
 assert.equal(requests.length,0)
 await p.click('#enter')
 await p.waitForFunction(()=>window.station?.count()===7&&document.querySelector('[data-live=true]'))
 await p.waitForTimeout(650)
 console.log('Joined',await p.evaluate(()=>[window.players,station.count()]))
 assert.equal(requests.length,0,'music stays unloaded away from Jay')
 await p.evaluate(()=>station.visit(0))
 await pauseCheck()
 async function pauseCheck(){
  await p.waitForTimeout(630)
  console.log('At Jay',await p.evaluate(()=>[window.players,window.song?.currentTime,window.song?.error?.message,window.level?.context.state,document.querySelector('#sound').title]))
 }
 await p.waitForFunction(()=>window.song&&song.currentTime>.2&&song.readyState>=3&&!song.paused)
 await p.keyboard.press('h')
 const meta=await p.evaluate(()=>[song.loop,song.duration,speaker.panningModel])
 console.log('Playback',meta)
 assert.equal(meta[0],true);assert.ok(meta[1]>386);assert.equal(meta[2],'HRTF')
 const pause=ms=>p.waitForTimeout(ms)
 const go=async(d,a=0)=>{
  await p.evaluate(([d,a])=>station.eye(d,a),[d,a]);await pause(470)
  return p.evaluate(()=>level.gain.value)
 }
 const values=[]
 for(const d of [19,12,6,2])values.push(await go(d))
 console.log('Gain at 19, 12, 6 and 2 m',values)
 assert.ok(values[0]>0&&values.every((v,i)=>!i||v>values[i-1]))
 const ears=[]
 for(const a of [-Math.PI/2,Math.PI/2,Math.PI,0]){
  await go(3,a);ears.push(await p.evaluate(()=>energy()))
 }
 console.log('RMS left, right, behind and ahead',ears)
 assert.ok(ears[0][0]>1.15*ears[0][1]&&ears[1][1]>1.15*ears[1][0])
 assert.ok(ears[2][0]>0&&ears[3][1]>0)
 await p.evaluate(()=>station.loop())
 await p.waitForFunction(()=>song.currentTime>0&&song.currentTime<2&&!song.paused,null,{timeout:4000})
 for(let i=0;i<7;i++){
  await p.evaluate(i=>station.visit(i),i)
  await pause(390)
  const [actual,target,visual]=await p.evaluate(i=>[[speaker.positionX.value,speaker.positionY.value,speaker.positionZ.value],station.source(i),station.visual(i)],i)
  for(const point of [actual,visual])assert.ok(Math.hypot(...point.map((v,i)=>v-target[i]))<.006)
 }
 await p.evaluate(()=>station.visit(0));await pause(500)
 await p.screenshot({path:'/tmp/jay-music.jpg',quality:96})
 await p.evaluate(()=>station.close());await pause(500)
 await p.screenshot({path:'/tmp/jay-portable.jpg',quality:96})
 // Return to the original silent location even if a second Jay is nearby.
 await p.evaluate(()=>station.away())
 await p.waitForFunction(()=>song.paused)
 await p.evaluate(()=>station.visit(0))
 await p.waitForFunction(()=>!song.paused)
 await p.keyboard.press('h')
 await p.click('#sound')
 await p.waitForFunction(()=>song.paused&&level.context.state==='suspended')
 await p.click('#sound')
 await p.waitForFunction(()=>!song.paused&&level.context.state==='running')
 await p.click('#mapBtn')
 assert.equal(await p.locator('#music').count(),0)
 assert.ok(await p.evaluate(()=>!song.paused&&level.context.state==='running'))
 assert.equal(await p.evaluate(()=>players),1)
 assert.deepEqual(errors,[])
 console.log('Loop boundary, 7 physical speaker origins, distance, pan, range exit, and master mute passed')
}finally{await browser.close()}
