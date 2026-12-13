// Surveyed stair centrelines w966518373/376 (15), w193901067/074 (16),
// w992218078 (5) and w966518382 (7). The pivot is the center of the
// semicircular retaining wall. Positive v points down towards Wyman.
import {inRing} from './geo.js'
import {paint} from './geometry.js'
import {convexCut} from './garage.js'
import {masonryKit} from './site-masonry.js'
const c=Math.cos(.049),s=Math.sin(.049)
export const quadPoint=(u,v)=>[68.91+c*u+s*v,126.33-s*u+c*v]
export const quadLocal=(x,z)=>[c*(x-68.91)-s*(z-126.33),s*(x-68.91)+c*(z-126.33)]
const cut=(u,v,a,b)=>convexCut([[u,a],[v,a],[v,b],[u,b]].map(p=>quadPoint(...p)))
export const stairCut=cut(-10.64,10.64,-16.85,0)
const half=5.36,start=-10.57,mid=-5.56,h=19.06,top=21.16
export const quadColumns=[-6.21,-3.105,0,3.105,6.21]
const inner=3.89,outer=6.86,theta=1.083
const polar=(r,a,sign=1)=>[sign*r*Math.cos(a),r*Math.sin(a)]
const low=16.82,base=16.12,axis=15.54
const fanRadius=(i)=>6.98+.337*i,entry=i=>9.14+.423*i
function fanPoint(radius,t){return [radius*Math.sin(t),radius*Math.cos(t)]}
function entryPoint(radius,t){return [radius*Math.sin(t),axis+radius*Math.cos(t)]}
// All four seams share the same stations, including the ends of each
// curved flight. No independently fitted oval or collar at a stair head.
const segments=24,spread=Math.PI/2-theta,entryAngle=.55
function arc(at,r,width){
 return Array.from({length:segments+1},(_,j)=>at(r,width*(2*j/segments-1)))
}
const upper=Array.from({length:6},(_,i)=>arc(fanPoint,fanRadius(i),spread))
const lower=Array.from({length:8},(_,i)=>arc(entryPoint,entry(i),entryAngle))
export const fanMasks=[upper,lower].map(rows=>[...rows[0],...rows.at(-1).slice().reverse()].map(p=>quadPoint(...p)))
const approach=lower[0],departure=upper[5]
const flank=[]
for(let i=1;i<21;i++){
 const t=i/21
 const [x,z]=approach.at(-1),[a,b]=departure.at(-1)
 flank.push([(1-t)*x+t*a+2.22*Math.sin(Math.PI*t),z*(1-t)+t*b])
}
export const courtRim=[...approach,...flank,...departure.slice().reverse(),...flank.slice().reverse().map(([x,z])=>[-x,z])]
const stairBands=[{rows:upper,width:spread,offset:0,first:low,pitch:.337},
 {rows:lower,width:entryAngle,offset:axis,first:15.84,pitch:.423}]
