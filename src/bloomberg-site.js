import {site} from './entrance-sites.js'
import {segmentDistance} from './geo.js'

// Align with the long northeast edge of the surveyed footprint. u runs
// towards the power plant plaza, v towards the curved campus walk.
export const center=site(236.49,147.57,39.99,41.39)
export const centerID='w1423472449'
const {point,local}=center
const world=points=>points.map(p=>point(...p))
export const lower=8.94,upper=13.48,street=9.06
export const doors=[
 // u, v, outward direction in local coordinates, landing elevation
 [22,71.8,0,1,lower],[.25,43.4,-1,0,upper],
 [66,7.8,1,0,street],[81,33,1,0,8.55]
]

// Each roof has its own bay size and height. These estimates follow the
// finished aerial and street photographs, including the inset lower lobby.
// [left, right, near, far, elevation] in metres.
export const roofs=[
 [.25,14.6,0,13.6,20.8],[.25,14.6,13.6,28,22.3],
 [.25,14.6,28,40,21.28],[.25,14.6,40,51.2,19.54],[4.4,14.6,51.2,64.8,20.35],
 [14.6,26.6,0,10.5,19.46],[14.6,26.6,10.5,27,21.1],[14.6,26.6,27,42,23.45],
 [14.6,26.6,42,57,21.48],[14.6,26.6,57,71.8,19.27],
 [26.6,42.6,0,12.6,20.52],[26.6,42.6,12.6,24.6,19.6],
 [26.6,42.6,24.6,46.6,20.26],[26.6,42.6,46.6,60,19.3],[26.6,42.6,60,73,17.8],
 [42.6,52.55,0,16,18.8],[42.6,52.55,16,29,18.02],[42.6,52.55,29,43,19.5],
 [42.6,52.55,43,58,17.64],[42.6,52.55,58,73,16.18],
 [52.55,57.6,0,12.1,17.63],[57.6,66,3.5,12.1,15.45],
 [52.55,68.8,12.1,23,16.67],[52.55,68.8,23,40,17.78],
 [52.55,68.8,40,56,15.64],[52.55,68.8,56,67.7,14.23],
 [68.8,76,12.1,20.5,14.38],[68.8,81,20.5,34.6,13.55],[68.8,81,34.6,48.5,14.7]
]

// Cut shared walls at neighbouring roof heights. Only the exposed portions
// and clerestories need glass. Walk the exterior to get collision and map.
export function envelope(){
 const walls=[]
 for(const [l,r,a,b,top] of roofs){
  for(const [axis,side,offset,start,end] of [[0,0,l,a,b],[0,1,r,a,b],[2,0,a,l,r],[2,1,b,l,r]]){
   const k=2-axis
   const adjacent=roofs.filter(p=>p[axis+1-side]===offset&&p[k]<end&&p[k+1]>start)
   const cuts=[start,end,...adjacent.flatMap(p=>[p[k],p[k+1]]).filter(t=>t>start&&t<end)]
   const stops=[...new Set(cuts)].sort((x,y)=>x-y)
   const at=t=>axis?[t,offset]:[offset,t]
   for(let i=1;i<stops.length;i++){
    const x=stops[i-1],y=stops[i]
    const other=adjacent.find(p=>p[k]<=x&&p[k+1]>=y)
    if(other&&other[4]>=top)continue
    const forward=axis?!side:side
    walls.push({a:at(forward?x:y),b:at(forward?y:x),base:other?.[4],top})
   }
  }
 }
 return walls
}
export const walls=envelope()
function perimeter(){
 const edges=walls.filter(w=>w.base===undefined)
 const next=new Map(edges.map(({a,b})=>[String(a),b]))
 const contour=[]
 let p=edges[0].a
 for(let i=0;i<edges.length;i++){
  contour.push(p)
  p=next.get(String(p))
 }
 return world(contour)
}

// Two independent levels on the campus side. The old paths draped over
// pre-construction terrain and the lower route dipped below both doors.
const mainFlight=world([[6,67.5],[16,75]])
const sideFlight=world([[-.85,60.7],[-6.5,61.65]])
const streetFlight=[[282.05,199.55],[285.7,199.55]]
export const flights={
 'w1436590696':[28,upper,lower,1,1],
 'w1447051000':[21,upper,10.05,1,1],
 'bloomberg-charles-steps':[9,street,7.62,1,0]
}
export const lampSites=world([[-12,84.8],[-2,86.2],[7.4,84.6],[15.3,79.3],[26,79.5],[40,79],
 [1,68.6],[9.3,66.7],[62,69.1],[88,25],[90,42]]).concat([[280.8,193.5],[283.6,205.65]])
