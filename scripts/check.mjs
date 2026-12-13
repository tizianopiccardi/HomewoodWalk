import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
 await page.goto(process.env.URL||'http://127.0.0.1:5187/')
 assert.equal(await page.locator('#join p,#join input[type=checkbox]').count(),0);await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:45000})
 const shot=async n=>{await page.waitForTimeout(650);await page.screenshot({path:'/tmp/'+n+'.jpg',quality:95})}
 await shot('home')
 const stats=await page.evaluate(()=>{
  const resources=performance.getEntriesByType('resource')
  return {initialMB:resources.reduce((s,r)=>s+r.encodedBodySize,0)/1e6,
   audio:resources.filter(r=>r.name.endsWith('/birdsong.mp3')).length,
   skies:resources.filter(r=>r.name.includes('puresky')).length,
   photos:resources.filter(r=>r.name.includes('/views/')).length}
 })
 console.log('First visit',stats)
 assert.equal(stats.skies,1)
 assert.equal(stats.photos,0)
 assert.equal(stats.audio,1)
 assert.equal(await page.locator('#toggle').count(),0)
 assert.equal(await page.innerText('#title'),'Keyser Quad')
 await page.mouse.move(595,420);await page.mouse.down();await page.mouse.move(726,422);await page.mouse.up()
 assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false)
 await shot('walk')
 await page.mouse.click(606,400)
 await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#view'))
 await page.mouse.move(765,416)
 await page.keyboard.press('m')
 await page.waitForSelector('dialog[open]')
 await page.waitForFunction(()=>!document.pointerLockElement)
 await page.locator('#sensitivity').focus()
 await page.keyboard.press('ArrowRight')
 assert.equal(await page.innerText('#speed'),'105%')
 assert.equal(await page.evaluate(()=>localStorage.getItem('homewood.look')),'105')
 await shot('map')
 await page.locator('#places button').first().click()
 await page.keyboard.press('h')
 await page.waitForSelector('#mapBtn',{state:'hidden'})
 await shot('quad')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#mapBtn')
 await page.keyboard.down('w');await page.waitForTimeout(600);await page.keyboard.up('w')
 assert.deepEqual(errors,[])
 console.log('Walk, drag, pointer capture, sensitivity, map and UI passed')
}finally{await browser.close()}
