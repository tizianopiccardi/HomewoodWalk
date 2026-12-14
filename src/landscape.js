import {boundaryFade} from './boundary.js'
import {crownLevels,ranges} from './crown.js'
import {pavers} from './paving.js'
import {springGrove} from './spring.js'
import {lawnShader,variation} from './lawn.js'
import {grow,wood} from './bark.js'
import {dusk} from './sky.js'
import * as T from 'three'
import {Tree} from '@dgreenheck/ez-tree'
import {jitter} from './geometry'
const cache=new Map()
export function normalTexture(name){return texture(name+'_normal')}
export function texture(name){
 if(cache.has(name))return cache.get(name)
 const map=new T.TextureLoader().load('/assets/'+name+'.webp',t=>{
  // Keep mobile GPU memory bounded when several normal maps are resident.
  if(!matchMedia('(pointer:coarse)').matches)return
  const limit=name.endsWith('_normal')?1024:2048
  if(Math.max(t.image.width,t.image.height)<=limit)return
  const down=document.createElement('canvas');down.height=limit;down.width=Math.round(limit*t.image.width/t.image.height)
  const ctx=down.getContext('2d');ctx.imageSmoothingQuality='high'
  ctx.drawImage(t.image,0,0,down.width,down.height);t.image=down;t.needsUpdate=true
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 if(!name.endsWith("_normal"))map.colorSpace=T.SRGBColorSpace
 cache.set(name,map)
 map.anisotropy=8
 return map
}
export function landscape(ground,tiles,coverage,border){
 const fade=boundaryFade(border)
 const names=['lawn','herringbone_pavement','concrete_tiles','asphalt_02']
 // World-space shading shared across draped strips and the terrain underneath.
 const ao=new T.TextureLoader().load('/assets/contact.webp')
 ao.flipY=false
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86})
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float surfaceType,edgeFade; varying float kind,offCampus; varying vec2 coord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkind=surfaceType;offCampus=edgeFade;coord=position.xz;')
  const maps=[...names.map(texture),ao,...names.map(normalTexture),variation(),texture('white_plaster_02'),texture('wood_chips'),normalTexture('wood_chips'),coverage.texture]
  s.uniforms.coverOrigin={value:coverage.origin}
  maps.forEach((value,i)=>s.uniforms['tex'+i]={value})
  s.fragmentShader='varying float kind,offCampus; varying vec2 coord; uniform sampler2D tex0,tex1,tex2,tex3,tex4,tex5,tex6,tex7,tex8,tex9,tex10,tex11,tex12,tex13;uniform vec2 coverOrigin;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uvGround=mat2(.99875,.05,-.05,.99875)*coord;
   float surfaceRoughness=.91;
   vec3 surfaceN=vec3(0.,0.,1.);
   vec3 cover=texture2D(tex4,coord/1638.4+.5).rgb;
   float detailRange=1.-smoothstep(18.,24.,length(coord-cameraPosition.xz));
   vec3 localCover=vec3(0.);
   float grit=0.;
   if(detailRange>0.){
    // The same world-space edge is sampled on both sides. A finely broken
    // inner rim meets a broader shoulder of soil and short grass.
    vec2 st=(coord-coverOrigin)/64.;
    vec2 drift=vec2(texture2D(tex9,coord/42.).r,texture2D(tex9,-coord/37.).r)-.5;
    grit=texture2D(tex9,coord/6.).r-.5;
    st+=(drift*.098+grit*.032)/64.;
    vec3 fine=textureLod(tex13,st,1.05).rgb;
    vec3 broad=textureLod(tex13,st,2.73).rgb;
    localCover=mix(fine,broad,vec3(.63,.55,.84));
   }
   bool elevated=kind>10.5;
   if(kind<.5){
    ${lawnShader}
   } else if(kind<1.5){
    vec2 pavement=uvGround*.473;
    vec3 clay=texture2D(tex1,pavement).rgb;
    float damp=texture2D(tex9,coord/389.).r;
    float scatter=texture2D(tex9,coord/36.).r;
    vec3 dye=mix(vec3(1.28,.83,.88),vec3(2.12,.84,.82),damp);
    diffuseColor.rgb=(clay*dye*vec3(.93,.87,.97)+vec3(.013,.009,.01))*(.76+.43*scatter);
    surfaceN=texture2D(tex6,pavement).rgb*2.-1.;
    surfaceN.xy*=.69;
    surfaceRoughness=clamp(.94-.96*clay.g,.65,.97);
   } else if(kind<2.5||abs(kind-11.)<.25){
    diffuseColor.rgb *= texture2D(tex2,uvGround*.23).rgb*vec3(3.4,4.35,5.3);
    surfaceN=texture2D(tex7,uvGround*.23).rgb*2.-1.;
   } else if(kind>9.5&&!elevated){
    // Low ripples in the mapped ponds and the stream. Sample two fixed
    // wavelengths so the reflection remains stable while walking.
    vec2 waves=texture2D(tex7,coord*vec2(.33,1.3)).xy-.5;
    waves+=texture2D(tex5,uvGround.yx*vec2(.53,.23)).xy-.5;
    surfaceN.xy=waves*.35;
    float bank=(1.-smoothstep(.36,.93,localCover.g))*detailRange;
    diffuseColor.rgb=mix(vec3(.042,.112,.116),vec3(.081,.073,.039),bank);
    surfaceRoughness=.22+.42*bank;
   } else if(kind>7.5&&!elevated){
    ${pavers}
   } else if(kind>5.5&&!elevated){
    vec2 phase=uvGround/1.48;
    vec2 mortar=abs(fract(phase)-.5);
    vec2 deriv=max(fwidth(phase),vec2(.0008));
    vec2 joint=1.-smoothstep(.002-deriv,.002+deriv,mortar);
    joint*=1.-smoothstep(.012,.075,deriv);
    float seam=max(joint.x,joint.y);
    float stone=texture2D(tex10,uvGround*.71).r;
    float weather=texture2D(tex9,uvGround/101.).r;
    float block=texture2D(tex9,(floor(phase)+.5)/256.).r;
    diffuseColor.rgb=vec3(1.04,.985,.89)*(.13+stone*1.03+.1*weather+.07*block)*(1.-.69*seam);
    surfaceN.xy=.18*joint*sign(fract(phase)-.5);
   } else if(kind>4.5&&!elevated){
    diffuseColor.rgb*=.61+texture2D(tex0,uvGround*.57).g*1.62;
    surfaceN.xy=(texture2D(tex5,uvGround*.57).xy*2.-1.)*.45;
   } else if(kind>3.5){
    vec2 asphalt=uvGround*.265;
    vec2 asphaltPatch=mat2(.6,-.8,.8,.6)*asphalt*.76;
    float repair=smoothstep(.25,.81,texture2D(tex9,coord/695.).r);
    diffuseColor.rgb=mix(texture2D(tex3,asphalt).rgb,texture2D(tex3,asphaltPatch).rgb,repair);
    surfaceN.xy=mix(texture2D(tex8,asphalt).xy,texture2D(tex8,asphaltPatch).xy,repair)*.88-.44;
    surfaceRoughness=.89-.16*repair;
   } else {
    // Mineral grit on clay courts, painted game lines and running tracks.
    float aggregate=texture2D(tex10,coord*.86).r;
    diffuseColor.rgb*=.621+1.16*aggregate;
    surfaceN.xy=(texture2D(tex7,coord*.86).xy-.5)*.63;
    surfaceRoughness=.831;
   }
   float contact=elevated?1.:cover.r;
   if(detailRange>0.&&!elevated){
    float nearWall=smoothstep(.11,.65,localCover.b);
    contact*=1.-detailRange*.6*nearWall;
    bool pavement=(kind>.5&&kind<2.5)||abs(kind-4.)<.25||(kind>5.5&&kind<9.5);
    if(pavement){
     float margin=1.-smoothstep(.38,.94,localCover.g+grit*.33);
     float grime=margin*detailRange;
     vec3 dust=texture2D(tex11,uvGround*.92).rgb*vec3(1.19,1.21,1.1);
     diffuseColor.rgb=mix(diffuseColor.rgb,dust,grime*.69);
     surfaceN.xy+=grime*vec2(grit*.24,grit*.16);
    }
   }
   diffuseColor.rgb*=kind<.5?contact:mix(1.,contact,.58);
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=surfaceRoughness;').replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+mat3(viewMatrix)*vec3(surfaceN.x,0.,surfaceN.y)*.81);
  `).replace('#include <fog_fragment>',`
   #include <fog_fragment>
   #ifdef USE_FOG
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,offCampus);
   #endif
  `)
 }
 for(const mesh of [ground,...tiles.meshes]){
  const geo=mesh.geometry,n=geo.attributes.position.count,types=new Float32Array(n)
  if(mesh===ground)geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(.9),3))
  else mesh.userData.groundFeatures.forEach((id,i)=>{
   const k=tiles.features[id].kind
   const type=k==='walkDeck'?11:k==='roadDeck'?12:k==='water'||k==='stream'?10:k==='running'?9:k==='course'?8:k==='edging'?6:k==='pitch'?5:['parking','road','service','arterial'].includes(k)?4:['wood','garden','lawn'].includes(k)?0:k==='brick'?1:['diamond','track','court'].includes(k)?3:2
   types.fill(type,3*i,3*i+3)
  })
  const edge=new Uint8Array(n),pos=geo.attributes.position
  for(let i=0;i<n;i++)edge[i]=Math.round(255*fade(pos.getX(i),pos.getZ(i)))
  geo.setAttribute('edgeFade',new T.BufferAttribute(edge,1,true))
  geo.setAttribute('surfaceType',new T.BufferAttribute(types,1))
  mesh.material=mat
 }
}

import {windMaterial,pinSprays,leafDepth} from './wind'

export function grove(scene,data,surface,instances){
 const dummy=new T.Object3D(),models=[],spring=[]
 for(const preset of ['Oak Medium','Ash Medium','Oak Large']){
  const tree=new Tree();tree.loadPreset(preset)
  const b=tree.options.branch,l=tree.options.leaves
  b.children={0:7,1:4,2:3};b.levels=3;b.sections={0:9,1:5,2:3,3:2}
  b.segments={0:24,1:5,2:4,3:3};l.count=13;l.size*=1.26
  const limbs=grow(tree)
  const bark=preset.startsWith('Oak')?'jolcham_oak_bark_01':'bark_brown_02'
  const size=new T.Box3().setFromObject(tree).getSize(new T.Vector3())
  const parts=tree.children.slice(0,2).map((obj,i)=>{
   const material=i?new T.MeshLambertMaterial({map:obj.material.map,side:T.DoubleSide,alphaTest:.37}):
    new T.MeshStandardMaterial({map:texture(bark),normalMap:normalTexture(bark),normalScale:new T.Vector2(1.28,1.28),roughness:.96,vertexColors:true})
   const g=i?obj.geometry:wood(obj.geometry,limbs,models.length)
   if(i){
    pinSprays(g)
    const p=g.attributes.position,n=g.attributes.normal
    for(let j=0;j<p.count;j++){
     const v=new T.Vector3().fromBufferAttribute(p,j);v.y-=size.y*.54;v.normalize();n.setXYZ(j,...v)
    }
    material.onBeforeCompile=s=>{
     s.uniforms.twilight=dusk
     s.fragmentShader='uniform float twilight;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
     .replace('#include <opaque_fragment>',`
       float backlight=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),4.);
       outgoingLight+=diffuseColor.rgb*vec3(1.55,1.19,.52)*backlight*(1.-twilight*.86);
       #include <opaque_fragment>
     `)
    }
   }
   return i?{g,material:windMaterial(material,'leaves'),depth:leafDepth(material),levels:crownLevels(g)}:
    {g,material,levels:[g,...[1,2,3].map(lod=>wood(obj.geometry,limbs,models.length,lod))]}
  })
  models.push({parts,size,records:[]})
 }
 data.trees.forEach(([x,z,h,source],i)=>{
  if((x>-2&&x<2&&z>48&&z<98)||source==='photo'){
   spring.push([x,z,h,source]);return
  }
  // The Ames entrance frame shows tall clipped holly standing to
  // either side of the tunnel. Keep the survey roots and clear the arch.
  const holly=z>118&&z<126&&Math.abs(x)<6
  // The narrow young trees can use the existing reduced ash batches up close.
  const sapling=source==='sapling'
  const model=models[sapling?1:i%models.length],rand=jitter(x,z)
  const s=(holly?Math.min(h,7.3):h)/model.size.y
  dummy.position.set(x,surface(x,z)-.16,z);dummy.rotation.y=rand*6.28
  const spread=s*(sapling?.48:holly?.54:.79+.37*rand)
  dummy.scale.set(spread,s,spread);dummy.updateMatrix()
  model.records.push({matrix:dummy.matrix.clone(),minLevel:sapling?1:0,tint:new T.Color().setHSL(.187+rand*.067,.41+rand*.21,.57+rand*.24)})
 })
 springGrove(scene,spring,surface,instances.multiDraw)
 const barkTint=new T.Color('#ebdcc9')
 for(const {records,parts:[wood,leaves]} of models){
  const trunks=records.map(({matrix,minLevel})=>({matrix,minLevel,tint:barkTint}))
  instances.register(trunks,wood.levels,wood.material,{limits:[31,76,148]})
  instances.register(records,leaves.levels,leaves.material,{limits:ranges,padding:1.2,depth:leaves.depth})
 }
}
