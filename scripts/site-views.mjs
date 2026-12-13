import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:820,height:510}})
 page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,450))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,510))}})
 // Only modify the Vite module in this isolated test page.
 await page.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  const module=(await response.text()).replaceAll('+1.67','+1.67+(window.lift||0)')
  await route.fulfill({response,body:module+'\nwindow.testWalk=(...p)=>{window.lift=p[4];camera.fov=p[5]||69;camera.updateProjectionMatrix();walk(...p)}'})
 })
 await page.goto('http://127.0.0.1:5187/?light=daylight')
 await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:45000})
 await page.keyboard.press('h')
 await page.waitForTimeout(850)
 const shots={
  gilQuad:[79.13,69.8,1.62,.209,0,30],gilClock:[31.2,72.15,1.62,.611,0,27],
  gilCrown:[15.2,72.94,1.62,.018,34,30],gilVane:[9.22,73.23,1.62,.052,37,15],
  gilAngle:[13.88,54.06,2.317,.068,30,36],gilFront:[41.15,71.66,1.62,.32],
  gilDoor:[22.2,72.59,1.62,.292,0,45],gilRear:[-35.8,76.37,-1.66,.08,30,49],
  north:[7,-444,.87,-.78,22],south:[49,-408,.87+Math.PI,-.78,22],
  entire:[28,-426,.87,-1.568,95],agora:[-145,449,.72,.195],agora2:[-143,405,1.31,.22],
  dock:[-9.5,9.7,3.41,.1],brody:[132.6,110.65,2.96,-.31],lane:[136,143,.31,.23],
  bump:[13,182,-1.62,-.03],latrobe:[22,179,3.35,-.05],fork:[3.8,277,3.26,-.26],
  rec:[42.7,-287.13,2.5,.15],recLeft:[52,-270.3,1.88,.18],recRight:[43.4,-296.95,1.83,.07],recDoor:[31.16,-285,2.45,.09],
  cafe:[130.54,-166.28,.15,.08],patio:[136,-177,.016,.057],cafeSide:[122.99,-179,.047,.26],upper:[122.36,-193,3.14,-.29],
  muddStair:[-10.76,-125,3.28,.17],chem:[-7.3,-100.6,.157,-.27],mac:[.52,-71.4,.65,-.025],mac2:[-3.7,-82.5,3.25,-.07],
  mus:[213.01,15.77,.647,.10],musN:[179.2,-28.92,3.789,.1],
  stepSide:[-8.22,-113.4,1,-.03],quadSide:[1,-117,3.23,.15],musClose:[182.91,-24.05,3.789,.11],recWide:[46.6,-284.5,2.47,.15],
  cafeReturn:[129.02,-176.1,.676,.035],cafeLanding:[123.22,-183.44,-.82,-.27],
  babbDrive:[192,-237.22,1.526,-.12],babbDrop:[164,-244.42,2.7,-.39],
  babbTop:[197,-244.34,1.55,-.09],babbLow:[151.9,-235.74,-1.52,.028],
  hackerman:[3.93,326,3.05,-.32]
 }
 for(const [key,p] of Object.entries(shots)){
  if(process.env.SHOTS&&!process.env.SHOTS.split(',').includes(key))continue
  await page.evaluate(p=>window.testWalk(...p),p)
  await page.waitForTimeout(400)
  await page.waitForTimeout(360)
  await page.screenshot({path:'/tmp/hw-view-'+key+'.jpg',quality:90})
  console.log(key)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
