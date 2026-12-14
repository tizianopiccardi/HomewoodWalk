import {stairID,walkGrade} from './maryland-walk.js'
import {centerGrade,streetGrade,plazaGrade} from './bloomberg-site.js'
import {babbGrade} from './babb.js'
import {rec,cafe,rampLevel,latrobe,foot,turn} from './entrance-sites.js'
import {brodyGrade,dockGrade} from './service-courts.js'
import {refineTerrain,terrainSurface} from './geo.js'
import {underStairs,quadLocal,plazaHeight} from './breezeway.js'
import {length,tunnelLocal,deck} from './tunnel.js'

// Grades in metres relative to the project's 55 m datum. Sampled from
// the ground returns on each walk rather than the roofs and lower road.
const c=Math.cos(.049),s=Math.sin(.049)
export const gilmanPoint=(u,v)=>[-.77-s*u+c*v,73.72-c*u-s*v]
export const gilmanLocal=(x,z)=>[-s*(x+.77)-c*(z-73.72),c*(x+.77)-s*(z-73.72)]
export const keyPoint=(u,v)=>[63.97+c*u+s*v,24.74-s*u+c*v]
export const keyLocal=(x,z)=>[c*(x-63.97)-s*(z-24.74),s*(x-63.97)+c*(z-24.74)]
export const muddPoint=(u,v)=>[57.85+c*u+s*v,-100.8-s*u+c*v]
export const muddLocal=(x,z)=>[c*(x-57.85)-s*(z+100.8),s*(x-57.85)+c*(z+100.8)]
export const gilmanBase=21.7,sideFlights=[-27.7,28.05]
export const keyTop=21.32,keyBottom=19.06,keyApron=21.04,muddLevel=18.48
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
function fade(a,b,x){
 const t=ramp(a,b,x)
 return t*t*(3-2*t)
}
function quadGrade(x,z,raw){
 const [u,v]=keyLocal(x,z)
 // Keyser is almost level. Preserve drainage towards the south and east
 // and stop the lower ground behind the halls bleeding into the benches.
 const q=21.27-.004*(u+40)-.0027*(v-16)
 let y=mix(raw,q,fade(-57,-49,u)*fade(63,43,u)*fade(4,9,v)*fade(94,84,v))
 const [a,b]=quadLocal(x,z)
 y=mix(y,21.11,fade(17,11,Math.abs(a))*fade(-29,-23,b)*fade(-7,-12,b))
 const k=fade(18,11,Math.abs(u))*fade(-16,-9,v)*fade(18,9,v)
 y=mix(y,mix(keyBottom-.05,keyApron-.05,fade(-1,5,v)),k)
 // Gilman has a level upper walk, then five risers down to the quad.
 const [w,t]=tunnelLocal(x,z),d=Math.min(t,length-t)
 const [,depth]=gilmanLocal(x,z)
 const walk=mix(deck-.05,21.365,ramp(8.73,11.76,depth))
 const grade=mix(walk,q,fade(17,30,depth))
 const returnWall=fade(19,12,d)
 const left=mix(-8.5,-12.45,returnWall)
 const amount=fade(left-4,left,w)*fade(34,29,depth)*fade(1.5,4.05,d)
 // Bring the terrace up flush to both ends of the masonry bridge.
 const shoulder=fade(7,4.8,d)*fade(13,11.9,w)
 y=mix(y,mix(grade,deck-.05,shoulder),amount)
 return y
}
function muddGrade(x,z,raw){
 const [u,v]=muddLocal(x,z)
 return mix(raw,muddLevel-.05-.017*Math.max(0,v-4),fade(22,9,Math.abs(u))*fade(-11,-4,v)*fade(20,10,v))
}
export function campusTerrain(grid,data,spans=data.steps?.spans||[]){
 const ground=terrainSurface(underStairs(grid,terrainSurface(grid,data)),data)
 return refineTerrain(ground,gradePatches(ground,spans,data.center))
}

