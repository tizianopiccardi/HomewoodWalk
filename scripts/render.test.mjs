import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RenderBudget} from '../src/budget.js'
import {pinSprays} from '../src/wind.js'
import {BufferGeometry,Float32BufferAttribute} from 'three'
test('Render budget ignores brief stalls and waits for sustained headroom',()=>{
 const budget=new RenderBudget()
 const frames=(count,fps)=>{for(let i=0;i<count;i++)budget.sample(1/fps)}
 frames(45,60);frames(5,15);frames(180,60)
 assert.equal(budget.scale,1)
 frames(270,20)
 assert.equal(budget.scale,.64)
 budget.reset()
 frames(60*9,60)
 assert.equal(budget.scale,.64)
 frames(60*64,60)
 assert.equal(budget.scale,1)
})
test('Sustained low frame rates lower the 3D load within two seconds',()=>{
 const budget=new RenderBudget()
 for(let i=0;i<40;i++)budget.sample(1/20)
 assert.equal(budget.scale,.8)
 for(let i=0;i<40;i++)budget.sample(1/20)
 assert.equal(budget.scale,.64)
})
test('Crossed leaf cards share a fixed branch attachment point',()=>{
 const g=new BufferGeometry()
 g.setAttribute('position', new Float32BufferAttribute([
  0,4,3,0,2,3,2,2,3,2,4,3,
  1,4,2,1,2,2,1,2,4,1,4,4
 ],3))
 pinSprays(g)
 assert.deepEqual([...g.attributes.sprayRoot.array],Array(8).fill([1,2,3]).flat())
})

import {clearSill} from '../src/openings.js'
import {flight} from '../src/architecture.js'
test('On sloped ground the whole sill clears the highest point or the bay is omitted',()=>{
 const at=(x,y,z)=>[x,y,z]
 assert.equal(clearSill(at,()=>0,2,.75,1,2.3),1)
 assert.equal(clearSill(at,(x,z)=>x>2.9&&z>.21?.86:0,2,.75,1,2.3),1.5)
 assert.equal(clearSill(at,()=>1.25,2,.75,1,2.3),null)
})
test('Marble stair geometry and walking heights agree at every nosing',()=>{
 const top=1.75,rise=.145,run=.36,start=.8,steps=8,width=12
 const tread=[]
 const height=flight(g=>{
  if(g.parameters.height===.052){g.computeBoundingBox();tread.push(g.boundingBox)}
 },{top,rise,run,start,steps,width})
 for(let i=0;i<steps;i++){
  const z=start+run*(i+.5),y=height(0,z)
  assert.equal(y,top-rise*i)
  assert.ok(tread.some(b=>b.min.z<=z&&z<b.max.z&&Math.abs(b.max.y-y)<1e-5))
 }
 assert.equal(height(7,2),-Infinity)
 assert.equal(height(0,5),-Infinity)
})
