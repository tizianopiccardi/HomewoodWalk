import {heightMist} from './mist.js'
import * as T from 'three'

import {skies} from './sky-presets.js'
import probes from './sky-probes.json' with {type:'json'}
export {skies}

// The offline packer preserves 0–24 exposed radiance in an 8-bit log curve.
// Decode after texture filtering. The light probe uses the original linear HDR.
export const decodeSky=`vec3 sampleSky(sampler2D envMap,vec2 uv){
 return (exp2(textureLod(envMap,uv,0.).rgb*7.912889)-1.)*.1;
}`
export const skyUniforms={env:{value:null},turn:{value:0},mist:{value:new T.Color()}}
export const dusk={value:0}

export function atmosphere(scene,lighting){
 heightMist()
 const probe=new T.LightProbe()
 const uniforms=skyUniforms
 const sky=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){
    dir=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*dir,1.)).xyww;
   }`,
  fragmentShader:decodeSky+`uniform sampler2D env;uniform float turn;uniform vec3 mist;varying vec3 dir;
   void main(){
    vec3 v=normalize(dir);
    vec2 uv=vec2((atan(v.z,v.x)-turn)*.15915494+.5,asin(v.y)*.31830989+.5);
    vec3 radiance=sampleSky(env,uv);
    gl_FragColor=vec4(mix(mist,min(radiance,vec3(24.)),smoothstep(.024,.215,v.y)),1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.frustumCulled=false;sky.renderOrder=500
 scene.add(sky,probe)
 const sources=new Map()
 let token=0
 return async index=>{
  const ticket=++token
  const profile=skies[index]
  if(!sources.has(index))sources.set(index,new T.TextureLoader().loadAsync('/assets/'+profile.file+'.webp').then(texture=>{
   // Longitude wraps by a whole turn at due west. The implicit texture
   // derivative there would otherwise select the 1-pixel mip above Gilman.
   texture.wrapS=T.RepeatWrapping
   const {sh,rotation,sun}=probes[profile.file]
   return {texture,rotation,sh:new T.SphericalHarmonics3().fromArray(sh),sun:new T.Vector3().fromArray(sun)}
  }).catch(e=>{sources.delete(index);throw e}))
  const result=await sources.get(index)
  if(ticket!==token)return false
  probe.sh.copy(result.sh)
  uniforms.env.value=result.texture;uniforms.turn.value=result.rotation
  uniforms.mist.value.set(profile.haze)
  scene.fog.color.set(profile.haze);scene.fog.density=profile.density
  dusk.value=[0,0,.1,1][index]
  for(const light of scene.children)if(light.userData.lantern)light.intensity=dusk.value*light.userData.lantern
  lighting.setSun(result.sun,profile)
  return true
 }
}

// Blur only the reflected light. Mip 6.5 is approximately 23 samples
// around the horizon, too coarse to resolve objects, doors or windows.
// Low rays pick up the shaded ground color of the active environment.
export const reflectedLight=`
 uniform sampler2D env;
 uniform float turn,twilight;
 vec3 softGlass(vec3 ray,float warp){
  float elevation=clamp(ray.y+warp,-1.,1.);
  vec2 uv=vec2((atan(ray.z,ray.x)-turn)*.159155+.5,asin(elevation)*.31831+.5);
  vec3 radiance=(exp2(textureLod(env,uv,6.5).rgb*7.912889)-1.)*.1;
  vec3 shade=vec3(.046,.072,.088)*(1.-twilight*.82);
  vec3 sky=radiance/(1.+radiance*.43);
  float openness=smoothstep(-.31,.48,elevation);
  return shade*(1.-.7*openness)+sky*mix(.19,.92,openness);
 }
`
