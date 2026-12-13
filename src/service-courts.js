import {masonryKit} from './site-masonry.js'
import {paint} from './geometry.js'
import {tunnelPoint,tunnelLocal,length} from './tunnel.js'

const c=Math.cos(.049),s=Math.sin(.049)
const point=(u,v)=>[125.588+c*u+s*v,116.755-s*u+c*v]
const local=(x,z)=>[c*(x-125.588)-s*(z-116.755),c*(z-116.755)+s*(x-125.588)]
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t))
const plaza=21.45
const corners=[[-.1,-15.6],[38.4,-15.6],[38.4,.72],[-.1,.72]]
export const brodySlab=corners.map(p=>point(...p))
export const servicePaving=[
 [[-.5,0],[10.8,0],[10.8,10],[12.45,21.35],[17.2,36],[14,40],[6.1,37],[4.7,34],[4.7,22.4],[-1,22.4],[-1,7]].map(p=>point(...p)),
 [[-14,.2],[11,.2],[11,15],[4.3,20],[-2,22],[-7.5,21],[-14,14]].map(([u,v])=>tunnelPoint(u,length+v))
]
export function brodyGrade(x,z,y){
 const [u,v]=local(x,z)
 const lower=14.21-.97*mix(0,1,(v-4)/2.6)-.05*Math.max(0,v-6)
 const level=mix(plaza-.05,lower,(v+2)/1.8)
 const west=mix(-3,3.6,(v-21)/2)
 const east=v<0?38:12+Math.max(0,(v-12)*.29)
 return mix(y,level,mix(0,1,(v+22)/6)*mix(0,1,(42-v)/6)*mix(0,1,(u-west+4)/4)*mix(0,1,(east+4-u)/4))
}
export function dockGrade(x,z,y){
 const [u,t]=tunnelLocal(x,z),d=t-length
 const extent=mix(0,1,(d+1.4)/1.4)*mix(0,1,(23-d)/8)*mix(0,1,(u+17)/4)*mix(0,1,(15-u)/4)
 return mix(y,17.22-.019*Math.max(0,d-5),extent)
}
export function brodyFloor(x,z){
 const [u,v]=local(x,z)
 return u>=-.1&&u<38.4&&v>=-15.6&&v<.72?plaza:-Infinity
}
export function serviceBlock(x,z){
 if(x>123&&x<140&&z>114&&z<140){
  const [u,v]=local(x,z)
  return u>-.7&&u<11&&v>-.47&&v<1.05||u>-.9&&u<2.88&&v>=1&&v<21.37
 }
 if(x>-18&&x<8&&z>22&&z<31){
  const [u,t]=tunnelLocal(x,z)
  return u>7.1&&u<11.6&&t>length&&t<length+6.84||Math.abs(u+9.05)<1.31&&t>length&&t<length+1.12
 }
 return false
}
export function kriegerService(a,b){
 return [a,b].every(p=>{
  const [u,v]=local(...p)
  return u>=-.61&&u<=4.85&&v<22.1
 })
}
export function brodyService(a,b){
 return [a,b].every(p=>{
  const [u,v]=local(...p)
  return u<12.2&&v>.43&&v<21.5
 })
}

