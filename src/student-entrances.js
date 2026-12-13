import {Group} from 'three'
import {curtainWall} from './curtain.js'
import {Batch,paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'
import {quadPoint} from './breezeway.js'
import {amesPiers,amesBeds,amesTables,leveringTables} from './quad-walks.js'
import {rec,cafe,seatTop,seatStart,seatRun,rampLevel,patio,tables} from './entrance-sites.js'
import {ink} from './trim.js'

const trim=paint('#d8dbd8'),gray=paint('#909499'),deep=paint('#454c53')
const night=paint('#233340'),white=paint('#f9f8ee')
function storefront(B,frame,scene){
 const kit=masonryKit(B,frame.point),{quad,block,rod}=kit
 const group=new Group()
 group.position.set(...kit.at(0,0,0));group.rotation.y=frame.angle
 scene.add(group)
 function glazing(l,r,v,y,h,n){
  quad('glass',[[l,v,y],[r,v,y],[r,v,h],[l,v,h]],trim,[[0,0],[n/4,0],[n/4,1/1.66],[0,1/1.66]])
 }
 function doors(x,v,y,width=2.13){
  const a=x-width/2,b=x+width/2
  glazing(a,b,v+.06,y,y+2.38,2)
  for(const u of [a,x,b])block(u-.041,u+.041,v+.06,v+.156,y,y+2.4,'solid',trim)
  for(const t of [y,y+2.31])block(a,b,v+.058,v+.157,t,t+.1,'solid',trim)
  for(const side of [-1,1]){
   const u=x+side*.14
   rod([u,v+.227,y+.76],[u,v+.227,y+1.34],.022,trim)
   for(const h of [.79,1.31])rod([u,v+.119,y+h],[u,v+.227,y+h],.02,trim)
  }
 }
 function sign(text,x,v,y,w,h){
  ink(group,w,h,x,y,v,c=>{
   c.font='bold 174px Arial';c.fillStyle='#303438';c.fillText(text,6,12,2010)
   c.fillStyle='#fafaf3';c.fillText(text,0,0,2010)
  })
 }
 return {...kit,glazing,doors,sign,group}
}

// The 2026 view from the loop road shows two bands of glazing separated by
// an angled soffit. The upper fins rotate independently along both ribbons.
export function recreation(B,outline,base,scene,roof,ringWall){
 const {block,wall,glazing,doors,sign,group,quad,rod,slab}=storefront(B,rec,scene)
 const top=34.94,y=seatTop
 const recessed=[...outline.slice(0,13),...[[7.68,0],[7.68,-5.24],[32.47,-5.24],[32.47,0]].map(p=>rec.point(...p))]
 ringWall(B.brick,recessed,base-2,top,paint('#efd6c4'),'brick')
 roof(B,outline,[],top,['flat','flat'])
 const panel=(l,r,v,b,h,color)=>block(l,r,v,v+.066,b,h,'solid',color)
 panel(-.02,7.7,.03,base-2,top+.08,gray)
 panel(32.32,36.5,.03,base-2,top+.08,gray)
 panel(7.7,32.32,.03,27.63,top+.08,gray)
 for(let i=0;i<=36;i++)panel(i-.012,i+.012,.053,i<8||i>32?base-2:27.68,top,deep)
 for(let j=0;j<5;j++)panel(0,j<2?7.7:36.48,.054,22.8+j*2.71,22.818+j*2.71,deep)
 block(-.12,36.65,-.15,.29,top,top+.154,'solid',trim)
 // Deep shadow return and glazing on the wooded south side.
 const end=outline[11],corner=outline[12]
 const side=(t,w)=>[corner[0]-.7249*t+.689*w,corner[1]+.689*t+.7249*w]
 const kit=masonryKit(B,side)
 const len=Math.hypot(end[0]-corner[0],end[1]-corner[1])
 kit.wall([0,.15],[len,.15],base-2,top,'solid',gray)
 kit.wall([0,.2],[len,.2],base-2,22.58,'plinth',trim)
 kit.wall([0,.21],[len,.21],22.58,30.26,'glass',trim)
 kit.block(0,len,.14,1.98,30.26,top,'solid',gray)
 for(let i=0;i<len;i+=1.17)kit.block(i,i+.021,1.97,2,30.26,top,'solid',deep)
 kit.block(0,len,.07,2.06,top,top+.14,'solid',trim)
 // Upper glazing, mullions, folded aluminium sunshades.
 panel(7.7,34,.12,28.07,32.85,deep)
 for(const [l,r,n] of [[7.7,17.35,10],[24.55,29.4,5]])glazing(l,r,.194,29.44,32.85,n)
 for(let i=0;i<45;i++){
  const u=3.36+i*.68,t=.84*Math.cos(i*.314+.15)
  const a=[u,.18],b=[u+.62*t,.18+.62*Math.sqrt(1-t*t)]
  slab([[a[0]-.037,a[1]],[b[0]-.037,b[1]],[b[0]+.037,b[1]],[a[0]+.037,a[1]]],28.08,32.85,'solid',trim)
 }
 // A recessed, furnished lobby under the canopy. A single transparent
 // curtain wall shows the depth of the room between reflective panels.
 const inside=new Batch(),film=curtainWall()
 film.transparent=true;film.depthWrite=false;film.opacity=.43
 const close=(l,r,h)=>block(l,r,-5.2,.1,y,h,'solid',deep)
 close(7.38,7.73,27.7);close(32.31,32.52,27.7)
 block(7.66,32.36,-5.2,.24,y-.15,y)
 block(7.66,32.36,-5.2,.24,27.57,27.67,'solid',trim)
 wall([7.66,-5.15],[32.37,-5.15],y,27.58,'solid',deep)
 const panes=masonryKit({glass:inside},rec.point)
 panes.quad('glass',[[7.7,.225,y],[32.32,.225,y],[32.32,.225,27.68],[7.7,.225,27.68]],trim,
   [[0,0],[3.75,0],[3.75,.602],[0,.602]])
 scene.add(inside.mesh(film))
 for(let i=0;i<=15;i++){
  const x=7.7+24.62*i/15
  block(x-.026,x+.026,.09,.247,y,27.65,'solid',deep)
  block(x-.034,x+.034,-4.89,-.18,27.535,27.587,'solid',white)
 }
 for(const u of [9.42,16,22.1,29.03]){
  rod([u,-3.2,y],[u,-3.2,27.62],.146,trim,12)
  block(u-.28,u+.28,-3.52,-2.89,y,y+.56,'solid',night)
 }
 for(const u of [8.9,13.41,15.68,26.46,29.04])tableSet({rod,block},u,-1.69,y)
 // The mural is fixed to the spandrel between the two glass doors.
 block(16.52,21.78,-.13,.23,y,27.68,'solid',night)
 doors(11.35,.24,y);doors(23.55,.24,y,2.54)
 sign('RALPH S. O’CONNOR CENTER',4.08,.154,26.45,5.72,.61)
 // Blue geometric vinyl beside the entry.
 ink(group,5.26,4.19,19.15,y+2.095,.259,c=>{
  c.scale(1,.24);c.fillStyle='#195994';c.fillRect(-1024,-830,2048,1660)
  c.strokeStyle='#86bce5';c.lineWidth=70
  for(let k=-3;k<=3;k++){
   c.beginPath();c.moveTo(-1400+k*340,900);c.lineTo(-540+k*340,0);c.lineTo(-1400+k*340,-900);c.stroke()
  }
  c.lineWidth=24;c.strokeStyle='#eff3ec'
  c.save();c.translate(-652,-168);c.rotate(.66)
  for(const [rx,ry] of [[258,258],[258,85],[95,258]]){
   c.beginPath();c.ellipse(0,0,rx,ry,0,0,2*Math.PI);c.stroke()
  }
  c.restore()
  for(const [text,x,h,size] of [['GO',60,-180,307],['HOP!',258,131,424]]){
   c.font='900 '+size+'px Georgia';c.lineJoin='round';c.fillStyle='#e5eff4'
   c.strokeStyle='#152d50';c.lineWidth=59;c.strokeText(text,x,h)
   c.strokeStyle='#80bfee';c.lineWidth=21;c.strokeText(text,x,h);c.fillText(text,x,h)
  }
 })
 const depth=u=>Math.min(4.94, .25+(u-7.7)*.69)
 for(const [a,b] of [[7.7,14.5],[14.5,35.99]]){
  const shape=[[a,.16],[a,depth(a)],[b,depth(b)],[b,.16]]
  slab(shape,27.65,27.99,'plinth',trim)
  wall(shape[1],shape[2],27.66,28.035,'solid',white)
 }
 for(let i=0;i<17;i++){
  const u=10+i*1.54
  block(u-.044,u+.044,.28,depth(u)-.21,27.61,27.657,'solid',white)
 }
 // The low brick connector with tall storefront windows, on the right.
 block(32.39,36.62,.07,16.96,20,28.42,'brick')
 block(32.13,36.7,.05,17,28.39,28.72,'solid',trim)
 block(32.31,32.42,.1,17,20,23.68)
 for(const [a,b,n] of [[1,7.16,4],[9.81,11.23,1],[14.1,15.51,1]]){
  quad('glass',[[32.29,a,23.74],[32.29,b,23.74],[32.29,b,28.2],[32.29,a,28.2]],trim,
   [[0,0],[n/4,0],[n/4,.602],[0,.602]])
  for(const h of [23.69,27.36,28.2])block(32.22,32.4,a,b,h,h+.104,'solid',white)
  for(let j=0;j<=n;j++){
   const v=a+(b-a)*j/n
   block(32.22,32.4,v-.06,v+.06,23.65,28.3,'solid',white)
  }
 }
 // Common landing, three deep seat walls with a fourth tread at the foot.
 block(7.76,21,0,seatStart,20,y)
 for(let i=0;i<4;i++){
  const v=seatStart+i*seatRun,h=y-.17*i
  block(10,21,v,v+seatRun,20,h-.066,'plinth',gray)
  block(10,21,v,v+seatRun+.019,h-.066,h,'plinth',white)
  if(i<3){
   const l=10+i*.5,r=17.84+i*.49
   block(l,r,v+.14,v+seatRun,h-.03,h+.25,'plinth',gray)
   block(l-.03,r+.03,v+.12,v+seatRun+.048,h+.25,h+.36,'plinth',trim)
  }
 }
 wall([21,0],[26.6,0],20,rampLevel(0),'plinth',trim)
 for(const [a,b] of [[0,5],[5,15.5]]){
  const h=rampLevel(a),k=rampLevel(b)
  quad('plinth',[[21,a,h],[21,b,k],[26.6,b,k],[26.6,a,h]],trim)
  for(const u of [21,26.6])quad('plinth',[[u,a,20],[u,b,20],[u,b,k],[u,a,h]],trim)
  wall([21,b],[26.6,b],20,k,'plinth',trim)
 }
 ink(group,.7,1.36,-.89,24.02,8.8,c=>{
  c.fillStyle='#328bd3';c.fillRect(-1024,-192,2048,384)
  c.fillStyle='#0b315e';c.fillRect(-1024,121,2048,71)
  c.fillStyle='#fff';c.scale(6.2,1);c.font='900 296px Georgia';c.fillText('J',0,-13,284)
  c.font='bold 59px Arial';c.fillText('BLUE JAYS',0,158,287)
 })
 rod([-1.4,8.8,24.7],[-.51,8.8,24.7],.024,night)
 for(const u of [-4.51,-2.65]){
  rod([u,5.3,20.7],[u,5.3,22.23],.092,deep,12)
  rod([u,5.3,22.23],[u,5.3,22.27],.094,trim,12,.01)
 }
}

function tableSet({rod,block},x,z,h=patio,ground){
 const post=(u,v,b,r=.024)=>rod([u,v,ground?ground(u,v)+.04:h-.01],[u,v,h+b],r,trim,8)
 post(x,z,.705,.053)
 for(let i=-5;i<=5;i++){
  const w=Math.sqrt(.26-i*i*.00815)
  block(x-w,x+w,z+.09*i-.041,z+.09*i+.041,h+.698,h+.736,'solid',trim)
 }
 for(const side of [-1,1]){
  const v=z+side*.81
  for(const l of [-.217,.217])for(const d of [-1,1])
   post(x+l,v+d*.204*side,d>0?.872:.452)
  for(let j=-2;j<=2;j++){
   block(x-.235,x+.235,v+.09*j-.041,v+.09*j+.041,h+.42,h+.46,'solid',trim)
   const w=v+side*.214
   block(x-.23,x+.23,w-.014,w+.014,h+.653+j*.077,h+.711+j*.077,'solid',trim)
  }
 }
}

export function leveringPlaza(B,surface){
 const kit=masonryKit(B,(x,z)=>[x,z])
 // The plaza falls toward Latrobe. Fit each chair leg to the pavers.
 for(const [x,z] of leveringTables)tableSet(kit,x,z,surface(x,z)+.055,surface)
}

export function amesCourt(B){
 const kit=masonryKit(B,quadPoint)
 const {block,rod,stone}=kit
 for(const [l,r] of amesBeds){
  block(l,r,24.8,25.06,14.22,15.05,'brick')
  block(l,r,24.76,25.1,15.05,15.12)
 }
 // An open trellis runs between the wings. Keep the bay in front
 // of the door clear all the way out to the central flight.
 for(const u of amesPiers){
  const pad=(r,b,t)=>block(u-r,u+r,16.1-r,16.1+r,b,t)
  pad(.265,14.29,14.56)
  const column=(b,t,r,s)=>rod([u,16.1,b],[u,16.1,t],r,stone,16,s)
  column(14.56,14.63,.235,.235)
  column(14.63,14.72,.235,.18)
  column(14.72,17.33,.18,.154)
  column(17.33,17.46,.154,.23)
  pad(.254,17.46,17.54)
 }
 block(-42.76,-25.46,15.88,16.32,17.54,17.86,'solid',stone)
 block(-42.76,-25.46,15.82,16.38,17.86,17.93)
 block(-42.76,-25.46,12.39,12.68,17.64,17.93,'solid',stone)
 for(let i=0;i<25;i++){
  const u=-42.54+i*.702
  block(u-.064,u+.064,12.4,16.68,17.93,18.14,'solid',stone)
 }
 for(const [u,v] of amesTables)tableSet(kit,u,v,14.445)
}

export function dining(B,scene){
 const kit=storefront(B,cafe,scene)
 const {block,rail,glazing,doors,sign}=kit
 const y=patio
 block(-7.1,10.2,-12,0,14,20.28,'brick')
 block(-7.17,10.19,-12,.44,20.22,20.47)
 glazing(-6.88,9.8,.071,y,19.99,12)
 for(let i=0;i<13;i++){
  const u=-6.88+i*1.39
  block(u-.03,u+.03,.07,.132,y,20.15,'solid',trim)
 }
 block(-6.94,9.92,.05,.16,18.67,18.755,'solid',trim)
 block(-6.94,9.92,.06,.19,19.83,20.21,'solid',night)
 doors(5.39,.136,y,2.49)
 sign('HOPKINS CAFÉ',5.39,.21,19.98,3.81,.36)
 rail(t=>[-7+17*t,.15,20.47],117,1.01)
 block(-7.1,10,0,18.4,14.4,y)
 // Full-height return from the roof walk to the first nosing.
 block(-7.66,-7.08,0,3.04,15.5,20.26,'brick')
 block(-7.68,-7.06,0,3.04,20.26,20.372)
 block(-3.82,3.26,2.17,14.61,y,y+.13)
 block(-3.71,3.15,2.29,14.49,y+.13,y+.143,'solid',paint('#433528'))
 for(const p of tables)tableSet(kit,...p)
}
