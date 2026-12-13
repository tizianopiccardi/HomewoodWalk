import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1344,height:858}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,320))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1200))}})
 const url=new URL(process.env.URL||'http://127.0.0.1:5187/')
 const shot=async n=>{await page.waitForTimeout(600);await page.screenshot({path:'/tmp/site-'+n+'.jpg',quality:95});console.log('shot',n)}
 url.search='?walk='+(process.env.SPOT||'bench')+'&light='+(process.env.LIGHT||'daylight')
 await page.goto(url.href)
 await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:45000})
 await page.keyboard.press('h')
 await page.waitForTimeout(1800)
 await shot(process.env.SPOT||'bench')
 for(const i of (process.env.PLACES||'0,1,5,6,7').split(',').filter(Boolean)){
  await page.keyboard.press('m')
  await page.locator('#places button').nth(+i).click()
  await shot('area'+i)
 }
 assert.equal(errors.length,0)
} finally{await browser.close()}
