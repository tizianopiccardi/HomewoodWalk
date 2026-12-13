import {database,id,day,check} from './passport-db.mjs'
import {mailCodes,localDelivery} from './passport-mail.mjs'
import {identity} from './passkey.mjs'
import {journal} from './journal.mjs'
import {buildingAt,distance,mystery} from './exploration.mjs'
import {cleanName} from '../src/protocol.js'
import {warpFlag} from '../src/protocol.js'
import {boards} from '../src/places.js'

const signals=new Set(['map_opened','invite_seen','invite_dismissed','hint_shown','passport_opened','prompt_shown',
 'prompt_dismissed','note_visible','card_visible','jay_visible','board_visible','selfie_saved','muted','chat_muted',
 'light_changed','idle_started','idle_ended','reading_seconds','tab_hidden','tab_visible','mobile','desktop'])
const retention=90*day
export function passport(dir,origin,deliver=localDelivery()){
 const store=database(dir)
 const {db,run,all,one,transaction}=store
 const users=new Set(),limits=new Map(),queue=[]
 const now=Date.now
 const version=process.env.HOMEWOOD_VERSION||'passport-1'
 const auth=identity(store,origin,change,mailCodes(store,deliver,throttle))
 const publicProfile=u=>({name:u.name,registered:!!u.registered,consent:!!u.consent,joined:u.joined,
  mailEnabled:!!deliver,byEmail:!!u.registered&&!!one('SELECT 1 FROM addresses WHERE owner=?',u.id)})
 const book=journal(store,track,stamp)
 let objects=[],boardCounts,lastLoad=0
 function track(p,type,object=null,peer=null,detail=null){
  if(!p?.user?.consent||queue.length>=4096)return
  const {user:u,pose}=p
  queue.push([now(),u.subject,p.session||null,type,object,peer?.user?.consent?peer.user.subject:null,
   pose?Math.round(pose.x/3)*3:null,pose?Math.round(pose.z/3)*3:null,users.size,p.near?.size||0,
   u.variant,u.registered,version,detail===null?null:JSON.stringify(detail)])
 }
 function flush(){
  if(queue.length)transaction(()=>{
   for(const row of queue)run('INSERT INTO events(at,actor,session,type,object,peer,x,z,online,nearby,variant,registered,version,detail) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',...row)
  })
  queue.length=0
 }
 function forget(u){
  flush()
  run('DELETE FROM events WHERE actor=? OR peer=?',u.subject,u.subject)
 }
 function erase(u){
  forget(u)
  transaction(()=>{
   run('DELETE FROM objects WHERE author=?',u.id)
   run('DELETE FROM entries WHERE author=?',u.id)
   run('DELETE FROM people WHERE id=?',u.id)
  })
  lastLoad=0
 }
 function change(u,key,mode,target,newKey){
  const fresh=one('SELECT * FROM people WHERE id=?',target)
  const p=[...users].find(q=>q.key===key)
  if(mode==='delete'){
   for(const q of users)if(q.user.id===u.id)q.user.consent=0
   erase(u)
  }else{
   track({user:fresh,session:mode==='login'?null:p?.session},mode==='register'?'account_created':mode)
   if(mode==='login'&&!one('SELECT id FROM people WHERE id=?',u.id)){
    for(const q of users)if(q.user.id===u.id)q.user.consent=0
    forget(u)
    lastLoad=0
   }
  }
  if(mode==='register'){
   for(const q of users)if(q.key===key){q.key=newKey;q.user=fresh}
   return
  }
  for(const q of users)if(q.key===key||(mode==='delete'&&q.user.id===u.id)||(!auth.read(q.key)&&q.user.id===u.id)){
   leave(q)
   q.ws.close(4001,'Profile updated')
  }
 }
 function send(p,fields){
  if(p.ws.readyState===1&&p.ws.bufferedAmount<65536)p.ws.send(JSON.stringify({type:'passport',...fields}))
 }
 function stamp(p,badge,title){
  if(!users.has(p)||p.badges.has(badge))return false
  const at=now()
  p.badges.add(badge)
  if(!run('INSERT OR IGNORE INTO stamps VALUES(?,?,?,?)',p.user.id,badge,title,at).changes)return false
  track(p,badge.startsWith('b')?'building_discovered':'stamp',badge)
  send(p,{stamp:{badge,title,at}})
  return true
 }
 function join(p,key){
  const u=auth.read(key)
  if(!u)return
  Object.assign(p,{user:u,key,session:id(),start:now(),near:new Map(),badges:new Set(
   all('SELECT badge FROM stamps WHERE owner=?',u.id).map(b=>b.badge))})
  users.add(p)
  track(p,'session_started',null,null,{returning:u.seen>u.joined})
  if(u.seen>u.joined)track(p,'visitor_returned',null,null,{absenceMs:now()-u.seen})
  run('UPDATE people SET seen=? WHERE id=?',now(),u.id)
  send(p,{session:p.session})
  update(p,true)
 }
 function leave(p){
  if(!users.delete(p))return
  for(const [q,since] of p.near){
   track(p,'encounter_ended',null,q,{durationMs:now()-since})
   track(q,'encounter_ended',null,p,{durationMs:now()-since})
   q.near.delete(p)
  }
  if(![...users].some(q=>q.user.id===p.user.id)){
   if(one('SELECT id FROM objects WHERE carrier=?',p.user.id))track(p,'card_abandoned')
   book.release(p.user.id)
   lastLoad=0
  }
  track(p,'session_ended',null,null,{durationMs:now()-p.start})
  run('UPDATE people SET seen=? WHERE id=?',now(),p.user.id)
  p.user=null
 }
 function update(p,force=false){
  if(!p.user)return
  const t=now(),pos=p.pose
  const moved=!p.previous||distance(p.previous,pos)>1
  if(!force&&t-p.updated<(pos.flags&warpFlag?200:700))return
  p.updated=t
  if(moved||force){
   const b=buildingAt(pos)
   if(b?.id!==p.building){
    if(p.building)track(p,'location_exited',p.building)
    p.building=b?.id
    if(b){track(p,'location_entered',b.id);stamp(p,b.id,b.title)}
   }
   if(moved&&pos.flags&warpFlag&&p.previous)track(p,'fast_travel')
   p.previous={x:pos.x,z:pos.z}
  }
  if(p.user.consent&&(!p.sample||t-p.sample>=3000&&distance(pos,p.samplePos)>1)){
   p.sample=t;p.samplePos={x:pos.x,z:pos.z};track(p,'position_sample')
  }
  if(!lastLoad||t-lastLoad>4000){
   objects=book.active()
   boardCounts=new Map(book.counts().map(({board,n})=>[board,n]))
   lastLoad=t
  }
  const jay=mystery(t)
  const items=[]
  for(const kind of ['note','card']){
   const near=objects.filter(o=>o.kind===kind&&o.expires>t&&!o.carrier&&distance(pos,o)<36)
    .sort((a,b)=>distance(pos,a)-distance(pos,b)).slice(0,kind==='note'?12:4)
   for(const {id,x,z,author} of near)if(!author||!one('SELECT 1 FROM blocks WHERE owner=? AND other=?',p.user.id,author))items.push({id,x,z,kind})
  }
  for(const {id,x,z,yaw,scale} of boards)if(Math.hypot(x-pos.x,z-pos.z)<48)
   items.push({id,x,z,yaw,scale,kind:'board',count:boardCounts.get(id)||0})
  if(distance(jay,pos)<36&&!p.badges.has('jay-'+jay.day))items.push({id:jay.day,x:jay.x,z:jay.z,yaw:jay.yaw,kind:'jay'})
  // Walking changes distances much more frequently than membership.
  items.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
  const state=JSON.stringify(items)
  if(p.state!==state){p.state=state;p.items=items;send(p,{items})}
 }
 function action(p,type,peer,info){
  if(!users.has(p))return
  track(p,type,null,peer,info)
  if(type==='mob_joined')stamp(p,'flash','Flash mob')
  if(type==='selfie'&&info?.audience>1)stamp(p,'photo','Campus photographer')
  if(type==='confetti_hit')stamp(p,'party','Confetti champion')
 }
 function tick(){
  const t=now()
  const list=[...users]
  for(let i=0;i<list.length;i++){
   const p=list[i]
   if(t-p.updated>3000)update(p)
   if(!p.user.consent)continue
   for(let j=i+1;j<list.length;j++){
    const q=list[j]
    if(!q.user.consent||q.user.id===p.user.id)continue
    const d=distance(p.pose,q.pose),start=p.near.get(q)
    if(d<=9&&!start){
     p.near.set(q,t);q.near.set(p,t)
     track(p,'encounter',null,q);track(q,'encounter',null,p)
    }else if(d>=12&&start){
     p.near.delete(q);q.near.delete(p)
     track(p,'encounter_ended',null,q,{durationMs:t-start});track(q,'encounter_ended',null,p,{durationMs:t-start})
    }
   }
  }
  flush()
 }
 function cleanup(){
  const t=now()
  for(const [k,v] of limits)if(v.until<t)limits.delete(k)
  for(const p of users)if(!auth.read(p.key)){leave(p);p.ws.close(4001,'Session expired')}
  book.tend()
  run('DELETE FROM tokens WHERE expires<?',t)
  run('DELETE FROM events WHERE seq IN (SELECT seq FROM events WHERE at<? ORDER BY at LIMIT 5000)',t-retention)
  for(const u of all('SELECT * FROM people WHERE registered=0 AND seen<? AND id NOT IN (SELECT owner FROM tokens) LIMIT 25',t-retention))erase(u)
 }
 function throttle(k,count,ms=60000){
  const t=now()
  let record=limits.get(k)
  if(!record||t>record.until){
   check(limits.size<16000,'Please try again shortly.',429)
   limits.set(k,record={until:t+ms,count:0})
  }
  check(++record.count<=count,'Slow down for a moment.',429)
 }
 function settings(u,d){
  if(typeof d.consent==='boolean'&&d.consent!==!!u.consent){
   if(!d.consent){
    for(const p of users)if(p.user.id===u.id){
     for(const other of p.near.keys())other.near.delete(p)
     p.near.clear()
    }
    forget(u);u.subject=id()
   }
   u.consent=Number(d.consent)
   run('UPDATE people SET consent=?,subject=? WHERE id=?',u.consent,u.subject,u.id)
   if(u.consent)track({user:u},'consent_granted')
   for(const p of users)if(p.user.id===u.id){p.start=now();p.sample=0}
  }
  const name=cleanName(d.name)
  if(name&&name!==u.name){
   if(u.name)track({user:u},'display_name_changed')
   u.name=name;run('UPDATE people SET name=? WHERE id=?',name,u.id)
  }
  for(const p of users)if(p.user.id===u.id)p.user=u
 }
 async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Content-Type','application/json')
  res.setHeader('X-Content-Type-Options','nosniff')
  try{
   check(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json','This request is unavailable.',403)
   const ip=req.socket.remoteAddress==='127.0.0.1'&&process.env.CREDENTIALS_DIRECTORY?req.headers['x-homewood-client']||'proxy':req.socket.remoteAddress
   throttle('api'+ip,600)
   const chunks=[]
   let n=0
   for await(const chunk of req){n+=chunk.length;check(n<=16384,'Too long.',413);chunks.push(chunk)}
   let data
   try{data=JSON.parse(Buffer.concat(chunks))}catch{}
   check(data&&typeof data.action==='string')
   const a=data.action,key=auth.digest(req)
   let u=auth.read(key)
   if(!u&&a==='start'){
    throttle('new'+ip,60)
    u=auth.guest(res)
   }
   check(u,'Reload to start a session.',401)
   const p=[...users].find(q=>q.key===key&&q.session===data.session)
   let result
   if(['sendCode','verifyCode'].includes(a)){
    throttle('auth'+ip,40)
    result=await auth.email(u,key,res,ip,data)
   }else if(['challenge','verify'].includes(a)){
    throttle('auth'+ip,40)
    result=await auth.keys(u,key,res,data)
   }else if(a==='start'||a==='settings'){
    if(a==='settings')settings(u,data)
    result=publicProfile(u)
   }else if(a==='logout'||a==='delete'){
    check(a==='logout'||!u.registered)
    auth.issue(res,null,key);change(u,key,a,u.id);result={}
   }else if(a==='export'){
    throttle('export'+u.id,3)
    flush()
    result={...publicProfile(u),...book.book(u),
     posts:all('SELECT kind,body,at,x,z FROM objects WHERE author=?',u.id),
     responses:all('SELECT kind,body,at,x,z FROM entries WHERE author=?',u.id),
     events:all('SELECT at,type,x,z,detail FROM events WHERE actor=? ORDER BY seq DESC LIMIT 10000',u.subject)}
   }else if(a==='summary'){
    result={held:!!one('SELECT 1 FROM objects WHERE carrier=? AND hidden=0 AND expires>?',u.id,now()),
     count:one('SELECT count(*) n FROM mail WHERE owner=? AND opened=0',u.id).n}
   }else if(a==='book'){
    throttle('book'+u.id,60)
    result={...publicProfile(u),...book.book(u)}
    track(p,'passport_opened')
   }else{
    check(p,'Waiting for your walk to connect. Try again in a moment.',409)
    throttle('post'+u.id,90)
    if(['note','pin','card','reply','drop','report'].includes(a)){
     throttle('write'+u.id,12)
     throttle('posts'+ip,60)
    }
    result=book.act(u,p,data)
    if(!['open','board','readMail','hint','save','reply'].includes(a)){
     lastLoad=0
     update(p,true)
    }
   }
   res.end(JSON.stringify(result))
  }catch(e){
   if(!e.status)console.error('Passport request failed',e.code||e.name)
   res.writeHead(e.status||500).end(JSON.stringify({error:e.status?e.message:'Please try again.'}))
  }
 }
 function signal(p,d){
  if(!users.has(p)||!signals.has(d.kind))return
  const object=p.items?.find(o=>o.id===d.item)
  if(d.kind.endsWith('_visible')&&d.kind!=='tab_visible'&&!object)return
  if(p.signalSince==null||now()-p.signalSince>10000){p.signalSince=now();p.signals=0}
  if(++p.signals>50)return
  track(p,d.kind,object?.id||null,null,Number.isInteger(d.value)&&Math.abs(d.value)<=86400?d.value:null)
 }
 const safe=fn=>()=>{try{fn()}catch(e){console.error('Passport maintenance failed',e.code||e.name)}}
 const timer=setInterval(safe(tick),2000).unref(),prune=setInterval(safe(cleanup),60000).unref()
 function close(){
  clearInterval(timer);clearInterval(prune)
  for(const p of users)leave(p)
  flush();db.close()
 }
 function resetWorld(token){
  const result=book.resetWorld(token)
  if(result.archived!=null){
   lastLoad=0
   for(const p of users){
    send(p,{worldReset:true})
    update(p,true)
   }
  }
  return result
 }
 return {handle,join,leave,update,action,signal,digest:auth.digest,close,store,flush,resetWorld}
}