// One profile for the stone treads, terrain cut-outs, grass mask and camera.
export const lowerFlights=[0,...sideFlights].map(u=>({
 u,top:deck-gilmanBase,start:8.77,width:u===0?14.75:3.42,steps:5,rise:.093,run:.613,pickets:true
}))
export const gilmanPaving=[
 [-7.375,7.375,3.975,8.77,deck],[-7.375,7.375,11.835,17.15,21.415]
]
export const gilmanSlabs=[
 ...gilmanPaving,[-6.22,6.22,-6.8,.75],[-6.25,6.25,.75,3.975],
 ...lowerFlights.map(({u,width,start,steps,run})=>[u-width/2,u+width/2,start,start+steps*run])
].map(([l,r,a,b])=>[[l,a],[r,a],[r,b],[l,b]].map(p=>gilmanPoint(...p)))
export function gilmanBlock(x,z){
 if(x< -12||x>14||z<36||z>110)return false
 const [u,v]=gilmanLocal(x,z),q=Math.abs(u)
 if(v< -4.38&&q<6.52)return true
 if(Math.abs(v)<.87&&[1.77,5.25].some(a=>Math.abs(q-a)<.82))return true
 if(v<.81&&Math.abs(q-6.32)<.45&&v> -6.8)return true
 if(v>.5&&v<4.11&&Math.abs(q-6.06)<.23)return true
 if(Math.abs(v-8.79)<.35&&q>7.01&&q<16.17)return true
 return lowerFlights.some(f=>v>f.start-.22&&v<f.start+f.steps*f.run+.22&&Math.abs(Math.abs(u-f.u)-f.width/2+.19)<.23)
}

