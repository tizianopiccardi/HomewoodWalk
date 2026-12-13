// Vite-only, inject an inspection camera into the test tab. This code
// and all image comparisons stay out of the shipped tour.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,650))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,450))}})
 await page.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('updateBeds,cover}=buildWorld','updateBeds,cover,groundFeatures}=buildWorld')+`
 const {default:greenhouseSections}=await import("/src/greenhouse-parts.json")
 window.survey={
  verify(){
   const built=new Set()
   scene.traverse(m=>{
    for(const {id} of m.userData.ranges||[])built.add(id)
    if(m.userData.feature)built.add(m.userData.feature.id)
    for(const idx of new Set(m.userData.groundFeatures||[]))built.add(groundFeatures.features[idx].id)
    if(m.geometry?.attributes.position?.array.some(n=>!isFinite(n)))throw Error('Invalid vertex '+m.name)
   })
   const expected=[...data.steps.spans.map(f=>f.id),...greenhouseSections.map(a=>a[0]),data.garageRamp[2],"w51724389",...data.land.filter(r=>["court","pitch","diamond"].includes(r[2])).map(r=>r[3]),...data.canopies.map(r=>r[1]).filter(id=>id!=="w966518375"),"gilman-tunnel","garden-walls","breezeway","east-gate",...bridges.spans.map(s=>s.id)]
   for(const id of expected)if(!built.has(id))throw Error("Missing "+id)
   const missing=data.buildings.filter(b=>!built.has(b[7]))
   if(missing.length)throw Error('Missing '+missing.map(b=>b[7]))
   return [data.buildings.length,places.length]
  },
  render(index){
   const [points,,height,,,,,id]=data.buildings[index]
   const a=points.map(p=>p[0]),b=points.map(p=>p[1])
   const w=Math.max(...a)-Math.min(...a),h=Math.max(...b)-Math.min(...b)
   x=Math.min(...a)+w/2;z=Math.min(...b)+h/2
   floor=surface(x,z)
   const d=Math.max(16,w*.76,h*.95)
   yaw=0;pitch=-1.14;refresh()
   camera.position.set(x,floor+height+d*Math.sin(-pitch),z+d*Math.cos(pitch))
   dirtyShadows=meter.cut=true;render()
   return [id,this.picture()]
  },
  picture(){
   const gl=renderer.getContext()
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
   const img=canvas.toDataURL('image/jpeg',.9)
   if(img.length<3500)throw Error('Empty image')
   return img.split(',')[1]
  },
  pos:()=>[x,z,floor],
  go(coords){
   dirtyShadows=true
   walk(...(typeof coords==='number'?places[coords].slice(1):coords))
   return this.picture()
  },
  sky:async i=>{selector.value=i;await changeLight();if(selector.hasAttribute('aria-busy'))throw Error('Sky unavailable')}
 }
 `})
 })
 await page.goto('http://127.0.0.1:5187/?walk=hackerman-hall&light=daylight')
 await page.click('#enter')
 await page.waitForFunction(()=>window.survey&&document.body.hasAttribute('data-ready'))
 await page.keyboard.press('h')
 await page.waitForTimeout(800)
 const [buildings,places]=await page.evaluate(()=>survey.verify())
 assert.equal(buildings,74)
 const save=(path,im)=>writeFileSync(path+'.jpg',Buffer.from(im,'base64'))
 const go=(coords)=>page.evaluate(c=>survey.go(c),coords)
 const path='references/exterior/model'
 mkdirSync(path,{recursive:true})
 if(!process.env.FAST){
  for(let i=0;i<buildings;i++){
   const [id,image]=await page.evaluate(index=>survey.render(index),i)
   save(path+'/'+id,image)
  }
  console.log('Inspected',buildings,'building models')
 }
 await page.setViewportSize({width:1080,height:720})
 await page.waitForTimeout(260)
 const sites={
  northSteps:[63.38,12.75,3.19,.14],science:[58.54,-86.82,.049,.14],figure:[63.2,-36,-1.14,-.14],gilmanStairs:[15.2,72.9,1.52,.22],eastSteps:[123,252,1.61,.025],pathSteps:[170,171.6,-.81,.06],
  greenhouse:[-106,41,-2.17,.14],
  woodland:[-212.95,82.18,-2.724,-.096],southspan:[-175.19,171.72,.025,-.045],road:[-158.53,164.81,-.25,-.033],link:[-141.97,-74.33,1.19,-.04],
  breezeway:[70.23,137.44,.071,.28],gilmanTunnel:[.36,130.39,.05188,.042],tunnelNorth:[-5.43,18.62,3.193,.091],
  gate:[277.89,85.88,2.281,.081],amrone:[192,-113,-1.6,.12],latrobe:[3.2,191.4,3.13,-.57],garlandCurve:[5.62,247.3,.15,-.57],
  hackerman:[-8.88,314.96,-1.347,.17],approach:[4.6,332,-.046,.045],steps:[-4.09,314.38,-1.22,.047],
  bridge:[13.6,310,-1.518,.064],east:[39.3,308.77,1.624,.156],
  clark:[-52.53,310.2,1.4,.153],garland:[-32,293,.15,.167],levering:[-10,169,1.52,.218],
  connector:[29,351.61,.053,-.021],wall:[11.65,351.55,-1.05,.053],hodson:[-63,242,1.14,.148],field:[48,-428,2.2,.071],ames:[64.61,96.55,3.31,.096],keyser:[.72,99,3.11,.083]
 }
 for(const i of (process.env.FAST?[2]:[1,0,2,3])){
  await page.evaluate(i=>survey.sky(i),i)
  for(const [key,p] of Object.entries(sites))save('/tmp/match-'+key+i,await go(p))
  if(!process.env.FAST)for(let j=0;j<places;j++)save('/tmp/map-'+j+'-'+i,await go(j))
  console.log('Checked lighting',i)
 }
 await go(13)
 await page.keyboard.down('Shift');await page.keyboard.down('w')
 await page.waitForFunction(()=>survey.pos()[0]>35,null,{timeout:40000})
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 console.log('Crossed Hackerman through both portals',await page.evaluate(()=>survey.pos()))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