// The visible risers are chords, not ideal circles. Project onto the
// chord normal before selecting a tread, even at an oblique crossing.
function fanFloor(u,v,{rows,width,offset,first,pitch}){
 const z=v-offset,a=Math.atan2(u,z)
 if(z<=0||Math.abs(a)>width+1e-9)return -Infinity
 const half=width/segments,center=(2*Math.floor(a/(2*half))+1)*half
 const radius=(u*Math.sin(center)+z*Math.cos(center))/Math.cos(half)
 const i=Math.floor((radius-(rows[0][segments/2][1]-offset))/pitch+1e-7)
 return i>=0&&i<rows.length-1 ? first-.14*i : -Infinity
}
// Suppress the interpolated lidar hill inside the stepped construction.
// Retain surrounding measured samples for the planted banks.
export function underStairs(grid,terrain){
 const elevations=grid.elevations.slice()
 for(let j=0;j<grid.height;j++)for(let i=0;i<grid.width;i++){
  const [u,v]=quadLocal(terrain.left+i*terrain.dx,terrain.top+j*terrain.dz)
  if(Math.abs(u)<15&&v>=-26&&v<=-12)elevations[j*grid.width+i]=55+top-.055
  if(Math.abs(u)<7.33&&v> -3&&v<24)
   elevations[j*grid.width+i]-=v<4?1.22:.4
 }
 return {...grid,elevations}
}
const marble=['#eeeae7','#e0dfdc','#e7e6e2','#e4e1dd','#f4f2ef'].map(paint)
const drop=(a,b,n,t)=>a-(a-b)*Math.min(n-1,Math.max(0,Math.floor(t*n)))/n
export function quadHeight(x,z){
 const [u,v]=quadLocal(x,z),q=Math.abs(u),r=Math.hypot(u,v)
 if(q>11||v< -16.85||v>28)return -Infinity
 if(v<0){
  if(q>10.66)return -Infinity
  if(v<start)return top
  if(v<mid&&Math.abs(q-half)<1.58)return drop(top,h,15,(v-start)/(mid-start))
  if(v<mid&&q>7)return top
  return h
 }
 const a=Math.atan2(v,q)
 if(r<=inner)return h
 if(r<=outer&&a<theta)return drop(h,low,16,a/theta)
 for(const band of stairBands){
  const y=fanFloor(u,v,band)
  if(Number.isFinite(y))return y
 }
 if(r<=fanRadius(0)&&a>=theta)return low
 if(inRing(u,v,courtRim))return plazaHeight(v)
 return -Infinity
}
export function plazaHeight(v){return base-.28*Math.min(1,Math.max(0,(v-fanRadius(5))/(approach[0][1]-fanRadius(5))))}
const gate=approach[0][1],pier=-approach[0][0]+.51,grip=3.34
// Leave the walk along Krieger open on the east.
const wingEnd=side=>side>0?9.8:11.48
export const wymanApron=[[-11.5,gate], [11.5,gate],[11.5,27.55],[4,28.38],[-3.8,28.32],[-11.5,26.98]].map(p=>quadPoint(...p))
const tableX=2.78,tableZ=-13.67
export function plantCourt(data){
 if(data.courtPlanted)return
 data.courtPlanted=true
 data.shrubs=data.shrubs.filter(([x,z])=>{
  const [u,v]=quadLocal(x,z)
  return Math.abs(u)>2||Math.abs(v-axis)>4
 })
 for(const side of [-1,1]){
  for(let i=-2;i<=2;i++){
   const v=axis+i*.92
   data.shrubs.push([...quadPoint(side*(.58-.06*i*i),v),1.06+.09*Math.cos(i*3+side),1,plazaHeight(v)+.17])
  }
  const bed=[[5.1,7.5],[10.5,7.5],[10.5,gate],[5.2,gate],
   ...flank.map(([u,v])=>[u+.37,v])]
  data.beds?.push([bed.map(([u,v])=>quadPoint(side*u,v)),[]])
  for(let i=0;i<17;i++){
   const u=7.46+.89*(1+Math.cos(i*4.8)),v=10.1+.74*i
   data.shrubs.push([...quadPoint(side*u,v),.32+.06*Math.sin(i*5),0])
  }
 }
}
export function quadBlock(x,z){
 if(x<56||x>84||z<109||z>155)return false
 const [u,v]=quadLocal(x,z),q=Math.abs(u),r=Math.hypot(u,v)
 if(Math.abs(q-tableX)<1.18&&Math.abs(v-tableZ)<1.02)return true
 if(Math.abs(q-pier)<.74&&Math.abs(v-gate)<.75)return true
 if(q>pier&&q<wingEnd(u)+.22&&v>gate-.44&&v<gate+1.1)return true
 if(Math.abs(q-grip)<.235&&v>23.24&&v<27.72)return true
 if(v>=-.16&&v<7.3){
  if(Math.abs(r-inner)<.33)return true
  if(Math.abs(r-outer)<.21&&Math.atan2(v,q)<theta+.02)return true
 }
 if(v<mid+.27&&v> -16.98){
  if(q>6.73&&v< -15.81)return true
  if(q>6.73&&(Math.abs(v-start+.26)<.62||Math.abs(v-mid+.36)<.62)&&Math.abs(q-8.665)>.72)return true
 }
 if(v<0&&v> -10.85){
  if(v<mid&&Math.abs(Math.abs(q-half)-1.41)<.24)return true
  if(Math.abs(v-start)<.25&&q<3.99)return true
  if(Math.abs(v-mid)<.23&&q>6.76&&q<10.7)return true
 }
 return Math.hypot(u/2.01,(v-axis)/3.52)<1
}
export function breezeway(B,tiles){
 const kit=masonryKit(B,quadPoint,tiles)
 const {block,wall,quad,flat,floor,rail,rod,finish,stone,iron}=kit
 // Continuous upper loggia and the two portals in its brick end wings.
 block(-10.65,10.65,-16.86,-15.76,top-.38,top)
 floor(-10.65,10.65,-15.76,start,top)
 floor(-10.65,10.65,mid,0,h,14)
 floor(-3.95,3.95,start,mid,h,15)
 // Tie the narrow central landing into the wider semicircle.
 block(-4,4,mid-.14,mid+.14,h-.26,h-.035)
 for(const side of [-1,1]){
  picnicTable(kit,side*tableX)
  gateway(kit,side)
  const l=side*6.83,r=side*10.65,edge=side*(side<0?11.19:11.01)
  floor(l,r,start,mid,top,15)
  block(l-.05*side,r,mid-.32,mid+.05,top-.32,top+.015)
  block(side*10.64,side*10.8,-16.86,0,14,top,'brick')
  block(l,edge,-16.85,-16.04,top,top+4.16,'brick')
  for(const v of [start-.26,mid-.36])for(const u of [7.25,10.08]){
   block(side*(u-.42),side*(u+.42),v-.4,v+.4,top,top+4.16,'brick')
   block(side*(u-.46),side*(u+.46),v-.44,v+.44,top+2.65,top+2.81)
  }
  for(const v of [start-.26,mid-.36])for(let i=0;i<20;i++){
   const arc=t=>[side*(8.665- .995*Math.cos(t*Math.PI/20)),top+2.81+1.17*Math.sin(t*Math.PI/20)]
   const [a,y]=arc(i),[b,t]=arc(i+1)
   for(const edge of [v-.4,v+.4])quad('brick',[[a,edge,y],[b,edge,t],[b,edge,top+4.16],[a,edge,top+4.16]],undefined,[[a,y],[b,t],[b,top+4.16],[a,top+4.16]])
   quad('solid',[[a,v-.4,y],[b,v-.4,t],[b,v+.4,t],[a,v+.4,y]],stone)
  }
  block(l,edge,-16.92,mid+.09,top+4.16,top+4.6)
  block(l,edge,-16.92,mid+.09,top+4.6,top+5.05,'brick')
  block(l,edge,-16.97,mid+.15,top+5.05,top+5.13)
  for(const edge of [side*3.92,side*6.81])wall([edge,start],[edge,mid],15,h-.02)
  // Straight flights and paired wrought-iron balustrades.
  const x=side*half
  for(let i=0;i<15;i++){
   const a=start+(mid-start)*i/15,y=top-i*.14
   for(const edge of [x-1.47,x+1.47])wall([edge,a],[edge,a+.337],h-.3,y-.05)
   for(const d of [-1,1])block(x+(d<0?-1.49:0),x+(d<0?0:1.49),a,a+.337,y-.18,y,'plinth',marble[(i+d+5)%5])
  }
  for(const d of [-1,1])rail(t=>[x+1.38*d,start+(mid-start)*t,top-2.1*t],36)
  // Wedge-shaped treads sharing their angular boundaries with the walk.
  for(let i=0;i<16;i++){
   const a=theta*i/16,b=theta*(i+1)/16,y=h-.14*i
   const p=(r,t)=>polar(r,t,side)
   wall(p(outer,a),p(outer,b),14.65,y-.17)
   wall(p(inner,a),p(inner,b),14.6,h+.051)
   wall(p(inner+.054,a),p(inner+.054,b),h-.227,h+.056,'plinth')
   flat(p(inner-.29,a),p(inner-.29,b),p(inner+.054,b),p(inner+.054,a),h+.057)
   flat(p(inner,a),p(inner,b),[0,0],[0,0],h,'pavers')
   for(const [l,r] of [[inner,half],[half,outer]]){
    flat(p(l,a),p(l,b),p(r,b),p(r,a),y,'plinth',marble[(i+(l>inner?2:0))%5])
    wall(p(l,b),p(r,b),y-.156,y,'plinth')
   }
   wall(p(outer,a),p(outer,b),y-.17,y,'plinth')
  }
  rail(t=>[...polar(outer-.13,t*theta,side),h-2.24*t],54)
  // Return walls, light stone caps and the small bronze tablets at the landing.
  const a=side*6.945,b=side*10.67
  block(a,b,-.52,-.005,h-.12,h+.58,'brick')
  block(a-side*.065,b,-.56,.04,h+.58,h+.76)
  block(a+side*.28,a+side*.84,-.01,.028,h+.14,h+.485,'solid',paint('#493829'))
 }
 block(-3.94,3.94,start-.27,start,15,top-.19,'brick')
 block(-3.99,3.99,start-.4,start+.08,top-.25,top+.01)
 rail(t=>[-3.96+t*7.92,start-.14,top],54)
 // The central span has round, pale columns rather than a brick arcade.
 for(const v of [-16.31,start-.42])for(const u of quadColumns){
  const column=(a,b,r,t=r)=>rod([u,v,top+a],[u,v,top+b],r,stone,24,t)
  block(u-.41,u+.41,v-.41,v+.41,top,top+.186)
  column(.18,.27,.39);column(.27,.36,.345,.31);column(.36,3.67,.305,.251)
  column(3.65,3.78,.31);column(3.76,3.89,.32,.386)
  block(u-.415,u+.415,v-.414,v+.414,top+3.87,top+4.02)
 }
 block(-6.83,6.83,-16.88,start+.06,top+4,top+4.41)
 block(-6.83,6.83,-16.97,start+.16,top+4.41,top+4.55)
 block(-6.83,6.83,-16.89,start+.08,top+4.55,top+4.65,'solid',iron)
 for(const {rows,first} of stairBands){
  for(let i=0;i<rows.length-1;i++){
   const near=rows[i],far=rows[i+1],level=first-.14*i
   for(let j=0;j<segments;j++){
    flat(near[j],far[j],far[j+1],near[j+1],level,'plinth',marble[(i+Math.floor(j/4))%5])
    wall(far[j],far[j+1],i===rows.length-2?14:level-.14,level,'plinth')
   }
   // Solid side returns continue below the grade, including the top
   // of the lowest flight where the exposed cheek is deepest.
   for(const k of [0,segments])wall(near[k],far[k],14,level,'plinth')
  }
 }
 for(let i=0;i<segments;i++){
  const a=spread*(2*i/segments-1),b=spread*(2*(i+1)/segments-1)
  const p=(r,t)=>fanPoint(r,t)
  flat([0,0],[0,0],p(inner,b),p(inner,a),h,'pavers')
  wall(p(inner,a),p(inner,b),14.5,h+.05)
  wall(p(inner+.054,a),p(inner+.054,b),h-.227,h+.056,'plinth')
  flat(p(inner-.29,a),p(inner+.054,a),p(inner+.054,b),p(inner-.29,b),h+.057)
  flat(p(inner,a),p(fanRadius(0),a),p(fanRadius(0),b),p(inner,b),low,'pavers')
  if(i===0||i===segments-1)wall(p(inner,i?b:a),p(fanRadius(0),i?b:a),14.56,low,'brick')
 }
 // The semicircle has thin verticals framed by paired posts, rings
 // and diagonal scrollwork. Keep the cap rail continuous across the joins.
 const radius=inner-.13
 const picket=(t,y)=>[...fanPoint(radius,Math.PI*(t-.5)),h+.051+y]
 for(let i=0;i<=96;i++){
  const t=i/96
  if(i%12===0||Math.abs(i%12-6)>2)rod(picket(t,0),picket(t,.95),i%12===0?.024:.011)
  if(i)for(const y of [.082,.91,.964])rod(picket(t-1/96,y),picket(t,y),y>.93?.022:.012)
 }
 for(let i=0;i<8;i++){
  const panel=(x,y)=>picket((i+.5)/8+x/(Math.PI*radius),.5+y)
  const circle=t=>panel(.224*Math.cos(t),.224*Math.sin(t))
  for(let j=0;j<24;j++)rod(circle(Math.PI*j/12),circle(Math.PI*(j+1)/12),.013)
  for(const s of [-1,1]){
   rod(panel(.336*s,-.42),panel(.336*s,.42),.015)
   for(const f of [-1,1])rod(panel(.335*s,.408*f),panel(.143*s,.172*f),.013)
  }
 }
 // Project each unique rim vertex onto the two inner ellipses. The
 // hedge curb and paving now share edges at both changes of curvature.
 const ellipse=([u,v],w,h)=>{
  const r=Math.hypot(u/w,(v-axis)/h)
  return [u/r,axis+(v-axis)/r]
 }
 const raised=([u,v],h=0)=>[u,v,plazaHeight(v)+h]
 const profile=[[0,-.065],[0,.108],[.026,.121],[-.013,.151],[-.014,.205],
  [.024,.252],[.102,.279],[.296,.28],[.353,.248],[.363,.115]]
 const soil=paint('#584536')
 const planter=p=>profile.map(([inset,h])=>raised(ellipse(p,1.94-inset,3.49-inset),h))
 const center=raised([0,axis],.19)
 const rings=courtRim.map(planter)
 for(let i=0;i<courtRim.length;i++){
  const j=(i+1)%courtRim.length
  const a=courtRim[i],b=courtRim[j]
  const d=rings[i],e=rings[j]
  quad('court',[raised(d[0]),raised(e[0]),raised(b),raised(a)])
  // Two flush border strips line each side of the oval.
  if(i>=segments&&(i<segments+1+flank.length||i>=2*segments+1+flank.length)){
   const edge=(p,k)=>raised([p[0]+Math.sign(p[0])*k,p[1]],-.018*k)
   for(const [l,r,color] of [[0,.115,stone],[.115,.32,marble[1]],[.32,.42,stone]])
    quad('plinth',[edge(a,l),edge(b,l),edge(b,r),edge(a,r)],color)
   const [u,v,h]=edge(a,.42),[x,z,y]=edge(b,.42)
   quad('plinth',[[u,v,14],[x,z,14],[x,z,y],[u,v,h]])
  }
  const shade=marble[Math.floor(i/4)%5]
  for(let k=1;k<profile.length;k++)
   quad('plinth',[d[k-1],e[k-1],e[k],d[k]],shade)
  quad('solid',[d.at(-1),e.at(-1),center,center],soil)
 }
 finish()
}