const frame=paint('#cfcec5'),dark=paint('#30383c'),steel=paint('#737d81'),door=paint('#344450')
export function drawBrody(B,tiles){
 const {block,rail,rod,wall,floor,finish}=masonryKit(B,point,tiles)
 // Carry the library plaza over the service level to a real retaining
 // wall. No triangles from the lower drive should climb over the coping.
 floor(-.1,38.4,-15.6,.72,plaza,10)
 block(-.12,10.82,-.18,.79,13.3,22.16,'brick')
 block(-.16,10.85,-.23,.84,22.16,22.31)
 block(-.67,2.6,.77,21.1,11.6,15.46,'brick')
 block(-.65,2.68,.77,21.16,15.46,15.73)
 rail(f=>[2.58,.85+f*20.18,15.73],119)
 rail(f=>[-.6+3.18*f,21.03,15.73],21)
 // The Krieger wing steps back at the service door. Keep the glazing,
 // sill courses and threshold on that wall's own datum.
 for(const [u,a,b,roof] of [[.01,-11.55,7.4,33.22],[-.57,7.4,22.04,27.15]]){
  for(const h of [20.76,26.53,32.51])if(h<roof)block(u-.06,u+.16,a,b,h,h+.17)
  for(const z of (u>0?[-9.8,-6.5,-3.2,2,5.4]:[9.22,12.9,16.51,20.15])){
   for(const h of [16.8,22.4,28.04]){
    if(h+3>roof||h<20&&(z<0||z===12.9))continue
    block(u-.04,u+.075,z-.91,z+.91,h-.05,h+2.97,'solid',frame)
    wall([u+.083,z-.82],[u+.083,z+.82],h,h+2.86,'glass')
    block(u-.07,u+.24,z-.99,z+.99,h-.16,h)
    block(u+.07,u+.122,z-.82,z+.82,h+1.44,h+1.51,'solid',frame)
   }
  }
 }
 block(-.61,-.46,11.26,14.58,15.72,19.17)
 block(-.47,-.4,11.4,14.44,15.73,19.02,'solid',steel)
 for(let i=1;i<17;i++)block(-.41,-.38,11.4,14.44,15.73+i*.19,15.75+i*.19,'solid',dark)
 for(const v of [7.18,19.01])rod([.13,v,15.73],[.13,v,26.8],.072,dark,10)
 // Brody's service elevation is recessed at the lower storeys.
 for(const [a,b] of [[[10.5,.48],[10.54,10.25]],[[10.54,10.25],[12.06,21.41]]]){
  const project=(t,d)=>[mix(a[0],b[0],t)-d,mix(a[1],b[1],t)]
  wall(project(0,.07),project(1,.07),11.4,15.12,'plinth')
  for(const h of [15.12,20.66,26.93]){
   wall(project(0,.11),project(1,.11),h,h+.23,'plinth')
   if(h<26)wall(project(.07,.04),project(.93,.04),h+1.3,h+3.84,'glass')
  }
 }
 block(11.97,20.91,-2.35,-.21,24.73,24.94,'solid',steel)
 block(12,20.81,-.55,-.37,21.43,24.73,'solid',dark)
 for(let i=0;i<6;i++){
  const u=12.11+i*1.45
  wall([u,-.56],[u+1.36,-.56],21.56,24.62,'glass')
  if(i===2||i===3){
   const p=u+(i===2?1.21:.16)
   rod([p,-.63,22.24],[p,-.63,23.1],.026,frame)
  }
 }
 finish()
}
export function drawDock(B,tiles){
 const transform=(u,v)=>[-3.27+c*u+s*v,16.66-s*u+c*v]
 const {block,quad,rail,rod}=masonryKit(B,transform,tiles)
 block(0,9.31,0,7.38,14.5,18.41)
 block(-.12,9.31,-.12,7.47,18.41,18.65,'solid',frame)
 for(const x of [.21,8.89])for(const v of [.19,7.13]){
  block(x-.14,x+.14,v-.14,v+.14,18.64,21.99,'solid',frame)
  block(x-.24,x+.24,v-.24,v+.24,18.64,19.04)
 }
 for(const v of [.19,7.13])block(-.09,9.28,v-.13,v+.13,21.7,22.04,'solid',frame)
 for(const u of [.19,8.93])block(u-.14,u+.14,-.13,7.48,21.66,22.04,'solid',frame)
 const edge=(u,t,h=0)=>[u,-.34+7.96*t,22.05+Math.sin(Math.PI*t)*.77+h]
 for(let i=0;i<16;i++){
  const a=i/16,b=(i+1)/16
  quad('solid',[edge(-.35,a),edge(-.35,b),edge(9.28,b),edge(9.28,a)],dark)
  for(const x of [-.35,9.28]){
   quad('solid',[edge(x,a),edge(x,b),edge(x,b,-.16),edge(x,a,-.16)],steel)
   rod(edge(x,a,-.12),edge(x,b,-.12),.043,frame)
  }
 }
 rail(f=>[.14,.25+6.85*f,18.65],37)
 for(const x of [1.3,4.6,7.9])block(x-.41,x+.41,-.17,.05,18.1,18.59,'solid',dark)
 // Masonry return supporting the east end of the north arcade.
 const k=masonryKit(B,(u,t)=>tunnelPoint(u,length+t),tiles)
 k.block(7.2,11.35,0,6.73,16.6,21.86,'brick')
 k.block(7.12,11.41,0,6.81,21.67,21.88)
 for(const x of [7.2,10.68])k.block(x,x+.72,.14,6.76,21.87,26.26,'brick')
 k.block(7.13,11.41,5.97,6.78,25.37,26.24,'brick')
 k.block(7.07,11.46,5.93,6.85,26.21,26.37)
 k.block(-10.28,-7.85,.05,.24,17.48,21.07)
 k.block(-10.06,-8.07,.22,.26,17.53,20.82,'solid',door)
 k.block(-9.1,-9.03,.26,.31,17.53,20.82,'solid',dark)
 for(let i=0;i<3;i++)k.block(-10.35,-7.78,.17,1.3-i*.35,17.02,17.39+i*.12)
}
