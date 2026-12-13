// Keep map IDs for the reference viewer. Ship only transform data.
// Exclude footprints, plant trunks, centreline conflicts and duplicates.
import {readFileSync,writeFileSync} from 'node:fs'
import {hallLights,hallPoint} from '../src/hackerman.js'
import {inRing,segmentDistance} from '../src/geo.js'
const read=p=>JSON.parse(readFileSync(p+'.json'))
const {buildings,paths}=read('public/data/campus'),{trees}=read('public/data/planting')
const {benches,bins}=read('public/data/walkways')
const records=read('references/exterior/objects')
const used=[...benches,...bins,...hallLights.map(a=>hallPoint(...a)),[18.08,65],[18.86,81.3],[13.7,47],[16,99],[57.7,45],[60,97],[59.7,301.4],[94.4,301.3],[-17.4,398.91],[-38.52,399.12]]
const out={},kept=[]
for(const kind of ['benches','hydrants','bins','lights']){
 const seats=kind==='benches',r=seats?.68:kind==='bins'?.52:.4
 out[kind]=[]
 for(const [x,z,id] of records[kind]){
  const near=([u,v])=>Math.hypot(x-u,z-v)
  let yaw
  // Only bench pairs whose orientation can be tied to an approach.
  if(seats){
   if(x>91&&x<95&&z>197&&z<226)yaw=-1.522
   else if(x>58&&x<65&&z>-39&&z<4)yaw=x>61.81? -1.522:1.62
   else if(x>53&&x<67&&z>-53&&z< -47)yaw=z< -50?.049:-3.093
   else if(x>171&&x<180&&z>57&&z<71)yaw=z<65?.049:-3.093
   else if(x>68&&x<72&&z< -72&&z> -75)yaw=-3.093
   else if(x>58&&x<71&&z>34&&z<39)yaw=x>64? -1.522:1.62
   else if(x>37&&x<44&&z>101&&z<104)yaw=-3.093
   else if(x>30&&x<36&&z>40&&z<41)yaw=.049
   else continue
  }
  if(used.some(p=>near(p)<(seats?1.78:kind==='lights'?1.08:.73))||trees.some(p=>near(p)<(seats?1.15:.63)))continue
  if(buildings.some(([p])=>inRing(x,z,p)||p.some((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])<r)))continue
  if(paths.some(([p])=>p.some((v,i)=>i&&segmentDistance(x,z,p[i-1],v)<r+.12)))continue
  out[kind].push(seats?[x,z,yaw]:[x,z]);kept.push(id);used.push([x,z])
 }
}
writeFileSync('src/site-objects.json',JSON.stringify(out)+'\n')
writeFileSync('references/exterior/objects-used.json',JSON.stringify(kept)+'\n')
console.log(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.length])))
