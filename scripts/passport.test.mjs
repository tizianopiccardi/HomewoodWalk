import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {passport} from '../server/passport.mjs'
import {report} from '../server/passport-report.mjs'
import {day} from '../server/passport-db.mjs'
import {mystery,buildingAt} from '../server/exploration.mjs'
import {boards,boardView,boardSize} from '../src/places.js'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

function fixture(t,dir=null){
 const origin='https://example.org',out=[]
 const walk=passport(dir,origin,async(address,code,mode)=>out.push({address,code,mode}))
 t.after(()=>{if(walk.store.db.isOpen)walk.close()})
 function client(){
  const c={cookie:'',pose:{x:151,z:107},ws:{readyState:1,bufferedAmount:0,send(){},close(){}}}
  c.call=async(action,fields={},status=200,from=origin)=>{
   const req=Readable.from([Buffer.from(JSON.stringify({action,session:c.session,...fields}))])
   Object.assign(req,{method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{origin:from,cookie:c.cookie,'content-type':'application/json'}})
   let result,actual=200
   await walk.handle(req,{
    setHeader(k,v){if(k==='Set-Cookie'){assert.match(v,/HttpOnly.*Secure/);c.cookie=v.split(';')[0]}},
    writeHead(n){actual=n;return this},end(body){result=JSON.parse(body)}
   })
   assert.equal(actual,status,action+' '+result.error)
   return result
  }
  c.connect=()=>walk.join(c,walk.digest({headers:{cookie:c.cookie}}))
  return c
 }
 return {client,walk,out,...walk.store}
}

test('same-origin guest can register with a bound single-use code, merge and delete',async t=>{
 const {client,walk,out,one}=fixture(t),a=client(),b=client(),other=client()
 const email='test@example.net'
 await a.call('start',{},403,'https://elsewhere.invalid')
 await a.call('start');await a.call('settings',{name:'Cedar',consent:true});a.connect()
 await a.call('note',{text:'A thought'})
 const old=a.cookie
 await a.call('sendCode',{email:'a@example.net\r\nbcc:test@example.org',mode:'register'},400)
 await a.call('sendCode',{email,mode:'register'})
 const code=out[0].code
 await other.call('start')
 await other.call('verifyCode',{code,mode:'register'},403)
 await a.call('verifyCode',{code:'xxxxxxxx',mode:'register'},403)
 await a.call('verifyCode',{code,mode:'register'})
 assert.notEqual(a.cookie,old)
 other.cookie=old
 await other.call('book',{},401)
 assert.equal((await a.call('book')).history[0].body,'A thought')
 assert.equal((await a.call('start')).byEmail,true)
 assert.equal(one('SELECT digest FROM addresses').digest.length,64)
 await a.call('logout')
 await b.call('start');b.pose.x+=5;b.connect()
 await b.call('note',{text:'Second visit'})
 await b.call('sendCode',{email,mode:'login'})
 await b.call('verifyCode',{code:out.at(-1).code,mode:'login',merge:true})
 assert.equal((await b.call('book')).history.length,2)
 await b.call('verifyCode',{code:out.at(-1).code,mode:'login'},400)
 b.connect()
 await b.call('delete',{},400)
 await b.call('sendCode',{email,mode:'delete'})
 await b.call('verifyCode',{code:out.at(-1).code,mode:'delete'})
 walk.flush()
 for(const table of ['events','addresses','entries'])assert.equal(one('SELECT count(*) n FROM '+table).n,0)
 assert.equal(one("SELECT count(*) n FROM objects WHERE kind='note'").n,0)
})

test('code attempts and TTL are bounded',async t=>{
 const {client,out}=fixture(t),a=client()
 const fields={mode:'login',email:'test@example.net'}
 await a.call('start');await a.call('sendCode',fields)
 await a.call('sendCode',fields,429)
 for(let i=0;i<5;i++)await a.call('verifyCode',{...fields,code:'invalid'},403)
 await a.call('verifyCode',{...fields,code:out[0].code},403)
 const b=client()
 await b.call('start');await b.call('sendCode',{...fields,mode:'register'})
 const later=Date.now()+610000
 t.mock.method(Date,'now',()=>later)
 await b.call('verifyCode',{mode:'register',code:out.at(-1).code},403)
})

