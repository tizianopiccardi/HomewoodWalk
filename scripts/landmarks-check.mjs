// Walk the real movement and collision handlers in a dev-only browser tab.
// No camera control or survey API in the production bundle.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1140,height:730}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 await page.route('**/src/main.js*',async r=>{
  const response=await r.fetch()
  await r.fulfill({response,body:(await response.text())+`
  window.guide={
   treads:()=>{
    let maximum=0,steps=0
    for(const f of data.steps.spans)for(const reverse of [true,false]){
     const n=Math.ceil(f.length/.06)
     for(let i=0;i<=n;i++){
      const t=(reverse?1-i/n:i/n)*(f.length-.02)+.01
      const [u,v]=f.point(f.rails.includes(0)?(reverse?.62:-.62):0,t)
      if(!i){x=u;z=v;inside=false;floor=ground()}
      move(u,z);move(x,v)
      if(Math.hypot(x-u,z-v)>.02)throw Error('Blocked on '+f.id+' '+[i,x,z])
      const target=ground()
      if(Math.abs(floor-target)>.24||Math.abs(target-f.level(f.tread(t)))>.001)
       throw Error('Tread mismatch '+f.id+' '+[i,x,z,floor,target])
      maximum=Math.max(maximum,Math.abs(floor-target))
      floor=target
     }
     steps+=f.n
    }
    return {flights:data.steps.spans.length,steps,maximum}
   },
   spans:()=>bridges.spans.map(({id,sections,garage})=>[id,sections.slice(garage?2:0).map(s=>[s.x,s.z])]),
   pos:()=>[x,z,floor,inside,stride.running],
   warp:walk,
   at:(a,b)=>{yaw=a;pitch=b;dirty=true},
   traverse:async points=>{
    let maxStep=0,frames=0
    for(let i=1;i<points.length;i++){
     const [u,v]=points[i],dx=u-x,dz=v-z,n=Math.ceil(Math.hypot(dx,dz)/.095)
     const a=x,b=z
     for(let j=1;j<=n;j++){
      const px=a+dx*j/n,pz=b+dz*j/n
      move(px,z);move(x,pz)
      if(Math.abs(x-px)+Math.abs(z-pz)>.03)throw Error('Walk blocked '+[i,x,z,px,pz])
      const target=ground()
      maxStep=Math.max(maxStep,Math.abs(floor-target))
      if(Math.abs(floor-target)>.29)throw Error('Height jump '+[x,z,floor,target])
      floor=target
      if(j===n||j%6===0){
       yaw=Math.atan2(-dx,-dz);pitch=.024
       refresh();camera.position.set(x,floor+1.67,z);render()
       frames++
       await new Promise(requestAnimationFrame)
      }
     }
    }
    return {frames,maxStep,end:[x,z,floor]}
   }
  }`})
 })
 await page.goto((process.env.URL||'http://127.0.0.1:5187/')+'?walk=gilman-tunnel&light=morning')
 await page.click('#enter')
 await page.waitForFunction(()=>window.guide)
 await page.keyboard.press('h')
 await page.waitForTimeout(1650)
 const pos=()=>page.evaluate(()=>guide.pos())
 const shot=async tag=>{await page.waitForTimeout(170);await page.screenshot({path:'/tmp/'+tag+'.jpg',quality:94})}
 const warp=(...p)=>page.evaluate(p=>guide.warp(...p),p)
 if(process.env.STEPS_ONLY){console.log(await page.evaluate(()=>guide.treads()));await browser.close();process.exit(0)}
 const k=page.keyboard
 await k.press('ArrowUp');await k.down('ArrowUp')
 assert.ok((await pos())[4],'double tap')
 await page.waitForFunction(()=>guide.pos()[3],null,{timeout:12000})
 await k.up('ArrowUp')
 assert.ok(!(await pos())[4])
 console.log('Entered south portal',await pos())
 await k.down('Shift');await k.down('ArrowUp')
 assert.ok((await pos())[4],'Shift + Up')
 await page.waitForFunction(()=>guide.pos()[1]<84,null,{timeout:20000})
 await k.up('ArrowUp')
 await shot('in-tunnel')
 await k.down('ArrowUp')
 await page.waitForFunction(()=>guide.pos()[1]<20,null,{timeout:25000})
 await k.up('ArrowUp')
 assert.ok(!(await pos())[3])
 console.log('North exit',await pos())
 await page.evaluate(()=>guide.at(Math.PI+.051884,0))
 await k.down('ArrowUp')
 await page.waitForFunction(()=>guide.pos()[1]>128,null,{timeout:36000})
 await k.up('ArrowUp');await k.up('Shift')
 assert.ok(!(await pos())[3])
 console.log('Returned',await pos())
 for(const side of [-1,1]){
  const points=await page.evaluate(async s=>{
   const {quadPoint}=await import('/src/breezeway.js')
   const p=[[0,29],[0,24],[s*3,21],[s*4.38,17],[s*4.25,13],[s*2.2,9],[s*1.6,6.5],[s*2,5.28]]
   for(let i=0;i<=25;i++){const a=1.079*(1-i/25);p.push([s*5.36*Math.cos(a),5.36*Math.sin(a)])}
   p.push([s*5.36,-5.55],[s*5.36,-11.1],[s*5.36,-18])
   return p.map(x=>quadPoint(...x))
  },side)
  await warp(...points[0],.049,0)
  console.log('Ascended',side,await page.evaluate(p=>guide.traverse(p),points))
  console.log('Descended',side,await page.evaluate(p=>guide.traverse(p),points.reverse()))
 }
 const approaches=await page.evaluate(async()=>{
  const {keyPoint:k,gilmanPoint:g,muddPoint:m}=await import('/src/terraces.js')
  return [[[0,15],[0,0],[0,-10]].map(a=>k(...a)),
   ...[0,-27.7,28.05].map(u=>[16,8.4,u===0?-3.7:5].map(v=>g(u,v))),
   [13,-2.2].map(v=>m(0,v))]
 })
 for(const [i,route] of approaches.entries()){
  await warp(...route[0],0,0)
  console.log('Approach',i,await page.evaluate(p=>guide.traverse(p),route))
  console.log('Return',i,await page.evaluate(p=>guide.traverse(p),route.reverse()))
 }
 for(const [id,points] of await page.evaluate(()=>guide.spans())){
  if(id==='w193901076')points.reverse()
  await warp(...points[0],0,0)
  console.log('Bridge',id,await page.evaluate(p=>guide.traverse(p),points))
 }
 console.log('Measured flights in both directions',await page.evaluate(()=>guide.treads()))
 assert.deepEqual(errors,[])
 console.log('LANDMARKS-PASS')
}finally{await browser.close()}
