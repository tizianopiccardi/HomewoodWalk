import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:840,height:510}})
const errors=[]
p.on('pageerror',e=>errors.push(e))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(process.env.URL||'http://127.0.0.1:5187/')
await p.click('#enter')
await p.waitForSelector('[data-ready]',{state:'attached'})
for(let i=0;i<await p.locator("#places button").count();i++){
 await p.click('#mapBtn');await p.locator('#places button').nth(i).click()
 await p.waitForTimeout(300);await p.screenshot({path:'/tmp/area'+i+'.jpg'})
}
await p.setViewportSize({width:390,height:844})
await p.screenshot({path:'/tmp/mobile.jpg'})
await p.emulateMedia({reducedMotion:'reduce'})
const perf=await p.evaluate(async()=>{
 const start=performance.now()
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
 for(let i=0;i<30;i++)await new Promise(requestAnimationFrame)
 window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
 return 30000/(performance.now()-start)
})
console.log('Headless FPS',perf,errors)
assert.equal(errors.length,0)
}finally{await b.close()}