// The Wyman approach retains the two tree beds. A stone seat and
// sloping back run along the lower face of each brick wing.
function gateway({block,wall,quad,rod,iron},side){
 const x=side*pier, end=side*wingEnd(side)
 block(x,end,gate-.2,gate+.2,14.15,16.37,'brick')
 block(x,end,gate-.246,gate+.246,16.37,16.45)
 block(x,end,gate+.2,gate+.88,14.2,15.21)
 block(x,end,gate+.18,gate+.94,15.21,15.285)
 const back=[[gate+.2,15.285],[gate+.54,15.285],[gate+.31,15.84],[gate+.2,15.84]]
 for(let i=1;i<4;i++){
  const a=back[i-1],b=back[i]
  quad('plinth',[[x,...a],[end,...a],[end,...b],[x,...b]])
 }
 quad('plinth',back.map(p=>[end,...p]))
 const course=(a,b,w,kind)=>block(x-w,x+w,gate-w,gate+w,a,b,kind)
 course(14.15,15.84,.532)
 course(15.84,18.48,.508,'brick')
 for(let i=1;i<5;i++)course(15.84+i*.53,15.895+i*.53,.516)
 course(18.48,18.58,.53)
 course(18.58,18.65,.567)
 course(18.65,18.705,.506)
 // Tapered lantern roof, ribbed glazing and turned finial.
 const section=(a,b,r,t=r,color=iron)=>rod([x,gate,a],[x,gate,b],r,color,12,t)
 section(18.7,18.79,.132,.065)
 section(18.79,18.88,.065,.188)
 section(18.88,18.915,.201)
 section(18.915,19.34,.177,.177,paint('#f5eace'))
 for(let i=0;i<6;i++){
  const u=x+.173*Math.cos(i*Math.PI/3),v=gate+.173*Math.sin(i*Math.PI/3)
  rod([u,v,18.91],[u,v,19.35],.012)
 }
 section(19.34,19.375,.214)
 section(19.375,19.473,.214,.056)
 section(19.473,19.522,.056,.029)
 section(19.522,19.592,.049,0)
 // The two rails are straight in plan, crossing the curved nosings.
 // Compute the actual crossing of each step at the post, not on axis.
 const line=side*grip
 const at=i=>axis+Math.sqrt(entry(i)**2-grip**2)
 const h=15.84+.907,far=at(7)
 const rail=[[gate+.12,h],[at(0),h],[far,14.86+.907],[far+.37,14.86+.907]]
 for(let i=1;i<rail.length;i++)rod([line,...rail[i-1]],[line,...rail[i]],.026)
 for(const [v,y] of [rail[0],rail[1],[at(3)+.16,h-.98*(at(3)+.16-at(0))/(far-at(0))],rail[2],rail[3]]){
  const bottom=Math.max(14.85,quadHeight(...quadPoint(line,v)))
  rod([line,v,bottom-.032],[line,v,y],.019)
 }
}

// The pair sits in the center bays, leaving both stair axes open.
function picnicTable({block,rod},x){
 const plank=(v,y,i)=>block(x-.92,x+.92,tableZ+v-.067,tableZ+v+.067,
  top+y-.045,top+y,'solid',paint(['#a57d58','#937154','#ae845d'][i%3]))
 for(let i=-2;i<=2;i++)plank(i*.145,.763,i+2)
 for(const s of [-1,1]){
  for(let i=0;i<2;i++)plank(s*(.575+.145*i),.455,i)
  const frame=[[-.31,.7],[-.4,.12],[-.47,.034],[-.679,.034],[-.72,.09],[-.72,.382],[-.5,.382]]
  for(const d of [-1,1]){
   const p=([v,y])=>[x+s*.625,tableZ+d*v,top+y]
   for(let i=1;i<frame.length;i++)rod(p(frame[i-1]),p(frame[i]),.029)
  }
  rod([x+s*.625,tableZ-.35,top+.7],[x+s*.625,tableZ+.35,top+.7],.031)
 }
}
