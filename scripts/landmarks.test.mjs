import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {quadHeight,quadPoint,quadBlock} from '../src/breezeway.js'
import {tunnelPoint,passage,length,tunnelFloor,arcadeHeight} from '../src/tunnel.js'
import {crossings,bridgeIds} from '../src/crossings.js'
import {terrainSurface} from '../src/geo.js'
import {navigation} from '../src/walk.js'
const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
const surface=terrainSurface(read('terrain'),data).y
const {free}=navigation(data,read('border'))
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' vs '+expected)

test('Both branches of the Breezeway follow the surveyed treads',()=>{
 const tread=(u,v,level)=>{
  const p=quadPoint(u,v)
  assert.ok(free(...p),p.join(','))
  close(quadHeight(...p),level)
 }
 for(const side of [-1,1]){
  for(let i=0;i<15;i++)tread(side*5.36,-10.57+5.01*(i+.5)/15,21.16-.14*i)
  for(let i=0;i<16;i++){
   const a=1.083*(i+.5)/16
   tread(side*5.36*Math.cos(a),5.36*Math.sin(a),19.06-.14*i)
   for(const r of [3.89,6.86])assert.ok(quadBlock(...quadPoint(side*r*Math.cos(a),r*Math.sin(a))))
  }
 }
 for(let i=0;i<5;i++)tread(0,6.98+.337*(i+.5),16.82-.14*i)
 for(let i=0;i<7;i++)tread(0,24.68+.423*(i+.5),15.84-.14*i)
})
test('Gilman has two distinct walk levels, two portals and solid side walls',()=>{
 for(const t of [0,length]){
  const s=t===0?1:-1
  const out=tunnelPoint(0,t-.1*s),into=tunnelPoint(0,t+.1*s)
  assert.equal(passage(...out,...into,false,free),2)
  assert.equal(passage(...into,...out,true,free),1)
  assert.equal(passage(...into,...out,false,free),0)
  assert.equal(passage(...into,...tunnelPoint(1.7,t+s),true,free),0)
  assert.ok(arcadeHeight(...into)-tunnelFloor(...into,true,surface)>4)
 }
 // The portico crosses above the tunnel. Its centre is walkable and
 // the walls on both sides of the upper passage remain solid.
 assert.ok(free(...tunnelPoint(0,length/2)))
 for(const side of [-1,1])assert.ok(!free(...gilmanPoint(side*6.32,-2)))
 assert.equal(tunnelFloor(...tunnelPoint(0,length/2),false,surface),-Infinity)
})
test('Mapped walls stop walking and the bridge rails leave a path above the ravine',()=>{
 assert.equal(data.walls.length,50)
 for(const [,line] of data.walls)for(const point of line)assert.ok(!free(...point))
 const {spans,level,blocked}=crossings(data.paths,surface)
 assert.deepEqual(new Set(spans.map(a=>a.id)),bridgeIds)
 for(const {sections,half} of spans){
  let height=sections[0].y
  for(const p of sections.slice(1,-1)){
   close(level(p.x,p.z,height),p.y)
   assert.ok(!blocked(p.x,p.z,p.y))
   for(const r of [-half+.1,half-.1])assert.ok(blocked(...p.at(r)),p.x+' '+p.z)
   height=p.y
  }
 }
 const wood=spans.find(a=>a.id==='w442592151')
 const p=wood.sections[Math.floor(wood.sections.length*.56)],ground=surface(p.x,p.z)
 assert.ok(p.y-ground>6)
 assert.equal(level(p.x,p.z,ground),-Infinity)
 assert.equal(blocked(...p.at(wood.half).slice(0,2),ground),false)
})
test('Baked path triangles are nondegenerate, upward and unique across materials',()=>{
 const {vertices,faces}=data.paving,seen=new Set()
 for(const index of Object.values(faces)){
  assert.equal(index.length%3,0)
  for(let i=0;i<index.length;i+=3){
   const tri=index.slice(i,i+3)
   const [[x,z],[a,b],[u,v]]=tri.map(k=>vertices[k])
   assert.ok((b-z)*(u-x)-(a-x)*(v-z)>0)
   const key=tri.sort((a,b)=>a-b).join()
   assert.ok(!seen.has(key),key)
   seen.add(key)
  }
 }
})

