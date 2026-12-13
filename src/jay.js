import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {footShadow} from './visitor.js'
import {speaker,speakerSite} from './speaker.js'
import {phraseMs} from './protocol.js'
export {phraseMs}

// Open lawns and forecourts. Test the actual rig clearance and the viewing
// spot against the same geometry used for walking. Seed belongs to the room.
const locations=[
 ['Keyser',20.5,75.7,1.62],['Wyman',81,250,-.21],['The Beach',222,75,1.51],
 ['Freshman',169,-137,0],['Shriver',81,300,-.2],['Decker',-29,370,0],
 ['Levering',-16,172,1.53],['Library',107,60,-1.52],['Mudd',54,-86,.31],
 ['Mason',-30,386,0],['Krieger',87,91,-.11],['Maryland',80,218,-1.52],
 ['Ames',37,91,.32],['Homewood Field',53,-403,1.4],['Babb Field',138,-276,0],
 ['Hodson',-62,223,1.3],['Museum',201,34,1.6]
]
function shuffle(rows,rand){
 for(let n=rows.length-1;n>0;n--){
  const i=Math.floor(rand()*(n+1))
  ;[rows[n],rows[i]]=[rows[i],rows[n]]
 }
 return rows
}
function deck(seed,round,size){
 let state=seed^Math.imul(round+1,0x9e3779b1)
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 return shuffle(Array.from({length:size},(_,i)=>i),random)
}
// Choose one permutation of the seven moves per round. The same shift
// applied to every site keeps all the Jays doing different moves. Reading
// a round directly lets a late arrival skip hours of earlier choreography.
export function danceOrder(seed,round,size){
 const order=deck(seed,round,size)
 // Swap only the first two, so the previous deck's last slot is stable.
 if(round>0&&size>2&&order[0]===deck(seed,round-1,size).at(-1)){
  ;[order[0],order[1]]=[order[1],order[0]]
 }
 return order
}

export function choreography(seed,clips,sites){
 const size=clips.length
 // Each clip loops for two or three eight-beat phrases. Shuffle the longer
 // slots separately so every round lasts exactly 17 phrases for seven moves.
 const longer=Math.floor(size/2),roundLength=2*size+longer
 let phrase=-1,round=-1,move=-1,order,lengths
 return elapsed=>{
  const next=Math.floor(elapsed/phraseMs)
  if(next===phrase)return false
  phrase=next
  const block=Math.floor(phrase/roundLength)
  if(block!==round){
   round=block
   order=danceOrder(seed,round,size)
   lengths=deck(seed^0x51ed270b,round,size).map(i=>i<longer?3:2)
  }
  let slot=0,repeat=phrase%roundLength
  while(repeat>=lengths[slot])repeat-=lengths[slot++]
  // Only crossfade on the first loop, including when joining mid-move.
  const previous=repeat?null:slot?order[slot-1]:round?danceOrder(seed,round-1,size).at(-1):null
  for(const [i,s] of sites.entries()){
   s.clip=clips[(i+order[slot])%size]
   s.previous=previous===null?null:clips[(i+previous)%size]
   if(s.root)s.root.name='Jay · '+s.clip.name
  }
  const changed=move!==round*size+slot
  move=round*size+slot
  return changed
 }
}

