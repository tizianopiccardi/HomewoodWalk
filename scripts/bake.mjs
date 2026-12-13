// Run against the Vite development server. Only the two texture files ship.
import {chromium} from 'playwright-core'
import {writeFileSync,mkdtempSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.route('**/bake.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
 await page.goto('http://127.0.0.1:5187/bake.html')
 const temp=mkdtempSync(tmpdir()+'/homewood-bake-')
 for(const name of ['contact','boxwood']){
  const raw=await page.evaluate(async key=>{
   const bake=await import('/scripts/bake-source.js')
   return (await bake[key]()).toDataURL().split(',')[1]
  },name)
  const file=temp+'/'+name+'.png',out='public/assets/'+name+'.webp'
  writeFileSync(file,Buffer.from(raw,'base64'))
  execFileSync('cwebp',['-quiet',...(name==='contact'?['-lossless','-z','6']:['-q','89']),file,'-o',out])
  console.log(out,statSync(out).size)
 }
}finally{await browser.close()}
