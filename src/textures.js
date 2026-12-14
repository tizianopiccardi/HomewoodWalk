import {centerGlass} from './bloomberg-glass.js'
import {gradeMap,masonry} from './masonry.js'
import {curtainWall} from './curtain.js'
import {windowMaterial} from './windows.js'
import {normalTexture,texture} from './landscape.js'
import * as THREE from 'three';
import { jitter } from './geometry.js';

function canvasTexture(draw) {
  const image = document.createElement('canvas');
  image.width = image.height = 1024;
  const ctx = image.getContext('2d',{alpha:false});
  ctx.scale(8,8);draw(ctx);
  const tex = new THREE.CanvasTexture(image);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function panelPattern(ctx, kind) {
  ctx.fillStyle = { solar:'#4a5f77', flat:'#b4afa2' }[kind];
  ctx.fillRect(0,0,128,128);
  if (kind === 'flat') {
    for (let i = 0; i < 1050; i++) {
      const a = jitter(i,18), b = jitter(i,41);
      ctx.fillStyle = i % 2 ? '#36372d14' : '#fffeec30';
      ctx.fillRect(a*128,b*128,1+2*jitter(i,77),1.5);
    }
    return;
  }
  for (let i = 0; i < 4; i++) {
    const x=i*32;
    ctx.fillStyle='#ccd5d1';
    ctx.fillRect(x,0,2,128);
    ctx.fillStyle='#27323b46';
    ctx.fillRect(x+3,0,2,128);
  }
  ctx.fillStyle='#dde6df8e';
  ctx.fillRect(0,0,128,3);
  ctx.fillRect(0,64,128,1.5);
  ctx.fillStyle='#a2b9cd4a';
  for (let y=8;y<128;y+=8)ctx.fillRect(0,y,128,1);
}

export function buildingMaterials(terrain){
 const grade=gradeMap(terrain)
 const shared={side:THREE.DoubleSide,vertexColors:true}
 const result={solid:new THREE.MeshLambertMaterial(shared),sash:windowMaterial()}
 for(const [kind,name] of Object.entries({plinth:'white_plaster_02',brick:'red_brick_03',stone:'white_sandstone_blocks_02',slate:'roof_slates_02'})){
  result[kind]=new THREE.MeshStandardMaterial({...shared,name:kind,map:texture(name),normalMap:normalTexture(name),
   normalScale:new THREE.Vector2(.74,.74),roughness:kind==='slate'?.67:.9})
 }
 for(const kind of ['plinth','brick','stone'])masonry(result[kind],kind,grade,texture('white_plaster_02'))
 // Painted joinery and small trim share a metre-scaled satin grain.
 result.solid.onBeforeCompile=s=>{
  s.uniforms.trimGrain={value:texture('white_plaster_02')}
  s.vertexShader='varying vec2 trimUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 n=abs(objectNormal);
   trimUV=vec2(n.x>max(n.y,n.z)?position.z:position.x,n.y>max(n.x,n.z)?position.z:position.y)*.64;
  `)
  s.fragmentShader='varying vec2 trimUV;uniform sampler2D trimGrain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.rgb*=.764+texture2D(trimGrain,trimUV).r*.68;
  `)
 }
 // Folded metal roofs. Project the rolled seams in the local roof
 // frame so the highlights stay parallel to the slope of the panels.
 for(const name of ['copper','metal']){
  const roof=result[name]=new THREE.MeshStandardMaterial({...shared,name,roughness:.51,metalness:.43,
    map:texture('white_plaster_02'),normalMap:normalTexture('white_plaster_02'),normalScale:new THREE.Vector2(.06,.06)})
  roof.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    float u=vMapUv.x*9.;
    float aa=max(.001,fwidth(u)*.55);
    float delta=fract(u+.5)-.5;
    float seam=1.-smoothstep(.014-aa,.014+aa,abs(delta));
    float inset=1.-smoothstep(.036-aa,.036+aa,abs(delta-.014));
    float patina=texture2D(map,vMapUv*2.74).r;
    diffuseColor.rgb*=vec3(.63,.612,.58)*(.76+.7*patina)*(.97+.38*seam-.35*inset);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+tbn[0]*(.62*seam*sign(delta)+.036*sin(6.283*u))*(1.-smoothstep(.12,.45,aa)));
   `)
  }
 }
 for(const name of ['flat','solar'])
  result[name]=new THREE.MeshLambertMaterial({...shared,name,map:canvasTexture(ctx=>panelPattern(ctx,name))})
 result.glass=curtainWall()
 result.center=centerGlass()
 return result
}
