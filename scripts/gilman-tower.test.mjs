import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,Box3} from 'three'
import {gilmanTower} from '../src/gilman-tower.js'

test('Gilman tower has finite meshes, four clock faces and compass lettering',()=>{
 const root=new Group(),bounds=new Box3()
 let letters=0,flags=0
 function dial(parent,w,h,x,y,z){
  const disc=new Mesh()
  disc.position.set(x,y,z)
  parent.add(disc)
  return disc
 }
 gilmanTower(root,(geom,x,y,z)=>{
  geom.translate(x,y,z)
  for(const attr of [geom.attributes.position,geom.attributes.normal]){
   assert.ok(attr.array.every(Number.isFinite),geom.type)
  }
  geom.computeBoundingBox()
  const box=geom.boundingBox
  bounds.union(box)
  if(box.min.y>38.5&&box.max.y<38.85&&
    Math.max(box.max.x,-box.min.x,box.max.z+7,-7-box.min.z)>.58)letters++
  if(box.min.y>39&&geom.type==='ExtrudeGeometry')flags++
 },dial)
 assert.equal(root.children.length,4)
 assert.ok(letters>=20)
 assert.equal(flags,1)
 assert.ok(bounds.max.y>40.5&&bounds.max.y<41)
})