test('nearby stories, moderation, guest privacy and erasure',async t=>{
 const {client,walk,one,run}=fixture(t),a=client(),b=client()
 await a.call('start');a.connect()
 await b.call('start');b.connect()
 const {created:item}=await a.call('note',{text:'Private from analytics'})
 await b.call('reply',{item,text:'Thanks'})
 assert.equal((await a.call('summary')).count,1)
 assert.equal(report(walk,'report').total,0)
 await b.call('settings',{consent:true})
 await b.call('open',{item})
 await b.call('heart',{item})
 await b.call('report',{item})
 await b.call('open',{item},400)
 const r=report(walk,'report')
 assert.equal(r.people,1)
 assert.equal(r.flags.length,1)
 assert.doesNotMatch(JSON.stringify(report(walk,'export/0/0')),/Private from analytics|Thanks/)
 report(walk,'hide/'+item+'/')
 await a.call('open',{item},400)
 await b.call('settings',{consent:false})
 assert.equal(report(walk,'report').total,0)
 b.pose.x+=7
 const {created}=await b.call('note',{text:'Another'})
 run('UPDATE objects SET expires=? WHERE id=?',Date.now()-1,created)
 await a.call('open',{item:created},400)
 assert.equal((await b.call('open',{item:created})).body,'Another')
 assert.equal(one('SELECT count(*) n FROM flags WHERE resolved=1').n,1)
})

test('a card returns on disconnect, travels at least 15 m and can only have one carrier',async t=>{
 const {client,walk,one}=fixture(t),a=client(),b=client()
 await a.call('start');a.connect()
 await b.call('start');b.connect()
 const {created:item}=await a.call('card',{text:'How far?'})
 await b.call('pickup',{item})
 await a.call('pickup',{item},400)
 walk.leave(b)
 await a.call('pickup',{item})
 await a.call('drop',{item,text:'Near'},400)
 a.pose.x+=18
 await a.call('drop',{item,text:'Far'})
 assert.equal(one('SELECT carrier FROM objects WHERE id=?',item).carrier,null)
 assert.equal((await a.call('open',{item})).entries[0].body,'Far')
})

test('daily clue rolls over at Baltimore midnight and map viewpoints match stamps',()=>{
 const date=Date.parse('2026-12-13T04:59:59Z')
 assert.equal(mystery(date).day,'2026-12-12')
 assert.notEqual(mystery(date).title,mystery(date+1000).title)
 assert.equal(mystery(date).title,mystery(date+14*day).title)
 assert.equal(buildingAt({x:151,z:107}).title,'Brody Learning Commons')
})

