import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {navigation} from '../src/walk.js'
import {campusTerrain} from '../src/terraces.js'
import {rec,house,cafe,chemLanding,placesFloor,latrobe,foot,turn} from '../src/entrance-sites.js'
import {quadPoint,quadHeight} from '../src/breezeway.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
const {free}=navigation(data,read('border'))
const {y}=campusTerrain(read('terrain'),data)

function walkLine(point,start,end){
 let previous
 for(let t=start;t<=end;t+=.07){
  const p=point(t)
  assert.ok(free(...p),'blocked at '+p)
  const level=Math.max(placesFloor(...p),data.steps.floor(...p),quadHeight(...p))
  const floor=Number.isFinite(level)?level:y(...p)+.04
  if(previous!==undefined)assert.ok(Math.abs(previous-floor)<.225,'abrupt change at '+p+' from '+previous+' to '+floor)
  previous=floor
 }
}

test('Latrobe ramp connects the walk, landing, terrace and stairs',()=>{
 walkLine(u=>latrobe.point(u,0),-17.5,3.8)
 walkLine(v=>latrobe.point(-1.3,v),0,6)
 walkLine(u=>latrobe.point(u,-2.34),-17.5,1.8)
 for(let i=1;i<=12;i++){
  const u=foot+i*(turn-foot)/13
  const level=placesFloor(...latrobe.point(u,0))
  assert.ok(Math.abs(level-(14.19+.99*i/13))<1e-6)
  assert.ok(y(...latrobe.point(u,-2.34))<14.2)
  for(const side of [-1,1])assert.ok(!free(...latrobe.point(u,.91*side)))
 }
})

test('Both routes around the oval bed, the Krieger side walk and the Ames trellis stay open',()=>{
 for(const side of [-1,1]){
  walkLine(v=>quadPoint(side*2.55,v),8,29.8)
  for(const [u,v] of [[5.3,23.33],[3.34,26],[7.2,23.6],[2.78,-13.67]])
   assert.ok(!free(...quadPoint(side*u,v)))
 }
 assert.ok(!free(...quadPoint(0,15.54)))
 walkLine(v=>quadPoint(11.04,v),9.6,27.72)
 walkLine(v=>quadPoint(-34.1,v),13,29.8)
 assert.ok(!free(...quadPoint(-41.2,16.1)))
 assert.ok(!free(...quadPoint(-37.43,17.92)))
})

test('Both crosswalks through the Levering tables and the path at Blaustein Plaza stay clear',()=>{
 walkLine(x=>[x,168.33-.05*(x-2.88)],-6.7,11.6)
 walkLine(z=>[2.88+.05*(z-168.33),z],156.1,180)
 assert.ok(!free(.05,163.6))
 walkLine(t=>[-178.09-8.74*t,184.47-2.69*t],0,1)
})

test('Museum porches, café doors and both O’Connor approaches remain accessible',()=>{
 for(const [site,u,start,end] of [
  [house,0,-14.2,-8.65],[house,0,8.65,14.2],
  [rec,19.63,.65,16],[rec,23.45,.65,16],[cafe,5.39,.6,16.9]
 ])walkLine(v=>site.point(u,v),start,end)
})

test('Mudd approach connects all three flights to the walk above the court',()=>{
 walkLine(z=>[-8.76+.139*(z+110.18),z],-122.7,-105)
 assert.ok(free(...chemLanding.point(0,-1.5)))
})

test('The path by Macaulay stays on the upper quad',()=>{
 for(const p of [[-2.57,-76.2],[-4,-85],[-3.3,-91],[-5,-96]]){
  assert.ok(free(...p))
  assert.ok(y(...p)>17.6&&y(...p)<18.3)
 }
})

test('Hopkins Café stair descends to the patio with a closed masonry return',()=>{
 const f=data.steps.spans.find(s=>s.id==='w455591599')
 walkLine(v=>f.point(0,v),-.42,f.length+1)
 for(let i=0;i<f.n;i++){
  const v=(i+.5)*f.pitch
  const [u]=cafe.local(...f.point(f.half+.55,v))
  assert.ok(u>=-7.1,'return meets patio')
  assert.equal(free(...f.point(f.half+.29,v)),false)
 }
 walkLine(u=>cafe.point(u,15.55),-9.4,-6.73)
})
test('Babb service lane is level across both wheel tracks with a separate upper road',()=>{
 let last
 for(let x=151;x<=199.36;x+=.25){
  const z=-235.56-.04*(x-150.48)
  const level=y(x,z)
  for(const d of [-1.9,1.9])assert.ok(Math.abs(y(x,z+d)-level)<.025)
  if(last)assert.ok(level>=last-.001&&level-last<.028)
  last=level
 }
 assert.ok(Math.abs(y(165,-244.16)-19.92)<.01)
 assert.ok(Math.abs(y(165,-236.15)-17.04)<.01)
})
