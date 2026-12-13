import test from 'node:test'
import assert from 'node:assert/strict'
import {Station,drift} from '../src/station.js'

test('Different visitor time origins and network delays tune to the same broadcast',()=>{
 const music={src:'/assets/jay-blue.mp3',durationMs:386670.295}
 const a=new Station(),b=new Station()
 assert.equal(a.src,undefined)
 a.tune({...music,positionMs:82000},20,60)
 b.tune({...music,positionMs:86000},750,950)
 assert.equal(a.seconds(5040),87)
 assert.equal(b.seconds(1850),87)
 a.sample(0,5100,5850) // queued reply while the event loop was busy
 assert.equal(a.seconds(6040),88)
 a.sample(90000,7020,7060)
 assert.equal(a.seconds(7040),90)
 a.tune({...music,positionMs:92000},8020,8060)
 assert.equal(a.seconds(8040),92)
})
test('Clock corrections take the short way across the track boundary',()=>{
 const s=new Station()
 s.tune({src:'test',positionMs:9980,durationMs:10000},0,40)
 assert.equal(s.seconds(40),0)
 assert.equal(s.seconds(50110),.07)
 assert.ok(Math.abs(drift(.01,9.98,10)-.03)<1e-8)
 assert.ok(Math.abs(drift(9.99,.02,10)+.03)<1e-8)
})