// Blend the moving poses for one beat. Sampling absolute time avoids drift
// after culling or a suspended tab. Only two actions can be active at once.
export function dancePose(s,phase){
 const blend=s.previous&&phase<.5?s.previous:null
 if(s.action?.getClip()!==s.clip){
  s.mixer.stopAllAction()
  s.outgoing=null
  s.action=s.mixer.clipAction(s.clip).play()
 }
 if((s.outgoing?.getClip()??null)!==blend){
  s.outgoing?.stop()
  s.outgoing=blend?s.mixer.clipAction(blend).play():null
 }
 const t=phase*2
 const weight=blend?t*t*(3-2*t):1
 s.action.setEffectiveWeight(weight)
 s.outgoing?.setEffectiveWeight(1-weight)
 // The source actions start on Blender frame one at 30 fps.
 s.mixer.setTime(1/30+(phase+s.offset)%4)
}
export function spots(seed,free,surface){
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const sites=[]
 for(const [title,u,v,angle] of [locations[0],...shuffle(locations.slice(1),rng)]){
  for(const [a,b] of [[0,0],[2.1,0],[-2.1,0],[0,2.1],[0,-2.1]]){
   const x=u+a,z=v+b,y=surface(x,z)
   if(sites.some(s=>Math.hypot(x-s.x,z-s.z)<42))break
   if(!free(x,z)||![[.9,0],[-.9,0],[0,.9],[0,-.9]].every(([dx,dz])=>
    free(x+dx,z+dz)&&Math.abs(surface(x+dx,z+dz)-y)<.058))continue
   const vx=x+Math.sin(angle)*4.2,vz=z+Math.cos(angle)*4.2
   if(!free(vx,vz)||Math.abs(surface(vx,vz)-y)>.37)continue
   const speaker=speakerSite(x,z,angle,free,surface)
   if(!speaker)continue
   sites.push({x,z,y,angle,title,speaker,view:[vx,vz,angle,-.137],offset:Math.floor(rng()*8)*.5})
   break
  }
  if(sites.length===7)break
 }
 return {sites,rng}
}
// Fixed to bind-space so the grain follows the sleeves through the dance.
function fleece(mat){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 nap;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnap=position;')
  shader.fragmentShader='varying vec3 nap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 f=fract(floor(nap*vec3(.085,.18,.224))*.1031);
   f+=dot(f,f.yzx+33.33);
   float grain=fract((f.x+f.y)*f.z);
   diffuseColor.rgb*=1.+.33*(grain-.5)*(1.-smoothstep(1.,6.,length(vViewPosition)));
  `)
 }
}
export async function dancers(scene,surface,free,data,show){
 const gltf=await new GLTFLoader(new T.LoadingManager()).setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/jay.glb')
 gltf.scene.traverse(o=>{
  if(!o.isSkinnedMesh)return
  o.receiveShadow=true
  if(o.material.name==='Fleece')fleece(o.material)
 })
 const frustum=new T.Frustum(),pv=new T.Matrix4()
 let seed,sites=[],startTime=0,schedule
 function arrange(value=1,at=0){
  startTime=performance.now()-at
  if(seed===value)return
  seed=value
  for(const {root} of sites)if(root){
   scene.remove(root)
   root.traverse(o=>o.skeleton?.dispose())
  }
  data.dancers=null
  const layout=spots(seed,free,surface)
  sites=data.dancers=layout.sites
  const clips=shuffle([...gltf.animations],layout.rng)
  for(const s of sites){
   s.bounds=new T.Sphere(new T.Vector3(s.x,s.y+1,s.z),1.84)
  }
  schedule=choreography(seed,clips,sites)
  sync(startTime+at)
 }
 function sync(now){
  const elapsed=Math.max(0,now-startTime)
  if(schedule(elapsed))show(sites)
  return elapsed%phraseMs/phraseMs*4
 }
 function add(s){
  const actor=clone(gltf.scene),root=s.root=new T.Group()
  root.name='Jay · '+s.clip.name
  root.add(actor,footShadow(),speaker(s))
  root.position.set(s.x,s.y+.018,s.z);root.rotation.y=s.angle
  scene.add(root)
  s.mixer=new T.AnimationMixer(actor)
 }
 function update(cam,now){
  const phase=sync(now)
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const s of sites){
   const d=cam.position.distanceToSquared(s.bounds.center)
   if(d>110**2||!frustum.intersectsSphere(s.bounds)){
    if(s.root)s.root.visible=false
    continue
   }
   if(!s.root)add(s)
   if(s.root.visible&&now-s.last<(d>42**2?66:d>22**2?32:0))continue
   s.root.visible=true
   dancePose(s,phase)
   s.last=now
  }
 }
 return {arrange,update,sync}
}
