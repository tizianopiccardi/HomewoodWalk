// Local axes are horizontal across each facade, then outward from the doors.
export function site(x,z,a,b){
 const d=Math.hypot(a,b),c=a/d,s=b/d
 return {
  point:(u,v)=>[x+c*u-s*v,z+s*u+c*v],
  local:(X,Z)=>[c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)],
  angle:Math.atan2(-s,c)
 }
}
export const rec=site(40.84,-263.78,-28.06,-23.25)
export const chemLanding=site(-8.89,-111.14,-.26,-1.92)
export const chemDoor={x:-11.75,z:-110.76,level:16.14}
export const cafe=site(131,-193.45,1,-.05)
export const house=site(194.91,-8.17,.798,-.603)
// The stair head is also the east end of the Latrobe ramp. Its two
// surveyed paths meet here, a level above the walk along the north side.
export const latrobe=site(28.01,181.69,2.23,-.1)
export const foot=-15.8,turn=-2.8
export const rampHeight=u=>15.18+.99*Math.min(0,(u-turn)/(turn-foot))
export const seatTop=23.5,patio=16.22,porch=22.028
export const seatStart=7.4,seatRun=1.13
export const tables=[[-5.55,13.8],[-4.1,16.78],[8.27,13.55],[8.2,16.64]]
const clamp=t=>Math.max(0,Math.min(1,t))
export const rampLevel=v=>seatTop-.68*clamp((v-5)/10.5)
export function seatHeight(u,v){
 const i=Math.floor((v-seatStart)/seatRun)
 const seated=i<3&&u>=10+i*.5&&u<=17.84+i*.49&&v>=seatStart+i*seatRun+.14
 return seatTop-.17*i+(seated?.36:0)
}
export function placesFloor(x,z){
 if(x>11&&x<29&&z>180&&z<186){
  const [u,v]=latrobe.local(x,z)
  if(u>=foot&&u<=0&&v>=-1&&v<=(u<turn?1:2.96))return rampHeight(u)
 }
 if(z< -260&&x>8&&x<53){
  const [u,v]=rec.local(x,z)
  if(v>=0&&v<=seatStart&&u>=7.76&&u<=21)return seatTop
  if(v>=seatStart&&v<seatStart+4*seatRun&&u>=10&&u<=21)
   return seatHeight(u,v)
  if(u>=21&&u<=26.6&&v>=0&&v<=15.5)return rampLevel(v)
 }
 if(x>120&&x<144&&z< -171&&z> -195){
  const [u,v]=cafe.local(x,z)
  if(u>=-7.1&&u<=10&&v>=0&&v<=18.4)return patio
 }
 if(Math.abs(x-195)<13&&Math.abs(z+8)<15){
  const [u,v]=house.local(x,z)
  if(Math.abs(u)<=3.53&&(v>=-11.32&&v< -8||v>7.9&&v<=10.75))return porch
 }
 if(x> -13&&x< -7&&z>-113&&z< -109){
  const [u,v]=chemLanding.local(x,z)
  if(Math.abs(u)<.97&&v<=1&&v>=-3.36)return chemDoor.level
 }
 return museumFloor(x,z)
}
export function entranceBlock(x,z){
 if(x>11&&x<30&&z>180&&z<195){
  const [u,v]=latrobe.local(x,z)
  if(u>foot-.22&&u<.12&&Math.abs(v+.91)<.32)return true
  if(u>foot-.22&&u<turn+.21&&Math.abs(v-.91)<.32)return true
  if(v>.8&&v<2.99&&(Math.abs(u-turn)<.32||u>-.32&&u<1.33))return true
  if(Math.abs(v-2.76)<.42&&u>=foot&&u<=turn)return true
  if(Math.abs(u-foot)<.42&&v>2.42&&v<11.7)return true
 }
 if(x>8&&x<60&&z< -250&&z> -320){
  const [u,v]=rec.local(x,z)
  if(u>32.02&&u<36.86&&v<17.32&&v>0)return true
  if(Math.abs(v-5.3)<.31&&(Math.abs(u+4.51)<.31||Math.abs(u+2.65)<.31))return true
 }
 if(x>116&&x<144&&z> -219&&z< -170){
  const [u,v]=cafe.local(x,z)
  if(v>=0&&v<11.36&&u>=-7.7&&u< -6.9)return true
  if(v<.34&&v> -12.4&&u> -7.32&&u<10.45)return true
  if(v>=1.96&&v<=14.83&&u> -3.88&&u<3.35)return true
  if(tables.some(([a,b])=>(u-a)**2+(v-b)**2<1.1))return true
 }
 if(x>180&&x<208&&z>-24&&z<7){
  const [u,v]=house.local(x,z)
  if(Math.abs(u)<3.88&&Math.abs(v)>7.5){
   if(Math.abs(v)<(v>0?8.43:8.56))return true
   if(Math.abs(v-(v>0?10.26:-10.84))<.45&&Math.abs(Math.abs(u)- (Math.abs(u)>1.9?2.97:.99))<.46)return true
  }
 }
 return false
}
export function onPortico(x,z){
 const [u,v]=house.local(x,z)
 return Math.abs(u)<4.12&&(v>8.4||v< -8.54)
}
export function prepareEntrances(data){
 if(data.entranceSites||!data.walls)return
 data.entranceSites=true
 // The first three mapped wall segments are built into the terrace.
 const terrace=data.walls.find(([id])=>id===1003726157)
 if(terrace)terrace[1]=terrace[1].slice(3)
 const clear=([x,z])=>{
  const [l,d]=latrobe.local(x,z)
  if(l>foot-1&&l<0&&d>1&&d<5)return false
  const [u,v]=rec.local(x,z),[a,b]=cafe.local(x,z)
  if(x>=-6.26&&x< -5.5&&z> -107.9&&z< -106.3)return false
  return !(u> -5&&u<36.4&&v> -10&&v<16||a> -10&&a<10.1&&b> -12&&b<18.9)
 }
 data.shrubs=data.shrubs.filter(clear)
 for(let i=0;i<13;i++)data.shrubs.push([...latrobe.point(foot+1.16+.88*i,3.96),1.19+.07*Math.cos(i*5),0])
 for(let i=0;i<6;i++)data.shrubs.push([...latrobe.point(foot+1.12,4.9+i*.87),1.02+.09*Math.sin(i*2),0])
 for(let i=0;i<9;i++)data.shrubs.push([...latrobe.point(foot+1.1+i*.96,1.79),.73+.14*Math.cos(i*4),0])
 data.trees=data.trees.filter(clear)
 data.trees.push([...cafe.point(-1.8,7),6.1,'landscape'],[...cafe.point(1.5,12.5),5.4,'landscape'])
 for(const [frame,start,end,front,back] of [
  [rec,2,9.5,5.9,9.2],[rec,7,12.5,9.5,11.5],[rec,27.4,34.9,2,12],
  [cafe,-3,2.7,3,14]
 ]){
  for(let i=start;i<end;i+=.98)for(let j=front;j<back;j+=.91){
   if(frame===rec&&i<14&&(j>7+i*.45||i>10))continue
   data.shrubs.push([...frame.point(i+.12*Math.cos(j*4),j+.12*Math.sin(i*3)),.77+.23*Math.sin(i+j),0])
  }
 }
 data.bins.push(...[8.98,9.8,10.62].map(v=>rec.point(25.88,v)),cafe.point(9.28,17.91))
 // Retain the high quadrangle above the service court and the stair string.
 data.walls.push(['chem-return',[[-7.15,-106.89],[11.64,-107.66]],.76],
  ['chem-stair',[[-8.39,-120.8],[-6.49,-107.02]],.67])
 data.walls.push(['cafe-wall',[[128.74,-170.92],[128.53,-174.93],[124.16,-174.71]],.55])
}

