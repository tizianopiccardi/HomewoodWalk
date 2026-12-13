// Remsen–Mergenthaler. The south apron is two risers below the
// colonnade. On the opposite side a single 17-riser flight descends to
// the science court (OSM 991772980 / 966733866 and 3DEP returns).
import {convexCut} from './garage.js'
import {keyLocal,keyPoint,keyTop,keyBottom,keyApron} from './terraces.js'
import {masonryKit} from './site-masonry.js'
import {paint} from './geometry.js'
export const northWalk='w966733868'
const half=2.04,edge=11.46,span=6.24,depth=5.88,run=5.15
const rect=(w,a,b)=>convexCut([[-w,a],[w,a],[w,b],[-w,b]].map(p=>keyPoint(...p)))
export const northCuts=[rect(edge,0,depth),rect(half,-run,0),rect(7.07,depth,depth+.56)]
export const northPiers=[]
for(const v of [.45,depth-.45])for(const u of [-6,-3.6,-1.2,1.2,3.6,6]){
 const [x,z]=keyPoint(u,v)
 northPiers.push({u,v,x,z,radius:.33})
}
const near=(x,z)=>x>50&&x<78&&z>18&&z<34
export function northBlock(x,z){
 if(!near(x,z))return false
 const [q,v]=keyLocal(x,z),u=Math.abs(q)
 if(v<.25&&v>-run-.2&&Math.abs(u-half)<.4)return true
 if(v<.4&&v>-.46&&u>half)return true
 if(v>-.35&&v<depth+.27&&u>6.55){
  if(u<7.6||v<.9||v>depth-1&&Math.abs(u-8.92)>1.03)return true
 }
 return false
}
const height=(h,l,i,n)=>h-(h-l)*Math.min(n-1,Math.floor(i*n))/n
export function northFloor(x,z){
 if(!near(x,z))return -Infinity
 const [u,v]=keyLocal(x,z)
 if(v<0&&v>=-run&&Math.abs(u)<=half)return height(keyTop,keyBottom,-v/run,17)
 if(v>=0&&v<=depth&&Math.abs(u)<=edge)return keyTop
 if(v>depth&&v<=depth+.56&&Math.abs(u)<=7.07)return height(keyTop,keyApron,(v-depth)/.56,2)
 return -Infinity
}
export function drawNorth(B,tiles){
 const {block,rail,rod,quad,floor,finish,stone}=masonryKit(B,keyPoint,tiles)
 const y=keyTop,cap=y+4.18,copper=paint('#92a6a7'),dark=paint('#57696d')
 function flight(w,a,b,start,end,n){
  const pitch=(b-a)/n
  for(let i=0;i<n;i++){
   const v=a+i*pitch,t=v+pitch,h=height(start,end,(i+.5)/n,n)
   block(-w,w,v,t,18.3,h-.046,'plinth',paint('#d9d4c9'))
   const m=Math.ceil(w*1.18)
   for(let j=0;j<m;j++)block(-w+j*2*w/m+.003,-w+(j+1)*2*w/m-.003,v,t+Math.sign(pitch)*.014,h-.05,h)
  }
 }
 flight(half,0,-run,y,keyBottom,17)
 flight(7.07,depth,depth+.56,y,keyApron,2)
 floor(-edge,edge,0,depth,y,17)
 // Wide brick landing, continuous stone water table, and clear centre bay.
 for(const {u,v} of northPiers){
  const shaft=(a,b,r,t)=>rod([u,v,y+a],[u,v,y+b],r,stone,20,t)
  block(u-.33,u+.33,v-.33,v+.33,y,y+.18)
  shaft(.18,.29,.32,.26);shaft(.29,3.84,.252,.202)
  shaft(3.84,3.96,.24,.326);shaft(3.96,4.034,.33,.33)
  block(u-.34,u+.34,v-.34,v+.34,y+4.034,cap)
 }
 block(-6.61,6.61,-.12,depth+.12,cap,cap+.29)
 block(-6.61,6.61,-.19,depth+.19,cap+.29,cap+.4)
 for(const s of [-1,1]){
  block(s*half,s*edge,-.28,.015,17,y+.04,'brick')
  block(s*half,s*6.6,-.32,.01,y+.04,y+.16)
  rail(f=>[s*(half+.1+f*4.35),-.15,y+.15],33)
  block(s*half,s*(half+.35),-run,-.28,17,keyBottom+.05,'brick')
  for(let j=0;j<17;j++){
   const v=-run*j/17,t=-run*(j+1)/17,h=height(y,keyBottom,(j+.5)/17,17)
   block(s*half,s*(half+.33),v,t,18.5,h+.076,'brick')
   block(s*(half-.03),s*(half+.36),v,t,h+.076,h+.158)
  }
  rail(f=>[s*(half-.12),-run*f,y-(y-keyBottom)*f+.08],34)
  // Solid end pavilions surround the two outer round-headed openings.
  const part=(l,r,a,b,h,H,k='brick')=>block(s*l,s*r,a,b,h,H,k)
  part(6.61,edge,-5.47,.65,17,cap+.29)
  part(6.61,edge,-5.53,.65,cap+.29,cap+.4,'plinth')
  for(const [l,r] of [[6.61,7.55],[10.29,edge]]){
   part(l,r,.65,depth,y,cap)
   part(l-.03,r+.03,depth-.92,depth+.06,y,y+.29,'plinth')
   part(l-.04,r+.04,depth-.92,depth+.08,y+2.39,y+2.56,'plinth')
  }
  for(let j=0;j<24;j++){
   const arc=k=>[s*(8.92-1.37*Math.cos(k*Math.PI/24)),y+2.56+1.37*Math.sin(k*Math.PI/24)]
   const [a,h]=arc(j),[b,H]=arc(j+1)
   for(const v of [depth-.88,depth])quad('brick',[[a,v,h],[b,v,H],[b,v,cap],[a,v,cap]],undefined,[[a,h],[b,H],[b,cap],[a,cap]])
   quad('solid',[[a,depth-.88,h],[b,depth-.88,H],[b,depth,H],[a,depth,h]],stone)
  }
  part(6.61,edge,.65,depth+.07,cap,cap+.4,'plinth')
  part(6.61,edge,-5.58,depth+.14,cap+.4,cap+.56,'plinth')
  part(6.61,edge,-5.45,depth,cap+.56,cap+.59,'solid',dark)
  const ridge=depth/2,v=ridge+s*(ridge+.19)
  quad('solid',[[-6.61,v,cap+.4],[6.61,v,cap+.4],[6.61,ridge,cap+1],[-6.61,ridge,cap+1]],copper)
  for(let i=-12;i<=12;i++)rod([i*.53,v,cap+.41],[i*.53,ridge,cap+1.01],.023,dark)
 }
 finish()
}
