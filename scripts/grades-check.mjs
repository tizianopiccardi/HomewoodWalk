// Sample the terrain profiles of all in-bounds walks in both directions.
// A crest has to be higher than BOTH shoulders to count, excluding stairs,
// overpasses and the two-level Gilman passage.
import {readFileSync} from 'node:fs'
import {navigation} from '../src/walk.js'
import {campusTerrain} from '../src/terraces.js'
import {bridgeIds} from '../src/crossings.js'
import {inRing} from '../src/geo.js'
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'
import {agoraApproach} from '../src/agora.js'
import {prepareCourt} from '../src/science-court.js'
import {tunnelLocal,length} from '../src/tunnel.js'
const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data={...read('campus'),...read('planting'),...read('walkways'),walls:read('walls')}
const border=read('border')
for(const p of data.paths)p[1]=data.widths[p[3]]??p[1]
data.paths.push(...data.extra)
agoraApproach(data);prepareCourt(data);approach(data);entryPaths(data)
navigation(data,border)
const y=campusTerrain(read('terrain'),data).y
const results=[]
let paths=0,samples=0
for(const [points,,kind,id] of data.paths){
 if(['steps','stream','arterial','road','service'].includes(kind)||bridgeIds.has(id)||id==='w193901039')continue
 let offset=0
 const line=[]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[a,b]=points[i],d=Math.hypot(a-x,b-z)
  for(;offset<d;offset+=.5){
   const u=x+(a-x)*offset/d,v=z+(b-z)*offset/d
   const [s,t]=tunnelLocal(u,v)
   line.push(inRing(u,v,border)&&!(Math.abs(s)<12&&t> -6&&t<length+6)?[u,v,y(u,v)]:null)
  }
  offset-=d
 }
 if(!line.some(Boolean))continue
 paths++;samples+=line.filter(Boolean).length
 let worst=0,mark
 for(let i=1;i<line.length-1;i++){
  if(!line[i])continue
  const [x,z,h]=line[i],a=line[Math.max(i-7,0)],b=line[Math.min(i+7,line.length-1)]
  if(!a||!b)continue
  const rise=h-Math.max(a[2],b[2])
  if(rise<.3||rise<=worst)continue
  if(data.steps.spans.some(f=>{
   const [u,v]=f.local(x,z)
   return Math.abs(u)<f.half+.1&&v> -f.apron-.5&&v<f.length+.5
  }))continue
  worst=rise;mark={id,x,z,rise}
 }
 if(mark)results.push(mark)
}
console.log({paths,samples,crests:results.length})
for(const r of results.sort((a,b)=>b.rise-a.rise))console.log(r.id,...[r.x,r.z,r.rise].map(n=>n.toFixed(2)))
