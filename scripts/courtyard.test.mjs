import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {navigation} from '../src/walk.js'
import {campusTerrain} from '../src/terraces.js'
import {bollards,stairID,walkTitle,racks} from '../src/maryland-walk.js'
import {Batch} from '../src/geometry.js'
import {privy,privyID} from '../src/privy.js'
import {Object3D} from 'three'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data={...read('campus'),...read('walkways'),...read('planting'),walls:read('walls')}
data.paths.push(...data.extra)
const {free}=navigation(data,read('border'))
const f=data.steps.spans.find(s=>s.id===stairID)
const {y}=campusTerrain(read('terrain'),data)

test('Two flights meet the same landing on both sides of the central rail',()=>{
 assert.deepEqual(f.rails,[0])
 assert.equal(f.n,22)
 assert.ok(f.start(12)-f.start(11)>1.5)
 for(const side of [-.62,.62]){
  let previous=f.top
  for(let v=-1;v<f.length+2;v+=.045){
   const p=f.point(side,v)
   assert.ok(free(...p),p.join(','))
   const floor=data.steps.floor(...p)
   const h=Number.isFinite(floor)?floor:y(...p)+.04
   assert.ok(Math.abs(h-previous)<.21)
   if(v>=f.start(11)&&v<f.start(12))assert.equal(h,f.level(11))
   previous=h
  }
  assert.ok(Math.abs(previous-f.bottom)<.04)
 }
 for(const p of [[0,3],[1.4,2],[-1.4,7],[5,9.5],...bollards,...racks])assert.ok(!free(...f.point(...p)),p.join(','))
 for(let v=10;v<31;v+=.15)assert.ok(free(...f.point(.015*(v-f.length),v)))
})
test('HUD follows the nearby halls and the privy without renaming the Student Center',()=>{
 for(const [x,z,name] of [[137.4,251.11,'Croft Hall'],[112,251.87,'Shaffer Hall'],[107,245,'Maryland Hall'],[195.7,-84.63,'Homewood Privy']]){
  assert.ok(free(x,z),name)
  assert.equal(walkTitle(x,z),name)
 }
 assert.equal(walkTitle(175.29,222.78),undefined)
})
test('Privy uses the survey corners, hipped roof and raised vent with a readable nearby sign',()=>{
 const [outline]=data.buildings.find(b=>b[7]===privyID)
 const scene=new Object3D(),roofs=[]
 const batches={brick:new Batch(),solid:new Batch(false)}
 privy(batches,outline,y,(_,ring,holes,h,style)=>roofs.push({ring,h,style}),scene,
  root=>{const label=new Object3D();root.add(label);return label})
 assert.equal(roofs.length,2)
 assert.ok(roofs[1].h>roofs[0].h)
 assert.equal(roofs[0].style[0],'hipped')
 assert.equal(roofs[0].ring.length,4)
 for(const batch of Object.values(batches))assert.ok(batch.count>0&&batch.positions.every(Number.isFinite))
 const [sign]=scene.children
 assert.ok(!free(sign.position.x,sign.position.z))
 assert.ok(free(196,-81))
 assert.equal(sign.levels[1].distance,24)
})
