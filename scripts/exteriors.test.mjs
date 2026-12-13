import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {navigation,places} from '../src/walk.js'
import {approach,hallFloor,hallPoint,landing,rise,tread,topStep,wallEnd} from '../src/hackerman.js'
import {entryPaths,entries,entryFloor} from '../src/approaches.js'
import {pierLayout} from '../src/colonnade.js'
const json=n=>JSON.parse(readFileSync(n))
const read=n=>json('public/data/'+n+'.json')
const d={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
approach(d);entryPaths(d)
const {free}=navigation(d,read('border'))
test('All building records have unique photo comparisons and valid frame coordinates',()=>{
 const notes=json('references/exterior/review.json')
 assert.equal(d.buildings.length,74)
 assert.equal(new Set(Object.values(notes).map(a=>a.note)).size,74)
 for(const [ring,,,,,,,id] of d.buildings){
  assert.ok(notes[id]?.note.length>24,id)
  for(const [x,z] of ring){
   const frameX=x< -24?-474:-24,frameZ=z< -245?-695:z<205?-245:205
   assert.ok(x>=frameX&&x<=frameX+450&&z>=frameZ&&z<=frameZ+450,id)
  }
 }
})
test('Local reference photographs and aerial frames are present',{
 skip:existsSync('references/views')?false:'Separate photo collection is unavailable'
},()=>{
 const notes=json('references/exterior/review.json')
 for(const [ring,,,,,,,id] of d.buildings){
  for(const [x,z] of ring){
   const frameX=x< -24?-474:-24,frameZ=z< -245?-695:z<205?-245:205
   assert.ok(existsSync('references/exterior/maryland-'+frameX+'-'+frameZ+'.jpg'))
  }
  for(const path of notes[id].refs)if(!path.startsWith('https:'))assert.ok(existsSync('references/exterior/'+path+'.jpg'),path)
 }
})
test('Both sides of the Hackerman approach block walls and rails but leave a full through route',()=>{
 for(const s of [-1,1]){
  for(let v=3;v<=wallEnd;v+=.22)assert.ok(!free(...hallPoint(topStep-.22,v*s)))
  for(let u=.3;u<20;u+=.32)assert.ok(!free(...hallPoint(u,2.37*s)))
  assert.ok(!free(...hallPoint(-11.39,s*2.75)))
 }
 for(let i=0;i<3;i++)assert.equal(hallFloor(...hallPoint(topStep-(i+.5)*tread,0)),landing-i*rise)
 const [,x,z,yaw]=places.find(p=>p[0]==='Hackerman Hall')
 for(let d=0;d<=46;d+=.08)assert.ok(free(x-d*Math.sin(yaw),z-d*Math.cos(yaw)),String(d))
 for(const [x,z] of [[5.39,316.99],[4.59,302.82]])assert.ok(d.trees.some(([a,b])=>x===a&&z===b))
})
test('Each entrance uses the riser heights and leaves the stair center clear',()=>{
 for(const {point,start,run,rise,count,top,walls,id} of entries){
  for(let i=0;i<count;i++){
   const p=point(start+(i+.5)*run,0)
   assert.equal(entryFloor(...p),top-rise*i)
   assert.ok(free(...p),id)
  }
  for(const [a,b] of walls)assert.ok(!free((a[0]+b[0])/2,(a[1]+b[1])/2))
 }
})
test('Each covered walk has supports and arcade openings remain unobstructed',()=>{
 for(const record of d.canopies){
  const {frame,piers,rows,spans,radius,step,arcade}=pierLayout(record)
  assert.ok(piers.length>=2,record[1])
  if(!arcade)continue
  assert.equal(piers.length,2*(spans+1))
  for(const {x,z} of piers)assert.ok(!free(x,z))
  for(const v of rows)assert.ok(Array.from({length:spans},(_,i)=>free(...frame.world([frame.low[0]+radius+step*(i+.5),v]))).some(Boolean))
 }
})

test('South doorway is aligned to the steps and continues to the Malone crossing',async()=>{
 const {southDoor,southFlight}=await import('../src/hackerman.js')
 const {steps,start,run,rise,top}=southFlight
 const angle=Math.atan2(3.84,72.64)
 for(let i=0;i<steps;i++){
  const offset=start+run*(i+.5)
  const x=southDoor.x+offset*Math.sin(angle),z=southDoor.z+offset*Math.cos(angle)
  assert.ok(free(x,z))
  assert.equal(hallFloor(x,z),top-i*rise)
  assert.ok(!free(x+.81,z))
 }
 assert.ok(free(28.95,351.7))
})
