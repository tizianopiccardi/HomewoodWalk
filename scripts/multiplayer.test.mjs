import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {packPose,unpackPose,cleanName,warpFlag,jumpFlag,toss} from '../src/protocol.js'
import {Track} from '../src/interpolation.js'
import {spots,choreography,phraseMs,dancePose} from '../src/jay.js'
import {AnimationMixer,AnimationClip,NumberKeyframeTrack,Object3D} from 'three'
import {navigation} from '../src/walk.js'
import {campusTerrain} from '../src/terraces.js'
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'
import {prepareCourt} from '../src/science-court.js'
test('Multiplayer pose encoding, display names and jumps',()=>{
 const p={x:-166.45,z:127.91,y:12.51,yaw:1.0194,flags:jumpFlag}
 assert.deepEqual(unpackPose(packPose(p)),p)
 assert.equal(cleanName(' Cháo   <M>🍕 '),'Cháo M')
 assert.equal(cleanName(undefined),'')
 assert.equal(cleanName('a'.repeat(200)).length,20)
})
test('Interpolation takes the short arc and does not walk through teleports',()=>{
 const t=new Track(),p={x:1,z:5,y:3,yaw:3.13,flags:0}
 t.add(p,0);t.add({...p,x:1.4,yaw:-3.13},100)
 assert.equal(t.at(50).x,1.2)
 assert.ok(Math.abs(t.at(50).yaw-Math.PI)<.0001)
 t.add({...p,x:2,flags:warpFlag},150)
 assert.equal(t.at(105).x,2)
 assert.equal(t.at(3000).speed,0)
})
test('Confetti prioritizes a visitor ahead within 12 metres on the same level',()=>{
 const p=(id,x,y,z)=>({id,pose:{x,y,z,yaw:0}})
 const a=p(1,0,2,0),others=[a,p(2,0,2,1),p(3,0,8,-3),p(4,0,2,-13),p(5,4,2,-1)]
 assert.equal(toss(a,others).target,undefined)
 assert.equal(toss(a,[...others,p(6,0,2,-4),p(7,0,2,-10)]).target,6)
})
test('Seven shared dance spots per room with a permanent Gilman approach',()=>{
 const load=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
 const data={...load('campus'),...load('planting'),...load('walkways'),walls:load('walls')}
 for(const path of data.paths)path[1]=data.widths[path[3]]??path[1]
 data.paths.push(...data.extra)
 prepareCourt(data);approach(data);entryPaths(data)
 const {free}=navigation(data,load('border'))
 const surface=campusTerrain(load('terrain'),data).y
 const layout=seed=>spots(seed,free,surface).sites
 const names=new Set()
 for(let seed=1;seed<=22;seed++){
  const group=layout(seed)
  assert.equal(group.length,7)
  assert.equal(group[0].title,'Keyser')
  assert.equal(group[0].x,20.5)
  for(const site of group){
   names.add(site.title)
   assert.ok(free(site.x,site.z))
   assert.ok(free(...site.view))
  }
 }
 assert.ok(names.size>=9)
 assert.deepEqual(layout(3),layout(3))
})
test('Compressed Jay contains the skinned suit and seven separate actions',()=>{
 const b=readFileSync('public/assets/jay.glb')
 const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 assert.equal(json.skins[0].joints.length,50)
 assert.equal(new Set(json.animations.map(a=>a.name)).size,7)
 assert.ok(json.animations.every(a=>a.channels.length>=20))
 assert.equal(json.meshes[0].primitives.length,3)
 assert.ok(b.length<512*1024)
})
test('Each Jay dances for 16 or 24 beats per move, in sync even for late arrivals',()=>{
 assert.equal(phraseMs,3750)
 const sites=Array.from(danceNames,()=>({})),late=Array.from(danceNames,()=>({}))
 const run=choreography(8142,danceNames,sites)
 const orders=new Set(),patterns=new Set()
 for(let round=0;round<100;round++){
  const moves=sites.map(()=>new Set())
  const lengths=[]
  for(let i=0;i<17;i++){
   const time=(round*17+i)*phraseMs
   const before=sites.map(s=>s.clip)
   const changed=run(time)
   if(!i)assert.ok(changed)
   if(changed)lengths.push(0)
   lengths[lengths.length-1]+=8
   assert.equal(run(time+phraseMs-1),false)
   assert.equal(new Set(sites.map(s=>s.clip)).size,7)
   assert.ok(choreography(8142,danceNames,late)(time+100))
   assert.deepEqual(late,sites)
   sites.forEach((s,j)=>{
    assert.equal(s.clip!==before[j],changed)
    assert.equal(s.previous,changed?(before[j]??null):null)
    moves[j].add(s.clip)
   })
  }
  patterns.add(lengths.join())
  assert.deepEqual(lengths.sort(),[16,16,16,16,24,24,24])
  for(const order of moves)assert.equal(order.size,7)
  orders.add([...moves[0]].join())
 }
 assert.ok(patterns.size>20)
 assert.ok(orders.size>80)
})
test('Jay blends both animated poses on the beat and can resume mid-transition',()=>{
 const clips=[0,1,2].map(x=>new AnimationClip(String(x),4.04,[
  new NumberKeyframeTrack('.position[x]',[1/30,4+1/30],[x,x])]))
 const actor=new Object3D()
 const s={offset:0,mixer:new AnimationMixer(actor)}
 const run=choreography(762,clips,[s])
 for(const n of [0,1,2,3,92,380,2672]){
  run(n*phraseMs)
  const a=Number((s.previous??s.clip).name),b=Number(s.clip.name)
  for(const [phase,x] of [[0,a],[.25,(a+b)/2],[.5,b],[3.999,b]]){
   dancePose(s,phase)
   assert.ok(Math.abs(actor.position.x-x)<.0001)
   assert.equal(s.mixer.stats.actions.inUse,s.previous&&phase<.5?2:1)
  }
 }
})