export const tables=[[.1,65.1,upper],[2.6,67.9,upper],[83.2,24.8,8.55],[86.1,39.4,8.55],[84.6,45,8.55]]
export const seat=(angle,d)=>[2+Math.sin(angle)*d,68+Math.cos(angle)*d]
export function centerObstacle(x,z){
 if(x<155||z<150||z>258)return false
 if(lampSites.some(([a,b])=>(x-a)**2+(z-b)**2<.1))return true
 const [u,v]=local(x,z)
 if(tables.some(([a,b])=>(u-a)**2+(v-b)**2<.81))return true
 return Math.abs(Math.atan2(u-2,v-68))<.335&&Math.abs(Math.hypot(u-2,v-68)-18.275)<.48
}
const landing=world([[14,71],[27,71],[27,77.65],[14,77.65]])
const terrace=world([[-1.8,55],[5,54],[9,65],[7.8,69],[1.6,69],[-1.8,63]])
const plaza=world([[80,20],[85,20],[90,24],[92,37],[90,46],[85,50],[80,50]])
const eastApron=[[277,193.9],[282.15,193.9],[282.15,205.2],[273.1,205.2],[273,199]]
export function prepareCenter(data){
 const record=data.buildings.find(r=>r[7]===centerID)
 if(!record||data.center)return
 data.center=true
 record[0]=perimeter()
 const paths=new Map(data.paths.map(p=>[p[3],p]))
 const set=(id,p,w,k='running')=>{
  const entry=paths.get(id)
  if(entry)entry.splice(0,3,p,w,k)
  else data.paths.push([p,w,k,id])
 }
 // Round the bend around the grass bank, retaining both mapped endpoints.
 const bend=paths.get('w237172877')[0]
 const arc=[bend[0]]
 for(let i=1;i<bend.length-1;i++)for(const j of [-1,1]){
  arc.push(bend[i].map((v,k)=>.75*v+.25*bend[i+j][k]))
 }
 arc.push(bend.at(-1))
 set('w237172877',arc,2.72)
 const south=paths.get('w1436590695')[0]
 set('w1436590695',[south[0],point(69.5,69.65),point(64,70.2),...south.slice(1)],2.75)
 set('w1436590696',mainFlight,2.52,'steps')
 set('w1447051000',sideFlight,2.14,'steps')
 set('w1447050997',world([[6,67.5],[3,65.65],[2,63.9],[1.1,60.7],[.13,57.06],[-1.94,43.5]]),2.45)
 set('w970453185',[point(-.15,43.4),...paths.get('w970453185')[0]],2.68)
 set('bloomberg-charles-steps',streetFlight,10.6,'steps')
 set('bloomberg-charles-approach',[[287.19,198.29],[286.4,199.55],[285.65,199.55]],3.6,'sidewalk')
 // Widen the existing Charles walk around the stairs without a second
 // coplanar sidewalk. Taper back into its surveyed width on either end.
 const sidewalk=[[285.81,183.16],[284.99,192],[285.7,205],[286.7,216],[288,225],
  [289.65,225],[290.2,216],[289.45,205],[288.6,192],[287.18,183.16]]
 data.land.push([sidewalk,[],'sidewalk','center-east'])
 set('center-plaza',[[279,202.8],[283,208.2],[283,216],[280.8,222],point(86,30)],2.8)
 set('center-south',world([[78.5,50.94],[81,50.9],[83.5,49.65],[84,47.4]]),2.8)
 for(const [id,ring] of [['lower',landing],['terrace',terrace],['east',eastApron],['plaza',plaza]]){
  data.land.push([ring,[],'running','center-'+id])
 }
 // Clear the new stair and the plaza path. Keep the trees on the planted banks.
 for(const tree of data.trees){
  if(segmentDistance(tree[0],tree[1],...streetFlight)<7.1){
   tree[1]=tree[1]<199.55?192.6:tree[1]>204?211.4:208.3
   if(tree[1]>204)tree[0]=279.45
   tree[2]=Math.min(tree[2],4.4)
  }
 }
 for(const [u,v,h] of [[-6,78,4.6],[3,76.3,3.6],[10,79.2,3.9],[29.7,80,4.1],[87.7,35,4.6]]){
  data.trees.push([...point(u,v),h,'sapling'])
  const bed=Array.from({length:16},(_,i)=>point(u+.64*Math.cos(i*Math.PI/8),v+.64*Math.sin(i*Math.PI/8)))
  data.beds.push([bed,[]])
 }
 for(const [u,v,h] of [[12,68.6,.8],[11.3,68.2,.56],[13,69.3,1.2],[14,70,.78],[17,78.6,.5],[26.1,78.5,.6]]){
  data.shrubs.push([...point(u,v),h,1])
 }
 const clear=data.paths.filter(p=>p[2]==='running'||Object.hasOwn(flights,p[3]))
 data.shrubs=data.shrubs.filter(([x,z])=>x<157||z<153||z>254||
  !clear.some(([p,w])=>p.some((a,i)=>i&&segmentDistance(x,z,a,p[i-1])<w/2+.5)))
 data.bins.push(point(27.6,78.5),point(28.36,78.5))
}

function fade(start,end,x){
 const t=Math.min(1,Math.max(0,(x-start)/(end-start)))
 return t*t*(3-2*t)
}
export function centerGrade(x,z,y){
 const [u,v]=local(x,z)
 const mix=(h,t)=>{y+=(h-.05-y)*t}
 // The terrace continues around the corner above a rounded lawn. Keep
 // the upper walk at the barn and the lower entry on separate planes.
 const crest=fade(-11,1,u)*fade(20,12,u)*fade(42,54,v)*fade(88,69,v)
 mix(upper,crest)
 mix(upper,fade(-6,-2.7,u)*fade(8,4,u)*fade(32,40,v)*fade(66,61,v))
 mix(lower,fade(9,15,u)*fade(39,28,u)*fade(65,70,v)*fade(93,80,v)*fade(222,216.5,z)*fade(211.5,206,x))
 return y
}
export function streetGrade(x,z,y){
 const east=fade(269,275,x)*fade(191,195,z)*fade(221,205,z)
 const t=Math.min(1,Math.max(0,(x-282.05)/3.65))
 const level=street+(7.62-street)*t*(1-fade(205,210,z)*fade(286.4,283,x))
 return y+(level-.05-y)*east*fade(294,287,x)
}
export function plazaGrade(x,z,y){
 const [u,v]=local(x,z)
 return y+(8.5-y)*fade(76,80,u)*fade(99,92,u)*fade(14,20,v)*fade(56,50,v)
}
