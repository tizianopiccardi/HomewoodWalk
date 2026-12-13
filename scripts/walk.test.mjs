import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {places,navigation} from '../src/walk.js'
import {boards,boardView,inFront} from '../src/places.js'
import {mystery} from '../server/exploration.mjs'
import {quadLocal} from '../src/breezeway.js'
import {inRing} from '../src/geo.js'
const read=n=>JSON.parse(readFileSync('public/data/'+n+'.json'))
const d={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')},border=read('border')
const {find,free}=navigation(d,border)
test('board arrival points are reachable and face a solid building wall',()=>{
 for(const b of boards){
  const [x,z]=boardView(b)
  assert.ok(free(x,z)&&inFront(b,x,z)&&Math.hypot(x-b.x,z-b.z)<4.8,b.title)
  const ring=d.buildings.find(([,,,name])=>name===b.wall)?.[0]
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  assert.ok(!free(b.x+.18*s,b.z+.18*c),b.title)
  for(const side of [-1,0,1]){
   const u=b.x+side*b.scale*1.21*c,v=b.z-side*b.scale*1.21*s
   if(b.wall==='Breezeway'){
    const [along,depth]=quadLocal(u-.09*s,v-.09*c)
    assert.ok(along< -6.83&&along> -11.19&&Math.abs(depth+16.85)<.002)
   }else assert.ok(inRing(u-.5*s,v-.5*c,ring),b.title)
   assert.ok(free(u+.7*s,v+.7*c),b.title)
  }
 }
})
test('the daily Jay appears ahead and within reach at all fourteen map stops',()=>{
 const stops=new Set()
 for(let i=0;i<14;i++){
  const j=mystery(Date.parse('2026-12-13T12:00Z')+i*86400000)
  const [,x,z,yaw]=places.find(([name])=>name===j.title)
  const [u,v]=find(x,z)
  assert.ok(free(j.x,j.z)&&Math.hypot(j.x-u,j.z-v)<4.8,j.title)
  assert.ok((u-j.x)*Math.sin(yaw)+(v-j.z)*Math.cos(yaw)>3,j.title)
  stops.add(j.title)
 }
 assert.equal(stops.size,14)
})
test('Destinations are reachable exterior positions',()=>{
 for(const [name,x,z] of places){
  const [u,v]=find(x,z)
  assert.ok(free(u,v)&&Math.hypot(x-u,z-v)<20,name+' '+x+' '+z)
 }
})
test('Border, buildings, tree centers, benches and bins block walking',()=>{
 assert.ok(!free(400,0)&&!free(-26,74)&&free(17,73))
 assert.ok(d.trees.filter(t=>t[3]==='JHFRE').length>2000)
 for(const [x,z] of [...d.trees,...d.benches,...d.bins]){
  assert.ok(inRing(x,z,border),[x,z].join(','))
  assert.ok(!free(x,z))
 }
})
test('No panorama viewer, master textures or raw skies in the public directory',()=>{
 assert.ok(!existsSync('public/views'))
 assert.ok(!readFileSync('index.html','utf8').includes('id="toggle"'))
 assert.ok(!readdirSync('public/assets').some(n=>/\.(hdr|jpe?g|blend)$/i.test(n)))
})
test('Bench contains three complete, indexed and shaded components',()=>{
 const bench=readFileSync('public/assets/formal-bench.bin')
 let offset=0
 for(let i=0;i<3;i++){
  const n=bench.readUInt32LE(offset),count=bench.readUInt32LE(offset+4)
  assert.ok(n>0&&n<65536&&count>0&&count%3===0)
  offset+=8
  for(let v=0;v<n;v++){
   const weathering=bench.readFloatLE(offset+32)
   assert.ok(weathering>0&&weathering<=1.75)
   offset+=36
  }
  for(let j=0;j<count;j++,offset+=2)assert.ok(bench.readUInt16LE(offset)<n)
 }
 assert.equal(offset,bench.length)
})
