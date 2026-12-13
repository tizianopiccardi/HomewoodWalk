// Surveyed elevations at the two ends of the library and the Wyman face
// of Maryland Hall. All offsets and heights are in metres.
import {paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'
import {windowPane} from './windows.js'
import {facade,maryland,west,east,pierOffsets,marylandProfile} from './forecourts.js'

const trim=paint('#eae6da'),cream=paint('#fff8e9'),shadow=paint('#48443e')
const steel=paint('#303134'),gold=paint('#b59962')
function tools(B,frame){
 const kit=masonryKit(B,frame.point)
 const {block,at}=kit
 const bar=(l,r,d,y,h,c=trim,depth=.12)=>block(l,r,d-depth,d,y,h,'solid',c)
 const light=(x,d,y,h,w)=>{
  const l=x-w/2,r=x+w/2
  bar(l-.094,r+.094,d,y-.08,h+.096,trim,.23)
  windowPane(B.sash,(u,v)=>at(l+u*w,d+.024,y+v*(h-y)),x+y)
  bar(l-.17,r+.17,d+.112,y-.15,y-.035,cream,.33)
 }
 const glass=(l,r,d,y,h,n=2,m=1)=>{
  B.glass.quad(at(l,d,y),at(r,d,y),at(r,d,h),at(l,d,h),trim,[[0,0],[n/4,0],[n/4,m/1.66],[0,m/1.66]])
 }
 return {...kit,light,bar,glass}
}

export function library(B,top){
 for(const frame of [west,east]){
  const {block,bar,glass,light,rod}=tools(B,frame)
  const back=frame===east,y=back?18.63:21.328
  const parapet=29.96
  for(const side of [-1,1]){
   const bay=(u,v,l,r,a,b,c)=>block(side*u,side*v,l,r,a,b,'plinth',c)
   bay(8.18,31.42,-1.48,-1.024,17.14,21.88,trim)
   bay(8.18,31.42,-1.45,-.908,21.85,22.028,cream)
   bay(8.16,31.48,-1.56,-.92,top-.29,top+.08,cream)
   for(let i=0;i<6;i++){
    const x=side*(10.26+i*3.83)
    light(x,-.937,22.45,27.19,2.12)
    bar(x-1.11,x+1.11,-.9,27.43,28.034,cream,.5)
    if(back)light(x,-.853,19.4,20.96,2.12)
   }
  }
  // Five bays between six square piers. The unglazed depth in front
  // of the doors is real space under the projecting stone soffit.
  block(-8.2,8.2,-2.44,2.08,parapet-.92,parapet)
  bar(-8.28,8.28,2.17,parapet-.115,parapet+.028,cream,.41)
  for(const x of pierOffsets){
   block(x-.37,x+.37,1.32,2.065,y-.85,parapet-.9)
   block(x-.415,x+.415,1.28,2.104,y-.82,y+.19)
   for(let i=1;i<8;i++){
    const h=y+i*.893
    bar(x-.369,x+.369,2.069,h,h+.013,paint('#c3bcae'),.025)
   }
  }
  for(const x of [-7.88,7.88])block(x-.357,x+.357,-1.28,1.335,y-1,parapet-.91)
  bar(-7.6,7.6,.127,y-.55,parapet-.91,steel,.26)
  for(let i=-2;i<=2;i++){
   const x=i*3.128,l=x-1.516,r=x+1.516
   glass(l,r,.151,y+2.66,parapet-.99,3,3)
   glass(l,r,.151,y+.1,y+2.58,3)
   bar(l,r,.213,y+2.56,y+2.677,shadow)
   bar(l,r,.219,y-.15,y+.12,shadow)
   if(Math.abs(i)===2)continue
   for(const j of [-1,0,1])bar(x+j-.049,x+j+.049,.267,y,y+2.6,steel)
   for(const s of [-1,1]){
    bar(x,x+s,.246,y,y+.23,steel)
    rod([x+s*.126,.347,y+.8],[x+s*.126,.347,y+1.38],.021,gold)
    for(const h of [.83,1.36])rod([x+s*.126,.25,y+h],[x+s*.126,.35,y+h],.02,gold)
   }
  }
  // Narrow returns on each end of the upper lintel.
  block(-8.18,8.18,-3.9,-.15,top-.03,parapet,'plinth')
  if(back)block(-8.26,8.26,-.21,2.45,y-1.06,y)
 }
}

export function marylandFront(B,top){
 const {at,bar,block,rod,light,glass,clay}=tools(B,maryland)
 const y=marylandProfile[2],blue=paint('#36424b')
 bar(-31,31,.187,top-.41,top-.12,trim,.48)
 bar(-31,31,.36,top-.12,top+.09,cream,.55)
 block(-31,31,-.18,.101,11.67,y+.027)
 bar(-31,31,.18,y,y+.186,cream,.38)
 const pane=(x,d,low,h,w=1.53)=>{
  light(x,d,low,h,w)
  bar(x-.174,x+.174,d+.054,h+.068,h+.34,trim,.24)
 }
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const x=s*(8.59+i*4.91)
   pane(x,.19,y+.86,y+4.34)
   pane(x,.19,y+5.98,top-1.34)
   light(x,.201,14.009,14.634,1.33)
   if(i===4)continue
   // Short projecting dormer cheeks buried in the slope.
   block(x-.89,x+.89,-4.93,-1.37,top+.42,top+2.38,'solid',trim)
   light(x,-1.315,top+.75,top+2.238,1.19)
   for(const side of [-1,1]){
    const l=x+side*1.043
    B.solid.triangle(at(l,-1.26,top+2.38),at(x,-1.26,top+3.04),at(x,-1.26,top+2.38),cream)
    B.slate.quad(at(l,-1.2,top+2.37),at(x,-1.2,top+3.04),at(x,-5.5,top+3.04),at(l,-5.5,top+2.37),blue,[[0,0],[.33,0],[.33,1],[0,1]])
   }
  }
  bar(s*30.23-.063,s*30.23+.063,.287,y-2,top-.19,steel)
 }
 block(-6.36,6.36,-.53,.52,13.1,top,'brick')
 for(const s of [-1,1]){
  pane(s*4.28,.668,y+.84,y+4.14)
  pane(s*4.28,.668,y+6.01,top-1.36)
  B.brick.triangle(at(0,.515,top),at(s*6.49,.515,top),at(0,.515,top+3.66),clay,[[0,0],[5.95,0],[0,3.36]])
  B.slate.quad(at(s*6.7,.82,top),at(0,.82,top+3.79),at(0,-6.3,top+3.79),at(s*6.7,-6.3,top),blue,[[0,0],[1.7,0],[1.7,1.61],[0,1.61]])
  B.solid.quad(at(s*6.7,.841,top-.26),at(0,.841,top+3.55),at(0,.841,top+3.81),at(s*6.7,.841,top+.01),cream)
 }
 bar(-6.68,6.68,.88,top-.34,top+.03,cream,.58)
 for(let i=-17;i<=17;i++)bar(i*.37-.076,i*.37+.076,.778,top-.53,top-.34,trim,.27)
 // A three-part light and low wrought-iron railing over the entrance.
 for(const s of [-1,1])light(s*1.511,.669,y+5.211,y+7.77,.749)
 light(0,.666,y+5.182,y+7.97,1.86)
 const fan=(a,r)=>at(r*Math.cos(a),.71,y+7.97+r*Math.sin(a))
 for(let i=0;i<36;i++){
  const a=i*Math.PI/36,b=a+Math.PI/36
  B.solid.triangle(fan(0,0),fan(a,.96),fan(b,.96),blue)
  B.solid.quad(fan(a,.96),fan(b,.96),fan(b,1.14),fan(a,1.14),trim)
  if(i%6===0)rod([0,.727,y+7.97],[.98*Math.cos(a),.727,y+7.97+.98*Math.sin(a)],.017,trim)
 }
 block(-2.34,2.34,.39,1.29,y+4.56,y+4.9)
 bar(-2.29,2.29,1.25,y+5.82,y+5.878,steel)
 for(let i=-14;i<=14;i++)rod([i*.16,1.206,y+4.87],[i*.16,1.206,y+5.84],.019,steel)
 for(const side of [-1,1]){
  bar(side*2.26-.03,side*2.26+.03,1.25,y+5.82,y+5.878,steel,.79)
  bar(side*1.23-.198,side*1.23+.198,.848,y,y+3.82,cream,.348)
 }
 bar(-1.63,1.63,.975,y+3.75,y+4.071,cream,.482)
 bar(-1.16,1.16,.701,y-.02,y+3.77,trim,.27)
 glass(-.96,.96,.73,y+2.78,y+3.6,5)
 for(const s of [-1,1]){
  glass(s*.109,s*.907,.729,y+.94,y+2.58,3,3)
  bar(s*.121,s*.906,.744,y+.18,y+.803,cream)
  rod([s*.112,.81,y+.86],[s*.112,.81,y+1.306],.022,gold)
 }
 // Brick stack and crown just above the ridge.
 block(-1,1,-9.24,-7.72,top+3.02,top+10.45,'brick')
 block(-1.13,1.13,-9.37,-7.59,top+10.24,top+10.39)
 block(-1.08,1.08,-9.32,-7.64,top+10.45,top+10.63,'solid',shadow)
}

