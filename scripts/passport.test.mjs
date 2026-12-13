import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {passport} from '../server/passport.mjs'
import {report} from '../server/passport-report.mjs'
import {day} from '../server/passport-db.mjs'
import {mystery,buildingAt} from '../server/exploration.mjs'

function fixture(t){
 const origin='https://example.org',out=[]
 const walk=passport(null,origin,async(address,code,mode)=>out.push({address,code,mode}))
 t.after(()=>walk.close())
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
