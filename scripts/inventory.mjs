import {customFlights as flights} from './stair-ids.mjs'
// Offline review only. Keep IDs stable when the packing order changes.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bridgeIds} from '../src/crossings.js'
import {inRing} from '../src/geo.js'

const root='references/exterior/'
const read=path=>JSON.parse(readFileSync(path))
const data=read('public/data/campus.json'),border=read('public/data/border.json')
const walls=read('public/data/walls.json'),notes=read(root+'review.json')
const directory=read(root+'directory.json')
const buildings=new Map(data.buildings.map((a,i)=>[a[7],i]))
const mapped=new Set([...buildings.keys(),...data.canopies.map(a=>a[1]),...data.land.map(a=>a[3]),data.garageRamp[2]])
if(data.field.length>=4)mapped.add('w51724389')
const footprints=read(root+'footprints.json')
assert.deepEqual(footprints.onlyInModel,[])
const above=new Set(Object.keys(footprints.records).filter(id=>footprints.records[id]!=='underground'))
const parts=[...Object.values(data.parts).flat().map(b=>b[7]),...read('src/greenhouse-parts.json').map(p=>p[0])]
assert.deepEqual(above,new Set([...buildings.keys(),...data.canopies.map(a=>a[1]),...parts]))
const count=status=>directory.filter(d=>d[3]===status).length
assert.equal(directory.length,93)
for(const [i,[n,name,grid,status,refs,note]] of directory.entries()){
 assert.equal(n,i+1)
 assert.ok(['Present','Partial','Outside'].includes(status)&&name&&grid)
 assert.equal(!!refs.length,status!=='Outside',name)
 if(status==='Partial')assert.ok(note)
 for(const id of refs)assert.ok(mapped.has(id),name+' '+id)
}
for(const id of bridgeIds)assert.ok(data.paths.some(a=>a[3]===id))
const esc=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;')
const link=id=>buildings.has(id)?'<a href="index.html#b'+buildings.get(id)+'">'+id+'</a>':'<a href="https://www.openstreetmap.org/way/'+id.slice(1)+'">'+id+'</a>'
const length=p=>p.slice(1).reduce((n,[x,z],j)=>n+Math.hypot(x-p[j][0],z-p[j][1]),0)
const measured=walls.reduce((n,w)=>n+length(w[1]),0)
const steps=data.paths.filter(a=>a[2]==='steps')
for(const id of flights.keys())assert.ok(steps.some(a=>a[3]===id),id)
const measuredFlights=read('src/stair-plan.json'), review=read(root+'stair-review.json')
const rows=steps.map(([points,width,,id])=>{
 const [x,z]=points[Math.floor(points.length/2)]
 const [lon,lat]=data.origin,[dx,dz]=data.scale
 return [id,JSON.stringify(flights.get(id)||(measuredFlights[id]?'Measured stair profile':review[id])||'Simplified'),inRing(x,z,border)?'in':'edge',length(points).toFixed(2),(lat-z/dz).toFixed(6),(lon+x/dx).toFixed(6),id[0]==='w'?'https://www.openstreetmap.org/way/'+id.slice(1):''].join(',')
})
writeFileSync(root+'stairs.csv',['id,model,sample_position,length_m,sample_lat,sample_lon,source',...rows].join('\n')+'\n')
const issues=[
 ['Gilman Tunnel','Present','Levering approach, lower passage, north service court and upper arcades. The grade and fixtures are estimates.','<a href="../views/10_AMES0.jpg">South photo</a> · <a href="../views/30_Gilman1.jpg">North photo</a> · <a href="../../previews/in-tunnel.jpg">Inside</a>'],
 ['Breezeway stairs','Present','Both curved flights and both straight flights. The site model uses six step centerlines, including the two shared approaches.','<a href="https://www.sgh.com/project-story/johns-hopkins-university/">Restoration photos</a>'],
 ['Covered walks','Present',data.canopies.length+' canopy outlines checked in the scene, including the custom Breezeway replacement. Pier and roof details vary in fidelity.','<a href="index.html#b11">Hackerman</a>'],
 ['East Gate','Present','Modeled brick piers, name panels, pale caps and open ironwork. Spacing estimated from the view along the drive.','<a href="https://www.jhunewsletter.com/article/2021/09/student-groups-return-to-in-person-activities">Photo</a>'],
 ['North, West and South entrances','Partial','The roads are represented. Distinctive gateway masonry and signs remain unverified. The West Garage is separate.'],
 ['San Martin Drive','Present','Raised roadway, curved woodland footbridge and elevated garage link. Deck profiles, support spacing and lamps are estimates. The garage link ends at the stair house.','<a href="https://www.rkk.com/wp-content/uploads/2022/02/Sustainability-Report-V1-2022.0204.pdf#page=21">Design photo</a> · <a href="https://www.easternhighwayspecialists.com/jhu-pedestrian-bridge-baltimore-md">Contractor</a>'],
 ['Garden and retaining walls','Partial',walls.length+' additional clipped runs covering '+Math.round(measured)+' m. Seven map records are handled by site models at Clark, Hackerman and South Garage. Estimated height and finish. Unmapped walls may be absent.'],
 ['Other stairways','Partial',flights.size+' of '+steps.length+' step records have a documented association with bespoke flights. Another 69 have measured landing profiles. The remaining 55 use simplified surfaces. Individual stair records can belong to the same stairway.','<a href="stairs.csv">All step records</a> · <a href="routes.html">Explore paths, fixtures and stairs</a>'],
 ['Main quads and the Beach','Present','Keyser, Wyman, Decker, Freshman and the Beach all have map stops. Planting varies with the date of the survey.'],
 ['Welch and Gilman at Shriver','Partial','Art stop 1. Two modeled bronzes with approximate poses and facial features.','<a href="../views/S303.jpg">Shriver reference</a>'],
 ['Give Peace a Chance','Missing','Stop 2. No dedicated sculpture model.'],
 ['Spirit of Music, Johns Hopkins Monument, Willow','Unverified','Stops 3–5. Historical locations relate to the former Mattin site. No assumptions about current placement.'],
 ['Centennial','Unverified','Art stop 6. No separate sculpture model.'],
 ['Reclining Figure','Partial','Art stop 7. A modeled interpretation of the bronze between Dunning and Remsen.','<a href="https://hub.jhu.edu/2013/10/01/de-kooning-sculpture-homewood/">JHU location and dimensions</a> · <a href="https://hub.jhu.edu/2018/10/31/vanessa-hoheb-de-kooning-reclining-figure/">Photo</a>'],
 ['Decker Garden and Sea Urchin','Partial','Stop 8. The pool outline is present. Sculpture and detailed fountain surround are missing.',link('w193901088')],
 ['Red Sails and Bufano Sculpture Garden','Missing','Stops 9–10. Missing installation and animal sculptures.'],
 ['Runner, Discus Thrower and Sidney Lanier','Missing','Stops 11–12. Missing figures and monument.'],
 ['Optical Gardens','Outside','Stop 13 on the opposite side of Charles Street.']
]
const shots=[['breezeway','Wyman to Keyser'],['gilman-tunnel','Gilman Tunnel'],['san-martin','San Martin Footbridge','san-martin-footbridge'],['east-gate','East Gate'],['amr-i','AMR I','freshman-quad'],['shriver','Shriver Hall','shriver-hall']]
const uniquePhotos=Object.values(notes).filter(n=>n.refs.some(r=>!r.startsWith('https:'))).length
const render=(name,status,note,links='',id='')=>'<tr data-state="'+status+'"><td>'+id+esc(name)+'</td><td><b>'+status+'</b></td><td>'+esc(note)+'</td><td>'+links+'</td></tr>'
const table=lines=>'<table><thead><tr><th>Location</th><th>Coverage</th><th>What is represented</th><th>Evidence</th></tr></thead><tbody>'+lines.join('')+'</tbody></table>'
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Homewood | Structure inventory</title>
<style>
*{box-sizing:border-box}body{background:#f6f5ee;color:#16384a;font:16px/1.5 system-ui;margin:0 auto;max-width:1120px;padding:3vw}h1,h2{font:normal clamp(29px,5vw,58px)/1.12 Georgia;margin:22px 0}h2{font-size:32px;margin-top:34px}
a{color:#005e76;text-underline-offset:3px}p{max-width:82ch}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(266px,100%),1fr));gap:18px}img{display:block;width:100%;aspect-ratio:1.57;object-fit:cover;margin-bottom:5px;border-radius:6px}
nav{position:sticky;top:0;background:#f6f5ee;display:flex;gap:10px;flex-wrap:wrap;padding:14px 0;align-items:center;border-bottom:1px solid #aab9b6}
input,select{padding:8px;font:inherit;max-width:100%;border:1px solid #98b2b4;border-radius:6px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{vertical-align:top;text-align:left;padding:10px 8px;border-bottom:1px solid #ccd4d2}td:first-child{width:26%;font-weight:600}td:last-child{width:19%}td:nth-child(2){width:14%}td b{color:#316455}tr[data-state="Partial"] b,tr[data-state="Unverified"] b{color:#945017}tr[data-state="Outside"] b{color:#566268}tr[data-state="Missing"] b{color:#a43419}small{display:block;font-weight:400;color:#506675}
@media(max-width:620px){thead{display:none}tr:not([hidden]){display:grid;grid-template-columns:2fr 1fr;padding:10px 0;border-bottom:1px solid #ccd4d2}td:nth-child(n){border:0;padding:2px;width:auto}td:nth-child(n+3){grid-column:1/-1}input{width:52%}nav{gap:6px}}
</style>
<a href="index.html">All ${buildings.size} aerial comparisons ↗</a>
<h1>Homewood structure inventory</h1>
<p>Of 93 entries in the <a href="https://jhfre.jhu.edu/wp-content/uploads/2025/09/25-06-09-Digital-Campus-Map-Updates-v2.pdf">2025 JHU Facilities directory</a>, <strong>${count('Present')} are present, ${count('Partial')} have partial matches and ${count('Outside')} are outside</strong> the tour’s contiguous parcel. The <a href="https://jhfre.jhu.edu/wp-content/uploads/2024/10/homewood_campus_map.pdf">2024 map</a> uses different numbers.</p>
<p>Present means the exterior or site has a matching model. Partial includes grouped footprints, uncertain identifications and incomplete sites. The <a href="index.html">building review</a> includes service structures outside the directory. All ${buildings.size} have aerial references. ${uniquePhotos} have local ground photo sets from <a href="https://huggingface.co/datasets/pc4653/JHU-ULTRA-360">JHU-ULTRA-360</a>. Roof outlines cannot establish facade detail.</p>
<p>The independent <a href="footprints.json">footprint check</a> matched ${above.size} records to the model, covering ${buildings.size} buildings including restored AMR I, ${data.canopies.length} covered structures and ${parts.length} building parts. Two underground outlines were excluded. This checks IDs for building features of at least 1 m² with half or more of their area inside the parcel. See the <a href="../../previews/greenhouse.jpg">Greenhouse glass wing</a> for one of the six recovered roof volumes.</p>
<section>${shots.map(([slug,name,dest])=>{
 assert.ok(existsSync('previews/'+slug+'.jpg'))
 return '<div><a href="../../previews/'+slug+'.jpg"><img alt="'+name+' tour render" src="../../previews/'+slug+'.jpg"></a><a href="http://127.0.0.1:4187/?walk='+(dest||slug)+'&amp;light=morning">'+name+' ↗</a></div>'
}).join('')}</section>
<nav><input type="search" placeholder="Name, grid or map ID" aria-label="Search"><select aria-label="Coverage"><option value="">All coverage</option>${['Present','Partial','Missing','Unverified','Outside'].map(a=>'<option>'+a+'</option>').join('')}</select><output></output><a href="#directory">Directory ↓</a></nav>
<h2>Routes, landmarks and public art</h2>
<p>These checks supplement the numbered directory and overlap some entries. Sources include the <a href="https://www.jhu.edu/assets/uploads/2022/08/JHU-Accessibility-Map.pdf">campus route map</a>, <a href="https://www.openstreetmap.org/way/193901039">OpenStreetMap</a> and JHU’s <a href="https://hub.jhu.edu/at-work/2016/06/14/homewood-campus-sculpture-walk/">2016 sculpture walk</a>. The sculpture guide records historical placements. Missing describes the model, not the present location of an artwork.</p>
${table(issues.map(a=>render(...a)))}
<h2 id="directory">Directory by map number</h2>
<p>Names are abbreviated. Building IDs open the aerial comparison. Site IDs link to map geometry. Cross-checks include the <a href="https://www.library.jhu.edu/library-hours/mse-library-annex/">former Hopkins Club</a>, <a href="https://www.stsci.edu/contact/getting-here">Muller garage location</a> and <a href="https://publicsafety.jhu.edu/contact-public-safety/">3001 Remington</a>. Footprint and route data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>
${table(directory.map(([n,name,grid,state,refs,note])=>render(name,state,note||(state==='Outside'?'Beyond the walkable boundary.':'Exterior footprint.'),refs.map(link).join(' '),'<small>'+n+' · '+grid+'</small>')))}
<script>
const input=document.querySelector('input'),filter=document.querySelector('select'),rows=[...document.querySelectorAll('tbody tr')]
function update(){
 let visible=0
 for(const r of rows){
  r.hidden=!!(filter.value&&filter.value!==r.dataset.state)||!r.textContent.toLowerCase().includes(input.value.toLowerCase().trim())
  if(!r.hidden)visible++
 }
 document.querySelector('output').textContent=visible+' rows'
}
input.oninput=filter.onchange=update
update()
</script></html>`
writeFileSync(root+'inventory.html',page)
console.log(directory.length,'directory entries,',issues.length,'site checks,',steps.length,'step records')
