import * as T from 'three'
import {jitter} from './geometry'
import {texture,normalTexture} from './landscape'

// The four upright trees flanking Gilman's portico in G380 have emerging
// foliage. Smaller trees in the recessed beds have multiple stems. Build a
// tapered branching skeleton with fine terminal twigs and sparse leaf buds.
function springTree(x,z,h,surface,ornamental){
 const positions=[],uv=[],index=[],leaf=[],leafColor=[]
 let seq=0
 const rand=()=>jitter(++seq,x+z)
 const up=new T.Vector3(0,1,0)
 function stem(a,b,r0,r1){
  const dir=b.clone().sub(a).normalize()
  const orth=new T.Vector3(1,0,0).cross(dir).normalize(),v=dir.clone().cross(orth)
  const sides=r0>.1?12:r0>.022?6:3
  const start=positions.length/3
  for(let i=0;i<=sides;i++){
   const t=i*2*Math.PI/sides
   const w=orth.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
   positions.push(...a.clone().addScaledVector(w,r0),...b.clone().addScaledVector(w,r1))
   uv.push(i/sides,a.y*.76,i/sides,b.y*.76)
   const s=start+i*2
   if(i<sides)index.push(s,s+2,s+1,s+1,s+2,s+3)
  }
 }
 function fork(origin,direction,length,r,level){
  let p=origin
  const ring=rand()*Math.PI*2
  for(let j=0;j<4;j++){
   const q=p.clone().addScaledVector(direction,length*.25)
   q.x+=(rand()-.5)*length*.046;q.z+=(rand()-.5)*length*.046
   stem(p,q,r*(1-j*.19),r*(.81-j*.19))
   if(level>0&&j>0){
    const angle=ring+j*2.4
    const child=direction.clone().multiplyScalar(.69).add(new T.Vector3(Math.cos(angle)*.72,.24,Math.sin(angle)*.72)).normalize()
    fork(q,child,length*(.42+.24*rand()),r*.5,level-1)
   }else if(level===0&&j>0){
    const l=ornamental?.025:.048
    for(let k=0;k<3;k++){
     const shade=.42+.45*rand()
     const u=q.clone().addScaledVector(direction,l*rand()*2)
     const t=rand()*6.28
     leaf.push(...u,u.x+l*Math.cos(t),u.y+l*.65,u.z+l*Math.sin(t),u.x-l*Math.sin(t),u.y+l*1.65,u.z+l*Math.cos(t))
     for(let f=0;f<3;f++)leafColor.push(.38*shade,.56*shade,.098*shade)
    }
   }
   p=q
  }
 }
 for(let k=0;k<(ornamental?5:1);k++){
  let p=new T.Vector3(0,-.14,0)
  const lean=ornamental?.22:.022,L=h*(.8+rand()*.16),angle=k*2.4
  for(let j=0;j<15;j++){
   const q=p.clone().addScaledVector(up,L/15)
   q.x+=(Math.sin(angle)*lean+(rand()-.5)*.086)*L/15
   q.z+=(Math.cos(angle)*lean+(rand()-.5)*.092)*L/15
   const radius=ornamental?.042:h*.0146
   stem(p,q,radius*(j?1-j*.062:1.61),radius*(1-(j+1)*.062))
   if(j>=(ornamental?2:3)){
    const t=j*2.4+rand()*.57+angle
    const u=(j-3)/11,reach=ornamental?.215:.26
    const direction=new T.Vector3(Math.cos(t),.58+.95*u+rand()*.48,Math.sin(t)).normalize()
    fork(q,direction,h*reach*(1-.71*u),radius*(.42-.31*u),ornamental?2:4)
   }
   p=q
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 const buds=new T.BufferGeometry();buds.setAttribute('position',new T.Float32BufferAttribute(leaf,3));buds.setAttribute('color',new T.Float32BufferAttribute(leafColor,3));buds.computeVertexNormals()
 const base=surface(x,z)
 return [g.translate(x,base,z),buds.translate(x,base,z)]
}

// These hand-placed trees have unique branch patterns, but share two
// materials. Preserve each tree's bounds for both sun and camera passes.
export function springGrove(scene,trees,surface,multiDraw){
 if(!trees.length)return
 const models=trees.map(([x,z,h,source])=>springTree(x,z,h,surface,source==='photo'))
 const materials=[
  new T.MeshStandardMaterial({map:texture('bark_brown_02'),normalMap:normalTexture('bark_brown_02'),color:0xd3c5b7}),
  new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 ]
 function add(mesh){
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 }
 materials.forEach((mat,i)=>{
  const pieces=models.map(model=>model[i])
  if(!multiDraw){
   for(const geo of pieces)add(new T.Mesh(geo,mat))
   return
  }
  const n=pieces.reduce((sum,g)=>sum+g.attributes.position.count,0)
  const indices=pieces.reduce((sum,g)=>sum+(g.index?.count||0),0)
  const mesh=new T.BatchedMesh(pieces.length,n,indices,mat)
  for(const geo of pieces)mesh.addInstance(mesh.addGeometry(geo))
  add(mesh)
 })
}
