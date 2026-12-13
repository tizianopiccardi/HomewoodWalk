import test from 'node:test'
import assert from 'node:assert/strict'
import {coverOrigin} from '../src/ground-cover.js'
import {songbook,acousticView} from '../src/soundscape.js'
import calls from '../src/calls.json' with {type:'json'}
import {navigation} from '../src/walk.js'
import campus from '../public/data/campus.json' with {type:'json'}
import planting from '../public/data/planting.json' with {type:'json'}
import border from '../public/data/border.json' with {type:'json'}

test('No phrase repeats in a deck or within the previous eight songs',()=>{
 let n=123
 const next=songbook(()=>((n=Math.imul(1664525,n)+1013904223>>>0)/2**32))
 const recent=[]
 assert.equal(new Set(calls.map(c=>c[0])).size,4)
 for(let pass=0;pass<20;pass++){
  const offsets=new Set()
  for(let i=0;i<calls.length;i++){
   const song=next()
   assert.ok(!recent.includes(song))
   offsets.add(song[1])
   recent.push(song)
   if(recent.length>8)recent.shift()
  }
  assert.equal(offsets.size,calls.length)
 }
})
test('A call stays in its tree as the walker turns and moves away',()=>{
 const tree=[10,0,9]
 const listen=(yaw,x=0)=>acousticView(tree,{yaw,x,z:0})
 assert.ok(listen(0).pan>.75&&listen(Math.PI).pan<-.75)
 assert.ok(Math.abs(listen(Math.PI*.5).pan)<.001)
 assert.ok(listen(-Math.PI*.5).cutoff>listen(Math.PI*.5).cutoff)
 assert.ok(listen(0,-25).level<listen(0).level)
 assert.equal(listen(0,-60).level,0)
})
test('The moving cover mask always has room for 24 m of detail and aligned mip levels',()=>{
 for(let x=-750;x<750;x+=.37){
  const [u,v]=coverOrigin(x,-x)
  for(const [p,start] of [[x,u],[-x,v]]){
   assert.ok(p-start>=28&&p-start<=36)
   assert.ok(start%8===0)
  }
 }
})
test('Piers block the walker while the central Malone crossing stays open',()=>{
 const d={...campus,...planting}
 const {free}=navigation(d,border)
 const columns=d.piers.filter(({x,z})=>x>26&&x<32&&z>345&&z<358)
 assert.equal(columns.length,8)
 for(const {x,z} of columns)assert.ok(!free(x,z))
 for(let x=14;x<=34;x+=.2)assert.ok(free(x,352.84-(x-7)*.052))
})

import {Stride} from '../src/stride.js'
test('Hold Shift or double-tap Up and hold to run. Repeat, keyup and map reset are safe',()=>{
 const stride=new Stride()
 const press=(timeStamp,repeat=false)=>stride.down({code:'ArrowUp',timeStamp,repeat})
 const release=()=>stride.up({code:'ArrowUp'})
 press(5);press(61,true);assert.ok(!stride.running)
 release();press(400);assert.ok(!stride.running)
 release();press(652);press(701,true);assert.ok(stride.running)
 release();assert.ok(!stride.running)
 press(730);assert.ok(!stride.running)
 stride.clear();press(795);assert.ok(!stride.running)
 for(const code of ['ShiftLeft','ShiftRight']){
  stride.down({code});assert.ok(stride.running)
  stride.up({code});assert.ok(!stride.running)
 }
 release();press(850);stride.clear();assert.ok(!stride.running)
})

import {nearestSpeaker,musicLevel,radius} from '../src/jay-music.js'
test('Jay music rises continuously toward the speaker and is silent outside its radius',()=>{
 const sites=[{speaker:{source:[2,3,4]}},{speaker:{source:[48,3,4]}}]
 for(let i=1;i<=radius*10;i++)
  assert.ok(musicLevel(i/10)<musicLevel((i-1)/10))
 assert.equal(musicLevel(radius),0)
 assert.equal(musicLevel(50),0)
 assert.equal(nearestSpeaker(sites,{x:25,y:3,z:4}).source,undefined)
 assert.equal(nearestSpeaker(sites,{x:2,y:7,z:7}).distance,5)
 assert.equal(nearestSpeaker(sites,{x:44,y:4,z:3}).source,sites[1].speaker.source)
})
