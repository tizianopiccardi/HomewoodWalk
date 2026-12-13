import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Jump} from '../src/jump.js'

test('Jump height and time remain consistent across frame rates',()=>{
 for(const fps of [16,30,60,144]){
  const j=new Jump()
  assert.ok(j.start(21))
  let high=0,i=0
  do{
   assert.ok(!j.start(25))
   high=Math.max(high,j.tick(1/fps,21)-21)
   assert.ok(++i<fps)
  }while(j.active)
  assert.ok(Math.abs(high-.65)<.01)
  assert.ok(i/fps>.61&&i/fps<.69)
  assert.equal(j.tick(1/fps,21),21)
 }
})
test('Feet clear changing stairs, land at the new height and reset on travel',()=>{
 for(const step of [-.14,.14]){
  const j=new Jump()
  j.start(13)
  for(let i=1;i<=60;i++){
   const y=13+step*Math.min(4,Math.floor(i/7))
   const h=j.tick(1/60,y)
   assert.ok(h>=y)
   if(i===60)assert.equal(h,y)
  }
  assert.ok(!j.active)
  j.start(13)
  j.reset()
  assert.equal(j.tick(.01,8),8)
 }
})
import {siteCollision} from '../src/site-walls.js'
test('A low wall supports a landing and a running jump clears it, high walls stay solid',()=>{
 const walls=siteCollision([[1,[[0,-2],[0,2]],.59],[2,[[2,-2],[2,2]],.86]])
 walls.prepare(()=>0)
 assert.equal(walls(0,0,0),true)
 assert.equal(walls(0,0,.65),false)
 assert.equal(walls(2,0,2),true)
 assert.equal(walls.level(0,0),.6)
 let x=-1.88
 const j=new Jump()
 j.start(.04)
 for(let i=0;i<45;i++){
  const next=x+6.3/60
  if(!walls(next,0,j.height)&&next<1.4)x=next
  j.tick(1/60,Math.max(.04,walls.level(x,0)))
 }
 assert.ok(x>1&&!j.active)
})
