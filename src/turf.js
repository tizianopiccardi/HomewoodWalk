import {windMaterial} from './wind'
import * as T from 'three'
import {jitter} from './geometry.js'

// Reuse one patch of instanced blades. A world-space mask excludes paved areas.
export function turf(scene,cover,surface){
 const blade=new T.BufferGeometry()
 const pos=[],colorsPerVertex=[],normals=[]
 // Clipped grass has flat tips and a gentle lean. Each tuft gets five blades
 // with a darker base and a lighter tip. Mesh cost is independent of campus size.
 for(let i=0;i<5;i++){
  const angle=i*2.4,a=Math.cos(angle),b=Math.sin(angle)
  const h=.032+.021*jitter(i,17),w=.0033+.0015*jitter(i,21)
  const x=.018*a,z=.018*b,lean=.012+.013*jitter(i,23)
  for(const [sign,tip] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
   const offset=sign*w*(1-.56*tip)
   pos.push(x+a*lean*tip-b*offset,h*tip,z+b*lean*tip+a*offset)
   normals.push(a*.18,.98,b*.18)
   colorsPerVertex.push(...(tip?[1.26,1.36,1.1]:[.78,.86,.69]))
  }
 }
 blade.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 blade.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 blade.setAttribute('color',new T.Float32BufferAttribute(colorsPerVertex,3))
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,opacity:.64})
 mat.onBeforeCompile=s=>{
  // A pixel centre can be far outside a subpixel blade. Evaluate colour at a
  // covered sample to prevent negative extrapolation along its narrow edge.
  for(const stage of ['vertex','fragment']){
   const key='color_pars_'+stage
   s[stage+'Shader']=s[stage+'Shader'].replace('#include <'+key+'>',
     T.ShaderChunk[key].replace('varying vec3 vColor','centroid varying vec3 vColor'))
  }
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <opaque_fragment>',`
    diffuseColor.a*=1.-smoothstep(2.1,4.26,length(vViewPosition));
    outgoingLight+=diffuseColor.rgb*vec3(.054,.068,.04);
    #include <opaque_fragment>
   `)
 }
 windMaterial(mat,'grass')
 const lawn=new T.InstancedMesh(blade,mat,32768),obj=new T.Object3D()
 lawn.count=0;lawn.receiveShadow=true;lawn.frustumCulled=false;scene.add(lawn)
 const colors=['#569438','#629437','#89a94a','#407329','#65892d'].map(c=>new T.Color(c))
 // Cache one-metre squares on the world grid. Only new squares need
 // terrain samples, and a turn can reuse every already generated tuft.
 const cells=new Map(),active=[],view=new T.Frustum(),matrix=new T.Matrix4()
 lawn.setColorAt(0,colors[0])
 for(const attr of [lawn.instanceMatrix,lawn.instanceColor])attr.setUsage(T.DynamicDrawUsage)
 function grow(x,z){
  const transforms=new Float32Array(256*16),tints=new Float32Array(256*3)
  const bounds=new T.Box3()
  let count=0
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const u=x+i/16,v=z+j/16,a=jitter(u,v),b=jitter(v,u)
   const px=u+a*.062,pz=v+b*.062,lift=cover.tuftHeight(px,pz,b)
   if(lift<0)continue
   obj.position.set(px,surface(px,pz)+lift-.002,pz)
   bounds.expandByPoint(obj.position)
   obj.rotation.y=b*6.28;obj.scale.set(1,.76+a*.49,1);obj.updateMatrix()
   obj.matrix.toArray(transforms,count*16)
   colors[Math.floor(b*5)].toArray(tints,count*3)
   count++
  }
  bounds.expandByScalar(.09)
  return {x,z,count,bounds,matrices:transforms.subarray(0,count*16),colors:tints.subarray(0,count*3)}
 }
 let prevX,prevZ
 return camera=>{
  const eye=camera.position,x=Math.floor(eye.x),z=Math.floor(eye.z)
  if(x!==prevX||z!==prevZ){
   prevX=x;prevZ=z
   cover.update(eye.x,eye.z)
   for(const [key,p] of cells)if(Math.abs(p.x-x)>5||Math.abs(p.z-z)>5)cells.delete(key)
   for(let i=x-5;i<=x+5;i++)for(let j=z-5;j<=z+5;j++){
    const key=i*4096+j
    if(!cells.has(key))cells.set(key,grow(i,j))
   }
  }
  // The fragment shader reaches zero opacity at 4.26 m. Keep the full
  // square if even one blade could still fall inside the camera frustum.
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let n=0,dirty=false
  for(const p of cells.values()){
   if(!p.count||p.bounds.distanceToPoint(eye)>4.26||!view.intersectsBox(p.bounds))continue
   if(active[n]!==p){active[n]=p;dirty=true}
   n++
  }
  if(!dirty&&active.length===n)return
  active.length=n
  let count=0
  for(const p of active){
   lawn.instanceMatrix.array.set(p.matrices,count*16)
   lawn.instanceColor.array.set(p.colors,count*3)
   count+=p.count
  }
  lawn.count=count
  if(count)for(const attr of [lawn.instanceMatrix,lawn.instanceColor]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,count*attr.itemSize)
   attr.needsUpdate=true
  }
 }
}
