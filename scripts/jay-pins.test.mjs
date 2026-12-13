import {test} from 'node:test'
import assert from 'node:assert/strict'
import {jayPins} from '../src/jay-pins.js'

test('Jays stay registered to the plan through close passes, the compass and the rim',()=>{
 const sites=[{x:20.5,z:75.7},{x:20,z:75}]
 for(const [scale,r,size] of [[.92,80,10],[1.08,136,12.5]]){
  for(let dz=-160;dz<=160;dz+=.25){
   const x=20.5,z=75.7+dz
   const pins=jayPins(sites,x,z,scale,r,size)
   for(const p of pins){
    assert.equal(p.u,(p.site.x-x)*scale)
    assert.equal(p.v,(p.site.z-z)*scale)
    assert.ok(p.opacity>0&&p.opacity<=1)
   }
   assert.equal(pins.some(p=>p.site===sites[0]),Math.abs(dz*scale)<r)
  }
 }
})
