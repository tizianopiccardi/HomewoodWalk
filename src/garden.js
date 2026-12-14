import * as T from 'three'
import {jitter} from './geometry'
const tau=2*Math.PI
// Foliage mass and leaf ribs are separate so distant hedges do not require
// rendering hundreds of individual leaves per plant.
function foliage(){
 const map=new T.TextureLoader().load('/assets/boxwood.webp')
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function shrubMass(){
 const g=new T.SphereGeometry(1,12,7),{position:p,uv}=g.attributes
 const shape=x=>Math.sign(x)*Math.pow(Math.abs(x),.69)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.04*Math.sin(x*13.1+z*10+y*6)
  p.setXYZ(i,shape(x)*.575*f,.44+.514*shape(y)*f,shape(z)*.565*f)
  uv.setXY(i,uv.getX(i)*3,uv.getY(i)*1.65)
 }
 g.computeVertexNormals()
 return g
}
function leafGeometry(tier){
 const pos=[],normal=[],colors=[],indices=[],buds=[]
 // Six triangles form the rolled edges, shoulder and raised midrib.
 const profile=[[0,0,-.018,.37],[.028,-.018,.004,.81],[.057,-.018,.008,1],
  [.081,0,-.004,1.2],[.057,.018,.008,1],[.028,.018,.004,.81],[.046,0,.012,1.13]]
 for(let i=0;i<395;i++){
  if((i%16===0?2:i%4===0?1:0)!==tier)continue
  const y=jitter(i,36)*1.4-.4,a=tau*jitter(i,4)
  const n=new T.Vector3(Math.sqrt(1-y*y)*Math.cos(a),y,Math.sqrt(1-y*y)*Math.sin(a))
  const s=x=>Math.sign(x)*Math.pow(Math.abs(x),.69)
  const p=new T.Vector3(s(n.x)*.57,.44+s(y)*.513,s(n.z)*.56)
  const bud=p.clone().addScaledVector(n,-.051)
  p.addScaledVector(n,.071*jitter(i,11)-.036)
  const t=new T.Vector3(-Math.sin(a),0,Math.cos(a))
  const w=t.clone().cross(n)
  const scale=.62+jitter(i,71)*.58
  const hue=(.52+.73*jitter(i,7))*(.76+.34*y)
  for(let j=0;j<3;j++){
   const b=j*2.094+i*5.65
   const axis=t.clone().multiplyScalar(Math.cos(b)).addScaledVector(w,Math.sin(b))
   const across=axis.clone().cross(n)
   const rake=.18+.68*jitter(j,i)
   const size=scale*(.86+.28*jitter(i,j))
   const face=n.clone().addScaledVector(axis,-rake);face.y+=.39;face.normalize()
   const lift=jitter(i+43,j),base=pos.length/3
   for(const [d,width,v,light] of profile){
    pos.push(...p.clone().addScaledVector(n,(v+d*rake)*size)
      .addScaledVector(axis,d*size).addScaledVector(across,width*size))
    buds.push(...bud,lift)
    normal.push(...face.clone().addScaledVector(across,width*18).addScaledVector(axis,(d-.042)*6.7).normalize())
    const value=light*hue*(width===0?1.14:.89+width*4)
    colors.push((.28+.14*lift)*value,.45*value,(.318-.125*lift)*value)
   }
   for(let k=0;k<6;k++)indices.push(base+k,base+(k+1)%6,base+6)
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,arr] of [['position',pos],['normal',normal],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 g.setAttribute('bud',new T.Float32BufferAttribute(buds,4))
 g.setIndex(indices);return g
}
const bands=[[7,12],[12,20],[19,31]]
function sprays(scene,tier){
 const geometry=leafGeometry(tier)
 const [start,end]=bands[tier]
 const leaves=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54})
 leaves.customProgramCacheKey=()=>'boxwood-'+tier
 leaves.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 bud;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float distanceToPlant=length(instanceMatrix[3].xz-cameraPosition.xz);
    float fold=smoothstep(${start}.+bud.w*1.7,${end}.,distanceToPlant);
    transformed=mix(transformed,bud.xyz,fold);
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 // Grow only when a denser patch enters view. No distance ranking or
 // hard instance cap, so new bushes cannot displace existing ones.
 let mesh
 const plants=[]
 return {
  end,plants,
  flush(){
   const count=plants.length
   if(!mesh||count>mesh.instanceMatrix.count){
    if(mesh){scene.remove(mesh);mesh.dispose()}
    mesh=new T.InstancedMesh(geometry,leaves,2**Math.ceil(Math.log2(Math.max(64,count))))
    mesh.receiveShadow=true;mesh.frustumCulled=false
    mesh.setColorAt(0,new T.Color())
    scene.add(mesh)
   }
   mesh.count=count
   for(let i=0;i<count;i++){
    mesh.setMatrixAt(i,plants[i].matrix);mesh.setColorAt(i,plants[i].tint)
   }
   for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
    a.clearUpdateRanges()
    if(count){a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true}
   }
   plants.length=0
  }
 }
}
export function garden(scene,data,surface,instances){
 const geometry=shrubMass(),mat=new T.MeshLambertMaterial({map:foliage()})
 const groups=new Map(),obj=new T.Object3D()
 for(const [x,z,h,kind,bedLevel,massOnly] of data.shrubs){
  const key=Math.floor(x/36)+','+Math.floor(z/36)
  const rand=jitter(x,z)
  obj.position.set(x,bedLevel??surface(x,z)+.025,z);obj.rotation.y=tau*rand
  const radius=kind===0?1.03:Math.min(1.77,.49+h*.77)
  obj.scale.set(radius,h,radius*(.91+.16*rand));obj.updateMatrix()
  if(!groups.has(key))groups.set(key,[])
  const tint=new T.Color().setHSL(.224+rand*.058,.32+rand*.14,(kind===2?.41:.392)+.11*rand)
  const sphere=new T.Sphere(new T.Vector3(x,obj.position.y+.47*h,z),Math.hypot(radius,.65*h))
  groups.get(key).push({x,z,matrix:obj.matrix.clone(),tint,sphere,massOnly})
 }
 const patches=[]
 instances.register([...groups.values()].flat(),[geometry],mat,{limits:[160]})
 for(const group of groups.values()){
  // Low groundcover shares the textured hedge mesh but skips the thousands
  // of raised leaf triangles on a full-size shrub.
  const list=group.filter(p=>!p.massOnly)
  if(list.length)patches.push({sphere:list.reduce((bounds,p)=>bounds.union(p.sphere),new T.Sphere()),list})
 }
 const layers=bands.map((_,i)=>sprays(scene,i))
 const frustum=new T.Frustum(),projection=new T.Matrix4(),previous=new T.Matrix4()
 return camera=>{
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(previous.equals(projection))return
  previous.copy(projection)
  frustum.setFromProjectionMatrix(projection)
  const {x,z}=camera.position
  for(const {sphere,list} of patches){
   const {center,radius}=sphere
   const d=Math.hypot(x-center.x,z-center.z)-radius
   if(d>31||!frustum.intersectsSphere(sphere))continue
   for(const plant of list){
    const d2=(plant.x-x)**2+(plant.z-z)**2
    if(d2>31**2||!frustum.intersectsSphere(plant.sphere))continue
    for(const layer of layers)if(d2<layer.end**2)layer.plants.push(plant)
   }
  }
  for(const layer of layers)layer.flush()
 }
}
