import {crownFade} from './crown.js'
import * as T from 'three'
export const windOrigin={value:new T.Vector2()}
export const breeze={value:0}

// EZ Tree builds each leaf spray from four vertices (tip, base, base, tip).
// Give paired cards a shared attachment point, independent of their rotation.
export function pinSprays(geometry){
 const p=geometry.attributes.position
 const roots=new T.BufferAttribute(new Float32Array(p.count*3),3)
 for(let j=0;j<p.count;j+=4){
  const a=new T.Vector3().fromBufferAttribute(p,j+1)
  const b=new T.Vector3().fromBufferAttribute(p,j+2)
  a.lerp(b,.5)
  for(let k=0;k<4;k++)roots.setXYZ(j+k,a.x,a.y,a.z)
 }
 geometry.setAttribute('sprayRoot',roots)
}
const leaves=`
 ${crownFade}
 vec3 root=(instanceMatrix*vec4(sprayRoot,1.)).xyz;
 float influence=uv.y*(1.-smoothstep(16.,31.,length(root.xz-windOrigin)));
 if(influence>0.){
  float wave=dot(root.xz,vec2(.42,.19))-.89*seconds;
  float phase=dot(root,vec3(1.73,2.39,-1.28));
  float gust=.64+.36*sin(.51*wave+.23*root.y);
  float flutter=sin(phase+2.47*seconds+.49*sin(wave));
  // Maximum travel is under 2 cm in world space, regardless of tree scale.
  vec3 delta=vec3(.90,.04,.42)*(.012*sin(wave)+.004*flutter)
            +vec3(0.,.005*sin(phase+1.92*seconds),0.);
  mat3 basis=mat3(instanceMatrix);
  vec3 axesSq=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
  transformed+=transpose(basis)*delta/max(axesSq,vec3(.00001))*gust*influence;
 }
`
const blades=`
 vec3 location=instanceMatrix[3].xyz;
 float phase=dot(location.xz,vec2(.42,.19))-.89*seconds;
 float gust=.48+.31*sin(phase*.51)+.21*sin(phase);
 float flutter=sin(phase*2.6+location.y*1.71+seconds*.84);
 float dist=length(location.xz-cameraPosition.xz);
 transformed.y*=1.-smoothstep(2.15,3.98,dist);
 transformed+=transpose(mat3(instanceMatrix))*vec3(.9,-.085,.44)*transformed.y*(gust*.15+.08*flutter);
`
export function windMaterial(mat,type){
 const prior=mat.onBeforeCompile
 const key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-wind-'+type
 mat.onBeforeCompile=function(s,r){
  prior.call(this,s,r)
  s.uniforms.seconds=breeze;s.uniforms.windOrigin=windOrigin
  s.vertexShader='uniform vec2 windOrigin; uniform float seconds;\n'+
   (type==='leaves'?'attribute vec3 sprayRoot; attribute float tier;\n':'')+
   s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(type==='leaves'?leaves:blades))
 }
 return mat
}
export function leafDepth(material){
 // The breeze moves a tip by less than half a shadow texel. Cache
 // the resting canopy, including the same distance thinning as the eye.
 const depth=new T.MeshDepthMaterial({
  map:material.map,alphaTest:material.alphaTest,side:material.side,depthPacking:T.RGBADepthPacking
 })
 depth.onBeforeCompile=s=>{
  s.uniforms.windOrigin=windOrigin
  s.vertexShader='uniform vec2 windOrigin; attribute vec3 sprayRoot; attribute float tier;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+crownFade)
 }
 return depth
}