// Merge overlapping refinements on whole DEM cells. Otherwise two nearby
// stair flights would each draw a different surface in the shared cells.
function gradePatches(grid,spans,center){
 const boxes=[]
 function insert(left,top,right,bottom,fn){
  const {left:x,top:z,dx,dz}=grid
  let l=Math.floor((left-x)/dx),r=Math.ceil((right-x)/dx)
  let t=Math.floor((top-z)/dz),b=Math.ceil((bottom-z)/dz)
  const grades=[fn]
  for(let i=0;i<boxes.length;){
   const a=boxes[i]
   if(a.l>=r||a.r<=l||a.t>=b||a.b<=t){i++;continue}
   l=Math.min(l,a.l);t=Math.min(t,a.t);r=Math.max(r,a.r);b=Math.max(b,a.b)
   grades.push(...a.grades);boxes.splice(i,1);i=0
  }
  boxes.push({l,r,t,b,grades})
 }
 if(center){
  insert(168,171,211,221.9,centerGrade)
  insert(269,190,295,221,streetGrade)
  insert(246,215,290,250,plazaGrade)
 }
 insert(138,-256,208,-223,babbGrade)
 insert(118,91,172,163,brodyGrade)
 insert(-22,6,12,33,dockGrade)
 // Short vertical curves between the two intact shoulders of each
 // walk. In particular, the bare-earth grid carries a ridge across
 // the trail below the elevated drive at San Martin.
 for(const [x,z,a,b,h,k] of [
  [-163,116.3,-149.4,120.8,1.7,1.3],[-13.4,122.1,-20,110.9,16.2,15.6],
  [-311.94,441.83,-233.9,569,.08,6.12],[-45.9,109.9,-58.2,103.3,15.02,15.19],[-165.2,347.7,-152.6,355.8,6.4,6.9],
  [-212.1,-549.5,-219.8,-562.2,3.7,4.1],[-314.6,-202.3,-300.3,-205,-4.9,-4.7],
  [-164.5,-270.8,-155.6,-261.6,16.6,17.4],[-108.3,-562.6,-95.5,-555.1,21.7,21.5],
  [-228.5,60,-219.6,72.6,9.2,8.3],[-233.9,569,-213.4,602.4,6.12,7.3],
  [-192,-505.4,-198.9,-518.4,-3.2,-1.7],[-136.5,89.6,-128,88.8,9.1,9.3]
 ]){
  const l=Math.hypot(a-x,b-z),u=(a-x)/l,v=(b-z)/l
  insert(Math.min(x,a)-5,Math.min(z,b)-5,Math.max(x,a)+5,Math.max(z,b)+5,(X,Z,y)=>{
   const t=(X-x)*u+(Z-z)*v,d=Math.abs((X-x)*v-(Z-z)*u)
   const weight=fade(-1,2,t)*fade(l+1,l-2,t)*fade(4.5,1.55,d)
   return mix(y,mix(h,k,ramp(0,l,t)),weight)
  })
 }
 // The raised court drains through two stone channels along the tree
 // beds. The grade breaks under the gate wall, before the lower walk.
 insert(53,128,87,161,(x,z,y)=>{
  const [u,v]=quadLocal(x,z)
  const q=Math.abs(u)
  const bank=mix(plazaHeight(v)-.115,14.81,fade(22.98,23.45,v))
  const side=u>0?fade(10.85,9.44,q):fade(13.4,10.1,q)
  return mix(y,bank,fade(4,8,v)*fade(32,28.7,v)*side)
 })
 // Ames court meets the low end of the three steps onto Wyman.
 insert(21,134,52,159,(x,z,y)=>{
  const [u,v]=quadLocal(x,z)
  return mix(y,14.39,fade(-44,-42.7,u)*fade(-24,-25.5,u)*fade(11,12.5,v)*fade(25.2,24,v))
 })
 // Overlapping cells are merged newest first. Apply the broad quad
 // grade before the narrow path and service court adjustments above.
 insert(-24,6,131,135,quadGrade)
 insert(32,-114,84,-77,muddGrade)
 insert(62,297,95,331,shriverGrade)
 // The walk past Latrobe stays at the lower grade. Only the parallel
 // approach to the stairs climbs onto the raised garden terrace.
 insert(-5,168,41,219,(x,z,y)=>{
  const q=z+.05*(x-20)
  const [u,v]=latrobe.local(x,z)
  const low=14.13-.32*fade(4,21,v)-.32*fade(foot,2.23,u)
  const garden=fade(foot+.16,foot+.59,u)*fade(3,.4,u)*fade(2.92,3.24,v)
  const landing=fade(turn+.12,turn+.5,u)*fade(.85,.45,u)*fade(-.72,-.4,v)
  const terrace=mix(Math.max(garden,landing),fade(6,12,x)*fade(32,27,x),fade(11,16,v))
  // Under the first riser the pad hands off to a narrow strip of
  // foundation. Keep that strip clear of the parallel brick walk.
  const level=mix(low,15.13-.33*ramp(.33,.86,u)*fade(1,.4,v),terrace)
  return mix(y,level,fade(-5,2,x)*fade(41,32,x)*fade(170,177,q)*fade(216,206,q))
 })

 // The lower Chemistry service lane is separated from the upper footpath
 // by a retaining wall. Ground returns on the two sides differ by up to 6 m.
 insert(-20,-134,28,-43,(x,z,y)=>{
  const u=x-.0597*(z+70.87)-1.42,v=z+70.87+.0597*(x-1.42)
  const path=17.89+.038*Math.max(-3,Math.min(13,x))-.033*Math.max(0,v+1)
  const lower=fade(-.22,.64,u)*fade(-.3,.7,v)*fade(18,5,v)
  const court=mix(path,14.76,lower)
  const south=fade(-108,-104,z)*fade(-18,-10,x)*fade(27,17,x)*fade(-45,-53,z)
  y=mix(y,court,south)
  const lane=12.08+.015*(z+121)
  const along=x+8.76-.139*(z+110.18)
  const stairs=12.35+1.86*ramp(-121.33,-118.06,z)+1.87*ramp(-115.81,-112.1,z)+1.85*ramp(-110.18,-106.28,z)
  const north=mix(lane,stairs,fade(2.05,1.3,along))
  const level=mix(north,path,fade(-107.0,-106.36,z+.04*x))
  return mix(y,level,fade(-132,-122,z)*fade(-99,-103,z)*fade(-17,-11,x)*fade(14,8,x))
 })
 // Two 7-riser side flights and the four long treads below the glass lobby.
 insert(7,-310,61,-247,(x,z,y)=>{
  const [u,v]=rec.local(x,z)
  const mask=fade(-8,-3,u)*fade(39,34,u)*fade(-5,0,v)*fade(22,15.4,v)
  if(!mask)return y
  const side=21.33+1.01*ramp(-2.3,1.65,u)+1.11*ramp(3.65,7.77,u)
  const steps=23.4-.68*ramp(7.4,11.92,v)
  const entrance=mix(steps,rampLevel(v)-.1,fade(20,21.5,u))
  const bank=mix(side,21.3+.074*Math.max(0,u),fade(5.35,9+.29*u,v))
  const approach=mix(bank,entrance,fade(7.6-6*fade(7,14,v),8.25+1.68*fade(5,7.3,v),u))
  return mix(y,mix(approach,22.62,fade(27,32,u)*fade(0,5,v)),mask)
 })
 // The roof of the dining room is flush with the upper walk. Its glazed
 // south side opens at courtyard level one full storey below.
 insert(113,-214,150,-165,(x,z,y)=>{
  const [u,v]=cafe.local(x,z)
  const mask=fade(-17,-11,u)*fade(17,10,u)*fade(-20,-12,v)*fade(27,18.4,v)
  const upper=20.32-4.33*ramp(3,11.35,v)+.18*fade(11.35,15.4,v)*fade(-15,-9,u)
  const lower=mix(20.36,16.115,fade(-1.9,-.15,v))
  return mix(y,mix(upper,lower,fade(-7.58,-7.12,u)),mask)
 })
 for(const f of spans){
  const [l,t,r,b]=f.cut.bounds
  if(f.id===stairID)insert(106,237,132,262,(x,z,y)=>walkGrade(f,x,z,y))
  insert(l-5,t-5,r+5,b+5,f)
 }
 return boxes.map(({l,t,r,b,grades})=>{
  const fixed=grades.filter(fn=>typeof fn==='function'),flights=grades.filter(f=>f.cut)
  function grade(x,z,y){
   for(const fn of fixed)y=fn(x,z,y)
   let weight=0,level=0,strong=0
   for(const f of flights){
    const [l,t,r,b]=f.cut.bounds
    if(x<l-5||x>r+5||z<t-5||z>b+5)continue
    const [u,v]=f.local(x,z)
    const distance=Math.hypot(Math.max(0,Math.abs(u)-f.half),Math.max(0,-v-f.apron,v-f.length))
    // Extend the landing along the direction of travel. A sideways
    // extension would lift unrelated paths beside the stair.
    if(f.id==='w1003717875')continue // Fully supported by the Latrobe walls.
    const limit=f.id==='w455591599'?.42:1.65
    // Keep the first off-stair sample beneath the nosing. Otherwise
    // interpolation up a steep bank leaves an exposed vertical cut.
    const side=fade(limit,Math.min(.42,limit*.75),Math.abs(u)-f.half)
    const w=f.id==='w1038365904'?fade(.27,0,distance):fade(4.25,.55,distance)*side
    if(!w)continue
    const importance=w/(.08+distance*distance)
    level+=importance*(mix(f.top,f.bottom,ramp(0,f.length,v))-.05)
    weight+=importance;strong=Math.max(w,strong)
   }
   return weight?mix(y,level/weight,strong):y
  }
  return [grid.left+l*grid.dx+.01,grid.top+t*grid.dz+.01,
   grid.left+r*grid.dx-.01,grid.top+b*grid.dz-.01,fixed.includes(babbGrade)?24:flights.length?11:6,grade]
 })
}
function shriverGrade(x,z,y){
 const u=Math.abs(-c*(x-78.75)+s*(z-321)),t=-s*(x-78.75)-c*(z-321)
 const level=14.016-.156*ramp(6.58,13.75,t)-.5*ramp(13.75,15.27,t)
 return mix(y,level-.05,fade(14,8.5,u)*fade(.1,3.1,t)*fade(22,16,t))
}
