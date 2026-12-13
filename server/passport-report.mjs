import {day} from './passport-db.mjs'

// Run only on explicit admin requests. Cap interactive work independently of
// the 90-day event count. A full export uses a fixed high-water mark.
export function report(walk,command){
 const {one,all,run,transaction}=walk.store
 walk.flush()
 if(command==='world-preview')return walk.resetWorld()
 const reset=/^world-reset\/([a-f0-9]{32})$/.exec(command)
 if(reset)return walk.resetWorld(reset[1])
 const page=/^export\/(\d{1,15})\/(\d{1,15})$/.exec(command)
 if(page){
  const end=Number(page[2])||one('SELECT coalesce(max(seq),0) n FROM events').n
  const events=all('SELECT * FROM events WHERE seq>? AND seq<=? ORDER BY seq LIMIT 500',Number(page[1]),end)
  return {end,events}
 }
 const action=/^(hide|resolve)\/([a-f0-9]{32})\/([a-f0-9]{32})?$/.exec(command)
 if(action){
  const [,verb,item,entry='']=action
  transaction(()=>{
   if(!run('UPDATE flags SET resolved=1 WHERE item=? AND entry=? AND resolved=0',item,entry).changes)return
   if(verb==='hide'){
    if(entry)run('UPDATE entries SET hidden=1 WHERE id=? AND item=?',entry,item)
    else run('UPDATE objects SET hidden=1,carrier=NULL,expires=? WHERE id=?',Date.now(),item)
   }
  })
 }else if(command!=='report')return null
 const flags=all(`SELECT f.item,f.entry,max(f.at) at,count(*) reports,
  CASE WHEN f.entry='' THEN o.body ELSE e.body END body,
  CASE WHEN f.entry='' THEN o.kind ELSE e.kind END kind
  FROM flags f JOIN objects o ON f.item=o.id LEFT JOIN entries e ON e.id=f.entry AND e.item=f.item
  WHERE f.resolved=0 AND o.hidden=0 AND (f.entry='' OR e.hidden=0)
  GROUP BY f.item,f.entry ORDER BY at DESC LIMIT 30`)
 const events=all('SELECT actor,session,type,at,peer FROM events ORDER BY seq DESC LIMIT 20001')
 const truncated=events.length>20000
 if(truncated)events.pop()
 const people=new Map(),sessions=new Set(),pairs=new Set(),counts=new Map()
 for(const {actor,session,type,at,peer} of events){
  if(!people.has(actor))people.set(actor,new Set())
  people.get(actor).add(Math.floor(at/day))
  if(session)sessions.add(session)
  if(peer&&type==='encounter')pairs.add([actor,peer].sort().join('-'))
  counts.set(type,1+(counts.get(type)||0))
 }
 const today=Math.floor(Date.now()/day)
 const returns=[1,7,30].map(n=>{
  let eligible=0,returned=0
  for(const dates of people.values()){
   const first=Math.min(...dates)
   if(today>first+n){eligible++;if(dates.has(first+n))returned++}
  }
  return {n,eligible,returned}
 })
 return {people:people.size,sessions:sessions.size,pairs:pairs.size,returns,flags,
  counts:[...counts].sort((a,b)=>b[1]-a[1]),truncated,total:events.length,since:events.at(-1)?.at}
}
