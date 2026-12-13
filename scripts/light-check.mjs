import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:780}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(String(e));console.error(e)})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,900));errors.push(m.text())}})
 await p.goto(process.env.URL||'http://127.0.0.1:5187/')
 await p.click('#enter')
 await p.waitForSelector('[data-ready]',{state:'attached',timeout:35000})
 const place=async i=>{await p.click('#mapBtn');await p.locator('#places button').nth(i).click()}
 const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'/tmp/'+name+'.jpg',quality:95,timeout:30000})}
 const lighting=async i=>{await p.selectOption('#lighting',String(i));await p.waitForSelector('#lighting:not([aria-busy])')}
 await place(0)
 await shot('morning')
 for(let i=1;i<4;i++){await lighting(i);await shot(['','noon','evening','twilight'][i])}
 await lighting(0)
 await p.mouse.move(850,400);await p.mouse.down();await p.mouse.move(373,398);await p.mouse.up()
 await shot('farwindows')
 await p.mouse.move(550,380)
 const fps=await p.evaluate(async()=>{
  let t=performance.now()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  for(let i=0;i<48;i++)await new Promise(requestAnimationFrame)
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
  return 48000/(performance.now()-t)
 })
 console.log('Moving headless FPS',fps)
 await place(1);await shot('close')
 await lighting(3);await shot('lanterns')
 await place(7);await lighting(1);await shot('decker')
 await place(5);await shot('wyman')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
