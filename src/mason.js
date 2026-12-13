import {paint} from './geometry.js'
import {windowPane} from './windows.js'

// Local metres from the centre door on the Decker side. See Mason ground
// perspectives 1, 37 and 253. Both elevations share the campus material batches.
export function masonHall(batches,top,drawRoof,ringWall){
 const cos=Math.cos(.0505),sin=Math.sin(.0505)
 const world=(x,z)=>[-27.24+x*cos-z*sin,407.48-x*sin-z*cos]
 const stone=paint('#ede8df'),trim=paint('#dcd8d1'),dark=paint('#384040')
 const clay=paint('#ffe1cc'),wood=paint('#664231'),brass=paint('#a58e57')
 const base=top-9.1
 const roof=[[-16.23,.32],[16.23,.32],[16.23,-21.65],[-16.23,-21.65]]
 drawRoof(batches,roof.map(([x,z])=>world(x,z)),[],top,['hipped','slate',5.32])
 // The dormers are set into the roof, flanking a closer group of three.
 for(const side of [1,-1]){
  const point=(x,y,z)=>{
   const [u,v]=world(x*side,side>0?z:-21.26-z)
   return [u,base+y,v]
  }
  const box=(x,y,z,w,h,d,color=stone,kind='solid')=>{
   const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2
   const outline=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([a,b])=>{const [u,,v]=point(a,0,b);return [u,v]})
   ringWall(batches[kind],outline,base+y0,base+y1,color,kind)
   for(const height of [y0,y1])batches.solid.quad(...outline.map(([u,v])=>[u,height+base,v]),color)
  }
  const pane=(x,y,z,w,h)=>{
   box(x,y,z,w+.185,h+.19,.126,trim)
   windowPane(batches.sash,(a,b)=>point(x+(a-.5)*w,y+(b-.5)*h,z+.07),x+y*side*13)
   box(x,y-h/2-.083,z+.039,w+.27,.112,.217)
  }
  const windows=side>0?.092:.18,center=side>0?.42:2.98
  box(0,4.43,center-.275,9.05,9.18,.55,clay,'brick')
  for(const [w,h,d,y] of [[32.4,.45,.49,8.69],[32.7,.16,.73,8.991],[32.86,.088,.83,9.11]]){
   box(0,y,0,w,h,d,y>9?dark:stone)
   box(0,y,center,9.35,h,d,y>9?dark:stone)
  }
  for(const s of [-1,1]){
   for(const u of [4.78,15.63])box(u*s,4.41,windows+.114,.123,8.96,.143,dark)
   for(const u of [6.29,9.41,12.55]){
    const x=s*u
    pane(x,2.032,windows,1.422,2.58)
    pane(x,6.339,windows,1.422,2.48)
    box(x,4.222,windows,1.64,.529,.178)
   }
  }
  for(const x of [-2.43,0,2.43])pane(x,6.55,center+.08,x===0?2.03:1.52,2.99)
  if(side>0){
   box(0,4.25,center+.08,6.72,.611,.23)
   box(0,3.861,center+.16,6.89,.142,.41)
   box(0,.052,center+.25,6.92,.119,.81)
   for(const x of [-1.374,1.374])box(x,1.97,center+.229,.428,3.72,.433)
   for(const x of [-2.482,-.48,.48,2.482]){
    const w=Math.abs(x)<1?.963:1.469
    box(x,1.46,center+.086,w,2.82,.129,wood)
    pane(x,1.637,center+.155,w-.246,2.03)
    pane(x,3.35,center+.102,w-.121,.662)
    box(x,1.15,center+.31,w-.189,.073,.068,wood)
    box(x-Math.sign(x)*(.5*w-.083),1.08,center+.31,.047,.47,.083,brass)
   }
  }else{
   box(0,4.526,center+.953,7.53,.72,2.71)
   box(0,4.939,center+.983,7.91,.17,2.83)
   for(const u of [-3.393,-1.48,1.48,3.393])box(u,2.089,center+1.98,.358,4.34,.358)
   for(const u of [-2.4,0,2.4]){
    box(u,1.77,center+.111,1.91,3.58,.178,wood)
    pane(u,2.068,center+.21,1.623,2.59)
   }
  }
  for(const x of [-9.63,-2.64,0,2.64,9.63]){
   const z=-1.91
   box(x,10.133,z-1.43,1.76,1.724,2.82,trim)
   pane(x,10.541,z,1.482,1.074)
   const pos=(i,r,d)=>point(x+r*Math.cos(Math.PI*i/20),11.092+r*Math.sin(Math.PI*i/20),d)
   for(let i=0;i<20;i++){
    batches.solid.quad(pos(i,.895,z-.033),pos(i+1,.895,z-.033),pos(i+1,.895,z-4.35),pos(i,.895,z-4.35),trim)
    batches.solid.quad(pos(i,.875,z+.057),pos(i+1,.875,z+.057),pos(i+1,.761,z+.057),pos(i,.761,z+.057),stone)
    batches.solid.triangle(point(x,11.092,z+.015),pos(i,.777,z+.015),pos(i+1,.777,z+.015),paint('#445d73'))
   }
   box(x,11.45,z+.067,.053,.76,.071)
   box(x,11.091,z+.067,1.71,.095,.089)
  }
  if(side===1)for(const x of [-5.74,5.74]){
   box(x,12.66,-10.64,1.58,8.14,2.15,clay,'brick')
   box(x,16.85,-10.64,1.75,.23,2.29)
   box(x,17.33,-10.64,1.52,.78,2.08,dark)
   box(x,17.728,-10.64,1.824,.128,2.35,dark)
  }
 }
}
