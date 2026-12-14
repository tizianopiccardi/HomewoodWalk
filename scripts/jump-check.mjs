// Expose the camera inside this test tab only. Exercise real input events.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1140,height:730},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/src/main.js*',async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:(await response.text())+`
    window.probe={
     status:()=>[camera.position.y-floor-1.67,x,z,jump.active,inside,camera.position.y],
     stairs:()=>{const f=data.steps.spans.find(f=>f.id==='w237172881')
      const [x,z]=f.point(.62,f.length-.17),[a,b]=f.point(.62,0);walk(x,z,Math.atan2(x-a,z-b),0)},
     portal:()=>walk(.02,123.85,.05188,0)
    }`})
  })
  await page.goto(process.env.URL||'http://127.0.0.1:5187/')
  await page.click('#enter')
  await page.waitForFunction(()=>window.probe)
  const status=()=>page.evaluate(()=>probe.status())
  const high=async()=>{
   try{await page.waitForFunction(()=>probe.status()[0]>.38,null,{timeout:3000})}
   catch(error){
    console.error('Jump state',await status(),await page.evaluate(()=>[document.activeElement.id,document.hidden,document.querySelector('#onlineCount').innerText]),errors)
    throw error
   }
  }
  const land=()=>page.waitForFunction(()=>!probe.status()[3],null,{timeout:3000})
  const k=page.keyboard
  if(mobile){
   const m=await page.locator('#mini').boundingBox(),j=await page.locator('#jump').boundingBox(),s=await page.locator('#pad').boundingBox()
   assert.ok(s.x+s.width<j.x&&j.x+j.width<m.x)
   await page.screenshot({path:'/tmp/mobile-jump.jpg'})
   await page.tap('#jump');await high();await land()
  }else{
   await k.down('Space');await high();await land()
   await page.waitForTimeout(240)
   assert.equal((await status())[3],false)
   await k.up('Space')
   await page.evaluate(()=>probe.stairs())
   const [,x,,,,y]=await status()
   await k.down('Shift');await k.down('ArrowUp');await k.press('Space')
   await page.waitForFunction(y=>probe.status()[3]&&probe.status()[5]>y+.34,y,{timeout:3000});await land();await k.up('ArrowUp');await k.up('Shift')
   assert.ok((await status())[1]<x-1)
   await page.evaluate(()=>probe.portal())
   await k.down('Shift');await k.down('ArrowUp')
   await page.waitForFunction(()=>probe.status()[4])
   await k.press('Space');await high();await land()
   await k.up('ArrowUp');await k.up('Shift')
   assert.ok((await status())[4])
   await k.press('m');await page.fill('#search','Mudd')
   await k.press('Space');assert.equal((await status())[3],false)
   await k.press('Enter');assert.equal((await status())[3],false)
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log(mobile?'Touch jump passed':'Jump, hold, running stairs, tunnel, search passed')
 }
}finally{await browser.close()}
