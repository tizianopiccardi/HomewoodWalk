import {babbWall,roadLevel} from './babb.js'
import {segmentDistance} from './geo.js'
import {paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'

// Horizontal alignment is surveyed. Vertical dimensions are approximate.
// Keep the coping level along each short run, stepping it on long grades.
export function siteWalls(B,walls,surface){
 const {slab,block}=masonryKit(B,(x,z)=>[x,z])
 for(const [id,line,height] of walls){
  const foundation=babbWall(id)?16:id==='chem-return'||id==='chem-stair'?11:Infinity
  const width=babbWall(id)?.36:height>.8?.232:.19
  const ends=line.map(([x,z],i)=>{
   const normal=([a,b],[c,d])=>{
    const k=1/Math.hypot(a-c,b-d)
    return [(b-d)*k,(c-a)*k]
   }
   const p=normal(line[Math.max(i-1,0)],line[Math.max(1,i)])
   const q=normal(line[Math.min(i,line.length-2)],line[Math.min(i+1,line.length-1)])
   const k=1/Math.max(.66,1+p[0]*q[0]+p[1]*q[1])
   return [(p[0]+q[0])*k,(p[1]+q[1])*k]
  })
  let prior
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],count=Math.ceil(Math.hypot(x-u,z-v)/1.64)
   const point=(f,r=0)=>[x+(u-x)*f+r*(ends[i-1][0]*(1-f)+ends[i][0]*f),z+(v-z)*f+r*(ends[i-1][1]*(1-f)+ends[i][1]*f)]
   // The retaining wall follows the upper walk behind the court.
   const datum=f=>{
    const [x,z]=point(f)
    if(babbWall(id))return roadLevel(x)
    return surface(x,z+(id==='chem-return'?1.1:0))
   }
   for(let j=0;j<count;j++){
    const l=j/count,r=(j+1)/count
    const a=datum(l),b=datum(r)
    const level=Math.round((Math.max(a,b)+height)/.075)*.075
    const cap=width+.044
    const ring=(w,t)=>[point(l+t,-w),point(l+t,w),point(r-t,w),point(r-t,-w)]
    slab(ring(width,0),Math.min(foundation,a,b)-.23,level-.103,'brick')
    slab(ring(cap,.002),level-.11,level,'plinth',paint('#e8e1d2'))
    if(prior&&Math.abs(level-prior)>.18){
     const [x,z]=point(l)
     block(x-width,x+width,z-width,z+width,level-.39,level-.116,'brick')
    }
    prior=level
   }
  }
 }
}

export function siteCollision(walls=[]){
 const segments=[]
 for(const [id,line,h] of walls)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i]
  const dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz
  const n=Math.ceil(Math.sqrt(d2)/1.64)
  segments.push({a,b,h,dx,dz,d2,n,levels:[],left:Math.min(a[0],b[0])-.49,right:Math.max(a[0],b[0])+.49,
    top:Math.min(a[1],b[1])-.49,bottom:Math.max(a[1],b[1])+.49,radius:babbWall(id)?.565:h>.8?.44:.401})
 }
 function height(x,z){
  let y=-Infinity
  for(const p of segments){
   if(x<=p.left||x>=p.right||z<=p.top||z>=p.bottom||segmentDistance(x,z,p.a,p.b)>=p.radius)continue
   if(!p.levels.length)return Infinity
   const t=((x-p.a[0])*p.dx+(z-p.a[1])*p.dz)/p.d2
   y=Math.max(y,p.levels[Math.min(p.n-1,Math.max(0,Math.floor(p.n*t)))])
  }
  return y
 }
 const blocked=(x,z,feet=-Infinity)=>height(x,z)>feet+.013
 blocked.level=height
 blocked.prepare=surface=>{
  for(const {levels,a,h,n,dx,dz} of segments){
   if(h>.61)continue
   const at=j=>surface(a[0]+j*dx/n,a[1]+j*dz/n)
   for(let i=0;i<n;i++)levels[i]=Math.round((Math.max(at(i),at(i+1))+h)/.075)*.075
  }
 }
 return blocked
}
