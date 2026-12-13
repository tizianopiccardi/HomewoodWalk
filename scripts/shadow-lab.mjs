// Vite-only diagnostic. Inject the lab into the test tab so the published
// app has no debugging interface or extra shader variants.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1080,height:856},reducedMotion:'reduce'})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,550))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1150))}})
 await page.route('**/src/main.js*',async route=>{
  const response=await route.fetch()
  const body=(await response.text())+`
window.lab={T,renderer,camera,scene,lighting,composer,scattering,post,ao:scattering.ao,meter,walk,surface,
  paint:()=>{meter.cut=true;dirtyShadows=true;render();render()},
  goto:(u,v,a,b)=>{dirtyShadows=true;walk(u,v,a,b);render()},
  sky: async index=>{selector.value=index;await changeLight();render();render()}}
`
  await route.fulfill({response,body})
 })
 const shots=process.env.PREFIX||'test'
 const shot=async name=>{
  const frame=await page.screenshot({path:'/tmp/'+shots+'-'+name+'.png'})
  console.log('shot',name);return frame.toString('base64')
 }
 await page.goto('http://127.0.0.1:5187/?walk=malone-hall&light=morning')
 await page.click('#enter')
 await page.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:45000})
 await page.keyboard.press('h')
 await page.waitForTimeout(1150)
 const loc=(process.env.LOC||'11.65,351.55,-1.05,.053').split(',').map(Number)
 await page.evaluate(spot=>lab.goto(...spot),loc)
 await shot('base')
 await page.evaluate(()=>{lab.ao.configuration.intensity=0;lab.paint()})
 await shot('noao')
 await page.evaluate(()=>{lab.scene.traverse(m=>{if(m.receiveShadow){m.userData.rec=true;m.receiveShadow=false}});lab.paint()})
 await shot('noshadow')
 await page.evaluate(()=>{
  const {T,lighting,scene}=lab
  const m=new T.MeshLambertMaterial({color:0xcccccc,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('void main() {','float debugShadow=0.; void main() {')
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('directLight.color*=mix(mix(local','debugShadow=mix(mix(local'))
    .replace('#include <opaque_fragment>','outgoingLight=vec3(debugShadow);\n#include <opaque_fragment>')
  }
  scene.traverse(o=>{
   if(o.userData.rec)o.receiveShadow=true
   if(o.isMesh&&o.userData.ranges){o.userData.old=o.material;o.material=m}
  })
  lab.post.uniforms.effects.value=false
  lab.paint()
 })
 const shadow=await shot('shadow')
 if(!process.env.LOC){
  // Sample the same unobstructed brick area from the reported view.
  // Read the directional factor only, independent of the brick texture,
  // AO, film and exposure. Check that deep shade also survives.
  const check=await page.evaluate(async raw=>{
   const im=new Image()
   im.src='data:image/png;base64,'+raw
   await im.decode()
   const canvas=document.createElement('canvas')
   canvas.width=im.width;canvas.height=im.height
   const ctx=canvas.getContext('2d')
   ctx.drawImage(im,0,0)
   const range=(...area)=>{
    const pixels=ctx.getImageData(...area).data.filter((_,i)=>!(i%4))
    return [Math.min(...pixels),Math.max(...pixels)]
   }
   // The corrected eave now casts the penumbra across the upper
   // part of the original rectangle. Keep both the edge and the umbra.
   return {lit:range(342,312,49,90),edge:range(214,535,84,30),shade:range(214,556,84,30)}
  },shadow)
  console.log('Shadow factor, 8 bit',check)
  assert.ok(check.edge[0]<=5&&check.edge[1]>5&&check.edge[1]<245,'Check the transition below the sill')
  assert.ok(check.lit[0]>=250&&check.shade[1]<=5,'Check receiver bias and the lower wall occluder')
 }
 await page.evaluate(()=>{
  lab.scene.traverse(o=>{if(o.isMesh&&!o.userData.ranges)o.castShadow=false})
  lab.paint()
 })
 await shot('solid')
 await page.evaluate(()=>{
  lab.scene.traverse(o=>{if(o.isMesh&&o.userData.old?.name!=='brick')o.castShadow=false})
  lab.paint()
 })
 await shot('brick')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