// Coplanar ribbons and lawn are removed over the complete masonry footprint.
const rectangle=({point},l,r,a,b)=>[point(l,a),point(r,a),point(r,b),point(l,b)]
export const entranceSlabs=[
 rectangle(cafe,-7.1,10,0,18.4),
 // Replace the narrow wedge of draped paving beside the stair with the
 // solid masonry return. Overlap the flight cut to avoid a hairline seam.
 rectangle(cafe,-7.65,-7.09,0,11.36),
 rectangle(rec,7.76,21,0,seatStart),
 rectangle(rec,10,21,seatStart,seatStart+4*seatRun),
 rectangle(rec,21,26.6,0,15.5),
 rectangle(latrobe,foot+.01,-.003,-.99,.99),
 rectangle(latrobe,turn+.01,-.01,.98,2.95)
]

export const museumStair=s=>s>0?{n:10,run:.218,width:1.74,bottom:20.29}:{n:8,run:.303,width:1.74,bottom:20.64}
export function museumFloor(x,z){
 if(Math.abs(x-195)>13||Math.abs(z+8)>15)return -Infinity
 const [u,v]=house.local(x,z),d=v>0?v-10.75:-11.32-v
 const {n,bottom,run,width}=museumStair(v)
 if(d>=0&&d<n*run&&Math.abs(u)<=width)return porch-(porch-bottom)*Math.floor(d/run)/n
 return -Infinity
}

// Project the brick terrace onto the same ground triangles as the circular
// drive. The top edge is cropped by the step and ramp foundation cuts.
export const recPaving=[
 [-6.4,5.1],[-2,4.8],[1,6],[4,8],[9,10.7],[10.2,11.3],
 [19,11.25],[26.4,13.5],[26.4,18.6],[23.45,24.62],[21.12,23.84],[17.8,21.4],
 [13.6,16.9],[9,12.5],[3,10.35],[-4,10.34],[-7,10.7]
].map(a=>rec.point(...a))
