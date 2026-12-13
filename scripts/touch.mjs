import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
const errors=[]
p.on('pageerror',err=>errors.push(err))
await p.goto(process.env.URL||'http://127.0.0.1:5187/')
await p.click('#enter')
await p.waitForSelector('[data-ready]',{state:'attached'})
await p.waitForSelector('#pad')
const b=await p.locator('#pad').boundingBox()
const client=await p.context().newCDPSession(p)
const before=await p.screenshot()
await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+54,y:b.y+6}]})
await p.waitForTimeout(1000)
await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
await p.waitForTimeout(300)
const after=await p.screenshot({path:'/tmp/phone.png'})
assert.ok(!after.equals(before))
await p.tap('#mapBtn');await p.locator('#places button').nth(6).tap()
assert.equal(await p.locator('h1').innerText(),'Shriver Hall')
assert.deepEqual(errors,[]);console.log('Touch walkthrough passed')
}finally{await browser.close()}
