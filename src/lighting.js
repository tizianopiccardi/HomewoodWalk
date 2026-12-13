import {penumbra} from './penumbra.js'
import * as T from 'three'


// Orthographic clips share one solar direction. Blending by camera distance
// keeps the changeover inside both projections, even when looking straight up.
export function daylight(scene,renderer,compact) {
 const direction=new T.Vector3(.80,.77,.59).normalize()
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize()
 const up=new T.Vector3().crossVectors(direction,right)
 const eye=new T.Vector3()
 const clips=[{radius:50,res:compact?1536:2560,step:3},{radius:218,res:compact?2048:3072,step:16}]
 
 for(const [i,clip] of clips.entries()){
  const {radius,res}=clip
  const light=clip.light=new T.DirectionalLight(0xffe1b3,i?0:3.72)
  light.castShadow=true
  const shadow=light.shadow
  Object.assign(shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:i?640:300})
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.set(res,res);shadow.autoUpdate=false
  // A 3 mm / 12 mm residual tolerance for depth quantization.
  // Moving along the interpolated normal made reversed faces self-shadow.
  shadow.bias=i?-.012/639:-.003/299;shadow.normalBias=0
  scene.add(light,light.target)
  clip.last=new T.Vector3(Infinity,0,0)
 }
 // Only the first light contributes irradiance. The second holds the far depth map.
 // Hook the shared lighting chunk so custom leaf and ground shaders receive both.
 T.ShaderChunk.shadowmap_pars_fragment+=penumbra
 // Reuse the diffuse sky probe as a broad reflection lobe on rough
 // surfaces. Three applies the material's Fresnel and roughness response.
 // No additional cube maps or texture units on the terrain shader.
 T.ShaderChunk.lights_fragment_maps+=`
 #if defined(USE_LIGHT_PROBES) && defined(STANDARD) && defined(RE_IndirectSpecular) && !defined(USE_ENVMAP)
   vec3 reflected=reflect(-geometryViewDir,geometryNormal);
   vec3 lobe=normalize(mix(reflected,geometryNormal,.54*pow2(material.roughness)));
   vec3 skyRadiance=max(vec3(0.),getLightProbeIrradiance(lightProbe,lobe))*RECIPROCAL_PI;
   radiance+=skyRadiance*(.88-.56*material.roughness);
 #endif
 `
 const chunk=T.ShaderChunk.lights_fragment_begin
 const start=chunk.indexOf('directionalLightShadow = directionalLightShadows[ i ];')
 const end=chunk.indexOf('#endif',start)
 if(start<0||end<0)throw new Error('Unexpected Three.js light shader')
 const spread=compact?0:.00465*299*clips[0].res/(2*clips[0].radius)
 T.ShaderChunk.lights_fragment_begin=chunk.slice(0,start)+`
 #if NUM_DIR_LIGHT_SHADOWS == 2
  #if UNROLLED_LOOP_INDEX == 0
   if(receiveShadow){
    float rangeToEye=length(geometryPosition);
    float blend=smoothstep(31.,43.,rangeToEye);
    float local=1.,distant=1.;
    vec2 size0=directionalLightShadows[0].shadowMapSize;
    vec2 size1=directionalLightShadows[1].shadowMapSize;
    vec3 p0=vDirectionalShadowCoord[0].xyz,p1=vDirectionalShadowCoord[1].xyz;
    // Evaluate derivatives before divergent per-pixel distance branches.
    vec2 slope0=receiverSlope(p0,size0),slope1=receiverSlope(p1,size1);
    if(blend<1.) local=shadowAt(directionalShadowMap[0],p0,size0,slope0,directionalLightShadows[0].shadowBias,${spread.toFixed(6)});
    if(blend>0. && rangeToEye<181.) distant=shadowAt(directionalShadowMap[1],p1,size1,slope1,directionalLightShadows[1].shadowBias,0.);
    directLight.color*=mix(mix(local,distant,blend),1.,smoothstep(143.,181.,rangeToEye));
   }
  #endif
 #else
 ${chunk.slice(start,end)}
 #endif
 `+chunk.slice(end)
 renderer.shadowMap.autoUpdate=false
 // Reject unlit and out-of-range lanterns before the per-pixel BRDF.
 // Keep the light count fixed so transitions never recompile all the materials.
 const shader=T.ShaderChunk.lights_fragment_begin
 const points=shader.indexOf('getPointLightInfo( pointLight,')
 const pointEnd=shader.indexOf('}',points)
 if(points<0||pointEnd<0)throw new Error('Unexpected Three.js point light shader')
 T.ShaderChunk.lights_fragment_begin=shader.slice(0,points)+`
  if(pointLight.color.r>0.0 && distance(pointLight.position,geometryPosition)<pointLight.distance){
  `+shader.slice(points,pointEnd)+'}\n'+shader.slice(pointEnd)
 const lighting={direction,light:clips[0].light,far:clips[1].light,shafts:1,
  setSun(sun,profile){
   direction.copy(sun)
   right.crossVectors(new T.Vector3(0,1,0),direction).normalize()
   up.crossVectors(direction,right)
   this.light.color.set(profile.sun);this.light.intensity=profile.power
   this.shafts=profile.shafts
   for(const c of clips)c.last.x=Infinity
  },
  update(x,y,z,seconds,reset=false){
  eye.set(x,y,z)
  for(const [i,c] of clips.entries()){
   const {light,radius,res,step}=c
   const moved=c.last.distanceToSquared(eye)>step*step
   if(moved){
    c.last.copy(eye)
    const texel=2*radius/res
    const snap=axis=>Math.round(eye.dot(axis)/texel)*texel
    // Quantize in the sun's basis, not world coordinates. Static edges stay on
    // the same depth samples as the camera walks across clip boundaries.
    light.target.position.copy(right).multiplyScalar(snap(right)).addScaledVector(up,snap(up)).addScaledVector(direction,Math.round(eye.dot(direction)))
    light.position.copy(light.target.position).addScaledVector(direction,i?320:150)
   }
   if(reset||moved){
    light.shadow.needsUpdate=true
    renderer.shadowMap.needsUpdate=true
   }
  }
 }
 }
 return lighting
}

