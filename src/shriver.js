import {bronzes} from './bronze.js'
import {mountWindows} from './windows.js'
import {cartouche,flight} from './architecture.js'
import {ink,limestone} from './trim.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture,normalTexture} from './landscape'
export function shriver(scene,surface){
 const y=15.436-1.37,root=new T.Group(),parts=[]
 root.position.set(78.75,y,321);root.rotation.y=Math.PI+.049;scene.add(root)
 const brick=new T.MeshStandardMaterial({normalMap:normalTexture('red_brick_03'),map:texture('red_brick_03'),color:0xffe2d2})
 function masonry(g){
  const p=g.attributes.position,u=g.attributes.uv
  for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+p.getZ(i))/1.09,p.getY(i)/1.09)
  const m=new T.Mesh(g,brick);m.castShadow=m.receiveShadow=true;root.add(m)
 }
 function detail(g,col='#eee9dd'){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  const c=new T.Color(col),a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)c.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)
 }
 const box=(x,h,z,w,t,d,c)=>detail(new T.BoxGeometry(w,t,d).translate(x,h,z),c)
 masonry(new T.BoxGeometry(30,13,4).translate(0,5,-4.05))
 masonry(new T.BoxGeometry(15,12,2.2).translate(0,6,-1))
 const panes=[]
 const wall=new T.Shape()
 wall.moveTo(-7.5,0)
 for(const x of [-4.5,0,4.5]){
  wall.lineTo(x-1.46,0);wall.lineTo(x-1.46,7.5)
  wall.absarc(x,7.5,1.46,Math.PI,0,true);wall.lineTo(x+1.46,0)
  for(const s of [-1,1])box(x+1.46*s,4.3,3.04,.12,6.4,.16)
  detail(new T.TorusGeometry(1.46,.078,8,34,Math.PI).translate(x,7.5,3.04))
  box(x,7.74,.14,1.97,2.65,.17)
  box(x,6.39,.26,2.16,.132,.36)
  panes.push([x,7.74,.237,1.71,2.43],[x,4.24,.273,1.72,.64])
  box(x,3,.15,2.11,3.48,.16)
  box(x,2.58,.25,1.79,2.45,.08,'#54412f')
  for(const s of [-1,1]){
   const center=x+s*.446
   panes.push([center,2.88,.326,.753,1.71])
   box(center,1.74,.32,.721,.39,.073,'#72523b')
   box(x+s*.091,2.41,.422,.048,.53,.126,'#c49955')
   if(x===0){
    box(s*1.12,3.04,.38,.26,3.41,.61)
    detail(new T.BoxGeometry(1.56,.15,.74).rotateZ(-s*.46).translate(s*.64,5.08,.41))
   }
  }
  box(x,4.76,.23,x===0?2.92:2.27,.192,x===0?.9:.45)
  if(x===0){
   const lintel=new T.Shape()
   lintel.moveTo(-1.26,4.83);lintel.lineTo(1.26,4.83);lintel.lineTo(0,5.41);lintel.closePath()
   detail(new T.ExtrudeGeometry(lintel,{depth:.44,bevelEnabled:false}).translate(0,0,.13),'#d9d6cd')
  }
 }
 mountWindows(root,panes)
 wall.lineTo(7.5,0);wall.lineTo(7.5,10.6);wall.lineTo(-7.5,10.6);wall.closePath()
 masonry(new T.ExtrudeGeometry(wall,{depth:1.05,bevelEnabled:false}).translate(0,0,1.95))
 box(0,10.88,1,15.31,.77,4.49)
 for(const [h,w,d,t] of [[10.52,15.44,4.59,.112],[11.21,15.47,4.52,.092],[11.32,15.76,4.79,.156],[11.46,16.03,4.93,.1]])box(0,h,1,w,t,d)
 for(let j=-22;j<=22;j++)box(j*.342,11.263,3.315,.16,.105,.15)
 for(const x of [-6.77,-2.25,2.25,6.77]){
  masonry(new T.BoxGeometry(1.265,8.786,.19).translate(x,5.93,3.023))
  box(x,10.37,3.105,1.46,.157,.324)
  box(x,10.207,3.105,1.33,.17,.255)
  box(x,1.86,3.12,1.43,.169,.33)
 }
 for(const s of [-1,1]){
  const a=-s*Math.atan2(4.4,7.9)
  for(const [d,h,w] of [[3.45,.185,9.22],[3.37,.099,8.8],[3.32,.082,8.63]]){
   detail(new T.BoxGeometry(w,h,.277).rotateZ(a).translate(3.96*s,13.49+(d-3.32)*2.5,d))
  }
 }
 
 box(0,11.24,-3.87,30.4,.4,4.5)
 const pediment=new T.Shape()
 pediment.moveTo(-7.9,11.45);pediment.lineTo(7.9,11.45);pediment.lineTo(0,15.85);pediment.closePath()
 detail(new T.ExtrudeGeometry(pediment,{depth:6,bevelEnabled:false}).translate(0,0,-2.72),'#74acdc')
 cartouche(detail,13.02,3.315,1.51,true)
 // Raised quartered shield and the folded ribbon above the dedication.
 const shield=new T.Shape()
 shield.moveTo(-.641,.64);shield.lineTo(.641,.64);shield.bezierCurveTo(.7,-.08,.45,-.62,0,-.81)
 shield.bezierCurveTo(-.45,-.62,-.7,-.08,-.641,.64)
 detail(new T.ExtrudeGeometry(shield,{depth:.086,bevelSize:.043,bevelThickness:.028,bevelSegments:2}).translate(0,13.01,3.59))
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)box(s*(.122+.17*j),13.285,3.705,.169,.507,.031,j%2?'#e6b954':'#24344b')
  const panel=new T.Shape()
  panel.moveTo(.031*s,0);panel.lineTo(.55*s,0);panel.lineTo(.405*s,-.35);panel.lineTo(.031*s,-.68)
  detail(new T.ExtrudeGeometry(panel,{depth:.03,bevelEnabled:false}).translate(0,12.986,3.689),s===1?'#a23439':'#32455a')
  box(.27*s,12.765,3.732,.381,.07,.04)
  box(.27*s,12.735,3.731,.075,.375,.04)
  for(let j=0;j<8;j++){
   const r=.095+.013*j,x=.83+j*.21
   detail(new T.SphereGeometry(r,12,8).scale(.66,1.68,.64).rotateZ(s*.44).translate(x*s,13.95-.474*x,3.506))
  }
 }
 ink(root,7.04,.71,0,10.87,3.268,c=>{
  c.font='145px Georgia';c.fillStyle='#9c907c';c.fillText('S H R I V E R    H A L L',0,0)
 })
 for(const x of [-6.77,-2.25,2.25,6.77]){
  box(x,10.06,3.15,1.55,.39,.44)
  box(x,1.57,3.19,1.68,.42,.53)
 }
 // Octagonal lantern over the roof ridge.
 for(const [h,rt,rb,t,tint] of [[15.3,1.6,1.61,9.23],[19.98,1.84,1.84,.24],[20.92,1.14,1.21,1.67],[21.88,1.32,1.35,.23],[22.67,.075,1.32,1.52,'#596a69'],[23.99,.032,.05,1.55,'#47443a']]){
  detail(new T.CylinderGeometry(rt,rb,t,8).translate(0,h,-3.87),tint)
 }
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4
  detail(new T.BoxGeometry(.55,1.19,.15).translate(0,20.92,1.07).rotateY(a).translate(0,0,-3.87),'#424343')
 }
 box(0,24.26,-3.87,1.63,.087,.079,'#47443a')
 for(const s of [-1,1]){
  detail(new T.BoxGeometry(9.44,.35,6.5).rotateZ(-s*.51).translate(4*s,13.69,.35))
  box(s*11,3.3,-1.94,2.2,4,.32)
  box(s*11,.81,-1.14,1.36,.61,1.22,'#6f6a65')
  // Flanking hedges are instanced from planting.json.
  box(s*2.28,6,1.17,1.48,10,2.4,'#794838')
  box(s*6.76,5.4,1.17,1.48,10,2.4,'#794838')
 }
 box(0,.6,1.64,16,1.54,3.8)
 const upper=flight(detail,{top:1.37,start:3.54,width:16,steps:11,rise:1.42/11,run:3.04/11,splay:.18})
 const lower=flight(detail,{top:-.206,start:13.75,width:13.24,steps:4,rise:.125,run:.38})
 for(const side of [-1,1]){
  const x=6.43*side
  for(let i=0;i<5;i++)box(x,.423-.039*i,6.62+1.45*i,.039,1.07,.039,'#292f32')
  detail(new T.BoxGeometry(.054,.054,7.28).rotateX(.022).translate(x,.954,10.14),'#292f32')
 }
 bronzes(root)
 for(const s of [-1,1]){
  box(11*s,1.55,-1.13,1.02,1.02,.86,'#555049')
  box(11*s,2.052,-1.13,1.19,.134,.988,'#766f60')
  // Continuous stepped parapets flank the terrace and lower marble flight.
  for(let i=0;i<10;i++){
   const z=6.55+.715*i
   box(s*6.79,.039-.017*i,z,.48,.149,.711)
  }
  for(let i=0;i<4;i++)box(6.79*s,-.22-.125*i,13.94+i*.38,.48,.225,.379)
 }
 // Centered open lantern with layered octagonal cornices and a finial.
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  const x=1.57*Math.sin(a),z=-3.87+1.57*Math.cos(a)
  detail(new T.CylinderGeometry(.146,.168,3.11,14).translate(x,18.15,z))
  detail(new T.BoxGeometry(.83,1.96,.12).translate(0,18.201,1.46).rotateY(a+.393).translate(0,0,-3.87),'#494e4d')
 }
 for(const [y,r] of [[16.41,1.86],[16.63,1.79],[19.72,1.81],[20.24,1.67]])detail(new T.CylinderGeometry(r,r+.068,.163,8).translate(0,y,-3.87))
 const geom=mergeGeometries(parts),m=new T.Mesh(geom,limestone(geom))
 m.castShadow=m.receiveShadow=true;root.add(m)
 return (x,z)=>{
  const u=x-78.75,v=z-321,c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y)
  const a=c*u-s*v,t=s*u+c*v
  return y+Math.max(upper(a,t),lower(a,t),t>=-.26&&t<3.54&&Math.abs(a)<8?1.37:-Infinity)
 }
}
