import * as T from 'three'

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
   const angle=Number.parseInt(item.id.slice(-2),16)*.09
   const c=Math.cos(angle),s=Math.sin(angle)
   function vertex(u,v,w){
    vertices.push(x+c*u-s*w,y+v,z+s*u+c*w)
    colors.push(color.r,color.g,color.b)
   }
   function part(g,tint,u,v,w,rx=0,rz=0){
    color.set(tint)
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
   if(kind==='jay'){
    const gold=0xf9ae18,ink=0x312747
    for(const side of [-1,1]){
     box(ink,side*.08,.13,0,.036,.28,.035)
     box(ink,side*.08,.035,.05,.08,.055,.19)
     round(gold,side*.157,.35,-.04,.087,.146,.19)
     round(ink,side*.116,.635,.115,.032,.04,.032)
    }
    round(gold,0,.35,0,.185,.24,.185)
    round(0xffeda5,0,.36,.09,.145,.188,.127)
    round(0xffc428,0,.61,.04,.18,.154,.17)
    part(new T.ConeGeometry(.125,.25,10),gold,0,.785,-.04,-.62)
    part(new T.ConeGeometry(.069,.18,8),ink,0,.585,.24,Math.PI/2)
    part(new T.BoxGeometry(.18,.05,.38),gold,0,.29,-.255,-.33)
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
  let nearest,d=4.8
  for(const item of items){
   const r=Math.hypot(x-item.x,z-item.z)
   if(r<d){d=r;nearest=item}
   if(r>16||seen.has(item.id))continue
   point.set(item.x,item.y+.65,item.z).project(camera)
   if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1){
    seen.add(item.id)
    signal(item.kind+'_visible',null,item.id)
   }
  }
  return {nearest}
 }
 return {reset,sample}
}
