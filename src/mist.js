import {ShaderChunk} from 'three'

// Integrate an exponential layer along the entire viewing ray. The near and
// distant sunlight scattered into that layer is evaluated in scattering.js.
// Keeping extinction on the surface itself preserves fine alpha-tested twigs.
export const opaqueDistance=355
export function heightMist(){
 for(const name of ['fog_pars_vertex','fog_pars_fragment']){
  ShaderChunk[name]=ShaderChunk[name].replace('varying float vFogDepth;', 'varying vec3 mistRay;')
 }
 ShaderChunk.fog_vertex=`
 #ifdef USE_FOG
  mistRay=mvPosition.xyz*mat3(viewMatrix);
 #endif`
 ShaderChunk.fog_fragment=`
 #ifdef USE_FOG
  float pathLength=length(mistRay);
  #ifdef FOG_EXP2
   float heightSpan=clamp(mistRay.y*.074,-3.,6.);
   float integral=abs(heightSpan)<.001?1.-.5*heightSpan:(1.-exp(-heightSpan))/heightSpan;
   float layer=clamp(exp((14.-cameraPosition.y)*.074)*integral,.1,1.8);
   // Keep nearby walks and facades clear in every lighting preset.
   // This distance haze only conceals the far clipping plane.
   float column=max(0.,pathLength-60.)*fogDensity;
   float extinction=column*(.14+.23*layer+column*(.82+.3*layer));
   float fogFactor=1.-exp(-extinction);
   fogFactor=mix(fogFactor,1.,smoothstep(245.,${opaqueDistance}.,pathLength));
  #else
   float fogFactor=smoothstep(fogNear,fogFar,pathLength);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
 #endif`
}
