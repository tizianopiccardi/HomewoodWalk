import {muddPoint,muddLocal,muddLevel} from './terraces.js'
import {tunnelLocal,length} from './tunnel.js'
import {convexCut} from './garage.js'

export const muddID='w180508459'
export const muddCut=convexCut([[-3.97,-3.23],[3.97,-3.23],[3.97,6.96],[-3.97,6.96]].map(p=>muddPoint(...p)))
export const muddFront=(a,b)=>a[1]>-105&&b[1]>-105
export const bronzeSite=[69.30,-38.89]
export function courtObstacle(x,z){
 const a=x-bronzeSite[0],b=z-bronzeSite[1]
 return Math.abs(.46*a+.888*b)<2.03&&Math.abs(.888*a-.46*b)<1.64
}
export function courtFloor(x,z){
 const [u,v]=muddLocal(x,z)
 return Math.abs(u)<3.97&&v>=-3.23&&v<=6.96?muddLevel:-Infinity
}
// Apply before baking contact shadows and before creating walk blockers.
// A roof footprint includes covered pavement. Move the ground floor outline
// back to the glass line and keep the recess open to pedestrians.
export function prepareCourt(data){
 const hall=data.buildings.find(r=>r[7]===muddID)
 const left=hall[0].findIndex(([x,z])=>x===53.77&&z===-100.59)
 if(left<0)return
 hall[0].splice(left,4,...[[-3.85,0],[-3.85,-3.17],[3.85,-3.17],[3.85,0]].map(p=>muddPoint(...p)))
 for(const side of [-1,1])for(const v of [2.14,4.53]){
  data.benches.push([...muddPoint(3.27*side,v),.049-side*Math.PI/2])
 }
 data.shrubs=data.shrubs.filter(([x,z])=>{
  const [u,v]=muddLocal(x,z)
  if(Math.abs(u)<4.56&&v>-.3&&v<7.33)return false
  const [r,t]=tunnelLocal(x,z),d=Math.min(t,length-t)
  return !(Math.abs(r)<12.2&&d>=-.25&&d<5.6)
 })
}
