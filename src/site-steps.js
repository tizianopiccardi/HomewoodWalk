import {stairID} from './maryland-walk.js'
import {librarySteps,marylandSteps,marylandProfile} from './forecourts.js'
import plan from './stair-plan.json' with {type:'json'}
import {convexCut} from './garage.js'
import {paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'

// Positive v is downhill. Model, camera, collision and earthwork share
// the same plan. Padding beyond the first and last nosings is graded too.
export function siteSteps(paths,profiles={}){
 const spans=[],bins=new Map()
 const cell=v=>Math.floor(v/16)
 for(const [line,width,,id] of paths){
  const maryland=id===marylandSteps,library=id===librarySteps
  const profile=maryland?marylandProfile:profiles[id]??plan[id]
  if(!profile)continue
  const [n,a,b,rail,brick]=profile,[[x,z],[X,Z]]=a>b?line:[line[1],line[0]]
  const top=Math.max(a,b),bottom=Math.min(a,b)
  const distance=Math.hypot(X-x,Z-z),c=(Z-z)/distance,s=(X-x)/distance
  // The mapped upper endpoint at White Athletic Center is the facade.
  // Leave a level sill deep enough for the camera's collision radius.
  const inset=id==='w993655300'?.44:0,length=distance-inset
  const split=id===stairID,landing=split?1.28:0
  const apron=maryland?3.23:library?12.66:0,half=maryland?1.62:library?7.27:split?1.32:width/2,rise=(top-bottom)/n,pitch=(length-landing)/n
  // Extend the middle tread. All other flights have a uniform pitch.
  const start=i=>i*pitch+(i>n/2?landing:0)
  const tread=v=>Math.floor((v-Math.min(landing,Math.max(0,v-pitch*n/2)))/pitch+1e-7)
  const point=(u,v)=>[x+c*u+s*(v+inset),z-s*u+c*(v+inset)]
  const local=(X,Z)=>[c*(X-x)-s*(Z-z),s*(X-x)+c*(Z-z)-inset]
  const cut=convexCut([point(-half,-apron),point(half,-apron),point(half,length),point(-half,length)])
  const level=i=>top-rise*Math.min(n-1,Math.max(0,i))
  const rails=split?[0]:id==='bloomberg-charles-steps'?[-4.7,-1.63,1.63,4.7]:rail?[.105-half,half-.105]:[]
  const f={id,start,tread,rails,apron,point,local,cut,level,length,n,rail,brick,half,pitch,top,bottom,rise}
  spans.push(f)
  const [l,t,r,h]=cut.bounds
  for(let i=cell(l-.4);i<=cell(r+.4);i++)for(let j=cell(t-.4);j<=cell(h+.4);j++){
   const key=i*256+j
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(f)
  }
 }
 function lookup(x,z,wall){
  const list=bins.get(cell(x)*256+cell(z))
  if(list)for(const f of list){
   const [u,v]=f.local(x,z)
   if(wall){
    if(f.rail&&v>-.13&&v<f.length+.13&&f.rails.some(x=>Math.abs(u-x)<.22))return true
   }else if(v>=-f.apron&&v<f.length&&Math.abs(u)<=f.half)return f.level(f.tread(v))
  }
  return wall?false:-Infinity
 }
 return {spans,blocked:(x,z)=>lookup(x,z,true),floor:(x,z)=>lookup(x,z,false)}
}

export function drawSteps(B,f){
 const {block,rod}=masonryKit(B,f.point)
 const {n,level,half:w,pitch:p,rails,length,brick,rise}=f
 if(f.apron){
  const maryland=f.id===marylandSteps
  const y=level(0)
  block(-w,w,-f.apron,0,y-2,y-.06,maryland?'brick':'plinth')
  const rows=maryland?3:10,cols=maryland?3:12
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const l=-w+j*2*w/cols,a=-f.apron+i*f.apron/rows
   block(l,l+2*w/cols-.005,a,a+f.apron/rows-.005,y-.061,y,'plinth',paint((i+2*j)%5?'#dfdbd2':'#d7d2c9'))
  }
  if(maryland)for(const s of [-1,1]){
   const x=s*(w+.136)
   const cap=(a,b,h)=>{
    block(x-.135,x+.135,a,b,h-2,h,'brick')
    block(x-.165,x+.165,a,b,h,h+.068)
   }
   cap(-f.apron,0,y+.16)
   for(let i=0;i<n;i++)cap(p*i,p*(i+1),level(i)+.16)
  }
 }
 const recSide=f.id==='w993649222'||f.id==='w993649223'
 const metal=recSide||f.id==='bloomberg-charles-steps'||f.id==='w1436590696'?paint('#cccfce'):undefined
 const shade=paint('#b4aea4'),stone=paint('#e3ded3'),lip=paint('#f0eada')
 for(let i=0;i<n;i++){
  const a=p*i,b=p*(i+1),y=level(i)
  if(f.id==='w455591599'){
   block(w-.025,w+.55,a,b,15.48,y-.085,'brick')
   block(w-.038,w+.579,a,b,y-.085,y+.016)
  }
  block(-w,w,a,b,y-1.4,y-.054,brick&&f.id!==librarySteps?'brick':'plinth',brick&&f.id!==librarySteps?undefined:shade)
  block(-w,w,a,b+.013,y-.054,y,'plinth',i%3?stone:lip)
 }
 for(const x of rails){
  const m=Math.ceil(length/1.48)
  const post=t=>[x,t*length,level(0)+.92-(n-1)*rise*t]
  rod(post(0),post(1),.026,metal)
  for(let j=0;j<=m;j++){
   const a=post(j/m)
   rod([x,a[1],level(Math.floor(j*n/m))-.035],a,.022,metal)
  }
 }
}
