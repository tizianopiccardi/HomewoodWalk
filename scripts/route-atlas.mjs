// Emit one local reference viewer. Neither the source imagery nor the
// comparison records are imported into the game.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {prepareCourt,bronzeSite} from '../src/science-court.js'
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'
import {navigation,places} from '../src/walk.js'
import {inRing} from '../src/geo.js'
import {bridgeIds} from '../src/crossings.js'
import {customFlights} from './stair-ids.mjs'
const dir='references/exterior/'
const read=p=>JSON.parse(readFileSync(p+'.json'))
const load=p=>read('public/data/'+p)
const audit=read(dir+'routes'),review=read(dir+'stair-review'),notes=read(dir+'review')
const data={...load('campus'),...load('planting'),...load('walkways'),walls:load('walls')},border=load('border')
for(const p of data.paths)p[1]=data.widths[p[3]]??p[1]
data.paths.push(...data.extra)
prepareCourt(data);approach(data);entryPaths(data)
const {free}=navigation(data,border)
const rows=[]
function item(group,id,points,title,info,area=false,flag=false){
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
 const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
 const station=places.reduce((v,p)=>Math.hypot(p[1]-x,p[2]-z)<Math.hypot(v[1]-x,v[2]-z)?p:v)
 rows.push({group,id,p:points.map(([x,z])=>[+x.toFixed(3),+z.toFixed(3)]),title:title||group+' near '+station[0],info,area,flag})
}
for(const [p,,,name,,,,id] of data.buildings)item('Buildings',id,p,id==='w965755599'?'Jenkins / Mergenthaler Hall':name,notes[id].note,true)
for(const records of Object.values(data.parts))for(const [p,,,name,,,,id] of records)
 item('Building parts',id,p,name,'Component of a larger mapped building. Height and roof finish are estimated.',true)
for(const [id,p] of read('src/greenhouse-parts'))item('Building parts',id,p,'Greenhouse','Roof section with sampled elevation.',true)
for(const [p,id] of data.canopies)item('Covered walks',id,p,({w966733868:'North Breezeway',w966518375:'Wyman Breezeway',w966518387:'Gilman arcade',w966518389:'Gilman arcade'})[id],'Covered structure checked by footprint ID. Pier spacing and trim are estimates.',true)
for(const [id,p] of data.walls)item('Walls','w'+id,p,null,'Clipped wall run within 2 cm of the source line. Finish and height are estimates.')
for(const [p,,k,id] of data.land)if(['plaza','pitch','court','diamond','track','water'].includes(k)){
 const [,name]=audit.ways[id]||[]
 item('Plazas and grounds',id,p,name||({w51724441:'Babb Field',w193901088:'Decker Garden pool'})[id],k+' · mapped ground surface',true)
}
item('Plazas and grounds','w51724389',data.field,'Homewood Field','Modeled playing surface.',true)
item('Landmarks','bronze',[bronzeSite],'Reclining Figure','Approximate bronze and base. Loan documented by JHU in 2013.')
item('Landmarks','gate',[[270,92]],'East Gate','Modeled gate, sign panels and fencing.')
for(const [id,[status,name,,points]] of Object.entries(audit.ways))if(points){
 item(id==='w193901039'?'Bridges and tunnel':'Excluded',id,points,id==='w193901039'?'Gilman Tunnel':name,status)
}
const used=new Set(read(dir+'objects-used'))
for(const [group,records] of Object.entries(read(dir+'objects')))for(const [x,z,id] of records){
 if(used.has(id))item(group,'n'+id,[[x,z]],null,'Mapped position. Style and orientation are approximate.')
}
const stats={samples:0,clear:0,blocked:0,boundary:0}
for(const [p,width,k,id,name] of data.paths){
 const step=k==='steps',special=customFlights.get(id),profile=data.steps.spans.find(f=>f.id===id)
 const [status,mappedName,material]=audit.ways[id]||['Local model addition']
 const [count,dir,rail]=audit.steps[id]||[]
 const group=step?'Stairs':bridgeIds.has(id)?'Bridges and tunnel':({road:1,arterial:1,service:1})[k]?'Roads and service':k==='stream'?'Waterways':'Paths'
 let info=(id==='w194169483'?'Course adjusted at Hackerman retaining walls':status)+'. '
 let flag=false
 if(step){
  flag=!special&&!profile
  info+=(special?'Custom flight at '+special:profile?'Modeled from landing heights':'Check in the field · '+review[id])+'. '
  info+=[count?count+' mapped steps':'Count unavailable',dir,rail?'handrail '+rail:'',material].filter(Boolean).join(' · ')+'. '
 }
 let length=0,n=0,blocked=0
 for(let j=1;j<p.length;j++){
  const [x,z]=p[j-1],dx=p[j][0]-x,dz=p[j][1]-z,L=Math.hypot(dx,dz)
  length+=L
  if(k==='stream')continue
  const m=Math.max(1,Math.ceil(L/.5))
  for(let i=0;i<m;i++){
   const t=(i+.5)/m,u=x+t*dx,v=z+t*dz
   if(!inRing(u,v,border))continue
   n++
   if(!free(u,v))blocked++
  }
 }
 info+=length.toFixed(1)+' m · '+k+'. '
 if(k!=='stream'){
  stats.samples+=n
  if(!n){stats.boundary++;info+='Centreline outside parcel.'}
  else{
   if(blocked)stats.blocked++;else stats.clear++
   info+=(n-blocked)+' of '+n+' centre samples clear.'
  }
 }
 item(group,id,p,special?special+' stairs':name||mappedName,info,false,flag)
}
assert.equal(rows.filter(r=>r.group==='Stairs').length,144)
assert.equal(rows.filter(r=>r.group==='Buildings').length,74)
assert.equal(rows.filter(r=>r.group==='Building parts').length,39)
const pack={rows,stats,border,origin:data.origin,scale:data.scale}
const html=readFileSync('scripts/route-atlas.html','utf8').replace('/*PAYLOAD*/',()=>JSON.stringify(pack).replaceAll('<','\\u003c'))
writeFileSync(dir+'routes.html',html)
console.log(rows.length,stats)
