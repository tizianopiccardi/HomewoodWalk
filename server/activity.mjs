import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'

// Only counters leave the live room. Time spent is integrated across minutes
// so a visitor who is still connected counts in every interval they occupy.
const minute=60000,week=10080
const fields=['sessions','dances','cheers','confetti','fireworks','jumps','visitorMs']
function empty(at,peak=0){
 return {at,peak,sessions:0,dances:0,cheers:0,confetti:0,fireworks:0,jumps:0,visitorMs:0}
}
export function activity(dir,now=Date.now){
 const file=dir&&join(dir,'activity.json')
 let since=now(),last=since,rows=[],online=0,dancing=0,dirty=false
 const occupants=new Map(),locations=new WeakMap()
 // Integrate occupancy when a cell changes, including idle time. Only
 // anonymous minutes and grid totals persist. Never interpolate a warp.
 function locate(player,pose){
  const id=pose?(Math.floor(pose.z/12)+100)*200+Math.floor(pose.x/12)+100:undefined
  const old=locations.get(player)
  if(id===old)return
  advance(now())
  if(old!==undefined){
   const n=occupants.get(old)-1
   if(n)occupants.set(old,n)
   else occupants.delete(old)
  }
  if(id===undefined)locations.delete(player)
  else{locations.set(player,id);occupants.set(id,(occupants.get(id)||0)+1)}
 }
 if(file){
  try{
   const saved=JSON.parse(readFileSync(file,'utf8'))
   since=saved.since;rows=saved.rows
  }catch(e){if(e.code!=='ENOENT')throw e}
 }
 function bucket(time){
  const at=Math.floor(time/minute)
  if(rows.at(-1)?.at!==at){
   rows.push(empty(at,online))
   while(rows[0].at<=at-week)rows.shift()
  }
  return rows.at(-1)
 }
 function advance(t){
  last=Math.max(last,t-week*minute)
  while(online&&last<t){
   const row=bucket(last)
   const end=Math.min(t,(row.at+1)*minute)
   row.visitorMs+=online*(end-last)
   row.heat??={}
   for(const [id,count] of occupants)row.heat[id]=(row.heat[id]||0)+count*(end-last)
   last=end;dirty=true
  }
  last=t
  while(rows.length&&rows[0].at<=Math.floor(t/minute)-week){rows.shift();dirty=true}
 }
 function record(type){
  const t=now()
  advance(t)
  const row=bucket(t)
  if(type==='sessions')row.peak=Math.max(row.peak,++online)
  if(type==='leave')online--
  if(type==='dances')dancing++
  if(type==='stop')dancing--
  if(type!=='leave'&&type!=='stop')row[type]++
  dirty=true
 }
 function summary(range){
  const t=now()
  advance(t)
  const [n,step]=range==='7d'?[84,120]:range==='24h'?[48,30]:[60,1]
  const start=Math.floor(t/minute)-step*n+1
  const series=Array.from({length:n},(_,i)=>empty(start+step*i))
  const total=empty(start)
  const cells=new Map()
  for(const row of rows){
   const cell=series[Math.floor((row.at-start)/step)]
   if(!cell)continue
   cell.peak=Math.max(cell.peak,row.peak)
   total.peak=Math.max(total.peak,row.peak)
   for(const k of fields){cell[k]+=row[k]||0;total[k]+=row[k]||0}
   for(const id in row.heat)cells.set(+id,(cells.get(+id)||0)+row.heat[id])
  }
  series.at(-1).peak=Math.max(series.at(-1).peak,online)
  total.peak=Math.max(total.peak,online)
  const heat=Array.from(cells,([id,ms])=>[(id%200-100)*12+6,(Math.floor(id/200)-100)*12+6,ms])
  return {since,now:t,online,dancing,total,step,heat,series:series.map(({at,peak,sessions})=>[at*minute,peak,sessions])}
 }
 function save(){
  if(!file)return
  advance(now())
  if(!dirty)return
  try{
   writeFileSync(file+'.tmp',JSON.stringify({since,rows}),{mode:0o600})
   renameSync(file+'.tmp',file)
   dirty=false
  }catch(e){console.error('Cannot save activity totals',e.code)}
 }
 const timer=file&&setInterval(save,30000).unref()
 return {record,locate,summary,get online(){return online},close(){clearInterval(timer);save()}}
}
