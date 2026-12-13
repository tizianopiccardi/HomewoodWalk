import {gilmanTower} from './gilman-tower.js'
import {gilmanBase,lowerFlights,gilmanLocal,gilmanPaving} from './terraces.js'
import {flight} from './architecture.js'
import {texture,normalTexture} from './landscape.js'
import {mountWindows} from './windows'
import {ink,trim,limestone} from './trim'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function gilman(scene,surface){
 const root=new T.Group(),parts=[]
 const base=gilmanBase
 root.position.set(-.77,base,73.72);root.rotation.y=Math.PI/2+.049
 scene.add(root);const panes=[]
 for(const [h,z,power,radius] of [[6.9,-2.22,58,12],[22.6,-2.31,49,11]]){
  const accent=new T.PointLight(0xffc683,0,radius,2)
  accent.position.copy(root.localToWorld(new T.Vector3(0,h,z)))
  accent.userData.lantern=power;scene.add(accent)
 }
 function add(g,x,y,z,color='#f2ede3'){
  // Keep the vertices shared on the turned balusters and the metalwork.
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.deleteAttribute('uv')
  g.translate(x,y,z)
  const c=new T.Color(color),a=[]
  for(let i=0;i<g.attributes.position.count;i++)a.push(c.r,c.g,c.b)
  g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g)
 }
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),x,y,z,c)
 const drum=(x,y,z,r,h,c)=>add(new T.CylinderGeometry(r,r,h,24),x,y,z,c)
 box(0,.06,-3.2,12.5,3.38,7.9,'#d6cabc')
 const detail=(g,c)=>add(g,0,0,0,c)
 const upper=flight(detail,{top:1.75,start:.75,width:12.5,steps:11,rise:(1.75-lowerFlights[0].top)/11,run:3.225/11,pickets:true})
 const lower=lowerFlights.map(f=>flight((g,c)=>detail(g.translate(f.u,0,0),c),f))
 // Shield and paired swags in the pediment.
 const shield=new T.Shape()
 shield.moveTo(0,-.7)
 shield.quadraticCurveTo(.63,-.29,.52,.42)
 shield.lineTo(0,.68);shield.lineTo(-.52,.42)
 shield.quadraticCurveTo(-.63,-.29,0,-.7)
 for(const [scale,z,tint] of [[1.06,.849,'#efece6'],[.88,.913,'#cfcfc7'],[.786,.971,'#f1eee7']]){
  add(new T.ExtrudeGeometry(shield,{depth:.069,bevelEnabled:false,curveSegments:8}).scale(scale,scale,1),0,15.16,z,tint)
 }
 for(const s of [-1,1]){
  for(const drop of [.02,.135]){
   const swag=new T.CatmullRomCurve3([[.52,15.39],[.805,14.991],[1.234,14.789],[1.78,14.91]].map(([x,y])=>new T.Vector3(s*x,y-drop,.96)))
   detail(new T.TubeGeometry(swag,20,.05,6))
  }
  add(new T.CylinderGeometry(.038,.111,.325,8),s*1.78,14.665,.97)
  for(let i=0;i<18;i++)add(new T.BoxGeometry(.097,.162,.12).rotateZ(-s*.45),s*(.29+i*.34),16.488-.164*i,1.063)
 }
 for(const x of [-5.25,-1.77,1.77,5.25]){
  box(x,1.94,0,1.19,.4,1.19)
  add(new T.CylinderGeometry(.4,.51,9.65,32),x,7,0)
  for(const y of [2.18,2.31,11.57,11.8,12])drum(x,y,0,.57,.14)
  box(x,12.23,0,1.32,.39,1.32)
  for(const [h,r,d] of [[2.22,.592,.054],[2.4,.524,.075],[11.34,.462,.081],[11.48,.509,.063],[11.68,.608,.061],[11.96,.665,.078]])drum(x,h,0,r,d)
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   add(new T.SphereGeometry(.12,8,6).scale(.79,1.41,.48).rotateX(.316).translate(0,0,.546).rotateY(a),x,11.79,0)
  }
 }
 for(const [y,w,h,d] of [[12.54,12.52,.36,7.8],[13.1,12.35,.8,7.6],[13.63,12.95,.32,8],[13.9,13.4,.22,8.3]])box(0,y,-3,w,h,d)
 const shape=new T.Shape();shape.moveTo(-6.6,14);shape.lineTo(6.6,14);shape.lineTo(0,17.17);shape.closePath()
 add(new T.ExtrudeGeometry(shape,{depth:7,bevelEnabled:false}),0,0,-6.15,'#e6e2da')
 for(const side of [-1,1]){
  for(const [y,z,w,h] of [[15.6,1.04,7.64,.32],[15.35,.92,7.36,.14]])add(new T.BoxGeometry(w,h,.49).rotateZ(-side*.45),side*3.3,y,z)
  box(side*1.75,4.35,-5.25,.48,5.2,.6)
 }
 box(0,4.41,-5.53,3.5,5.35,.36,'#584536')
 box(0,7.13,-5.24,4.25,.8,.71)
 for(let i=0;i<6;i++)for(const x of [-.69,.69])box(x,2.3+.74*i,-5.31,1.16,.61,.13,'#3b2920')
 for(let i=-9;i<=9;i++)box(i*.68,13.42,1,.29,.27,.36)
 // Front elevation, stone courses and cupola.
 const white='#e6e5db',shade='#c6c3b8',glass='#263641'
 box(0,13.75,-6.38,12,2,.3,'#723a30')
 box(0,9.3,-5.44,2.6,3.9,.64,white)
 box(0,9.5,-5,2.3,3.2,.14,glass)
 box(0,8,-4.68,4,.34,1.4,white)
 for(let i=-8;i<=8;i++)box(i*.23,8.56,-4,.08,1,.08,'#30302b')
 box(0,9.05,-4,4,.09,.09,'#30302b')
 for(const s of [-1,1]){
  box(16*s,.1,-6.66,20,4.7,.52,shade)
  for(let j=0;j<16;j++){
   const x=s*(6.625+1.25*j)
   box(x,1.26,-6.33,1.245,2.19,.16,'#d8d3c9')
  }
  for(const y of [2.48,7.45,13.6,14.1])box(s*15.8,y,-6.57,19.55,y>13?.38:.16,.74,white)
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
   const x=s*(7.94+3.9*i),y=4.85+j*5.27,z=-6.36
   box(x,y,z,1.91,3.16,.3,shade)
   box(x,y,z+.19,1.67,2.92,.18,glass)
   box(x,y-1.6,z+.23,2.12,.15,.5,white)
   box(x,y+1.76,z+.14,.56,.37,.29,white)
   panes.push([x,y,z+.29,1.67,2.92])
  }
  // Return the rail around the planting shelf.
  for(let i=0;i<51;i++){
   const x=(7.18+i*.175)*s
   drum(x,.855,8.79,i%10?.014:.023,1.02,'#313639')
  }
  for(const h of [.46,1.36])box(s*11.55,h,8.79,8.8,.048,.05,'#34373b')
 }
 // Stone seat walls turn with the two flights at the planting shelf.
 for(const side of [-1,1]){
  for(let j=0;j<6;j++){
   const x=side*(7.97+j*1.47)
   box(x,-.31,8.77,1.47,1.24,.372,'#d8d3ca')
   box(x,.36,8.77,1.467,.12,.47)
  }
  for(let i=0;i<17;i++){
   const x=side*(5.92+.052*i)
   box(x,2.32,.432,.024,1.18,.026,'#2d302d')
  }
  box(6.34*side,2.914,.432,.94,.043,.056,'#2d302d')
  box(6.49*side,.06,-3.15,.48,3.34,7.8,'#d9d4cc')
  box(6.49*side,1.748,-3.15,.53,.094,7.82)
  for(let j=0;j<11;j++){
   const h=1.75-j*(1.75-lowerFlights[0].top)/11
   box(6.49*side,h/2-.42,.75+(j+.5)*3.225/11,.48,h+.84,3.225/11,'#dfd9cf')
  }
 }
 const neck=mergeGeometries([new T.BoxGeometry(9.02,6.9,8.4).translate(0,17.72,-7),
  ...[-1,1].map(s=>new T.BoxGeometry(1.16,6,.211).translate(s*3.911,17.74,-2.716))])
 const {position:p,uv}=neck.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+p.getZ(i))/1.09,p.getY(i)/1.09)
 const support=new T.Mesh(neck,new T.MeshStandardMaterial({map:texture('red_brick_03'),normalMap:normalTexture('red_brick_03'),color:0xffe2d2}))
 support.castShadow=support.receiveShadow=true;root.add(support)
 gilmanTower(root,add,ink)
 // Dormers and repeated modillions at the eaves.
 for(const s of [-1,1]){
  for(let i=0;i<56;i++)box(s*(6.17+i*.347),13.84,-6.02,.15,.21,.25)
  for(const t of [7.46,12.84,18.36,23.75]){
   const x=s*t
   box(x,14.95,-7.2,1.83,1.57,1.84)
   box(x,14.94,-6.21,1.41,1.41,.15,glass)
   const hood=new T.CylinderGeometry(.939,.939,2.32,20,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2)
   add(hood,x,15.697,-7.44,'#83a19a')
   add(new T.CircleGeometry(.735,28,0,Math.PI),x,15.643,-6.163,glass)
   add(new T.TorusGeometry(.805,.105,7,28,Math.PI),x,15.646,-6.187,white)
   box(x,15.642,-6.126,1.48,.067,.062)
   for(const j of [-1,1])for(const a of [-1,1]){
    const bar=new T.QuadraticBezierCurve3(new T.Vector3(x+j*.343,15.632,-6.127),
     new T.Vector3(x+j*.304,15.99,-6.127),new T.Vector3(x+j*.302+a*.217,16.254,-6.127))
    detail(new T.TubeGeometry(bar,7,.024,5))
   }
   box(x,16.011,-6.102,.044,.76,.043)
   for(let i=-1;i<=1;i++){
    box(x+i*.35,14.95,-6.11,.046,1.42,.036)
    box(x,14.95+i*.35,-6.11,1.41,.046,.036)
   }
  }
  box(19*s,16,-12,1.38,6.2,1.52,'#723e34')
  box(19*s,19.398,-12,1.375,.322,1.518,'#483935')
  box(19*s,19.1,-12,1.55,.29,1.66,'#ad8472')
  for(let i=0;i<92;i++)box(s*(6.2+i*.2),2.67,-5.87,.034,.98,.034,'#191a1b')
  box(s*15.34,3.2,-5.87,18.42,.08,.08,'#222328')
 }
 panes.push([0,9.5,-4.913,2.3,3.2])
 mountWindows(root,panes)
 trim(root,box,add)
 const g=mergeGeometries(parts)
 const mesh=new T.Mesh(g,limestone(g))
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 return (x,z)=>{
  const [a,t]=gilmanLocal(x,z)
  for(const [l,r,f,b,y] of gilmanPaving)if(a>=l&&a<=r&&t>=f&&t<=b)return y
  if(t>=-6.8&&t<.75&&Math.abs(a)<6.25)return base+1.75
  if(t<.75||t>12||Math.abs(a)>31)return -Infinity
  return base+Math.max(upper(a,t),...lower.map((level,i)=>level(a-lowerFlights[i].u,t)))
 }
}
