// Coordinates are walkable map destinations. Keep the answer off the client
// until the visitor gets close. Everyone follows the Baltimore calendar.
import {places} from '../src/places.js'
import {readFileSync} from 'node:fs'
import {segmentDistance,inRing} from '../src/geo.js'
const {buildings}=JSON.parse(readFileSync(new URL('../public/data/campus.json',import.meta.url)))
const catalog=buildings.map(([ring,,,name],i)=>{
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 return {id:'b'+i,title:name||'Campus annex '+(i+1),ring,
  left:Math.min(...xs)-10,right:Math.max(...xs)+10,top:Math.min(...zs)-10,bottom:Math.max(...zs)+10}
})
export const buildingsList=catalog.map(({id,title})=>({id,title}))
// Map viewpoints often sit across a path from the building they face.
const viewpoints=places.map(([title,x,z])=>({x,z,building:catalog.find(b=>b.title===title)})).filter(v=>v.building)
export function buildingAt({x,z}){
 for(const v of viewpoints)if((x-v.x)**2+(z-v.z)**2<=16)return v.building
 let nearest,dist=10
 for(const b of catalog){
  if(x<b.left||x>b.right||z<b.top||z>b.bottom)continue
  if(inRing(x,z,b.ring))return b
  for(let i=0;i<b.ring.length;i++){
   const d=segmentDistance(x,z,b.ring[i],b.ring[(i+1)%b.ring.length])
   if(d<dist){dist=d;nearest=b}
  }
 }
 return nearest
}
const spots=[
 ['Gilman Hall','A copper crown tells the time. Look out from the tall white columns.'],
 ['Breezeway','Between Ames and Krieger the wind whistles through white columns.'],
 ['The Beach','No sand, no surf, just a lawn with a seaside name.'],
 ['Mason Hall','Future students arrive here to get their first glimpse of campus.'],
 ['Homewood Museum','Find the old family home that lent the campus its name.'],
 ['Shriver Hall','At the south end of Wyman, I wait for the concert to start.'],
 ['Milton S. Eisenhower Library','I am on the quad side of a library named for a university president.'],
 ['Bloomberg Student Center','Follow the steps of the new student gathering place, south of the Beach.'],
 ['Keyser Quad','Look halfway between the clock tower and the library.'],
 ['Reclining Figure','Look for a sculpture taking a rest near the science buildings.'],
 ['East Gate','I guard the sunrise entrance on the Charles Street side.'],
 ['Homewood Field','Go north to where the Blue Jays play lacrosse.'],
 ['Brody Learning Commons','Find a place to study together just beside the library.'],
 ['Wyman Quad','The lawn south of the Breezeway leads to a concert hall.']
].map(([name,clue])=>{
 // Put the bird in the first-person view, clear of the Keyser postcard.
 const [title,u,v,yaw]=places.find(([label])=>label===name)
 const side=name==='Keyser Quad'?1.1:0
 const x=u-3.5*Math.sin(yaw)+side*Math.cos(yaw)
 const z=v-3.5*Math.cos(yaw)-side*Math.sin(yaw)
 return {title,x,z,yaw,clue}
})
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=t=>calendar.format(t)
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function mystery(now){
 const day=dayOf(now),index=Math.floor(Date.parse(day)/86400000)
 return {day,...spots[index%spots.length],edition:'Golden'}
}
export const stops=places.slice(0,-1).map(([title,x,z])=>({x,z,title}))
export const closest=p=>stops.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)
