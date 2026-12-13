import * as T from 'three'
import {hallPoint as plan,southFlight,southDoor,landing,opening,stairEdge,wallEnd,topStep,depth,deckLevel,rise,tread,westCount} from './hackerman.js'
import {paint,Batch} from './geometry.js'
import {elevation,windowPane} from './windows.js'
import {flight} from './architecture.js'

// Share the ground shader. The lifted paving, unlike a decal, has vertical
// returns where the planting beds are below the gallery.
export function entryPaving(tiles){
 const batch=new Batch(),feature=tiles.features.push({kind:'running',id:'hackerman-landing'})-1
 const axis=new T.Color(.9986,-.0528,0)
 const point=(u,v)=>{
  const [x,z]=plan(u,v)
  return [x,deckLevel(u,v),z]
 }
 function patch(l,r,a,b){
  batch.quad(point(l,a),point(l,b),point(r,b),point(r,a),axis)
 }
 patch(topStep,0,-3.12,3.12)
 patch(0,depth,-opening,opening)
 patch(depth,depth+5,-opening,opening)
 for(const sign of [-1,1]){
  const strip=(a,b)=>patch(topStep,-7.51,sign<0?-b:a,sign<0?-a:b)
  strip(3.12,8);strip(8,14)
 }
 const mesh=batch.mesh(new T.MeshLambertMaterial())
 mesh.receiveShadow=true
 mesh.userData.groundFeatures=new Uint16Array(batch.count).fill(feature)
 tiles.meshes.push(mesh)
}