// Overlooking the north walk, the two long brick side walls have
// different window reveals. Do not put standard doors in these beds.
export function courtSide(B,rem){
 const frame=rem?facade(72.91,-19.48):facade(50.18,-16.76,-1)
 const {light,bar,at,block,clay}=tools(B,frame)
 const top=rem?33.45:33.37
 const len=rem?33.35:36.56,n=rem?9:10
 const band=(h,t,d)=>block(.02,len,-.23,d,h,t)
 band(16.3,19.53,.122)
 band(19.53,19.69,.21)
 band(23.17,23.39,.23)
 band(23.37,23.46,.3)
 band(top-.46,top-.11,.219)
 band(top-.11,top+.056,.338)
 if(!rem)for(let i=0;i<11;i++)block(.02,len,-.18,.108,19.74+i*.31,20.018+i*.31,'brick')
 for(let i=0;i<n;i++){
  const x=(i+.5)*len/n
  light(x,.23,20.09,22.61,1.5)
  light(x,.196,24.05,26.97,1.63)
  light(x,.174,28.98,32.07,1.61)
  for(const h of [22.71,27.08,32.18])bar(x-.162,x+.162,.267,h,h+.289,trim,.22)
  if(!rem||i%2===0)continue
  for(const side of [-1,1])block(x+1.14*side,x+1.44*side,-.2,.119,23.46,26.84,'brick')
  for(let j=0;j<28;j++){
   const curve=(i,r)=>at(x+r*Math.cos(i*Math.PI/28),.12,26.84+r*Math.sin(i*Math.PI/28))
   B.brick.quad(curve(j,1.14),curve(j+1,1.14),curve(j+1,1.44),curve(j,1.44),clay,[[0,0],[0,.067],[.27,.067],[.27,0]])
  }
  bar(x-.165,x+.165,.235,27.937,28.395,trim,.281)
 }
}
