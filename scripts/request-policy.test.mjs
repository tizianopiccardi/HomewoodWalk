import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {randomBytes} from 'node:crypto'
import {admin} from '../server/admin.mjs'
import {feedback} from '../server/feedback.mjs'

async function request(handler,url,payload){
 const req=Readable.from(payload?[JSON.stringify(payload)]:[])
 Object.assign(req,{method:payload?'POST':'GET',headers:{'content-type':'application/json'},url,socket:{remoteAddress:'127.0.0.1'}})
 const res={setHeader(){},writeHead(code){this.status=code;return this},end(){}}
 await handler(req,res)
 return res.status
}

test('Dashboard stays disabled without a configured credential',async()=>{
 const handle=admin({},null)
 for(const url of ['/admin','/admin/challenge','/admin/stats'])
  assert.equal(await request(handle,url),404)
})
test('Feedback rejects malformed envelopes and caps submissions per minute',async()=>{
 const inbox=feedback()
 const envelope={pub:randomBytes(65).toString('base64'),iv:'AA==',data:'AA=='}
 for(let i=0;i<5;i++)assert.equal(await request(inbox.handle,'/api/feedback',envelope),400)
 assert.equal(await request(inbox.handle,'/api/feedback',envelope),429)
 assert.equal(inbox.page(0).count,0)
})