export function hackerman(B,surface,drawRoof,ringWall){
 const stone=paint('#e4ded4'),cream=paint('#faf6eb'),iron=paint('#282728'),bronze=paint('#423a33')
 const clay=paint('#ffe2c7'),shadow=paint('#69625a')
 const eaves=11.32
 const rect=(a,b,l,r)=>[[a,l],[b,l],[b,r],[a,r]].map(([u,v])=>plan(u,v))
 const at=(u,v,y)=>{const [x,z]=plan(u,v);return [x,landing+y,z]}
 const flat=(a,b,l,r,y,color)=>B.solid.quad(at(a,l,y),at(a,r,y),at(b,r,y),at(b,l,y),color)
 function block(a,b,l,r,h,t,color,kind='solid'){
  if(r<l)[l,r]=[r,l]
  ringWall(B[kind],rect(a,b,l,r),landing+h,landing+t,color,kind)
  flat(a,b,l,r,t,color);flat(a,b,l,r,h,color)
 }
 const brick=(a,b,l,r,h,t)=>block(a,b,l,r,h,t,clay,'brick')
 const trim=(a,b,l,r,h,t)=>block(a,b,l,r,h,t,stone,'plinth')
 // The underside heights of the mapped building parts step down in the
 // middle, where a glazed bridge crosses the exterior passage.
 const length=36.37
 for(const side of [-1,1]){
  const lo=side<0?-length:opening,hi=side<0?-opening:length
  brick(0,depth,lo,hi,-2.72,eaves)
  const end=side*length
  elevation(B,rect(0,depth,lo,hi),landing,eaves,true,
   (a,b)=>Math.abs(a[1]-b[1])>3||Math.abs(a[1]-plan(0,end)[1])>1.5,surface,true,side>0?southDoor:{x:21.15,z:273.2})
  for(const face of [0,depth]){
   const dir=face===0?-1:1
   const band=(l,r,y,t,d,color,kind,back=0)=>block(face+dir*back,face+dir*d,l,r,y,t,color,kind)
   band(lo,hi,-2.4,.345,.051,stone,'plinth')
   band(lo,hi,.345,.435,.102,cream)
   band(lo,hi,7.34,7.52,.13,cream)
   band(lo,hi,10.63,10.81,.125,cream)
   band(lo,hi,10.81,11.09,.214,stone)
   band(lo,hi,11.09,eaves,.367,cream)
   const sash=(center,y,w,h)=>{
    const l=center-w/2,r=center+w/2
    band(l-.069,r+.069,y-.06,y+h+.068,.067,cream)
    band(l,r,y,y+h,.077,shadow)
    windowPane(B.sash,(a,b)=>at(face+dir*.092,l+w*a,y+h*b),center+y*6+face)
    band(l-.11,r+.11,y-.114,y-.048,.155,stone)
   }
   for(const [i,bay] of [4.62,7.92,11.23,14.56,17.89,21.24,24.56,27.91,31.25,34.4].entries()){
    const pos=side*bay
    if(face&&side>0&&bay>6.78&&bay<31.2)continue
    if(i===4||face&&i===0)band(pos-.96,pos+.96,.435,6.56,.022,stone,'plinth')
    sash(pos,.7,1.39,2.41);sash(pos,4.49,1.39,2.06)
    band(pos-1.216,pos+1.216,7.52,10.63,.042,cream)
    sash(pos,7.86,1.53,2.57)
    for(const s of [-1,1])sash(pos+s*.984,7.86,.255,2.57)
   }
   for(const d of [3.37,16.25,29.52,35.8]){
    if(face&&side>0&&d>6&&d<31)continue
    const v=side*d
    band(v-.059,v+.059,-1.16,11.1,.189,bronze,'solid',.068)
    for(const h of [.55,3.52,7.71,10.55])band(v-.084,v+.084,h,h+.082,.207,iron,'solid',.057)
   }
   // White jambs return into the opening. Leave a continuous threshold.
   const v=side*opening
   band(v-side*.065,v+side*.515,-.08,7.06,.16,stone,'plinth',-.246)
   band(v-side*.1,v+side*.036,-.04,6.67,.234,cream,'solid',-.14)
   for(let i=1;i<7;i++)band(v-side*.06,v+side*.51,i-.01,i,.164,shadow,'solid',.16)
  }
  // Dark reveal and glazed doors facing into the covered walk.
  const v=side*opening
  trim(.22,depth-.22,v,v-side*.074,-.02,.28)
  for(const [a,b] of [[1,4.84],[6,14.9],[15.56,19.7]]){
   const edge=(d,h,l,r,t,color)=>block(l,r,v-side*.021,v-side*d,h,t,color)
   edge(.083,.11,a,b,3.32,iron)
   const n=Math.round((b-a)/1.06),w=(b-a)/n
   for(let j=0;j<n;j++){
    const u=a+j*w
    B.glass.quad(at(u+.04,v-side*.091,.23),at(u+w-.046,v-side*.091,.23),at(u+w-.046,v-side*.091,3.21),at(u+.04,v-side*.091,3.21),paint('#879499'),[[0,0],[.22,0],[.22,.43],[0,.43]])
    edge(.139,.19,u,u+.064,3.28,bronze)
    if(j>0&&j<3)edge(.19,.78,u+.13,u+.166,1.46,stone)
   }
   edge(.142,2.61,a,b,2.69,bronze)
  }
 }
 // Rear projecting laboratory wing.
 const wing=rect(depth,depth+10.17,6.87,32.2)
 ringWall(B.brick,wing,landing-2.4,landing+9.1,clay,'brick')
 elevation(B,wing,landing-.2,9.3,true,(a,b)=>a[0]<35&&b[0]<35,surface)
 drawRoof(B,wing,[],landing+9.1,['flat','flat',0,null,'white'])
 brick(0,depth,-opening,opening,7.1,eaves)
 trim(0,depth,-opening,opening,6.78,7.1)
 const glass=paint('#91a6af')
 block(5.96,15.15,-opening,opening,3.38,6.78,bronze)
 for(const face of [0,depth]){
  const dir=face===0?1:-1,q=face===0?5.96:15.15
  const band=(l,r,y,t,d,color)=>block(face,face-dir*d,l,r,y,t,color)
  trim(face+dir*.24,face-dir*.16,-3.045,3.045,6.65,7.18)
  band(-2.57,2.57,6.57,6.72,.234,cream)
  band(-opening,opening,7.34,7.52,.13,cream)
  band(-opening,opening,7.52,10.66,.042,cream)
  for(let i=-1;i<=1;i++)windowPane(B.sash,(a,b)=>at(face-dir*.091,(i+a-.5)*1.53,7.85+2.59*b),i+2*face)
  band(-opening,opening,10.63,10.81,.125,cream)
  band(-opening,opening,10.81,11.09,.214,stone)
  band(-opening,opening,11.09,eaves,.367,cream)
  const pane=(a,h)=>at(q-dir*.038,a*4.94-2.47,h)
  B.glass.quad(pane(0,3.92),pane(1,3.92),pane(1,6.74),pane(0,6.74),glass,[[0,0],[.89,0],[.89,.55],[0,.55]])
  for(let i=-2;i<=2;i++)block(q,q-dir*.09,i*.916-.019,i*.916+.019,3.86,6.73,bronze)
  block(q,q-dir*.151,-opening,opening,3.4,3.9,shadow)
  for(const v of [-1.25,1.25]){
   const a=face+dir*2.84
   block(a-.027,a+.027,v-.027,v+.027,5.85,6.79,iron)
   block(a-.13,a+.13,v-.13,v+.13,5.54,5.91,cream)
   block(a-.158,a+.158,v-.158,v+.158,5.9,5.96,iron)
  }
 }
 drawRoof(B,rect(-.32,depth+.32,-length-.32,length+.32),[],landing+eaves,['hipped','slate',4.13])
 // Slate barrel dormers have white arched reveals on both long slopes.
 for(const v of [-21.7,-14.6,-9.82,-4.94,0,4.94,9.82,14.6,21.7]){
  for(const face of [0,depth]){
   const dir=face===0?1:-1
   const a=face+dir*1.35,b=a+dir*4.78,h=eaves+.59
   const p=(r,y,back=0)=>at(a+dir*back,v+r,h+y)
   block(a,b,v-.91,v+.91,h,h+1.4,stone)
   windowPane(B.sash,(x,y)=>p((x-.5)*1.59,.088+y*1.32,-.063),v+face)
   for(let i=0;i<14;i++){
    const arc=(index,r,back=0)=>p(r*Math.cos(index*Math.PI/14),1.39+r*Math.sin(index*Math.PI/14),back)
    B.solid.triangle(p(0,1.39),arc(i,.92),arc(i+1,.92),cream)
    B.solid.triangle(p(0,1.39,-.029),arc(i,.79,-.029),arc(i+1,.79,-.029),paint('#45505a'))
    if(i%2===1)B.solid.triangle(p(0,1.39,-.04),arc(i-.083,.803,-.04),arc(i+.083,.803,-.04),cream)
    B.slate.quad(arc(i,.93),arc(i+1,.93),arc(i+1,.93,4.78),arc(i,.93,4.78),paint('#adbed0'),[[i/19,0],[(i+1)/19,0],[(i+1)/19,1],[i/19,1]])
   }
  }
 }
 for(const side of [-1,1])for(const [u,v] of [[6.5,13.53],[10.25,23.53]]){
  const x=side*v,t=eaves+5.5
  brick(u-1.17,u+1.17,x-.94,x+.94,eaves,t)
  trim(u-1.31,u+1.31,x-1.03,x+1.03,t-.37,t-.19)
  for(let i=-2;i<=2;i++)block(u-1.18,u+1.18,x+i*.34-.091,x+i*.34+.091,t-.16,t+.18,shadow)
  trim(u-1.38,u+1.38,x-1.1,x+1.1,t+.18,t+.34)
 }
 // Capstones, end piers and a short balustrade around the higher walk.
 for(const side of [-1,1]){
  const v=side*stairEdge,end=side*wallEnd
  brick(topStep-.56,topStep,v,end,-1.82,.192)
  trim(topStep-.615,topStep+.04,v,end,.192,.258)
  for(let i=0;i<6;i++){
   const l=v+side*i*(wallEnd-stairEdge)/6
   trim(topStep-.64,topStep+.08,l,l+side*((wallEnd-stairEdge)/6-.009),.255,.357)
  }
  for(const p of [v+side*.26,end]){
   brick(topStep-.706,topStep+.122,p-.36,p+.36,-1.8,.31)
   trim(topStep-.77,topStep+.194,p-.413,p+.413,.31,.416)
   trim(topStep-.693,topStep+.12,p-.359,p+.359,.416,.486)
  }
  // Close the exposed side of the ramp into each planting bed.
  for(const u of [-7.51,topStep])for(let j=0;j<10;j++){
   const v=3.12+j*1.085,w=v+1.085
   const h=a=>deckLevel(u,a)-landing
   B.brick.quad(at(u,side*v,h(v)),at(u,side*w,h(w)),at(u,side*w,-1.15),at(u,side*v,-1.15),clay,[[0,h(v)],[1,h(w)],[1,-1.15],[0,-1.15]])
  }
  brick(-7.51,0,side*3.11,side*3.46,-1.25,.01)
  trim(-7.53,0,side*3.057,side*3.506,.01,.112)
  const r=side*3.37
  for(const h of [.243,1.02])block(-7.51,0,r-.035,r+.035,h,h+.046,iron)
  for(let i=0;i<46;i++){
   const u=-7.48+.166*i,d=i%9?.012:.034
   block(u-d,u+d,r-d,r+d,.11,1.07,iron)
  }
  for(const [a,b] of [[topStep,-6.85],[-6.63,-.08]])trim(a,b,side*2.21,side*2.338,-.05,.008)
 }
 for(const u of [-6.83,-.24])trim(u,u+.187,-3.09,3.09,-.09,.012)
 // South vestibule is below the main quad entrance. Keep the tread and
 // rail extents between the existing connector piers.
 const door=14.718,threshold=36.418,h=southDoor.level-landing
 trim(door-.995,door+.995,threshold-.12,threshold+southFlight.start,-1.84,h)
 for(const s of [-1,1]){
  const x=door+s*.81
  block(x-.026,x+.026,threshold+.19,threshold+southFlight.start,h+.928,h+.976,iron)
  for(let i=0;i<16;i++)block(x-.016,x+.016,threshold+.207+.155*i,threshold+.24+.155*i,h,h+.94,iron)
 }
 flight((geo,tint)=>{
  const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position
  const pt=i=>at(door+p.getX(i),threshold+p.getZ(i),p.getY(i)-landing)
  for(let i=0;i<p.count;i+=3)B.solid.triangle(pt(i),pt(i+1),pt(i+2),paint(tint))
 },southFlight)
 // Reuse the nosed stone treads, staggered joints and cast rails.
 flight((geo,tint)=>{
  const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position
  const pt=i=>at(-p.getZ(i),p.getX(i),p.getY(i))
  for(let i=0;i<p.count;i+=3)B.solid.triangle(pt(i),pt(i+1),pt(i+2),paint(tint))
 },{top:0,start:-topStep,width:stairEdge*2,steps:westCount,rise,run:tread})
}