import {keyPoint,gilmanPoint,muddPoint,keyTop,keyBottom,keyApron,campusTerrain,muddLevel} from '../src/terraces.js'
import {northFloor,northPiers} from '../src/north-walk.js'
import {courtFloor,prepareCourt,bronzeSite} from '../src/science-court.js'
import {deck} from '../src/tunnel.js'
test('North colonnade clears the central path with 17 + 2 walkable risers',()=>{
 for(const [v,n,run,bottom] of [[0,17,-5.15,keyBottom],[5.88,2,.56,keyApron]]){
  for(let i=0;i<n;i++){
   const p=keyPoint(0,v+run*(i+.5)/n)
   assert.ok(free(...p))
   close(northFloor(...p),keyTop-(keyTop-bottom)*i/n)
  }
 }
 for(const {x,z} of northPiers)assert.ok(!free(x,z))
})
test('Terrace joins the Gilman bridge at grade and the north walk stays level',()=>{
 const {y}=campusTerrain(read('terrain'),data)
 for(const t of [5.06,length-5.06])for(const u of [-5,0,5]){
  assert.ok(Math.abs(y(...tunnelPoint(u,t))+.05-deck)<.06)
 }
 for(let x=14;x<48;x++)assert.ok(Math.abs(y(x,43)-y(x,44))<.03)
})
test('Four seats flank the clear Mudd entrance and the plinth blocks walking',()=>{
 const d={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
 const original=d.benches.length
 prepareCourt(d)
 assert.equal(d.benches.length,original+4)
 const nav=navigation(d,read('border'))
 for(let v=-2.5;v<7;v+=.25){
  const p=muddPoint(0,v)
  assert.ok(nav.free(...p))
  close(courtFloor(...p),muddLevel)
 }
 assert.ok(!nav.free(...muddPoint(0,-3.3)))
 assert.ok(!nav.free(...bronzeSite))
})

import {customFlights} from './stair-ids.mjs'
import {wallFoot} from '../src/geo.js'
test('Stair plan follows the source count, grade and direction at every tread',()=>{
 const source=JSON.parse(readFileSync('references/exterior/routes.json'))
 const all=data.paths.filter(p=>p[2]==='steps')
 const {spans,blocked,floor}=data.steps
 const terrain=campusTerrain(read('terrain'),data)
 assert.equal(all.length,144)
 assert.equal(spans.length,75)
 for(const f of spans){
  const [n,dir,,,a,b]=source.steps[f.id]
  assert.equal(customFlights.has(f.id),f.id==='w1038365904')
  assert.equal(f.n,n)
  assert.equal(f.top,dir==='up'?(b??14.85):a)
  assert.equal(f.bottom,dir==='down'?b:a)
  assert.ok(f.rise>0&&f.rise<.21)
  for(let i=0;i<n;i++){
   const t=(f.start(i)+f.start(i+1))/2,p=f.point(f.rails.includes(0)?.62:0,t)
   assert.ok(free(...p),f.id)
   close(floor(...p),f.top-i*f.rise)
   for(const rail of f.rails)assert.ok(blocked(...f.point(rail,t)))
  }
  for(const [v,h] of [[-.001,f.top],[f.length+.001,f.level(n-1)]]){
   assert.ok(Math.abs(terrain.y(...f.point(0,v))+.04-h)<.22,f.id)
  }
 }
})
test('Exterior wall bases span mid-wall dips in the ground',()=>{
 const y=campusTerrain(read('terrain'),data).y
 for(const [ring] of data.buildings)for(const [i,a] of ring.entries()){
  const b=ring[(i+1)%ring.length],bottom=wallFoot(a,b,y)
  for(let j=0;j<=32;j++){
   const h=y(a[0]+(b[0]-a[0])*j/32,a[1]+(b[1]-a[1])*j/32)
   assert.ok(bottom<h)
  }
 }
})

import {courtRim,breezeway} from '../src/breezeway.js'
import {Batch} from '../src/geometry.js'
test('Breezeway paving joins both curved flights from end to end',()=>{
 const batches=Object.fromEntries(['solid','brick','plinth'].map(k=>[k,new Batch()]))
 const tiles={features:[],meshes:[]}
 breezeway(batches,tiles)
 const court=tiles.meshes.find(m=>tiles.features[m.userData.groundFeatures[0]].kind==='running')
 const verts=court.geometry.attributes.position.array
 const has=(points,x,y,z)=>{
  for(let i=0;i<points.length;i+=3)
   if(Math.hypot(points[i]-x,points[i+1]-y,points[i+2]-z)<.00002)return true
  return false
 }
 const ground=campusTerrain(read('terrain'),data).y
 for(let i=0;i<=24;i++){
  for(const [j,y] of [[i,15.84],[i+45,16.12]]){
   const [x,z]=quadPoint(...courtRim[j])
   assert.ok(has(verts,x,y,z),'brick rim '+j)
   // At the upper flight the last riser descends through the paving.
   assert.ok(has(batches.plinth.positions,x,j===i?y:y+.14,z),'stone rim '+j)
  }
  const a=.55*(i/12-1)
  const toe=quadPoint(12.101*Math.sin(a),15.54+12.101*Math.cos(a))
  assert.ok(Math.abs(ground(...toe)-14.81)<.035,'toe '+i)
  if(i===24)break
  const [u,v]=courtRim[i], [a1,b1]=courtRim[i+1]
  for(const f of [.001,.1,.5,.9,.999])for(const dz of [-.001,.001]){
   const x=u+(a1-u)*f,z=v+(b1-v)*f
   // The brick side slopes up by as much as 0.019 mm in this 1 mm run.
   assert.ok(Math.abs(quadHeight(...quadPoint(x,z+dz))-15.84)<.00002)
  }
 }
})
