import {quadPoint as q} from '../src/breezeway.js'
import {tunnelPoint as portal,length as L} from '../src/tunnel.js'
import {gilmanPoint as g,keyPoint as k,muddPoint as m} from '../src/terraces.js'
// Keep the test camera and renderer counters in a Vite test tab only.
// All runs traverse the same path at full resolution, including shadow updates.
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const tag=process.env.RUN||'frames'
const n=Number(process.env.FRAMES||180)
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1513,height:921},deviceScaleFactor:Number(process.env.DPR||1)})
 if(process.env.SINGLE)await page.addInitScript(()=>{
  const gl=WebGL2RenderingContext.prototype,get=gl.getExtension
  gl.getExtension=function(name){return name==='WEBGL_multi_draw'?null:get.call(this,name)}
 })
 page.on('pageerror',err=>{console.error(err.message.slice(0,450));errors.push(err.message)})
 page.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(0,760));errors.push(e.text())}})
 await page.route('**/src/main.js*',async r=>{
  const response=await r.fetch()
  const body=(await response.text()).replaceAll('requestAnimationFrame(step)','void 0')+`
  renderer.info.autoReset=false
  window.bench={
   verify:()=>scene.traverse(m=>{
    if(!m.geometry)return
    for(const [key,a] of Object.entries(m.geometry.attributes)){
     const arr=a.array
     const bad=arr.findIndex(v=>!Number.isFinite(v))
     if(bad<0)continue
     throw Error('Invalid '+key+' '+[bad,m.material.type,m.material.name,m.geometry.type,arr.length,JSON.stringify(m.userData.ranges?.find(r=>r.end>bad/9)),...arr.slice(Math.max(0,bad-7),bad+7)])
    }
   }),
   use:async(list,count,stress)=>{
    const [a,b,rx,rz,heading,look]=list
    walk(a,b,heading,look)
    if(stress)pass.receive({items:Array.from({length:18},(_,i)=>({
     id:i.toString(16),kind:i===17?'board':i===16?'jay':i>=12?'card':'note',count:12,
     x:a-4*Math.sin(heading)+(i%5-2)*1.7,z:b-4*Math.cos(heading)+(Math.floor(i/5)-1)*1.7
    }))})
    let ticks=[],cpu=[],tri=[],draw=[],stats={},bins={},materials={}
    const direct=renderer.renderBufferDirect
    renderer.renderBufferDirect=function(cam,sc,g,m,o,range){
     const group=o.isInstancedMesh?g.attributes.sprayRoot?'crown':m.map?.image?.width===512?'shrub':(g.index?.count||g.attributes.position.count)+' instances':o.userData.ranges?'walls':o.userData.groundFeatures?'paths':g.attributes.position.count>20000?'large':'other'
     const key=(m.isMeshDepthMaterial?'shadow ':'')+group
     const tris=o.isBatchedMesh?o._multiDrawCounts.subarray(0,o._multiDrawCount).reduce((n,v)=>n+v,0)/3:
       (o.isInstancedMesh?o.count:1)*Math.min(g.drawRange.count,g.index?.count||g.attributes.position.count)/3
     bins[key]=(bins[key]||0)+tris
     const id=m.id
     const batch=materials[id]??={calls:0,tri:0,kind:key,mat:m.name||m.type,
      map:m.map?.image?.src?.split('/').at(-1)?.slice(-38),name:o.name||o.parent?.name,
      attribute:Object.keys(g.attributes).join(',')}
     batch.calls++
     batch.tri+=tris
     return direct.apply(this,arguments)
    }
    for(let i=-12;i<=count;i++){
     const t=await new Promise(requestAnimationFrame)
     renderer.info.reset()
     const start=performance.now()
     x=a+Math.max(i,0)*rx/count;z=b+Math.max(i,0)*rz/count
     floor=ground();camera.position.set(x,floor+1.67,z)
     breeze.value+=1/50
     refresh();render()
     if(i===-10){stats={bins,materials};renderer.renderBufferDirect=direct}
     if(i< -10){bins={};materials={}}
     if(i>=0)ticks.push(t)
     if(i<0||i===count)continue
     cpu.push(performance.now()-start)
     tri.push(renderer.info.render.triangles)
     draw.push(renderer.info.render.calls)
    }
    const mean=arr=>arr.reduce((n,v)=>n+v,0)/arr.length
    const gaps=ticks.slice(1).map((v,i)=>v-ticks[i])
    const p95=arr=>arr.toSorted((a,b)=>a-b)[Math.floor(count*.95)]
    return {fps:1000/mean(gaps),p95:p95(gaps),slow:gaps.filter(v=>v>35).length,cpu:mean(cpu),cpu95:p95(cpu),triangles:Math.round(mean(tri)),calls:Math.round(mean(draw)),min:Math.min(...tri),max:Math.max(...tri),res:[composer.readBuffer.width,composer.readBuffer.height],bins:stats}
   },
   adapt:(fps,n)=>{
    for(let i=0;i<n;i++)if(budget.sample(1/fps)){
     resize3D()
     render()
    }
    return [budget.scale,composer.readBuffer.width,ao.beautyRenderTarget.samples,renderer.getContext().getError()]
   },
   look:(...coords)=>{walk(...coords);render()}
  }`
  await r.fulfill({response,body})
 })
 const start=performance.now()
 await page.goto('http://127.0.0.1:5187/?walk=hackerman-approach&light=morning')
 await page.click('#enter')
 await page.waitForFunction(()=>window.bench)
 await page.evaluate(()=>{ /* Validate every batch, even if outside the first camera. */ window.bench.verify() })
 await page.keyboard.press('h');await page.waitForTimeout(1200)
 console.log('First render',Math.round(performance.now()-start))
 const routes={
  hedge:[4.52,333,-.59,-10,-.524,-.21],
  malone:[11.65,351.55,-8,.405,-1.025,-.31],
  keyser:[45,72,-10,0,1.52,.095],
  rec:[47,-288,-5,1,2.5,.14],
  breezeway:[71,155,-.5,-11,.049,.09],
  lawn:[-26,378,.36,10,3.189,.052]
 }
 const snaps={
  library:[113,67.85,-1.52,.11],libstep:[126.74,66.96,-1.52,.051],libdoor:[138,66.72,-1.52,.25],libeast:[189,64,1.62,.12],
  md:[78,212.51,-1.52,.205],mdclose:[89,212,-1.52,.24],hydrant:[88.23,209.45,-.58,-.42],
  bins:[1.18,125,-.68,-.19],pair:[60.45,-29,.08,-.12],krieger:[96,94,3.19,.285],ames:[34,94,3.19,.27],remsen:[60,10,-1.52,.217],
  se:[...q(5.05,-13.22),-2.36,.13],ne:[...q(5.32,-14.12),-.64,.115],gap:[...q(-4.5,-14),2.15,.39],archup:[...q(-4.9,-19.95),2.43,.34],
  fromarc:[...portal(-4.6,L-2.45),-2.29,-.34],profile:[...portal(-1,L-12),-2.88,-.09],
  southwalk:[...portal(2,2),.12,-.23],northwalk:[...portal(2,L-2),-2.94,-.22],
  central:[...g(0,18),1.52,.16],flank:[...g(-10,5),1.04,-.07],sideflight:[...g(28,17),1.52,-.16],
  bench:[...g(21,15.9),3.05,-.19],bench2:[32,43,1.84,-.08],bench3:[15,101.5,-1.74,-.11],
  key:[...k(0,16),.049,.06],rise:[...k(0,-12),Math.PI+.049,.14],descend:[...k(0,2),.049,-.48],
  eastSteps:[123,252,1.61,.025],bowl:[124.35,300,3.2,-.075],pathstair:[170,171.6,-.81,.06],quadStair:[78.12,303.5,3.19,.1],artside:[75,-33, .77,-.15],
  mudd:[...m(0,14),.049,.14],muddside:[...m(-13,8),-1.02,.12],muddclose:[...m(.85,5),.14,.05],art:[63.2,-36,-1.14,-.14],
  green:[-89,44,2.26,.2],greenWalk:[-106,41,-2.17,.14],greenEast:[-67.88,46.63,1.91,.221],greenSouth:[-107,67,-.19,.156],woodland:[-212.95,82.18,-2.724,-.096],southspan:[-175.19,171.72,.025,-.045],road:[-158.53,164.81,-.25,-.033],link:[-141.97,-74.33,1.19,-.04],gate:[277.89,85.88,2.281,.081],breeze:[72.75,140.26,.302,.21],tower:[73.25,302.66,3.51,.22],south:[.36,130.39,.05188,.042],north:[-5.43,18.62,3.193,.091],quadentry:[70.55,160,.05,.11],flight:[70.23,137.44,.071,.28],arcade:[67,119.8,.059,.073],side:[73.44,143,.25,.18],shriver:[77.55,297,3.092,.193],gilman:[22.4,72.61,1.52,.419],levering:[-10,169,1.52,.218],latrobe:[3.2,191.4,3.13,-.57],curve:[5.62,247.3,.15,-.57],east:[43.51,304.4,3.25,-.6],maryland:[94,208,-1.43,.031],garland:[-29.5,291,-.5,-.25],glass:[5.68,309.2,-1.58,.55],fork:[-60.3,296.25,.43,-.62],bend:[-5.9,294.3,.143,-.62],quad:[45.9,353.6,.04,-.68],clark:[-32,305.8,.34,-.51],near:[6,331,-1.27,-.4],edge:[4.52,334,-.627,-.142],mid:[.65,336,-.642,-.142],far:[-5,341,-.642,-.091],dense:[11.65,351.55,-1.025,-.31]}
 const log={}
 for(const [key,path] of Object.entries(routes)){
  if(process.env.ONLY&&!process.env.ONLY.includes(key))continue
  const {bins,...summary}=await page.evaluate(([path,count,stress])=>bench.use(path,count,stress),[path,n,!!process.env.FINDS])
  log[key]={...summary,bins}
  console.log(key,JSON.stringify(summary))
 }
 for(const [key,p] of Object.entries(snaps)){
  if(process.env.SHOTS&&!process.env.SHOTS.split(",").includes(key))continue
  await page.evaluate(coord=>bench.look(...coord),p)
  await page.screenshot({path:'/tmp/'+tag+'-'+key+'.jpg',quality:96})
 }
 if(process.env.ADAPT){
  const {normal,slow,recovered}=await page.evaluate(()=>({
   normal:bench.adapt(60,0),slow:bench.adapt(20,100),recovered:bench.adapt(60,3500)
  }))
  console.log('Adaptive buffers',normal,slow,recovered)
  assert.equal(slow[0],.64)
  assert.ok(slow[1]<normal[1])
  assert.deepEqual(slow.slice(2),[0,0])
  assert.deepEqual(recovered,normal)
 }
 writeFileSync('/tmp/'+tag+'.json',JSON.stringify(log,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
