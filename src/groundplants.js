import * as T from 'three'
import {inRing} from './geo.js'
import {jitter} from './geometry.js'

// Low, strap-leaved plantings under the windows and at the ends of the
// clipped hedges in the Malone exterior photographs. Constrain the drifts
// to the mapped beds, clear of the walks, large trunks and existing shrubs.
export function foundationPlants({beds,trees,shrubs}){
 const plantings=[]
 const near=([x,z])=>x>7&&x<31&&z>341&&z<410
 const bed=beds.filter(([ring])=>ring.some(near))
 const trunks=trees.filter(near),existing=shrubs.filter(near)
 function plant(x,z,h){
  if(!bed.some(([p,holes])=>inRing(x,z,p)&&!holes.some(q=>inRing(x,z,q))))return
  if(trunks.some(([u,v])=>(x-u)**2+(z-v)**2<.24))return
  if(existing.some(([u,v])=>(x-u)**2+(z-v)**2<.235))return
  plantings.push([x,z,h])
 }
 function row(x,z,dx,dz,n){
  for(let i=0;i<n;i++){
   const m=jitter(i,z)
   if(m<.14)continue
   const size=.65+.55*jitter(z,i)
   plant(x+i*dx+.18*(m-.5),z+i*dz+.14*(jitter(i,x)-.5),size)
  }
 }
 row(14.3,346.86,.37,-.019,30)
 row(14.9,347.26,.41,.004,26)
 row(14.45,355.78,.37,-.019,31)
 row(13.88,358.76,.021,.39,116)
 row(13.16,361.71,.021,.39,106)
 return plantings
}

function clump(){
 const p=[],colors=[],normals=[],indices=[]
 for(let i=0;i<54;i++){
  const angle=i*2.39996
  const ax=Math.cos(angle),az=Math.sin(angle)
  const radius=.045+.062*jitter(i,79)
  const length=.19+.25*jitter(i,26)
  const tilt=.26+.9*jitter(i,72)
  const width=.006+.006*jitter(i,11)
  const hue=jitter(i,89),mature=hue>.92
  for(let j=0;j<6;j++){
   const f=j/5
   const out=radius+length*(f*.15+f*f*tilt*.57)
   const y=length*(f-.73*tilt*f*f*f)-.021
   const span=width*(1-f*f*.985)
   const at=p.length/3
   for(const side of [-1,1]){
    p.push(ax*out-az*span*side,y,az*out+ax*span*side)
    normals.push(...new T.Vector3(ax*(.53-f)+az*.29*side,.72,az*(.53-f)-ax*.29*side).normalize())
    const val=(.18+.93*f)*(.75+.41*hue)*(.91+side*.09)
    if(mature)colors.push(.31*val,.255*val,.103*val)
    else colors.push((.094+.084*hue)*val,.272*val,(.031+.041*hue)*val)
   }
   if(j)indices.push(at-2,at,at-1,at-1,at,at+1)
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,a] of [['position',p],['color',colors],['normal',normals]])g.setAttribute(key,new T.Float32BufferAttribute(a,3))
 g.setIndex(indices)
 return g
}

export function drifts(scene,plants,surface){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 const patch=new T.InstancedMesh(clump(),mat,plants.length)
 const dummy=new T.Object3D()
 plants.forEach(([x,z,h],i)=>{
  dummy.position.set(x,surface(x,z),z)
  dummy.rotation.y=jitter(z,x)*6.28
  dummy.scale.setScalar(h)
  dummy.updateMatrix()
  patch.setMatrixAt(i,dummy.matrix)
 })
 patch.castShadow=patch.receiveShadow=true
 scene.add(patch)
 return (x,z)=>{patch.visible=Math.abs(x-17)<53&&Math.abs(z-375)<78}
}
