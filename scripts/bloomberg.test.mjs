import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {boundaryFade} from '../src/boundary.js'
import {center,centerID,prepareCenter,flights,roofs,doors,walls,tables} from '../src/bloomberg-site.js'
import {bloomberg} from '../src/bloomberg.js'
import {Batch} from '../src/geometry.js'
import {navigation,places} from '../src/walk.js'
import {campusTerrain} from '../src/terraces.js'
import {inRing} from '../src/geo.js'
import {agoraApproach} from '../src/agora.js'
import {prepareCourt} from '../src/science-court.js'
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const border=read('border')
const data={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
for(const path of data.paths)path[1]=data.widths[path[3]]??path[1]
data.paths.push(...data.extra)
agoraApproach(data)
prepareCourt(data)
approach(data)
entryPaths(data)
const building=data.buildings.find(b=>b[7]===centerID)
const surveyed=building[0]
prepareCenter(data)
const {free}=navigation(data,border)
const {y}=campusTerrain(read('terrain'),data)

test('The exterior follows the union of the staggered roofs and retains the mapped area',()=>{
 const area=ring=>Math.abs(ring.reduce((sum,[x,z],i)=>{
  const [a,b]=ring[(i+1)%ring.length]
  return sum+x*b-a*z
 },0))/2
 const outline=building[0]
 assert.ok(Math.abs(area(surveyed)-area(outline))<area(surveyed)*.01)
 let total=0
 for(const [l,r,a,b] of roofs){
  assert.ok(inRing(...center.point((l+r)/2,(a+b)/2),outline))
  total+=(r-l)*(b-a)
 }
 assert.ok(Math.abs(area(outline)-total)<1e-5)
 for(const {a,b,base} of walls){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
  const dx=Math.sign(a[1]-b[1])*.01,dz=Math.sign(b[0]-a[0])*.01
  assert.ok(inRing(...center.point(x+dx,z+dz),outline))
  assert.equal(inRing(...center.point(x-dx,z-dz),outline),base!==undefined)
 }
})

test('The facade has finite pane coordinates and one solar surface per roof',()=>{
 const batches={solid:new Batch(false),plinth:new Batch(),center:new Batch()}
 const panels=[]
 bloomberg(batches,y,(_,corners,holes,height,style)=>{
  assert.equal(style[1],'solar')
  panels.push(height)
 })
 assert.equal(panels.length,roofs.length)
 for(const batch of Object.values(batches)){
  assert.ok(batch.count>0&&batch.positions.every(Number.isFinite))
  assert.equal(batch.colors.length,batch.positions.length)
  if(batch.textured)assert.equal(batch.uvs.length,batch.count*6)
  assert.ok(batch.uvs.every(Number.isFinite))
 }
})

test('All four landings meet the glazing and block entry into the simulated interior',()=>{
 for(const [u,v,du,dv,h] of doors){
  const at=d=>center.point(u+du*d,v+dv*d)
  assert.ok(!free(...at(-.2)))
  for(const d of [.4,1,2]){
   assert.ok(free(...at(d)))
   assert.ok(Math.abs(y(...at(d))+.05-h)<.04)
  }
 }
 for(const [u,v] of tables)assert.ok(!free(...center.point(u,v)))
})

test('The map arrival and each approach stay walkable through turns and past furniture',()=>{
 const [,x,z,yaw]=places.find(([name])=>name==='Bloomberg Student Center')
 for(let d=0;d<=3.5;d+=.1)assert.ok(free(x-d*Math.sin(yaw),z-d*Math.cos(yaw)))
 for(const [line,,kind,id] of data.paths){
  if(kind!=='running'&&id!=='bloomberg-charles-approach')continue
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[c,d]=line[i],n=Math.ceil(Math.hypot(c-a,d-b)/.25)
   let h=y(a,b)
   for(let j=0;j<=n;j++){
    const x=a+(c-a)*j/n,z=b+(d-b)*j/n
    assert.ok(free(x,z),id+' blocked at '+[x,z])
    assert.ok(Math.abs(y(x,z)-h)<.1,id+' abrupt grade')
    h=y(x,z)
   }
  }
 }
})

test('Campus and Charles stairs meet both paths, with clear treads and solid handrails',()=>{
 for(const id of Object.keys(flights)){
  const f=data.steps.spans.find(f=>f.id===id)
  assert.ok(Math.abs(y(...f.point(0,-.1))+.05-f.top)<.04)
  assert.ok(Math.abs(y(...f.point(0,f.length+.1))+.05-f.bottom)<.04)
  for(let i=0;i<f.n;i++){
   const p=f.point(0,(i+.5)*f.pitch)
   assert.ok(free(...p),id+' step '+i)
   assert.equal(data.steps.floor(...p),f.level(i))
  }
  assert.equal(f.rails.length,id==='bloomberg-charles-steps'?4:2)
  for(const u of f.rails)assert.ok(!free(...f.point(u,f.length/2)))
 }
})

test('The entire parcel edge and Charles Street are clear, with a gradual fade outside',()=>{
 const fade=boundaryFade(border)
 for(const [x,z] of [...border,...building[0],[288.3,214],[287.19,198.29],[0,0]])assert.equal(fade(x,z),0)
 let previous=0
 for(let x=290;x<=340;x++){
  const value=fade(x,214)
  assert.ok(value>=previous&&value-previous<.25)
  previous=value
 }
 assert.equal(previous,1)
})
