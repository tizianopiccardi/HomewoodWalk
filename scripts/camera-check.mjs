import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
 const url=new URL(process.env.URL||'http://127.0.0.1:5187/')
 url.search='?walk&light=golden'
 await page.goto(url.href)
 await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:40000})
 const shot=async name=>{
  await page.waitForTimeout(1150)
  return page.screenshot({path:'/tmp/'+name+'.jpg',quality:96})
 }
 const drag=async(dx,dy)=>{
  await page.mouse.move(710,430);await page.mouse.down();await page.mouse.move(710+dx,430+dy);await page.mouse.up()
 }
 assert.equal(await page.inputValue('#lighting'),'2')
 const on=await shot('on')
 await page.keyboard.press('f')
 assert.equal(await page.isChecked('#effects'),false)
 assert.ok(!on.equals(await shot('off')))
 await page.keyboard.press('f')
 assert.equal(await page.isChecked('#effects'),true)
 await page.selectOption('#lighting','1')
 await page.waitForSelector('#lighting:not([aria-busy])')
 await drag(0,-261)
 await shot('grass')
 await page.click('#mapBtn')
 const box=await page.locator('#map').boundingBox()
 await page.mouse.click(box.x+box.width*(42+474)/840,box.y+box.height*(57+810)/1500)
 await drag(-490,52)
 await shot('bark1');await shot('bark2')
 await page.setViewportSize({width:1513,height:921})
 await page.keyboard.press('m')
 await page.locator('#places button').first().click()
 await page.waitForTimeout(2200)
 const result=await page.evaluate(async()=>{
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  const ticks=[]
  for(let i=0;i<181;i++)ticks.push(await new Promise(requestAnimationFrame))
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
  const ms=ticks.slice(1).map((t,i)=>t-ticks[i]).sort((a,b)=>a-b)
  return {fps:180000/(ticks[180]-ticks[0]),p95ms:ms[170],slowFrames:ms.filter(m=>m>35).length}
 })
 console.log('1513x921 walking with camera effects',result)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