function arrive(c,b=boards[0]){
 const [x,z]=boardView(b)
 c.pose={x,z}
}
test('wall notes are local to their board, moderated, and independent of loose finds',async t=>{
 const {client,walk,one}=fixture(t),a=client(),b=client(),site=boards[0],board=site.id
 await a.call('start');a.connect()
 await a.call('board',{board},400)
 await a.call('pin',{board,text:'Too far'},400)
 arrive(a)
 await a.call('pin',{board:'missing',text:'Invalid'},400)
 const {created:item}=await a.call('pin',{board,text:'First'})
 await a.call('pin',{board,text:'Second'})
 await a.call('pin',{board,text:'Third'},400)
 assert.equal(a.items.find(o=>o.id===board).count,2)
 assert.ok(!a.items.some(o=>o.kind==='note'))
 assert.doesNotMatch(JSON.stringify(a.items),/First|Second/)
 await b.call('start');b.connect()
 b.pose={x:site.x-Math.sin(site.yaw),z:site.z-Math.cos(site.yaw)}
 await b.call('board',{board},400)
 await b.call('open',{item},400)
 arrive(b,boards[1])
 assert.equal((await b.call('board',{board:boards[1].id})).notes.length,0)
 arrive(b)
 assert.deepEqual((await b.call('board',{board})).notes.map(n=>n.body),['Second','First'])
 await b.call('reply',{item,text:'Hello!'})
 await b.call('heart',{item})
 assert.equal(one('SELECT expires FROM objects WHERE id=?',item).expires,null)
 assert.equal((await a.call('open',{item})).entries[0].body,'Hello!')
 await b.call('report',{item})
 assert.equal((await b.call('board',{board})).notes.length,0)
 report(walk,'hide/'+item+'/')
 assert.equal((await a.call('board',{board})).notes.length,1)
 await a.call('pin',{board,text:'After moderation'})
})
test('a guest merge preserves the personal pin limit without losing history',async t=>{
 const {client,out}=fixture(t),board=boards[0].id,email='guest@example.org'
 for(const mode of ['register','login']){
  const c=client()
  await c.call('start');arrive(c);c.connect()
  for(const text of ['First','Second'])await c.call('pin',{board,text:mode+' '+text})
  await c.call('sendCode',{email,mode})
  await c.call('verifyCode',{mode,code:out.at(-1).code,merge:true})
  if(mode==='login'){
   c.connect()
   assert.equal((await c.call('book')).history.length,4)
   assert.deepEqual((await c.call('board',{board})).notes.map(n=>n.body),['login Second','login First'])
  }
 }
})
test('pins outlast loose notes and survive a SQLite restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'homewood-board-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const {client,walk}=fixture(t,dir),a=client(),board=boards[0].id
 await a.call('start');arrive(a);a.connect()
 await a.call('note',{text:'Temporary'})
 await a.call('pin',{board,text:'Still here'})
 walk.close()
 const later=Date.now()+10*day
 t.mock.method(Date,'now',()=>later)
 const b=fixture(t,dir).client()
 await b.call('start');arrive(b);b.connect()
 assert.equal((await b.call('board',{board})).notes[0].body,'Still here')
 assert.ok(!b.items.some(o=>o.kind==='note'))
})
test('full board keeps twelve active notes and archives only the oldest',async t=>{
 const {client}=fixture(t),board=boards[0].id,authors=[]
 for(let i=0;i<=boardSize;i++){
  const a=client()
  await a.call('start');arrive(a);a.connect()
  await a.call('pin',{board,text:'Note '+i})
  authors.push(a)
 }
 const {notes}=await authors[0].call('board',{board})
 assert.equal(notes.length,boardSize)
 assert.equal(notes.at(-1).body,'Note 1')
 const [old]=(await authors[0].call('book')).history
 assert.ok(old.expires>0&&old.expires<=Date.now())
 await authors[0].call('reply',{item:old.id,text:'Archived'},400)
})
test('reset requires a fresh, unchanged preview and archives only active gameplay',async t=>{
 const {client,walk,one}=fixture(t),a=client(),b=client(),board=boards[0].id
 const messages=[]
 a.ws.send=m=>messages.push(JSON.parse(m))
 await a.call('start');a.connect()
 const {created:item}=await a.call('note',{text:'On the ground'})
 const stale=report(walk,'world-preview')
 await b.call('start');b.connect()
 await b.call('reply',{item,text:'Keep this in our journals'})
 assert.ok(report(walk,'world-reset/'+stale.token).stale)
 assert.equal(report(walk,'world-reset'),null)
 await a.call('world-reset',{},400)
 a.pose.x+=8
 const {created:card}=await a.call('card',{text:'Journey'})
 await a.call('pickup',{item:card})
 arrive(a)
 await a.call('pin',{board,text:'A pin'})
 const badges=(await a.call('book')).badges
 const {token,...summary}=report(walk,'world-preview')
 assert.deepEqual(summary,{pins:1,notes:1,cards:3,held:1})
 assert.equal(report(walk,'world-reset/'+token).archived,5)
 assert.ok(report(walk,'world-reset/'+token).stale)
 assert.ok(messages.some(m=>m.worldReset))
 assert.equal(a.items.find(m=>m.id===board).count,0)
 assert.equal((await a.call('board',{board})).notes.length,0)
 assert.deepEqual(await a.call('summary'),{held:false,count:0})
 assert.deepEqual((await a.call('book')).badges,badges)
 assert.equal((await a.call('open',{item})).entries.length,1)
 assert.equal(one("SELECT count(*) n FROM objects WHERE kind='card' AND expires>? AND author IS NULL",Date.now()).n,2)
 assert.equal(one('SELECT count(*) n FROM people').n,2)
 const preview=report(walk,'world-preview'),later=Date.now()+61000
 t.mock.method(Date,'now',()=>later)
 assert.ok(report(walk,'world-reset/'+preview.token).stale)
})
