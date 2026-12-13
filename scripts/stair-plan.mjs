// Bake accepted landing pairs into a small runtime table. Reject roofs,
// curved routes, intersecting buildings and implausible returns. The report
// keeps the original measurements and records every rejected flight too.
import {readFileSync,writeFileSync} from 'node:fs'
import {campusTerrain} from '../src/terraces.js'
import {navigation} from '../src/walk.js'
import {approach} from '../src/hackerman.js'
import {entryPaths} from '../src/approaches.js'
import {prepareCourt} from '../src/science-court.js'
import {inRing} from '../src/geo.js'
import {customFlights} from './stair-ids.mjs'
const load=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={...load('campus'),...load('planting'),...load('walkways'),walls:load('walls')}
const border=load('border'),report=JSON.parse(readFileSync('references/exterior/routes.json'))
prepareCourt(d);approach(d);entryPaths(d)
const {free}=navigation(d,border)
const y=campusTerrain(load('terrain'),d,[]).y
const plan={},decisions={}
for(const [p,width,k,id] of d.paths){
 if(k!=='steps'||customFlights.has(id))continue
 const [count,dir,rail,material,a,b]=report.steps[id]||[]
 function reason(){
  if(!count)return 'No mapped count'
  if(p.length!==2)return 'Curved or multi-part flight'
  if(a==null||b==null)return 'Landing obscured'
  const [u,v]=p,[x,z]=u,[X,Z]=v
  if(!inRing(x,z,border)||!inRing(X,Z,border))return 'Parcel boundary'
  const length=Math.hypot(X-x,Z-z),rise=(b-a)*(dir==='down'?-1:1)/count
  if(rise<.072||rise>.205||length/count<.205||length/count>1.12)return 'Check gradient or count'
  if(Math.max(Math.abs(y(...u)-a),Math.abs(y(...v)-b))>1.45)return 'Multiple levels or steep terrain'
  for(let i=1;i<=7;i++)if(!free(x+(X-x)*i/8,z+(Z-z)*i/8))return 'Obstruction near landing'
  plan[id]=[count,a,b,rail==='yes'?1:0,material==='paving_stones'?1:0]
  return 'Measured stair profile'
 }
 decisions[id]=reason()
}
writeFileSync('src/stair-plan.json',JSON.stringify(plan,null,0)+'\n')
writeFileSync('references/exterior/stair-review.json',JSON.stringify(decisions,null,2)+'\n')
console.log(Object.keys(plan).length,'straight flights,',Object.values(plan).reduce((n,[m])=>m+n,0),'risers')
