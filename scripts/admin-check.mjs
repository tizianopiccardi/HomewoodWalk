import sirv from 'sirv'
import {chromium} from 'playwright-core'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {randomBytes,pbkdf2Sync} from 'node:crypto'
import assert from 'node:assert/strict'
import {passport} from '../server/passport.mjs'
import {feedback} from '../server/feedback.mjs'
import {activity} from '../server/activity.mjs'
import {admin} from '../server/admin.mjs'
import {attachRoom} from '../server/room.mjs'
import {packPose} from '../src/protocol.js'
const password=randomBytes(18).toString('hex'),salt=randomBytes(24).toString('hex')
const config={salt,key:pbkdf2Sync(password,salt,600000,64,'sha256').toString('hex')}
let time=Date.now()-3600000
const stats=activity(null,()=>time)
for(let i=0;i<60;i++){
 const group=[]
 for(let j=0;j<3+Math.round(3*Math.sin(i*.28));j++){
  stats.record('sessions')
  const p={};group.push(p);stats.locate(p,{x:42+Math.sin(i)*12,z:75+Math.floor(i/20)*90})
 }
 time+=60000
 for(const p of group){stats.locate(p,null);stats.record('leave')}
}
const walk=passport(null,'http://localhost')
const inbox=feedback(),handle=admin(stats,config,inbox,walk)
const files=sirv('dist')
const server=createServer((req,res)=>{
 if(req.url==='/api/feedback')return inbox.handle(req,res)
 if(req.url==='/api/online')return res.end(JSON.stringify({online:stats.online}))
 if(req.url.startsWith('/admin'))return handle(req,res)
 files(req,res)
})
const stop=attachRoom(server,stats)
server.listen(0,'127.0.0.1');await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const b=await chromium.launch({channel:'chrome'}),errors=[]
const ws=new WebSocket(origin.replace('http:','ws:')+'/live',{origin})
try{
 await once(ws,'open')
 ws.send(JSON.stringify({name:'Check'}))
 const pose={x:44,z:72,y:21.15,yaw:1.52,flags:0}
 ws.send(packPose(pose));await once(ws,'message')
 for(const action of [{type:'dance',clip:2},{type:'cheer'},{type:'confetti'},{type:'firework'},{type:'firework'}])ws.send(JSON.stringify(action))
 ws.send(packPose({...pose,flags:1}));ws.send(packPose({...pose,flags:1}))
 const p=await b.newPage({viewport:{width:1320,height:820}})
 p.on('pageerror',e=>errors.push(e.message))
 let body
 p.on('request',req=>{if(req.url().endsWith('/stats'))body=req.postData()})
 await p.goto(origin+'/admin')
 const post=data=>fetch(origin+'/admin/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:data})
 assert.notEqual((await post('{}')).status,200)
 await p.screenshot({path:'/tmp/homewood-signin.jpg',quality:85})
 const login=async value=>{await p.fill('#password',value);await p.click('#submit')}
 await login('wrong')
 await p.getByText('Incorrect password.',{exact:false}).waitFor()
 await login(password);await p.waitForSelector('main',{timeout:6000})
 assert.ok(body&&!body.includes(password))
 assert.equal((await post(body)).status,401)
 for(const id of ['online','dances','cheers','confetti','jumps','fireworks'])assert.equal(await p.innerText('#'+id),'1',id)
 assert.equal(await p.innerText('#dancing'),'1 dancing')
 await p.waitForFunction(()=>document.querySelector('#hot').textContent.includes('Most time'))
 await p.screenshot({path:'/tmp/homewood-source.jpg',fullPage:true,quality:90})
 await p.click('#study')
 await p.waitForSelector('#review h3')
 assert.match(await p.innerText('#analysis'),/0 participants/)
 const download=p.waitForEvent('download')
 await p.click('#export')
 assert.match((await download).suggestedFilename(),/events.*jsonl/)
 await p.click('[data-period="7d"]')
 await p.getByText('Peak players per 2 hours',{exact:false}).waitFor()
 await p.setViewportSize({width:390,height:844})
 await p.click('#previewReset')
 await p.waitForSelector('#resetDialog[open]')
 assert.ok(await p.isDisabled('#confirmReset'))
 await p.click('#cancelReset')
 const starter=()=>walk.store.one('SELECT id FROM objects WHERE expires>? ORDER BY id',Date.now()).id
 const before=starter()
 await p.click('#previewReset')
 await p.fill('#resetWord','reset')
 assert.ok(await p.isDisabled('#confirmReset'))
 await p.fill('#resetWord','RESET')
 await p.screenshot({path:'/tmp/homewood-reset.jpg',quality:85})
 await p.click('#confirmReset')
 await p.waitForSelector('#resetStatus:text("World reset.")')
 assert.notEqual(starter(),before)
 await p.screenshot({path:'/tmp/homewood-source-mobile.jpg',fullPage:true,quality:85})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 ws.close()
 await p.waitForFunction(()=>document.querySelector('#online').textContent==='0',null,{timeout:8500})
 const visitor=await b.newPage()
 visitor.on('pageerror',e=>errors.push(e.message))
 let postBody
 visitor.on('request',r=>{if(r.url().endsWith('/api/feedback')&&r.method()==='POST')postBody=r.postData()})
 await visitor.goto(origin)
 await visitor.waitForSelector('#online[data-live=true]')
 await visitor.click('#enter')
 await visitor.waitForSelector('body.walk[data-ready]',{state:'attached',timeout:45000})
 await visitor.click('#info')
 await visitor.waitForSelector('#feedback #online')
 await visitor.fill('#message','Test note from the quad')
 await visitor.fill('#reply','demo@example.org')
 await visitor.click('#send')
 await visitor.getByText('Thank you!',{exact:false}).waitFor()
 assert.ok(postBody&&!postBody.includes('demo@example.org')&&!postBody.includes('Test note'))
 await p.getByText('Test note from the quad').waitFor()
 assert.ok((await p.innerText('#messages')).includes('demo@example.org'))
 await visitor.click('#dismiss')
 await visitor.click('#mapBtn')
 await visitor.waitForSelector('dialog[open] #online')
 await visitor.close()
 await p.click('#exit');await p.waitForSelector('#login')
 assert.deepEqual(errors,[])
 console.log('Private dashboard passed: wrong password, sign-in, replay rejected, counters, chart filters, mobile, live exit and logout')
}finally{walk.close();stop();ws.terminate();server.close();await b.close()}
