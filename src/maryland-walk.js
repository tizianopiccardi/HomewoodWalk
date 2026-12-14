import {inRing,segmentDistance} from './geo.js'

// September 2017 views looking up from Croft and down from Shaffer.
// All distances refer to the surveyed top of the 22 risers. Positive u
// points north to Maryland Hall, positive v downhill to the east.
export const stairID='w237172881'
export const bollards=[[-1.95,9.43],[1.95,9.43],[9.2,10.25],
 ...Array.from({length:7},(_,i)=>[1.57+.044*i,12.46+2.84*i])]
export const gardenEdges=[
 [[-5.21,13.08],[-4.85,13.08],[-3.83,13.4],[-3.14,14.1],[-2.51,15.2],[-2.19,21.52],[-2.51,28.17],[-3.26,29.65],[-4.41,30.65],[-5.21,31.1]],
 [[11.74,13.1],[9.4,13.1],[8.55,13.51],[8.17,14.47],[8.17,26.7],[8.7,28.1],[11.72,28.6]]
]
export const racks=Array.from({length:6},(_,i)=>[2.73+i*1.1,-5.55])
export function prepareMarylandWalk(data,f){
 const {point,length}=f
 const pave=(l,r,a,b,kind='sidewalk',drift=0)=>{
  const ring=[[l,a],[r,a],[r,b],[l,b]].map(([u,v])=>point(u+drift*(v-length),v))
  data.land.push([ring,[],kind,'maryland-walk'])
 }
 pave(-6.8,11.6,length,length+3.3)
 pave(-6.8,-5.41,length+3.3,32)
 pave(-1.25,1.25,-3.4,0,'running')
 pave(1.92,8.91,-6.33,-3.81,'running')
 // Inlaid brick panels, with pale margins and crossbands on the same
 // draped surface. Leave the east branch at Croft intact.
 const start=length+3.3,end=31.54,run=(end-start)/14
 for(const s of [-1,1])pave(s*.56,s*.98,start,end,'sidewalk',.015)
 for(let i=0;i<14;i++){
  const v=start+run*i
  pave(-.56,.56,v,v+run-.31,'running',.015)
  pave(-.56,.56,v+run-.31,v+run,'sidewalk',.015)
 }
 if(!data.shrubs)return
 for(const edge of gardenEdges)data.beds?.push([edge.map(p=>point(...p)),[]])
 data.shrubs=data.shrubs.filter(([x,z])=>{
  if(x<99||x>112||z<240||z>256)return true
  const [u,v]=f.local(x,z)
  return !(u>1.33&&u<9.4&&v> -6.75&&v< -3.49)
 })
 const plant=(u,v,h,y)=>data.shrubs.push([...point(u,v),h,1,y,true])
 for(let j=0;j<7;j++){
  const v=1.09+j*1.11
  for(let i=0;i<8;i++)plant(2.08+1.08*i,v,.52+.15*Math.cos(3*i+j),bedLevel(f,v)-.14)
 }
 for(let i=0;i<10;i++)plant(3.23+i*.63,9.39,.42+.1*Math.cos(i*3),f.bottom+.34)
 for(const u of [3.98,6.29,8.67]){
  plant(u,8.72,.48,f.bottom+1.38)
  plant(u+.06,8.97,.43,f.bottom+1.08)
 }
 for(let i=0;i<14;i++){
  plant(-1.56,-.44-i*.73,.62+.14*Math.sin(i*3))
  if(i<4)plant(2.22+.09*Math.cos(i),-.04-i*.8,.77+.2*Math.sin(i*4))
 }
 for(let i=0;i<15;i++)plant(9.6,14.38+i*.87,.85+.21*Math.cos(i*2))
}
export const bedLevel=(f,v)=>f.top-.08-(f.top-f.bottom-1.42)*v/9
export function walkGrade(f,x,z,y){
 const [u,v]=f.local(x,z)
 if(u< -8||u>14||v< -3||v>20)return y
 const blend=Math.min(1,(u+8)/2,(14-u)/2,(20-v)/6,(v+3)/2)
 const h=f.top-.05-(f.top-f.bottom)*Math.min(1,Math.max(0,v/(f.length-.49)))
 return y+blend*(h-y)
}
export function walkObstacle(f,x,z){
 if(x<98||x>145||z<238||z>261)return false
 const [u,v]=f.local(x,z)
 if(v>-.15&&v<f.length+.09&&Math.abs(u)>f.half-.19&&u<11.65)return true
 if(u>2.63&&u<9.53&&v>=f.length&&v<10.19)return true
 if(v>12.8&&v<31.4&&Math.abs(u)>1.8){
  for(const edge of gardenEdges){
   if(inRing(u,v,edge)||edge.some((p,i)=>i&&segmentDistance(u,v,edge[i-1],p)<.33))return true
  }
 }
 if(v<0&&racks.some(([a,b])=>Math.abs(a-u)<.24&&Math.abs(b-v)<.62))return true
 if(v< -1.64&&v> -5.8&&u>8.38&&u<11.16&&Math.abs(Math.abs(v+3.72)-1.7)<.49)return true
 return bollards.some(([a,b])=>(a-u)**2+(b-v)**2<.094)
}
export function walkTitle(x,z){
 if(Math.hypot(x-189.18,z+76.39)<11)return 'Homewood Privy'
 const south=z+.049*(x-111)
 if(x>99&&x<154&&south>241.5&&south<259.6){
  if(south<249.6)return 'Maryland Hall'
  return x<120.2?'Shaffer Hall':'Croft Hall'
 }
}
