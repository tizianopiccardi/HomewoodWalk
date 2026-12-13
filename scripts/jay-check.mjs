import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1272,height:810}})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e)})
 page.on('console',e=>{if(['warning','error'].includes(e.type()))console.log(e.text().slice(0,240));if(e.type()==='error')errors.push(e.text())})
 await page.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text())+`
  window.inspectJay={
   sites:()=>data.dancers?.map(s=>[s.title,s.x,s.z,s.y,s.clip.name,!!s.root]),
   pose:(n,t)=>{
    const s=data.dancers[n]
    const p=s.root?.getObjectByProperty('isSkinnedMesh',true)
    if(!p)return
    return [s.mixer.time,p.name,p.boundingSphere?.radius,s.root.visible]
   },
   view:i=>walk(...data.dancers[i].view),
   corner:async(u,v,a,pitch)=>{
    const {quadPoint:q}=await import('/src/breezeway.js')
    walk(...q(u,v),a,pitch)
    return {x,z,floor}
   }
  }`})
 })
 await page.goto('http://127.0.0.1:5187/?walk=jay&light=morning')
 await page.click('#enter')
 await page.waitForFunction(()=>window.inspectJay?.sites()?.length)
 await page.waitForTimeout(930)
 const sites=await page.evaluate(()=>inspectJay.sites());console.log(sites)
 await page.screenshot({path:'/tmp/gilman-jay.jpg',quality:96})
 await page.keyboard.press('h')
 for(let i=0;i<sites.length;i++){
  await page.evaluate(i=>inspectJay.view(i),i)
  await page.waitForTimeout(385)
  console.log(i,await page.evaluate(i=>inspectJay.pose(i),i))
  await page.screenshot({path:'/tmp/mascot-'+i+'.jpg',quality:95})
 }
 for(const [i,args] of [[-1.2,21.1,Math.PI+.03,-.36],[4.7,21,3.2,-.75],[-4.7,21,3.1,-.75],[.2,29,.049,-.22],[2.5,10,0,-.44],[3,15,-.47,-.28]].entries()){
  console.log('steps',i,await page.evaluate(a=>inspectJay.corner(...a),args))
  await page.waitForTimeout(290)
  await page.screenshot({path:'/tmp/stair-'+i+'.jpg',quality:95})
 }
 assert.equal(sites.length,7)
 assert.equal(new Set(sites.map(s=>s[4])).size,7)
 assert.equal(sites[0][0],'Keyser')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
