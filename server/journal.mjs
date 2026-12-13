import {day,check,id} from './passport-db.mjs'
import {closest,distance,mystery,buildingsList} from './exploration.mjs'
import {cleanChat} from '../src/protocol.js'

export function journal(store,track,stamp){
 const {one,all,run}=store
 const active=()=>all('SELECT * FROM objects WHERE expires>? AND hidden=0',Date.now())
 const item=id=>one('SELECT * FROM objects WHERE id=? AND hidden=0',id)
 const blocked=(me,who)=>who&&one('SELECT 1 FROM blocks WHERE owner=? AND other=?',me,who)
 const names=who=>one('SELECT name FROM people WHERE id=?',who)?.name||'Homewood'
 function place(kind,body,x,z,author=null){
  const key=id(),now=Date.now()
  run('INSERT INTO objects(id,kind,author,body,x,z,at,expires) VALUES(?,?,?,?,?,?,?,?)',
   key,kind,author,body,x,z,now,now+(kind==='note'?2:14)*day)
  return key
 }
 function release(owner){
  run('UPDATE objects SET carrier=NULL,held=NULL WHERE carrier=?',owner)
 }
 function tend(){
  const now=Date.now()
  run('UPDATE objects SET carrier=NULL,held=NULL WHERE held<? OR expires<=? OR hidden=1',now-900000,now)
  run('DELETE FROM objects WHERE expires<?',now-90*day)
  if(!one("SELECT id FROM objects WHERE kind='card' AND hidden=0 AND expires>?",now)){
   place('card','Where would you take a friend on their first walk here?',43,72)
   place('card','Add one sentence to the story. The clock struck thirteen and the Jay took flight…',70.23,137.44)
  }
 }
 run('UPDATE objects SET carrier=NULL,held=NULL')
 tend()
 function book(u){
  const me=u.id,now=Date.now(),jay=mystery(now)
  const badges=all('SELECT badge,title,at FROM stamps WHERE owner=? ORDER BY at DESC',me)
  const history=all(`SELECT id,body,kind,expires,author=? mine,x,z FROM objects o WHERE hidden=0 AND
   (author=? OR carrier=? OR id IN (SELECT item FROM entries WHERE author=? AND hidden=0))
   AND NOT EXISTS(SELECT 1 FROM blocks WHERE owner=? AND other=o.author)
   ORDER BY max(at,coalesce((SELECT max(at) FROM entries WHERE item=o.id),0)) DESC LIMIT 60`,me,me,me,me,me)
  const carrying=one('SELECT id,body,x,z FROM objects WHERE carrier=? AND hidden=0 AND expires>?',me,now)
  return {badges,history,carrying,buildings:buildingsList,day:jay.day,edition:jay.edition,clue:jay.clue,
   hint:u.variant==='early'?jay.title:null,
   mail:all('SELECT id,item,body,at,opened FROM mail WHERE owner=? ORDER BY id DESC LIMIT 40',me)}
 }
 function detail(u,o){
  const rows=all(`SELECT * FROM entries WHERE item=? AND hidden=0 AND NOT EXISTS
   (SELECT 1 FROM blocks WHERE owner=? AND other=entries.author) ORDER BY at`,o.id,u.id)
  const me=u.id
  return {id:o.id,kind:o.kind,body:o.body,at:o.at,expires:o.expires,x:o.x,z:o.z,
   author:names(o.author),mine:o.author===me,system:!o.author,held:!!o.carrier,carrying:o.carrier===me,
   hearts:rows.filter(e=>e.kind==='heart').length,
   liked:rows.some(e=>e.kind==='heart'&&e.author===me),saved:rows.some(e=>e.kind==='save'&&e.author===me),
   entries:rows.filter(e=>['reply','leg'].includes(e.kind)).map(e=>({
    id:e.id,at:e.at,body:e.body,author:names(e.author),mine:e.author===me,x:e.x,z:e.z,place:e.x==null?null:closest(e).title}))}
 }
 function notify(me,o,body){
  run(`INSERT INTO mail(owner,item,at,body)
   SELECT owner,?,?,? FROM (SELECT author owner FROM objects WHERE id=? UNION SELECT author FROM entries
    WHERE item=? AND kind='leg' ORDER BY 1 LIMIT 64) AS recipient
    WHERE owner IS NOT NULL AND owner!=? AND NOT EXISTS(SELECT 1 FROM blocks b WHERE b.owner=recipient.owner AND b.other=?)`,
    o.id,Date.now(),body,o.id,o.id,me,me)
 }
 function act(u,p,d){
  const me=u.id,now=Date.now(),a=d.action,text=cleanChat(d.text),pos=p?.pose
  const log=(type,obj,detail)=>track(p,type,obj,null,detail)
  if(a==='readMail'){
   run('UPDATE mail SET opened=1 WHERE owner=?',me)
   log('journal_read')
   return {}
  }
  if(a==='hint'){log('hint_requested');return {hint:mystery(now).title}}
  if(a==='claim'){
   const jay=mystery(now)
   check(pos&&distance(jay,pos)<=5,'Walk a little closer to the Golden Jay.')
   const badge='jay-'+jay.day
   check(stamp(p,badge,jay.edition+' Jay · '+jay.title),'You already found today’s Jay.')
   log('jay_found',jay.day)
   return {title:jay.title,rank:one('SELECT count(*) n FROM stamps WHERE badge=?',badge).n}
  }
  check(!u.banned||['open','report','block','remove'].includes(a),'Posting is paused for this account.')
  if(a==='note'||a==='card'){
   check(pos&&text,'Write a short message first.')
   const nearby=active()
   check(!nearby.some(o=>!o.carrier&&distance(pos,o)<1.6),'Give the next find a little space. Walk a few steps.')
   check(nearby.filter(o=>distance(pos,o)<20).length<12,'This spot is full. Try another path.')
   check(nearby.length<500,'All campus places are taken right now.')
   check(nearby.filter(o=>o.author===me&&o.kind===a).length<(a==='note'?3:1),'Your active places are full. Retire one in your journal.')
   if(a==='card')check(nearby.filter(o=>o.kind==='card').length<16,'All 16 postcards are out. Help one along!')
   const key=place(a,text,pos.x,pos.z,me)
   log(a+'_placed',key)
   return {created:key}
  }
  const o=item(String(d.item))
  check(o&&!blocked(me,o.author),'This item is no longer available.')
  const own=o.author===me,live=now<o.expires,near=live&&!o.carrier&&pos&&distance(pos,o)<=5
  const known=own||o.carrier===me||one('SELECT 1 FROM entries WHERE item=? AND author=?',o.id,me)
  check(near||known,'Walk closer to open this.')
  const eid=typeof d.entry==='string'?d.entry:''
  const entry=eid&&one('SELECT * FROM entries WHERE item=? AND id=?',o.id,eid)
  check(!eid||entry)
  const author=entry?entry.author:o.author
  if(a==='report'||a==='block'){
   check(author&&author!==me)
   if(o.carrier===me&&o.author===author)release(me)
   if(a==='report')run('INSERT OR IGNORE INTO flags(reporter,item,entry,at) VALUES(?,?,?,?)',me,o.id,eid,now)
   run('INSERT OR IGNORE INTO blocks VALUES(?,?)',me,author)
   log(a,o.id)
   return {}
  }
  if(a==='remove'){
   check(author===me)
   if(entry)run("UPDATE entries SET hidden=1,body='' WHERE id=?",eid)
   else run("UPDATE objects SET hidden=1,body='',expires=?,carrier=NULL WHERE id=?",now,o.id)
   log('removed',o.id)
   return {}
  }
  if(a==='open'){
   run('UPDATE mail SET opened=1 WHERE owner=? AND item=?',me,o.id)
   log(o.kind+'_opened',o.id)
   return detail(u,o)
  }
  check(live,'This page has been archived.')
  const mark=(kind,body='',x=null,z=null)=>run('INSERT INTO entries(id,item,author,kind,body,at,x,z) VALUES(?,?,?,?,?,?,?,?)',id(),o.id,me,kind,body,now,x,z)
  if(o.kind==='note'){
   if(a==='reply'){
    check(text&&one("SELECT count(*) n FROM entries WHERE item=? AND kind='reply'",o.id).n<50,'Write a reply. Each thread holds 50 replies.')
    mark(a,text)
    notify(me,o,'New reply to your note')
    if(!own)stamp(p,'neighbor','Good neighbor')
   }else{
    check(['heart','save'].includes(a))
    if(run('DELETE FROM entries WHERE item=? AND author=? AND kind=?',o.id,me,a).changes){
     log(a+'_removed',o.id)
     return detail(u,o)
    }
    mark(a)
    if(a==='heart'&&!own){
     run(`UPDATE objects SET expires=min(at+?,at+?+(SELECT count(*) FROM entries WHERE item=? AND kind='heart' AND author!=?)*?) WHERE id=?`,
      7*day,2*day,o.id,o.author,day/4,o.id)
    }
   }
   log(a,o.id)
   return detail(u,item(o.id))
  }
  if(a==='pickup'){
   check(near,'Someone else has this card.')
   check(!one('SELECT id FROM objects WHERE carrier=?',me),'Deliver the postcard you are holding first.')
   run('UPDATE objects SET carrier=?,held=? WHERE id=?',me,now,o.id)
  }else{
   check(o.carrier===me&&now-o.held<900000&&pos,'This postcard has returned to its last stop.')
   if(a==='drop'){
    check(distance(pos,o)>=15,'Carry it at least 15 metres from the last stop.')
    check(text,'Add a line to the journey.')
    check(!active().some(b=>!b.carrier&&distance(pos,b)<1.6),'Take a few more steps to a clear spot.')
    check(active().filter(b=>!b.carrier&&distance(pos,b)<20).length<12,'Try a quieter spot.')
    mark('leg',text,pos.x,pos.z)
    const count=one("SELECT count(*) n FROM entries WHERE item=? AND kind='leg'",o.id).n
    run('UPDATE objects SET x=?,z=?,expires=?,carrier=NULL,held=NULL WHERE id=?',pos.x,pos.z,count>=40?now:now+14*day,o.id)
    notify(me,o,'Postcard stop '+count+' · '+closest(pos).title)
    stamp(p,'messenger','Campus messenger')
   }else{check(a==='return');release(me)}
  }
  log('card_'+a,o.id)
  return {}
 }
 return {act,tend,release,book,active}
}
