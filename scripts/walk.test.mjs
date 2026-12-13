import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {places,navigation} from '../src/walk.js'
import {inRing} from '../src/geo.js'
const read=n=>JSON.parse(readFileSync('public/data/'+n+'.json'))
const d={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')},border=read('border')
const {find,free}=navigation(d,border)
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
