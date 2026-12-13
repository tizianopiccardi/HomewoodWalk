import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {activity} from '../server/activity.mjs'
test('Peak, session and elapsed player time survive a restart without stale players',()=>{
 const dir=mkdtempSync(join(tmpdir(),'homewood-counter-'))
 let t=60000*5000+55000
 const a=activity(dir,()=>t)
 try{
  a.record('sessions')
  t+=3000
  a.record('sessions');a.record('dances')
  t+=4000
  a.record('stop');a.record('leave')
  t+=1500
  const s=a.summary('1h')
  assert.equal(s.online,1);assert.equal(s.dancing,0)
  assert.equal(s.total.visitorMs,12500)
  assert.deepEqual(s.series.slice(-2).map(r=>r.slice(1)),[[2,2],[2,0]])
  a.close()
  assert.ok(!/name|pose|style|socket/.test(readFileSync(join(dir,'activity.json'),'utf8')))
  const b=activity(dir,()=>t)
  assert.equal(b.summary('24h').online,0)
  assert.equal(b.summary('7d').total.sessions,2)
  t+=3600000
  assert.equal(b.summary('1h').total.sessions,0)
  assert.equal(b.summary('24h').total.visitorMs,12500)
  t+=7*86400000
  assert.equal(b.summary('7d').total.sessions,0)
  b.close()
 }finally{a.close();rmSync(dir,{recursive:true,force:true})}
})
test('Time on the map includes stationary visitors, no interpolated teleports, and expires',()=>{
 let now=59900
 const stats=activity(null,()=>now),a={},b={}
 for(const p of [a,b]){stats.record('sessions');stats.locate(p,{x:44,z:73})}
 now+=6000
 stats.locate(a,{x:-20,z:-40})
 now+=18000
 stats.locate(b,null);stats.record('leave')
 now+=2000
 assert.deepEqual(stats.summary('1h').heat,[[42,78,30000],[-18,-42,20000]])
 stats.locate(a,null);stats.record('leave')
 now+=3600000
 assert.deepEqual(stats.summary('1h').heat,[])
 assert.equal(stats.summary('24h').heat.length,2)
 now+=7*86400000
 assert.deepEqual(stats.summary('7d').heat,[])
})
