import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {instanceBatches} from '../src/instances.js'
import {visitorShadows} from '../src/visitor.js'

test('Instance lists handle turns, fog, changing levels, and separate sun cameras',()=>{
 const scene=new T.Scene()
 const light=new T.DirectionalLight(),far=new T.DirectionalLight()
 for(const sun of [light,far]){
  sun.position.set(0,50,1)
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.needsUpdate=true
 }
 const batches=instanceBatches(scene,{light,far})
 const camera=new T.PerspectiveCamera(70,1,.1,600)
 const g=[new T.BoxGeometry(),new T.SphereGeometry()]
 batches.register([-5,-22,4,-400].map(z=>({matrix:new T.Matrix4().makeTranslation(0,0,z)})),g,new T.MeshBasicMaterial(),{limits:[10]})
 batches.update(camera)
 const view=scene.children.filter(m=>!m.castShadow)
 const depths=scene.children.filter(m=>m.castShadow)
 assert.deepEqual(view.map(m=>m.count),[1,1])
 const generation=view[0].instanceMatrix.version
 batches.update(camera)
 assert.equal(view[0].instanceMatrix.version,generation)
 for(const sun of [light,far]){
  let casters=0
  for(const mesh of depths){
   assert.equal(mesh.count,0)
   mesh.onBeforeShadow(null,mesh,camera,sun.shadow.camera)
   casters+=mesh.count
   mesh.onAfterShadow()
   assert.equal(mesh.count,0)
  }
  // Includes the off-screen object at +4 and excludes the distant one.
  assert.equal(casters,3)
  sun.shadow.needsUpdate=false
 }
 camera.rotation.y=Math.PI
 camera.updateMatrixWorld()
 batches.update(camera)
 assert.deepEqual(view.map(m=>m.count),[1,0])
 assert.equal(view[0].instanceMatrix.array[14],4)
 assert.ok(depths.every(m=>!m.visible))
 camera.position.z=-12
 camera.updateMatrixWorld()
 batches.update(camera)
 assert.deepEqual(view.map(m=>m.count),[1,1])
 assert.equal(view[0].instanceMatrix.array[14],-5)
})

test('Shadows are compacted into one draw and cleared after visitors leave',()=>{
 const scene=new T.Scene()
 const prior=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
 try{
  const shadows=visitorShadows(scene)
  const root=new T.Group(),pad=new T.Group(),shadow=new T.Group()
  pad.position.y=.024
  for(let i=0;i<50;i++){
   root.position.set(i,1,2)
   shadows.add(root,shadow,[{pad}])
  }
  shadows.flush()
  assert.equal(scene.children.length,1)
  const [batch]=scene.children
  assert.equal(batch.count,100)
  assert.equal(batch.instanceMatrix.array[99*16+12],49)
  shadows.flush()
  assert.equal(batch.count,0)
  assert.equal(batch.visible,false)
 }finally{
  if(prior===undefined)delete globalThis.document
  else globalThis.document=prior
 }
})

import {terrainTiles} from '../src/terrain-tiles.js'
import {terrainDraper} from '../src/terrain-drape.js'

test('Terrain batching keeps original vertices and smooth normals while turning',()=>{
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-110, 2,1,-109, -2,0,-109, 0,0,110, 2,0,109, -2,1,109
 ],3))
 geometry.setIndex([0,1,2,3,5,4])
 geometry.computeVertexNormals()
 const material=new T.MeshBasicMaterial()
 for(const multiDraw of [false,true]){
  const scene=new T.Scene(),sun=new T.DirectionalLight()
  const batches=instanceBatches(scene,{light:sun,far:sun},multiDraw)
  terrainTiles(scene,{geometry,material},batches)
  assert.equal(scene.children.length,multiDraw?1:2)
  for(const attr of ['position','normal']){
   const expand=g=>[...g.index.array].map(id=>new T.Vector3().fromBufferAttribute(g.attributes[attr],id).toArray())
   assert.deepEqual(scene.children.flatMap(m=>expand(m.geometry)),expand(geometry))
  }
  const camera=new T.PerspectiveCamera(65,1,.1,400)
  const visibility=()=>multiDraw?[0,1].map(i=>scene.children[0].getVisibleAt(i)):scene.children.map(m=>m.visible)
  batches.update(camera)
  assert.deepEqual(visibility(),[true,false])
  camera.rotation.y=Math.PI
  camera.updateMatrixWorld()
  batches.update(camera)
  assert.deepEqual(visibility(),[false,true])
 }
})
test('Path batching preserves picking IDs across independently culled tiles',()=>{
 const sun=new T.DirectionalLight()
 const instances=instanceBatches(new T.Scene(),{light:sun,far:sun},true)
 const axis=Array.from({length:20},(_,i)=>i)
 const grid={left:0,top:0,dx:1,dz:1,width:20,height:20,sample:()=>0}
 const drape=terrainDraper(grid,[axis,axis],undefined,instances)
 for(const x of [1,16])drape.triangle([[x,1],[x,1.8],[x+.8,1]],new T.Color(),0,x)
 const [mesh]=drape.meshes()
 assert.equal(mesh.instanceCount,2)
 for(const x of [1,16]){
  const ray=new T.Raycaster(new T.Vector3(x+.2,10,1.2),new T.Vector3(0,-1,0))
  const [hit]=ray.intersectObject(mesh)
  assert.equal(mesh.userData.groundFeatures[hit.faceIndex],x)
 }
})