import {model} from '../src/visitor.js'
import {decodeDances,gestures,setDance} from '../src/gestures.js'
import {danceNames,cheerDuration,danceRate} from '../src/protocol.js'
import {Vector3} from 'three'
test('Visitor templates use all six skin tones evenly and consistently across clients',()=>{
 const tones=new Map()
 for(let i=0;i<24;i++){
  const avatar=model(i),repeat=model(i+24)
  const mesh=avatar.root.children[0]
  assert.equal(mesh.geometry,repeat.root.children[0].geometry)
  const head=mesh.skeleton.getBoneByName('Head').slot
  const {skinIndex,color}=mesh.geometry.attributes
  // Read the actual skin on the first ring of the face, before hair or eyes.
  let v=0
  while(v<color.count&&skinIndex.getX(v)!==head)v++
  assert.ok(v<color.count)
  const tone=Array.from(color.array.subarray(v*3,v*3+3)).join(',')
  tones.set(tone,1+(tones.get(tone)||0))
  avatar.destroy();repeat.destroy()
 }
 assert.deepEqual([...tones.values()],[4,4,4,4,4,4])
})
test('All seven human tracks plant a shoe, blend weights and permit an upper body cheer',()=>{
 const raw=readFileSync('public/assets/player-dances.bin')
 decodeDances(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
 const avatar=model(0),state=gestures(),skin=avatar.root.children[0]
 const {bones}=skin.skeleton
 assert.equal(bones.length,31)
 assert.equal(new Set(bones.map(b=>b.name)).size,bones.length)
 assert.ok(skin.geometry.attributes.skinWeight.array.some(v=>v>0&&v<255))
 const position=k=>skin.skeleton.getBoneByName(k).getWorldPosition(new Vector3())
 const pose=t=>{
  avatar.animate(0,false,t,.033,-Infinity,state)
  avatar.root.updateMatrixWorld()
 }
 for(let i=0;i<danceNames.length;i++){
  setDance(state,i,0)
  for(let j=0;j<120;j++){
   pose((4000+j/30*1000)/danceRate)
   const support=Math.min(position('Foot.L').y,position('Foot.R').y)
   assert.ok(Math.abs(support/avatar.root.scale.y-.082)<.0004,danceNames[i]+' frame '+j)
  }
 }
 pose(6400)
 const foot=position('Foot.L')
 state.cheered=6000;pose(6400)
 assert.ok(position('Hand.R').y>position('Head').y)
 assert.ok(position('Hand.L').y>position('Head').y)
 assert.ok(position('Foot.L').distanceTo(foot)<.0001)
 setDance(state,-1,7200)
 pose(7200+cheerDuration)
 assert.ok(position('Hand.R').y<position('Chest').y)
 avatar.destroy()
})
