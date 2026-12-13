import {paint} from './geometry.js'
import {entries} from './approaches.js'
import {windowPane} from './windows.js'

// Face along the door-to-path axis. The last coordinate points outwards.
export function specialFace(B,id,top,wall){
 const garland=id==='w134682012',hodson=id==='w337107478',levering=id==='w180508458'
 if(!garland&&!hodson&&!levering)return
 const point=garland?entries[1].point:levering?entries[2].point:(u,v)=>[-82.08+.9987*u+.049*v,241.49-.049*u+.9987*v]
 const pt=(v,y,u)=>{const [x,z]=point(u,v);return [x,y,z]}
 const trim=paint('#e7dfd1'),stone=paint('#f6efe1'),clay=paint('#ffe3d5'),iron=paint('#423e37')
 function box(l,r,y,t,d,c,kind='solid',back=-.16){
  const p=[point(back,l),point(back,r),point(d,r),point(d,l)]
  wall(B[kind],p,y,t,c,kind)
  for(const h of [y,t])B.solid.quad(...p.map(([x,z])=>[x,h,z]),c)
 }
 const pane=(l,r,y,t,d)=>{
  box(l-.103,r+.103,y-.14,t+.127,d-.034,trim)
  windowPane(B.sash,(a,b)=>pt(l+(r-l)*a,y+(t-y)*b,d),y+l)
  box(l-.17,r+.17,y-.13,y-.031,d+.115,stone)
 }
 if(levering){
  const y=entries[2].top+7.34
  box(-7.6,7.6,14.15,y,.146,clay,'brick',-.77)
  box(-7.65,7.65,y-.34,y-.12,.374,trim)
  box(-7.87,7.87,y-.12,y+.12,.524,stone)
  const face=(v,h,d)=>pt(v,h+y,d)
  B.brick.triangle(face(-7.87,0,.29),face(7.87,0,.29),face(0,3.97,.29),clay,[[0,0],[14.44,0],[7.22,3.64]])
  for(const s of [-1,1]){
   B.solid.quad(face(s*7.87,0,.49),face(0,3.97,.49),face(0,3.56,.49),face(s*7.74,-.35,.49),trim)
   B.slate.quad(face(s*7.87,0,.49),face(0,3.97,.49),face(0,3.97,-8),face(s*7.87,0,-8),paint('#b1c1cb'),[[0,0],[1.9,0],[1.9,2],[0,2]])
   for(const j of [0,1])pane(4.52*s-.66,4.52*s+.66,y-6.34+j*3.27,y-4.23+j*3.27,.297)
   for(const j of [0,1])box(4.52*s-.168,4.52*s+.168,y-4.117+j*3.27,y-3.88+j*3.27,.341,stone)
   box(s*7.57,s*7.64,y-7.56,y-.26,.38,iron)
   // Recessed brick wings, peripheral three-quarter sashes and round lights.
   box(7.61*s,11.49*s,y-8.73,y-.74,-.12,clay,'brick',-1.26)
   box(7.58*s,11.75*s,y-.85,y-.49,.037,stone,'solid',-1.46)
   for(const j of [0,1])pane(9.34*s-.56,9.34*s+.56,y-6.39+j*3.06,y-4.59+j*3.06,.045)
   for(let j=0;j<20;j++){
    const disk=(k,r)=>face(13.28*s+r*Math.cos(k*Math.PI/10),-5.49+r*Math.sin(k*Math.PI/10),.087)
    B.solid.triangle(disk(0,0),disk(j,.422),disk(j+1,.422),iron)
    B.solid.quad(disk(j,.42),disk(j+1,.42),disk(j+1,.54),disk(j,.54),trim)
   }
  }
  pane(-.69,.69,y-2.99,y-.96,.298)
  box(-7.61,7.61,y-3.74,y-3.61,.245,stone)
  for(let j=-20;j<=20;j++)box(j*.366-.072,j*.366+.072,y-.532,y-.34,.43,trim)
  for(let i=0;i<24;i++){
   const p=(k,r)=>face(1.41*r*Math.cos(Math.PI*k/12),1.6+r*Math.sin(Math.PI*k/12),.341)
   B.solid.triangle(p(0,0),p(i,.429),p(i+1,.429),iron)
   B.solid.quad(p(i,.427),p(i+1,.427),p(i+1,.572),p(i,.572),trim)
  }
  return (a,b)=>a[0]>-28&&b[0]>-28&&Math.abs(a[1]-b[1])>8.9
 }
 const width=garland?45.77:39.83,n=garland?11:8
 const bottom=garland?entries[1].top:14.37
 const limit=width/2-2.37
 box(-width/2,width/2,top-.52,top-.34,1.13,trim)
 box(-width/2-.19,width/2+.19,top-.34,top+.08,1.26,stone)
 box(-width/2,width/2,bottom-2.6,bottom+.378,.151,trim,'plinth')
 for(let j=0;j<=n;j++){
  const x=-limit+j*2*limit/n,span=2*limit/n
  box(x-.438,x+.438,bottom-.22,top-.51,.896,clay,'brick')
  box(x-.473,x+.473,bottom-.17,bottom+.384,.952,trim,'plinth')
  if(j===n)continue
  const a=x+.453,b=x+span-.453
  for(let k=0;k<3;k++){
   if(!k&&garland&&j===5)continue
   const h=(top-.62-bottom)/3,t=bottom+k*h
   const l=t+.55,r=t+h-.21
   B.glass.quad(pt(a,l,.177),pt(b,l,.177),pt(b,r,.177),pt(a,r,.177),iron,[[0,0],[.75,0],[.75,.604],[0,.604]])
   box(a,b,r,r+.127,.214,trim)
   box(a,b,l-.119,l,.262,trim)
  }
 }
 return (a,b)=>garland?a[1]>272&&b[1]>272:a[0]>-84&&b[0]>-84&&Math.min(a[1],b[1])>=221
}
