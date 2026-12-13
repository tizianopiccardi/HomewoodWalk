// Generate a private reference viewer. No files from this report go to dist.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {eaves} from '../src/roof-datums.js'
const samples=JSON.parse(readFileSync('references/exterior/roof-levels.json'))
const data=JSON.parse(readFileSync('public/data/campus.json'))
const inventory=JSON.parse(readFileSync('references/exterior/directory.json'))
const notes=existsSync('references/exterior/review.json')?JSON.parse(readFileSync('references/exterior/review.json')):{}
const frames=[-695,-245,205].flatMap(z=>[-474,-24].map(x=>({x,z,path:'maryland-'+x+'-'+z+'.jpg'})))
const polygons=(rings)=>rings.map(r=>'M'+r.map(([x,z])=>x+','+z).join(' ')+'Z').join(' ')
const card=([p,holes,h,name,kind,roof,,id],i)=>{
 const x=p.map(a=>a[0]),z=p.map(a=>a[1]),cx=(Math.min(...x)+Math.max(...x))/2,cz=(Math.min(...z)+Math.max(...z))/2
 const w=Math.max(25,Math.max(...x)-Math.min(...x)+18,Math.max(...z)-Math.min(...z)+18)
 const a=cx-w/2,b=cz-w/2
 const aliases=inventory.filter(row=>row[4].includes(id)).map(row=>row[1]).join(' · ')
 const info=notes[id]
 if(!info?.note||!existsSync('references/exterior/model/'+id+'.jpg'))throw Error('Incomplete record '+id)
 for(const path of info.refs)if(!path.startsWith('https://')&&!existsSync('references/exterior/'+path+'.jpg'))throw Error('Missing '+path)
 const destination={22:'mudd-hall',18:'milton-s.-eisenhower-library',1:'maryland-hall',11:'hackerman-hall',12:'garland-hall',21:'levering-hall',27:'clark-hall',38:'gilman-hall',50:'malone-wall',7:'shriver-hall',23:'mason-hall',56:'hodson-hall',16:'homewood-museum',13:'bloomberg-student-center',61:'homewood-field',67:'san-martin-center'}[i]

 const links=info.refs.filter(path=>!path.startsWith('http'))
 const pictured={55:'greenhouse',73:'amr-i',11:'hackerman',12:'garland',21:'levering',27:'clark',50:'malone',38:'gilman',7:'shriver',23:'mason'}[i]
 return `<article id="b${i}" data-ground="${links.length}" data-label="${name||'Unnamed'} ${id} ${aliases}">
 <header>${i}. ${i===72?'Jenkins–Mergenthaler Hall':name||aliases||'Unnamed · '+id}</header>
 <div class="pair"><svg viewBox="${a} ${b} ${w} ${w}" role="img" aria-label="Maryland 2025 aerial comparison">
 ${frames.filter(({x,z})=>a<x+450&&b<z+450&&a+w>x&&b+w>z).map(({x,z,path})=>`<image href="${path}" x="${x}" y="${z}" width="450" height="450"/>`).join('')}
 <path d="${polygons([p,...holes])}" fill="none" stroke="#8dfff0" stroke-width="1.35" vector-effect="non-scaling-stroke"/>
 </svg><a href="model/${id}.jpg"><img alt="Tour render, oblique from the south" src="model/${id}.jpg"></a></div>
 <footer>Map record  ·  ${id} · nominal ${h} m · ${samples[id]?'LiDAR sample available':'No roof sample'} ${eaves[id]!==undefined?'· eave datum '+eaves[id]+' m above 55 m reference':''} · ${kind} · ${roof[0]||'flat'}</footer>
 ${destination?`<a class="go" href="http://127.0.0.1:4187/?walk=${destination}&light=golden">Walk here ↗</a>`:''}
 <p>${info.note||''}</p>
 ${info.refs.filter(a=>a.startsWith('https:')).map((url,i)=>`<a href="${url}">${url.includes('map_action=pano')?'Street View':'Supporting source'} ${i+1} ↗</a>`).join(' · ')}
 ${links.length?`<details><summary>Ground photographs (${links.length})</summary><div class="photos">${links.map(path=>`<a href="${path}.jpg"><img loading="lazy" src="${path}.jpg" alt="JHU ground view ${path.split('/').pop()}"></a>`).join('')}</div></details>`:''}
 ${pictured&&existsSync('previews/'+pictured+'.jpg')?`<a href="../../previews/${pictured}.jpg">Street-level render</a>`:''}
 </article>`
}
const report='references/exterior/index.html'
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Homewood · Exterior check</title>
<style>*{box-sizing:border-box}body{margin:20px;background:#131c25;color:#f1f0e8;font:15px/1.4 system-ui}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,538px),1fr));gap:12px}article{background:#223241;padding:6px}.pair{display:grid;align-items:center;grid-template-columns:3fr 4fr;gap:5px;padding-right:5px}svg,img{display:block;width:100%}.go{float:right;margin:3px 6px 3px 12px}section{max-width:74em;margin-bottom:18px}header{margin:6px}article{border:1px solid #354c61;border-radius:5px}footer{margin-top:6px}svg:hover path,body:has(#outlines:checked) svg path{visibility:hidden}header{font-weight:650;font-size:13px;height:24px;white-space:nowrap;overflow:hidden}footer{font-size:12px;color:#b9c6cb}p{margin:6px 0}a{color:#81e4d7}body.sheet{margin:0}.sheet .pair{display:block;padding:0}.sheet .pair svg{display:none}.sheet .pair a{display:block}.sheet main{grid-template-columns:repeat(4,1fr);gap:3px}.sheet article{padding:4px}.sheet p,.sheet a,.sheet section{display:none}details summary{cursor:pointer;color:#bce9dd;padding:6px 0}.photos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.photos img{height:125px;object-fit:cover}.sheet details{display:none}nav{display:flex;align-items:center;flex-wrap:wrap;gap:16px;margin:16px 0}nav input[type=search]{padding:10px 14px;border-radius:6px;background:#243d4c;color:white;border:1px solid #70858d;font:inherit}nav input::placeholder{color:#c4d3d8}label{cursor:pointer}article:target{outline:2px solid #8dfff0}h1{font:normal clamp(30px,4.1vw,52px)/1.1 Georgia;letter-spacing:-.04em;margin:26px 0 12px}section p{max-width:84ch;color:#d2dbe4}a{font-size:14px;text-underline-offset:3px}header{font-size:15px}input{accent-color:#65d2bd}.pair svg{overflow:hidden}
</style>
<section><h1>Homewood · 74 building footprints</h1>
<p>Compare the mapped outlines with <a href="https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/ImageServer">Maryland iMAP aerial photographs</a> of Baltimore from 2025. The aerial view is on the left. The tour view on the right looks down from the south. North is up in both views. Click the render to inspect it. Tall roofs can appear shifted from their ground footprints. The heights below come from the original map, before lidar adjustments. The notes describe visible features. Dimensions are approximate. Linked ground frames can show adjoining buildings. Some roofs and facades remain simplified.</p>
<p>Ground frames are credited to <a href="https://huggingface.co/datasets/pc4653/JHU-ULTRA-360">JHU-ULTRA-360</a> under CC BY-NC 4.0. Outlines © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Construction equipment and temporary closures are excluded from the tour.</p>
<p><a href="inventory.html">Campus structure inventory and coverage notes ↗</a></p>
<nav><input type="search" id="search" placeholder="Building name or map ID" aria-label="Find building">
<label><input id="outlines" type="checkbox"> Hide outlines</label>
<label><input id="ground" type="checkbox"> With JHU ground photos</label>
<output id="total">74 of 74</output>
<a href="#b11" id="hackerman">Hackerman Hall ↓</a></nav></section>
<main>${data.buildings.map(card).join('')}</main>
<script>
const list=Array.from(document.querySelectorAll('article'))
const input=document.querySelector('#search'),box=document.querySelector('#ground')
function filter(){
 let n=0
 for(const el of list){
  el.hidden=(box.checked&&el.dataset.ground==='0')||!el.dataset.label.toLowerCase().includes(input.value.toLowerCase().trim())
  if(!el.hidden)n++
 }
 document.querySelector('#total').textContent=n+' of '+list.length
}
input.oninput=box.onchange=filter
document.querySelector('#hackerman').onclick=()=>{input.value='';box.checked=false;filter()}
</script>`
writeFileSync(report,html)
if(process.env.SHEETS){
 const {chromium}=await import('playwright-core')
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1140,height:1330}})
 await page.goto(pathToFileURL(report).href)
 await page.evaluate(()=>document.body.classList.add('sheet'))
 for(let i=0;i<5;i++){
  await page.evaluate(index=>document.querySelectorAll('article').forEach((e,j)=>e.hidden=Math.floor(j/16)!==index),i)
  await page.locator('main').screenshot({path:'/tmp/check-model'+i+'.jpg',quality:92})
 }
 }finally{await browser.close()}
}
