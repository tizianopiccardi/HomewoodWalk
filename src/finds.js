import * as T from 'three'
import {inFront} from './places.js'

// Bake the little objects into a single vertex-coloured mesh only when the
// nearby list changes. No shadow maps, animation loops or per-object lights.
export function finds(scene,surface,camera,signal,changed){
 let mesh,items=[],last=0
 const seen=new Set(),point=new T.Vector3()
 function reset(list){
  if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null}
  items=list
  changed()
  if(!items.length)return
  const vertices=[],colors=[],color=new T.Color()
  for(const item of list){
   const {x,z,kind}=item,y=item.y=surface(x,z)
   const angle=item.yaw==null?Number.parseInt(item.id.slice(-2),16)*.09:-item.yaw+(kind==='jay'?.46:0)
   const c=Math.cos(angle),s=Math.sin(angle)
   let scale=1,base=0
   function vertex(u,v,w){
    vertices.push(x+scale*(c*u-s*w),y+base+scale*v,z+scale*(s*u+c*w))
    colors.push(color.r,color.g,color.b)
   }
   function part(g,tint,u,v,w,rx=0,rz=0){
    color.set(tint)
    if(kind==='jay'&&tint!==0x152d48)color.multiplyScalar(1.65)
    g.rotateX(rx).rotateZ(rz).translate(u,v,w)
    const p=g.attributes.position
    for(let i=0;i<(g.index?.count??p.count);i++){
     const j=g.index?g.index.getX(i):i
     vertex(p.getX(j),p.getY(j),p.getZ(j))
    }
    g.dispose()
   }
   const box=(t,u,v,w,a,b,d,r)=>part(new T.BoxGeometry(a,b,d),t,u,v,w,0,r)
   const round=(t,u,v,w,a,b,d)=>part(new T.SphereGeometry(1,a<.06?6:12,a<.06?4:9).scale(a,b,d),t,u,v,w)
   const navy=0x152d48,brass=0xfbb937
   function star(u,v,w,r){
    // Two tapered points form the four rays of a glint.
    for(const dir of [-1,1]){
     part(new T.ConeGeometry(r*.23,r,5),0xffdc73,u,v+dir*r*.5,w,0,dir>0?0:Math.PI)
     part(new T.ConeGeometry(r*.2,r*.74,5),0xffdc73,u+dir*r*.37,v,w,0,-dir*Math.PI/2)
    }
   }
   if(kind==='jay'){
    const gold=0xffad08,ink=0x19182e
    const tier=(r1,r2,h,v,t)=>part(new T.CylinderGeometry(r1,r2,h,16),t,0,v,0)
    tier(.46,.51,.23,-.02,navy)
    tier(.45,.46,.045,.115,brass)
    tier(.33,.395,.435,.35,navy)
    tier(.42,.35,.065,.59,brass)
    tier(.435,.435,.075,.66,navy)
    tier(.42,.44,.03,.71,brass)
    star(0,.35,.376,.145)
    scale=1.55;base=.72
    for(const side of [-1,1]){
     box(ink,side*.08,.13,0,.036,.28,.035)
     box(ink,side*.08,.035,.05,.08,.055,.19)
     round(0xe48707,side*.166,.35,-.05,.096,.146,.19)
     round(0xffc432,side*.184,.38,-.06,.087,.121,.19)
     round(ink,side*.107,.635,.166,.031,.04,.032)
     round(0xfffaea,side*.111,.65,.19,.011,.012,.011)
    }
    round(gold,0,.35,0,.185,.24,.185)
    round(0xffeda5,0,.36,.09,.145,.188,.127)
    round(0xffc428,0,.61,.04,.18,.154,.17)
    part(new T.ConeGeometry(.132,.275,10),gold,0,.777,-.058,-.75)
    part(new T.ConeGeometry(.092,.244,8),0xffc428,0,.739,-.118,-1.04)
    part(new T.ConeGeometry(.075,.222,8).scale(1,1,.62),ink,0,.585,.269,Math.PI/2+.04)
    part(new T.BoxGeometry(.18,.05,.38),gold,0,.29,-.255,-.33)
    star(-.315,.78,0,.102)
    star(.305,.65,0,.07)
    star(.245,.91,0,.12)
   }else if(kind==='board'){
    // A shallow wall case fits between the sills. Its back meets the wall.
    scale=item.scale??.65;base=1.5-1.46*scale
    box(navy,0,1.46,-.11,2.27,1.43,.18)
    box(0xb47c48,0,1.39,0,2.1,1.18,.11)
    box(navy,0,2,0,2.24,.24,.18)
    box(navy,0,.8,0,2.24,.105,.175)
    box(brass,0,1.88,0,2.22,.025,.19)
    box(brass,0,2.125,0,2.36,.036,.24)
    box(navy,0,2.18,0,2.42,.083,.28)
    for(const side of [-1,1]){
     box(navy,side*1.08,1.44,0,.127,1.39,.166)
     box(brass,side*.53,2,.093,.76,.017,.012)
    }
    box(brass,0,2,.093,.125,.125,.018,Math.PI/4)
    box(0xfff6cf,-.765,1.48,.068,.39,.59,.024,.055)
    box(0x326797,-.77,1.565,.083,.33,.32,.01,.055)
    star(-.77,1.565,.095,.106)
    for(let i=0;i<3;i++)box(navy,-.76,1.35-i*.05,.083,.29-i*.035,.017,.01,.055)
    for(let i=0;i<item.count;i++){
     const u=-.33+i%4*.368,v=1.69-Math.floor(i/4)*.323
     box([0xffdc72,0xa3dcf3,0xffa29a,0xb5e79d][i%4],u,v,.072,.295,.27,.02,(i%3-1)*.085)
     box(0xa22826,u,v+.1,.092,.036,.036,.02)
     for(let j=0;j<2;j++)box(0x655340,u,v+.023-j*.05,.084,.19-j*.03,.012,.006)
    }
   }else{
    const card=kind==='card'
    box(0x745336,0,.37,0,.035,.92,.035)
    box(card?0x256eb4:0xffdd73,0,.76,0,card?.46:.31,.29,.035,-.045)
    for(const side of [-1,1]){
     if(card){
      for(const d of [-1,1])box(0xe4f0ff,d*.1,.835,.02*side,.242,.014,.01,d*.51)
      round(0xffbe37,0,.77,.026*side,.04,.04,.014)
     }else{
      round(0xb03528,0,.87,.028*side,.019,.019,.017)
      for(let i=0;i<3;i++)box(0x87603c,-.009,.79-i*.042,.019*side,.19-i*.02,.008,.004,-.045)
     }
    }
   }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.name='Campus finds'
  scene.add(mesh)
 }
 function sample(x,z,t){
  if(t-last<180)return
  last=t
  let nearest,d=4.8,guide=''
  for(const item of items){
   if(item.kind==='board'&&!inFront(item,x,z))continue
   const r=Math.hypot(x-item.x,z-item.z)
   if(r<4.8&&(item.kind==='jay'||nearest?.kind!=='jay'&&r<d)){d=r;nearest=item}
   if(item.kind==='jay'&&r>=4.8&&r<36){
    point.set(item.x,item.y+1.5,item.z).applyMatrix4(camera.matrixWorldInverse)
    const arrow=point.z>Math.abs(point.x)?'↶':Math.abs(point.x)<-point.z*.18?'↑':point.x<0?'←':'→'
    guide=arrow+'  Golden Jay · '+Math.round(r)+' m'
   }
   if(r>16||seen.has(item.id))continue
   point.set(item.x,item.y+(item.kind==='board'||item.kind==='jay'?1.5:.65),item.z).project(camera)
   if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1){
    seen.add(item.id)
    signal(item.kind+'_visible',null,item.id)
   }
  }
  return {nearest,guide}
 }
 return {reset,sample}
}
