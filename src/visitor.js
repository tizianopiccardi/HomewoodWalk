import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {perform,gestures} from './gestures.js'
import {wrap,cheerDuration} from './protocol.js'

// Model in metres, facing -Z. One vertex-coloured skin per visitor. Each
// section is sculpted around its joint in bind space and attached to the
// same skeleton, including the shoes, bag straps, hood and hair.
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.87})
cloth.onBeforeCompile=shader=>{
 // Texture in bind space so the weave stays fixed to the moving fabric.
 shader.vertexShader='varying vec3 fabric;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfabric=position;')
 shader.fragmentShader='varying vec3 fabric;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 weave=fract(floor(fabric*370.)*vec3(.1031,.11369,.13787));
 weave+=dot(weave,weave.yzx+19.19);
 float strand=fract((weave.x+weave.y)*weave.z);
 diffuseColor.rgb*=1.+(strand-.5)*.21*(1.-smoothstep(2.,6.,length(vViewPosition)));
 `)
}
const coats=['#36516d','#ad6232','#346758','#b3a384','#803d46','#638195','#454756','#d2bb8a']
const faces=['#ad6a46','#724332','#e2ac87','#8c573e','#d49772','#bd8160']
const hair=['#262121','#593d30','#332622','#1e1b19','#6c4a34','#986538']
const jeans=['#263646','#3d4145','#58544c','#495c6a']
const straps=['#533e32','#20252c','#333b3d','#60463c']
const dark='#26262a',sole='#dfded5'
const sphere=new T.SphereGeometry(1,12,9),small=new T.SphereGeometry(1,8,6)
const smooth=(a,b,t)=>a+(b-a)*t
// At most 24 mesh templates in GPU memory. Pose and proportions are
// independent. The templates contain no per-player state.
const templates=new Map()
export function model(variant){
 const style=variant%24
 const root=new T.Group(),bones=[],points=[],facesIndex=[],colors=[],bind=[],weight=[]
 // Consecutive visitors have consecutive styles. The first LCG draw with
 // neighbouring seeds used to pick exactly the same face for all 24.
 // Rotate each group of six so hairstyles and outfits vary across tones.
 const skin=faces[(style+Math.floor(style/faces.length))%faces.length]
 let seed=style+71
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 rand() // Skip the old face draw to preserve existing hair, clothing and build.
 const pick=a=>a[Math.floor(rand()*a.length)]
 const shirt=coats[style%coats.length],locks=pick(hair),pants=pick(jeans),bag=pick(straps)
 const hat=(style%4)===0,curly=style%4===1,bun=style%4===2,hoodie=style%3!==0
 const height=.945+rand()*.096,build=.89+rand()*.205
 root.scale.set(build+.042*Math.sin(variant),height+.026*Math.cos(variant),1)
 function joint(name,parent,x,y,z=0){
  const b=new T.Bone()
  b.name=name;b.position.set(x,y,z);parent.add(b);b.slot=bones.length;bones.push(b)
  b.rest=(parent.rest||new T.Vector3()).clone().add(b.position)
  return b
 }
 const pelvis=joint('Hips',root,0,.923),spine=joint('Spine',pelvis,0,.048)
 const chest=joint('Chest',spine,0,.072),neck=joint('Neck',chest,0,.43)
 const head=joint('Head',neck,0,.078)
 const limbs=[],tracks=[spine,chest,neck,head]
 for(const s of [-1,1]){
  const side=s<0?'.R':'.L'
  const clavicle=joint('Clavicle'+side,chest,s*.044,.355)
  const upper=joint('UpperArm'+side,clavicle,s*.168,0),fore=joint('Forearm'+side,upper,0,-.285)
  const hand=joint('Hand'+side,fore,0,-.242)
  const fingers=['Thumb','Index','Middle','Ring','Little'].map((k,i)=>
   joint(k+side,hand,i?0:-s*.017,i?-.077:-.039,i?(i-2.5)*.021:-.033))
  const thigh=joint('Thigh'+side,pelvis,.093*s,-.026)
  const shin=joint('Shin'+side,thigh,0,-.42),shoe=joint('Foot'+side,shin,0,-.395)
  const toe=joint('Toe'+side,shoe,0,-.036,-.115)
  limbs.push({s,thigh,shin,shoe,toe,clavicle,upper,fore,hand,fingers})
  tracks.push(clavicle,upper,fore,hand,thigh,shin,shoe)
 }
 const rig={pelvis,spine,chest,head,limbs,tracks}
 let g=templates.get(style)
 if(!g){
  const vertex=new T.Vector3(),tint=new T.Color()
  function put(b,x,y,z,color,shade=1){
   points.push(x+b.rest.x,y+b.rest.y,z+b.rest.z)
   tint.set(color).multiplyScalar(shade).toArray(colors,colors.length)
   // Smooth weights span both sides of each cloth hinge.
   let other=b,blend=0
   if(b===chest&&y<.06){other=spine;blend=1-T.MathUtils.smoothstep(y,-.125,.06)}
   if(b===neck){other=head;blend=.57*T.MathUtils.smoothstep(y,.03,.097)}
   for(const limb of limbs){
    if(b===limb.upper){
     if(y<-.493){b=limb.fore;other=limb.hand;blend=T.MathUtils.smoothstep(-y,.493,.556)}
     else if(y>-.083){other=limb.clavicle;blend=.44*T.MathUtils.smoothstep(y,-.083,.082)}
     else{other=limb.fore;blend=1-T.MathUtils.smoothstep(y,-.333,-.237)}
    }else if(b===limb.thigh){
     if(y<-.756){b=limb.shin;other=limb.shoe;blend=.46*T.MathUtils.smoothstep(-y,.756,.833)}
     else if(y>-.115){other=pelvis;blend=.58*T.MathUtils.smoothstep(y,-.115,.084)}
     else{other=limb.shin;blend=1-T.MathUtils.smoothstep(y,-.492,-.348)}
    }else if(b===limb.shoe){other=limb.toe;blend=1-T.MathUtils.smoothstep(z,-.158,-.08)}
   }
   const w=Math.round(blend*255)
   bind.push(b.slot,other.slot,0,0);weight.push(255-w,w,0,0)
  }
  function shape(b,g,color,x,y,z,w,h,d,rx=0,rz=0){
   const start=points.length/3,attr=g.attributes.position
   const rotation=new T.Euler(rx,0,rz)
   for(let i=0;i<attr.count;i++){
    vertex.fromBufferAttribute(attr,i)
    const ao=.915+.085*vertex.y
    vertex.set(vertex.x*w,vertex.y*h,vertex.z*d).applyEuler(rotation)
    put(b,vertex.x+x,vertex.y+y,vertex.z+z,color,ao)
   }
   if(g.index)for(const k of g.index.array)facesIndex.push(k+start)
   else for(let i=0;i<attr.count;i++)facesIndex.push(i+start)
  }
  const oval=(b,c,x,y,z,w,h,d,rx=0,rz=0)=>shape(b,w<.045?small:sphere,c,x,y,z,w,h,d,rx,rz)
  const box=(b,c,x,y,z,w,h,d,r,rx=0)=>shape(b,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,1,1,1,rx)
  // Elliptical contours with variable depth, lateral offset and occlusion.
  function loft(b,c,rings,n=16){
   for(const [i,[y,w,d,z=0,x=0,ao=1]] of rings.entries()){
    const base=points.length/3
    for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n
     put(b,x+w*Math.cos(a),y,z+d*Math.sin(a),c,ao)
     if(i){
      const p=base+j,q=base+(j+1)%n
      facesIndex.push(p-n,p,q-n,q-n,p,q)
     }
    }
   }
  }
  loft(pelvis,pants,[[-.095,.013,.028],[-.064,.144,.107],[.008,.166,.129,.015],[.102,.145,.107]])
  loft(chest,shirt,[[-.136,0,0],[-.135,.178,.139,0,0,.62],[-.093,.182,.14],[-.081,.174,.133,0,0,.78],[-.071,.183,.141],[-.042,.181,.14,.002],[-.025,.18,.134,.004,0,.78],[-.015,.183,.14,-.002],[.055,.171,.124],[.16,.175,.123,-.007],[.295,.195,.136,-.013],[.357,.218,.126],[.409,.213,.095],[.447,.112,.083,0,0,.74],[.451,.041,.06]],20)
  oval(neck,skin,0,.053,-.02,.066,.104,.069)
  if(hoodie){
   loft(chest,shirt,[[-.081,.138,.032,-.111,0,.72],[-.065,.139,.034,-.114],[.01,.134,.028,-.116],[.075,.087,.017,-.119],[.079,.088,.019,-.121],[.083,.081,.017,-.115]])
   oval(chest,shirt,0,.417,.065,.163,.094,.121)
   oval(chest,shirt,0,.448,.024,.132,.051,.124)
   for(const s of [-1,1])oval(chest,sole,s*.042,.348,-.137,.003,.066,.003,.19,s*.08)
  }else oval(chest,shirt,0,.434,-.019,.111,.033,.103)
  // Piped backpack and outside pocket with a stitched colour patch.
  box(chest,bag,0,.159,.164,.321,.459,.168,.069,-.045)
  box(chest,bag,0,.084,.259,.274,.212,.084,.041,-.05)
  box(chest,dark,0,.138,.301,.238,.012,.007,.003)
  box(chest,'#b78958',0,.265,.251,.063,.052,.009,.004)
  box(chest,'#67503b',0,.266,.257,.03,.005,.005,.002)
  oval(chest,bag,0,.4,.142,.053,.041,.019)
  // Face, jaw and hairline. Hair mass, cap, complexion and wardrobe
  // change independently, but every browser sees the same visitor.
  loft(head,skin,[[-.046,.026,.032,-.075],[-.031,.056,.063,-.067],[.002,.078,.079,-.054],[.077,.093,.104,-.038],[.125,.096,.108,-.033],[.182,.086,.089,-.027],[.22,.05,.064,-.021],[.233,0,0,-.02]],20)
  oval(head,skin,0,.068,-.14,.012,.03,.017,.27)
  oval(head,skin,0,.051,-.149,.014,.011,.013)
  oval(head,'#8b5245',0,.022,-.139,.024,.005,.004)
  oval(head,'#562f2b',0,.023,-.142,.021,.0018,.002)
  for(const s of [-1,1]){
   oval(head,skin,s*.09,.066,-.023,.017,.032,.022)
   oval(head,'#e1d6ca',s*.036,.086,-.135,.014,.005,.004)
   oval(head,'#392822',s*.035,.086,-.138,.0064,.0059,.003)
   oval(head,sole,s*.035-.002,.088,-.141,.0013,.0013,.001)
   oval(head,locks,s*.036,.104,-.135,.021,.0043,.004,0,.1*s)
   oval(head,locks,s*.084,.13,-.025,.018,.049,.064)
  }
  oval(head,locks,0,.154,.013,.108,.104,.088)
  oval(head,locks,.002,.19,-.043,.109,.079,.115,.16)
  if(bun){
   oval(head,locks,0,.116,.058,.091,.099,.054)
   oval(head,locks,0,.228,.091,.072,.069,.066)
  }else if(curly){
   for(let i=0;i<54;i++){
    const a=i*2.39996,r=Math.sqrt(i/54),k=.024+rand()*.016
    oval(head,locks,.096*r*Math.cos(a),.158+.098*Math.sqrt(1-r*r),-.039+.115*r*Math.sin(a),k,k,k)
   }
  }else if(hat){
   oval(head,bag,0,.193,-.036,.117,.088,.129)
   oval(head,bag,0,.161,-.148,.107,.013,.091,.14)
   oval(head,sole,0,.206,-.159,.017,.018,.005)
  }else oval(head,locks,-.039,.164,-.105,.069,.043,.058,0,.32)
 
  for(const s of [-1,1]){
   // Straps wrap both shoulders and rejoin the pack below the arms.
   oval(chest,bag,s*.139,.302,-.097,.029,.137,.018,-.043,.13*s)
   oval(chest,bag,s*.12,.415,.012,.032,.029,.133)
   oval(chest,bag,s*.163,.123,.02,.023,.032,.145,.56)
   oval(chest,dark,s*.152,.207,-.105,.026,.019,.018)
   const {upper,fore,hand,fingers,thigh,shin,shoe}=limbs[s<0?0:1]
   oval(upper,shirt,0,-.039,0,.078,.119,.088)
   // Continuous sleeve and trouser tubes across the elbow and knee.
   const arm=[[-.54,.032,.034],[-.512,.034,.036],[-.508,.038,.039],[-.479,.041,.043],[-.42,.051,.055],[-.355,.057,.06],[-.324,.057,.061],[-.301,.058,.06],[-.285,.057,.061],[-.26,.06,.062],[-.246,.061,.063],[-.208,.059,.064],[-.091,.071,.081],[-.012,.076,.076],[.061,.042,.046]]
   if(hoodie)loft(upper,shirt,arm,12)
   else{
    loft(upper,skin,arm.slice(0,13),12)
    loft(upper,shirt,[[-.204,.051,.05],[-.202,.071,.075],[-.179,.072,.076],...arm.slice(12)],12)
   }
   oval(hand,skin,0,-.041,0,.028,.061,.043)
   for(const [i,f] of fingers.entries()){
    const len=[.026,.037,.041,.038,.031][i]
    oval(f,skin,0,-len*.7,0,i?.011:.014,len,i?.011:.014,i?.055*(2.5-i):.54,i?-.08*s:-s*.29)
   }
   oval(thigh,pants,0,-.044,0,.089,.127,.113)
   loft(thigh,pants,[[-.813,.051,.056],[-.78,.054,.053],[-.767,.061,.062],[-.736,.052,.054],[-.547,.068,.079,.012],[-.485,.067,.073],[-.45,.066,.07],[-.42,.065,.072],[-.389,.066,.078],[-.32,.069,.078],[-.128,.089,.103],[0,.084,.114]],14)
   box(shoe,sole,0,-.061,-.055,.129,.042,.283,.019)
   box(shoe,bag,0,-.021,-.055,.12,.062,.26,.026)
   oval(shoe,bag,0,.007,-.018,.061,.064,.103,.31)
   for(let j=0;j<3;j++)box(shoe,sole,0,.031+j*.011,-.103+j*.019,.075,.007,.008,.002)
 
  }
  g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(colors.map(v=>Math.round(255*v)),3,true))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bind,4))
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weight,4,true))
  g.setIndex(facesIndex);g.computeVertexNormals()
  templates.set(style,g)
 }
 const body=new T.SkinnedMesh(g,cloth)
 // Keep bind transforms local. A moving player must not contaminate
 // the cached campus shadow maps. Use a contact shadow below instead.
 body.add(pelvis)
 body.bind(new T.Skeleton(bones))
 body.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.34)
 body.receiveShadow=true
 root.add(body)
 let phase=0,gait=0,air=0
 const resting=gestures()
 function animate(speed,jumping,time,dt,throwAt=-Infinity,action=resting){
  for(const bone of bones)bone.quaternion.identity()
  pelvis.position.set(0,.923,0)
  gait=smooth(gait,Math.min(1,speed/1.6),1-Math.exp(-15*dt))
  air=smooth(air,Number(jumping),1-Math.exp(-19*dt))
  const run=T.MathUtils.smoothstep(speed,3,5.6)
  phase+=dt*Math.min(16,speed*3.62)
  const step=Math.sin(phase),bounce=Math.cos(2*phase)
  pelvis.position.y=.923+gait*(.024*bounce-.024)+air*.033
  pelvis.rotation.y=.102*gait*step
  chest.rotation.set(-.033-.14*run-.13*air,-.205*gait*step,.029*gait*Math.cos(phase))
  chest.position.y=.072+.003*Math.sin(time*.0021+style)
  head.rotation.set(.038+.105*run,.109*gait*step+.057*Math.sin(time*.00081+style),0)
  for(const {s,thigh,shin,shoe,toe,upper,fore,hand} of limbs){
   const swing=s*step*gait,lift=Math.max(0,s*Math.cos(phase))*gait
   const bend=(.104*gait+lift*(.58+.71*run))*(1-air)+air*(s<0?1.08:.65)
   thigh.rotation.x=(.49+.25*run)*swing*(1-air)+bend*.51+air*(s<0?.44:-.49)
   shin.rotation.x=-bend
   shoe.rotation.x=-thigh.rotation.x+bend-lift*.37-air*.35
   upper.rotation.set(-.084-swing*(.36+.33*run)-.36*run+.19*air,0,s*(.115+.17*air))
   fore.rotation.x=.23+.201*gait+.72*run+.45*air
   toe.rotation.x=lift*.22
   hand.rotation.set(.042,-.12*s,-.06*s)
  }
  perform(rig,action,time)
  const {upper,fore}=limbs[1]
  const progress=(time-throwAt)/640
  if(progress>=0&&progress<1){
    const reach=Math.sin(Math.PI*Math.sqrt(progress))
    upper.rotation.x+=1.69*reach
    fore.rotation.x+=.62*reach
  }
 }
 return {root,animate,limbs,rig,destroy(){body.skeleton.dispose()}}
}

const disk=new T.PlaneGeometry(1.02,.71).rotateX(-Math.PI/2)
let contact
export function footShadow(){
 if(!contact){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#0e090899');g.addColorStop(1,'#12101100')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 }
 const m=new T.Mesh(disk,contact)
 m.position.y=.034
 return m
}
// Share one transparent draw between the visible visitors. Keep the large
// contact patch and the two animated foot pads in the visitor's own frame.
export function visitorShadows(scene){
 const {geometry,material}=footShadow()
 let mesh,count=0
 const world=new T.Matrix4()
 function push(root,pad){
  if(!mesh||count===mesh.instanceMatrix.count){
   const old=mesh
   mesh=new T.InstancedMesh(geometry,material,Math.max(32,count*2))
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   if(old){
    mesh.instanceMatrix.array.set(old.instanceMatrix.array)
    scene.remove(old);old.dispose()
   }
   scene.add(mesh)
  }
  pad.updateMatrix()
  mesh.setMatrixAt(count++,world.multiplyMatrices(root.matrix,pad.matrix))
 }
 return {
  add(root,shadow,contacts){
   if(!shadow.visible)return
   root.updateMatrix()
   push(root,shadow)
   for(const {pad} of contacts)if(pad.visible)push(root,pad)
  },
  flush(){
   if(!mesh)return
   mesh.visible=count>0
   mesh.count=count
   if(count){
    const attr=mesh.instanceMatrix
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,count*16)
    attr.needsUpdate=true
   }
   count=0
  }
 }
}
function tag(name){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 ctx.font='600 32px system-ui';canvas.width=Math.ceil(ctx.measureText(name).width)+58;canvas.height=64
 ctx.beginPath();ctx.roundRect(2,2,canvas.width-4,60,30);ctx.fillStyle='#0d2136e6';ctx.fill()
 ctx.strokeStyle='#ffffff73';ctx.lineWidth=2;ctx.stroke()
 ctx.font='600 32px system-ui';ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(name,canvas.width/2,31)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}))
 label.position.y=2.04
 return label
}
export function visitor(scene,name,style,shadows,local=false){
 const {root,animate,limbs,rig,destroy}=model(style),label=tag(name),shadow=footShadow()
 const contacts=limbs.map(({shoe})=>{
  const pad=footShadow()
  return {pad,shoe}
 })
 root.add(label);scene.add(root)
 root.name='Visitor · '+name
 let speed=0,throwAt=-Infinity
 return {
  root,rig,
  label,
  toss(time){throwAt=time},
  update(p,d,time,dt,action=gestures()){
   root.visible=d>.58&&d<126
   if(!root.visible)return
   root.position.set(p.x,p.y,p.z)
   if(local)root.rotation.y=p.yaw
   else root.rotation.y+=wrap(p.yaw-root.rotation.y)*(1-Math.exp(-25*dt))
   speed=smooth(speed,p.speed,1-Math.exp(-15*dt))
   shadow.visible=!p.air&&d<33
   label.visible=!local&&d<32
   if(label.visible){
    const h=Math.max(.136,d*.05)
    label.scale.set(h*label.material.map.image.width/64/root.scale.x,h/root.scale.y,1)
    const raised=action&&(action.until>time||time-action.cheered<cheerDuration)
    label.position.y=(raised?2.24:1.93)+h*.58
    label.material.opacity=1-T.MathUtils.smoothstep(d,22,32)
   }
   animate(speed,p.air,time,dt,throwAt,action)
   // Project the two soles separately during close views. The wider
   // contact patch is sufficient at a distance.
   for(const {pad,shoe} of contacts){
    pad.visible=shadow.visible&&d<7
    if(!pad.visible)continue
    pad.position.set(0,-.082,-.05)
    for(let b=shoe;b.isBone;b=b.parent)pad.position.applyQuaternion(b.quaternion).add(b.position)
    const fade=1-T.MathUtils.smoothstep(pad.position.y,0,.14)
    pad.position.y=.024
    pad.scale.set(.36*fade,1,.79*fade)
    if(fade===0)pad.visible=false
   }
   shadows.add(root,shadow,contacts)
  },
  dispose(){
   scene.remove(root);destroy()
   label.material.map.dispose();label.material.dispose()
  }
 }
}
