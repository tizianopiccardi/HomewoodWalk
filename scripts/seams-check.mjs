// Vite-only inspection of the actual, batched campus geometry.
// npm run dev -- --port 5187
// node scripts/seams-check.mjs /tmp/homewood scan,deep,tour,all
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {places} from '../src/walk.js'
const prefix=process.argv[2]||'/tmp/homewood'
const flags=(process.argv[3]||'scan').split(',')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1040,height:608},reducedMotion:'reduce'})
 page.on('pageerror',e=>{console.error(e.message.slice(0,300));process.exitCode=1})
 await page.route('**/src/garage.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:(await response.text()).replace('function combineCuts(cuts){','function combineCuts(cuts){window.openings=cuts;')})
 })
 await page.route('**/src/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:await response.text()+`
   window.probe={T,scene,renderer,camera,canvas,walk,surface,data,free,render,
    shoot(coords,fov){
     camera.fov=fov;camera.updateProjectionMatrix();dirtyShadows=true
     walk(...coords)
     return [x,z,floor,canvas.toDataURL('image/jpeg',.94).split(',')[1]]
    }}
  `})
 })
 await page.goto((process.env.URL||'http://127.0.0.1:5187/')+'?light=morning')
 await page.click('#enter')
 await page.waitForFunction(()=>window.probe&&document.body.dataset.ready)
 await page.waitForTimeout(900)
 const views={
  jenkins:[26.4,-34,3.19,.14,62],
  krieger:[-1,-19.7,3.36,-.5,60],overlook:[0,3.19,Math.PI+.049,-.29,57],
  front:[0,34,.049,.071,53],court:[.3,24,.049,.11,57],side:[-3.35,9,2.91,-.21,62],
  ramp:[1.6,177.6,-2.28,.115,57],walk:[8.1,182.6,-1.52,.018,62],
  landing:[27.3,181.8,1.62,-.13,56],toe:[32,181.4,1.62,-.06,56],
  gate:[-5.1,28.3,-.65,-.13,60],corner:[9.3,181.9,-2.15,-.1,66],
  wing:[10,25.4,.52,-.07,65],trellis:[-34.1,29.8,.049,.05,59],
  olin:[-170.85,185.37,.99,.018,62],west:[-175.53,194.48,1.02,.045,62],
  levering:[-1.12,179.88,-.33,-.065,66],ames:[37.14,151.9,-.53,.07,67],
  south:[57.23,251.33,-1.16,-.076,65],north:[57,44,.18,-.1,64]
 }
 for(const [name,view] of Object.entries(views)){
  if(!flags.includes(name)&&!flags.includes('all'))continue
  const [x,z,y,encoded]=await page.evaluate(async({view,local})=>{
   const [a,b,yaw,pitch,fov]=view
   const p=local?(await import('/src/breezeway.js')).quadPoint(a,b):[a,b]
   return window.probe.shoot([...p,yaw,pitch],fov)
  },{view,local:['krieger','overlook','front','court','side','gate','wing','trellis'].includes(name)})
  console.log(name,x,z,y)
  writeFileSync(prefix+'-'+name+'.jpg',Buffer.from(encoded,'base64'))
 }
 if(flags.includes('tour')){
  for(let i=0;i<places.length;i+=12){
   const jpg=await page.evaluate(rows=>{
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    c.width=1200;c.height=Math.ceil(rows.length/3)*250
    for(const [j,[label,...p]] of rows.entries()){
     const x=j%3*400,y=Math.floor(j/3)*250
     const {camera,canvas,walk}=window.probe
     camera.fov=60;camera.updateProjectionMatrix()
     walk(...p)
     ctx.drawImage(canvas,x,y,400,234)
     ctx.font='13px sans-serif';ctx.fillStyle='white';ctx.fillText(label,x+6,y+247)
    }
    return c.toDataURL('image/jpeg',.9).split(',')[1]
   },places.slice(i,i+12))
   writeFileSync(prefix+'-'+i+'.jpg',Buffer.from(jpg,'base64'))
  }
 }
 if(flags.includes('scan')){
  const report=await page.evaluate(deep=>{
   const {T,renderer,scene,surface,data}=window.probe
   // Count daylight through the ground, omitting roofs, vegetation,
   // the distant backdrop and draped decals which can hide cracks.
   const mask=new T.Scene(),white=new T.MeshBasicMaterial({side:T.DoubleSide})
   const top=new T.MeshBasicMaterial()
   mask.background=new T.Color(0)
   scene.updateMatrixWorld(true)
   const buildings=new Set(data.buildings.map(b=>b[7]))
   scene.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh)return
    const {ranges,hardscape,feature,tunnelSurface}=m.userData
    let g=m.geometry
    const ground=g.attributes.surfaceType&&g.index
    if(ranges){
     const ids=[]
     let start=0
     for(const {id,end} of ranges){
      if(!buildings.has(id)||id==='w51724699'||id==='w180508459')for(let i=start;i<end*3;i++)ids.push(i)
      start=end*3
     }
     if(!ids.length)return
     g=new T.BufferGeometry().setIndex(ids).setAttribute('position',g.attributes.position)
    }else if(!ground&&!hardscape&&!tunnelSurface&&feature?.kind!=='garage'&&m.parent?.position.x!==-.77)return
    const copy=new T.Mesh(g,ground||hardscape?top:white)
    copy.matrix.copy(m.matrixWorld);copy.matrixAutoUpdate=false;mask.add(copy)
   })
   const n=512,rt=new T.WebGLRenderTarget(n,n),px=new Uint8Array(n*n*4)
   const prev=renderer.getRenderTarget()
   renderer.setRenderTarget(rt)
   const gaps=[]
   let views=0
   function scan([l,t,r,b],sx,sz,id){
    views++
    const w=r-l,h=b-t,x=(l+r)/2,z=(t+b)/2,y=surface(x,z)
    const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,140)
    cam.position.set(x,65,z);cam.rotation.x=-Math.PI/2
    const e=cam.projectionMatrix.elements
    e[8]=2*sx/w;e[9]=-2*sz/h;e[12]=e[8]*(65-y);e[13]=e[9]*(65-y)
    renderer.render(mask,cam)
    renderer.readRenderTargetPixels(rt,0,0,n,n,px)
    let total=0,maxRun=0,where,adjacent=false
    for(let i=0;i<n*n;i++)if(!px[i*4]){
     if(i>=n&&!px[(i-n)*4])adjacent=true
     total++
     let last=i
     while(last+1<n*n&&(last+1)%n&&!px[4*(last+1)])last++
     const run=last-i+1
     if(run>maxRun){
      where=[l+(i%n+.5)*w/n,b-(Math.floor(i/n)+.5)*h/n].map(v=>+v.toFixed(3));maxRun=run
     }
     total+=last-i;i=last
    }
    if(total)gaps.push({id,sx,sz,total,maxRun,where,adjacent:adjacent||maxRun>1})
   }
   const cuts=window.openings
   if(!cuts?.length)throw Error('No terrain cuts found')
   const angles=[[0,0],[.63,0],[-.63,0],[0,.63],[0,-.63]]
   if(deep)for(const a of [-1,1])for(const b of [-1,1])angles.push([a,b])
   for(const [i,cut] of cuts.entries()){
    const [l,t,r,b]=cut.bounds
    for(const [a,c] of angles){
     scan([l-1,t-1,r+1,b+1],a,c,i)
    }
   }
   const [west,north,east,south]=data.bounds
   for(let z=north+1;z<south-1;z+=90)for(let x=west+1;x<east-1;x+=90){
    scan([x,z,Math.min(east-1,x+90),Math.min(south-1,z+90)],0,0,'campus')
   }
   renderer.setRenderTarget(prev);rt.dispose()
   return {views,cuts:cuts.map(c=>c.bounds),gaps}
  },flags.includes('deep'))
  const failures=report.gaps.filter(v=>v.adjacent)
  console.log('Cutouts',report.cuts.length,'views',report.views,'views with isolated pixels',report.gaps.length-failures.length,'connected gaps',failures.length)
  if(report.gaps.length){console.error(JSON.stringify(report.gaps));process.exitCode=1}
  writeFileSync(prefix+'-scan.json',JSON.stringify(report,null,1))
 }
}finally{await browser.close()}
