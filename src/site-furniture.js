import {rec} from './entrance-sites.js'
import mapped from './site-objects.json' with {type:'json'}
import {muddPoint,muddLocal} from './terraces.js'
import {tunnelPoint} from './tunnel.js'

// Locations with a clear visual reference but no corresponding point in
// the extract. These are estimates relative to the path and door axis.
export const extraBins=[tunnelPoint(2.7,-6.44),[69.14,-60.6],[69.1,-59.76],[96.7,150.74],[97.5,150.7]]
export const extraLights=[muddPoint(-12.1,5.4),muddPoint(12.1,5.4),[57.71,-39.6],[63.69,-39.84],[56.02,-69.5],[62.36,-69.84]]
export function placeFurniture(data){
 if(data.fixtures)return
 data.benches.push(...mapped.benches)
 data.bins.push(...mapped.bins,...extraBins)
 data.fixtures={hydrants:mapped.hydrants,lights:[...mapped.lights,...extraLights,...(data.entranceSites?[rec.point(-1.4,8.8),rec.point(7.7,11.4),rec.point(25.45,18.45)]:[])]}
 // The surveyed hydrant lies inside the new Charles Street stair rail.
 if(data.center)data.fixtures.hydrants=mapped.hydrants.map(p=>p[0]===284.35?[284.35,193.45]:p)
 for(const tree of data.trees){
  const [u,v]=muddLocal(...tree)
  if(Math.hypot(tree[0]-94.22,tree[1]-213.65)<.4)tree[2]=2.6
  if(v>0&&v<20&&Math.abs(u)<12){
   // Preserve the survey roots. The low clipped trees behind the hedges
   // and young trees in the approach do not span the whole entry.
   tree[2]=Math.min(tree[2],v<6?4.2:v<13?3.65:6.4)
  }
 }
 const positions=[...data.benches,...data.bins,...data.fixtures.hydrants,...data.fixtures.lights]
 data.shrubs=data.shrubs.filter(([x,z])=>!positions.some(([u,v,r])=>r===undefined?
  (u-x)**2+(v-z)**2<.53:
  Math.abs((x-u)*Math.cos(r)-(z-v)*Math.sin(r))<1.39&&Math.abs((x-u)*Math.sin(r)+(z-v)*Math.cos(r))<.82))
}
