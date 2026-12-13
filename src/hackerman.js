// Surveyed center of the west portal. u follows the passage toward Wyman,
// v runs south along the Decker face. Heights are in the terrain datum.
const angle=Math.atan2(3.84,72.64),c=Math.cos(angle),s=Math.sin(angle)
export const hallPoint=(u,v)=>[11.99+c*u+s*v,310.05-s*u+c*v]
export const hallLocal=(x,z)=>[c*(x-11.99)-s*(z-310.05),s*(x-11.99)+c*(z-310.05)]
export const hallID='w134681897'
export const landing=13.59,topStep=-10.55,bottomStep=-12.19,depth=20.62
export const opening=2.53,stairEdge=2.94,wallEnd=10.93
export const westCount=3,tread=(topStep-bottomStep)/westCount,rise=.16
// South doorway and steps along the covered walk (w992710504).
export const southDoor={x:28.61,z:345.64,level:13.117}
export const southFlight={top:southDoor.level,start:2.56,width:1.99,steps:8,rise:.108,run:.29925}
const southLocal=(x,z)=>[c*(x-southDoor.x)-s*(z-southDoor.z),s*(x-southDoor.x)+c*(z-southDoor.z)]
export const hallLights=[[-10.95,-3.49],[-10.95,3.49],[-6.3,20.7],[-6.3,-20.7],[22.7,-3.44]]
export const hallPassage=(x,z)=>Math.abs(hallLocal(x,z)[1])<opening-.39
export function hallObstacle(x,z){
 if(z>345&&z<351&&x>27&&x<31){
  const [u,v]=southLocal(x,z)
  return v<5.14&&v>0&&Math.abs(Math.abs(u)-.807)<.21
 }
 if(x< -3||x>38||z<287||z>334)return false
 const [u,v]=hallLocal(x,z),a=Math.abs(v)
 if(u>topStep-.56&&u<topStep+.23&&a>stairEdge-.25&&a<wallEnd+.46)return true
 if(u>bottomStep-.23&&u<topStep+.28&&Math.abs(a-stairEdge+.19)<.24)return true
 if(u>topStep&&u<-.08&&Math.abs(a-3.37)<.23&&u> -7.68)return true
 return hallLights.some(([p,q])=>(p-u)**2+(q-v)**2<.19)
}

// The elevation grid samples every 7.4 m, too coarse to resolve the
// three risers. Use one profile for the brick surface and the walk camera.
export function deckLevel(u,v){
 const a=Math.abs(v)
 if(u<topStep || u>depth+5 || a>14)return -Infinity
 if(u<=0&&a>3.12){
  if(u> -7.51)return -Infinity
  return landing-.14*Math.max(0,a-8)
 }
 if(u>0&&a>opening+.03)return -Infinity
 return landing-.066*Math.max(0,u-depth)
}
export function hallFloor(x,z){
 if(z>345&&z<351&&x>27&&x<31){
  const [u,v]=southLocal(x,z),{top,start,width,rise,run,steps}=southFlight
  if(v>=-.1&&v<=start+steps*run&&Math.abs(u)<width/2)return top-rise*Math.max(0,Math.min(steps-1,Math.floor((v-start)/run)))
 }
 if(x< -2||x>39||z<295||z>325)return -Infinity
 const [u,v]=hallLocal(x,z)
 if(u>=bottomStep&&u<topStep&&Math.abs(v)<stairEdge)
  return landing-Math.min(westCount-1,Math.floor((topStep-u)/tread))*rise
 return deckLevel(u,v)
}

export function approach(data){
 const widths={w237172883:5.12,w237172892:6.24,w455591633:5.88,w455591634:5.88,w237172904:5.12,w194169483:3.05,w180508508:3.5}
 for(const path of data.paths)if(widths[path[3]])path[1]=widths[path[3]]
 // Keep the north/south path tucked behind the two brick walls.
 const cross=data.paths.find(p=>p[3]==='w194169483')
 if(cross)cross[0]=[cross[0][0],...[-14,0,13].map(v=>hallPoint(-9.03,v)),cross[0].at(-1)]
 for(const side of [-1,1]){
  const bed=[[-11.15,3.12],[-12.29,3.12],[-13.49,3.81],[-13.68,5.2],[-12.06,9.19],[-11.15,10.36]]
  data.beds.push([bed.map(([u,v])=>hallPoint(u,v*side)),[]])
  for(const [u,v,h] of [[-12,3.79,1.32],[-12.98,4.59,.61],[-12,4.96,.57],[-12.57,5.78,.65],[-12,6.26,.5],[-11.97,7.12,.55],[-11.75,7.87,.55],[-11.64,8.58,.46]])
   data.shrubs.push([...hallPoint(u,v*side),h,0])
  data.benches.push([...hallPoint(-4.91,side*2.69),angle+(side===1?Math.PI:0)])
  data.beds.push([[[-6.75,3.24],[-.09,3.24],[-.09,6.39],[-6.75,6.39]].map(([u,v])=>hallPoint(u,side*v)),[]])
  for(let i=0;i<6;i++)data.shrubs.push([...hallPoint(-5.85+i*.97,side*4.33),1.07+.08*Math.sin(i*3),0])
 }
}
