import {opaqueDistance} from './mist.js'
import * as T from 'three'

// Compact repeated geometry by model and detail level. Keep independent
// lists for the eye and the two cached sun projections. A tree behind the
// player can still shade the walk, without drawing it in the colour pass.
export function instanceBatches(scene,lighting,multiDraw=false){
 const clips=[lighting.light,lighting.far]
 const view=new T.Frustum(),matrix=new T.Matrix4(),previous=new T.Matrix4()
 const lists=[],ground=[]
 // Thin horizontal tiles waste a lot of space inside bounding spheres.
 // Only use the tighter box test on surfaces which never cast shadows.
 function groundTile(mesh,bounds,index){
  if(!bounds){
   mesh.geometry.computeBoundingBox()
   bounds=mesh.geometry.boundingBox
  }
  ground.push({mesh,bounds,index})
 }
 // The terrain and the paths use world coordinates and do not cast
 // shadows. Their visible subsets are completely defined by groundTile.
 function groundBatch(count,vertices,indices,material){
  const mesh=new T.BatchedMesh(count,vertices,indices,material)
  mesh.frustumCulled=mesh.perObjectFrustumCulled=mesh.sortObjects=false
  mesh.receiveShadow=true
  return mesh
 }
 function register(records,levels,material,{limits=[],padding=0,depth,cast=true}={}){
  if(!records.length)return
  const tinted=!!records[0].tint
  if(!levels[0].boundingSphere)levels[0].computeBoundingSphere()
  const bounds=levels[0].boundingSphere
  const objects=records.map(({matrix,tint,minLevel=0})=>{
   const sphere=bounds.clone().applyMatrix4(matrix)
   sphere.radius+=padding
   return {matrix,tint,sphere,minLevel}
  })
  const thresholds=limits.map(d=>d*d)
  function pass(light){
   const batches=levels.map(geometry=>{
    if(!geometry)return null
    const mesh=new T.InstancedMesh(geometry,material,objects.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.boundingSphere=new T.Sphere()
    mesh.castShadow=!!light
    mesh.receiveShadow=!light
    mesh.count=0
    if(tinted){
     mesh.setColorAt(0,objects[0].tint)
     mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    }
    const batch={mesh,slots:[],count:0,dirty:false}
    if(light){
     mesh.customDepthMaterial=depth
     // Only draw this list during the matching depth pass. A zero
     // instance count skips the GPU draw in all other passes.
     mesh.onBeforeShadow=(_renderer,_object,_camera,shadowCamera)=>{
      mesh.count=shadowCamera===light.shadow.camera?batch.count:0
     }
     mesh.onAfterShadow=()=>{mesh.count=0}
    }
    scene.add(mesh)
    return batch
   })
   return {light,batches}
  }
  const passes=[pass(null)]
  if(cast)for(const light of clips)passes.push(pass(light))
  lists.push({objects,thresholds,passes})
 }
 function update(camera){
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const moved=!previous.equals(matrix)
  if(moved){
   view.setFromProjectionMatrix(matrix)
   previous.copy(matrix)
   for(const {mesh,bounds,index} of ground){
    const visible=view.intersectsBox(bounds)&&bounds.distanceToPoint(camera.position)<=opaqueDistance+2
    if(index===undefined)mesh.visible=visible
    else mesh.setVisibleAt(index,visible)
   }
  }
  for(const light of clips){
   if(!light.shadow.needsUpdate)continue
   light.updateMatrixWorld()
   light.target.updateMatrixWorld()
   light.shadow.updateMatrices(light)
  }
  const {x,z}=camera.position
  for(const {objects,thresholds,passes} of lists)for(const {light,batches} of passes){
   if(!light&&!moved)continue
   if(light&&!light.shadow.needsUpdate){
    for(const batch of batches)if(batch)batch.mesh.visible=false
    continue
   }
   const frustum=light?light.shadow.getFrustum():view
   for(const batch of batches)if(batch)batch.count=0
   for(const object of objects){
    const {matrix,tint,sphere}=object
    const d2=(matrix.elements[12]-x)**2+(matrix.elements[14]-z)**2
    // The height fog reaches full opacity at 355 m.
    if(d2>(opaqueDistance+sphere.radius)**2||!frustum.intersectsSphere(sphere))continue
    let k=object.minLevel
    while(k<thresholds.length&&d2>=thresholds[k])k++
    const batch=batches[k]
    if(!batch)continue
    const slot=batch.count++
    if(batch.slots[slot]===object)continue
    batch.slots[slot]=object
    batch.mesh.setMatrixAt(slot,matrix)
    if(tint)batch.mesh.setColorAt(slot,tint)
    batch.dirty=true
   }
   for(const batch of batches)if(batch){
    const {mesh,count}=batch
    mesh.visible=count>0
    if(!light)mesh.count=count
    if(!batch.dirty||!count)continue
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor])if(attr){
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,count*attr.itemSize)
     attr.needsUpdate=true
    }
    batch.slots.length=count
    batch.dirty=false
   }
  }
 }
 return {register,groundTile,groundBatch,update,multiDraw}
}
