import * as T from 'three'
import {dusk,skyUniforms,reflectedLight} from './sky.js'

export function curtainWall(){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,name:'glass'})
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms,{twilight:dusk})
  s.vertexShader='varying vec2 panelUv;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panelUv=uv*vec2(4.,1.66);
  `)
  s.fragmentShader=reflectedLight+'varying vec2 panelUv;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 tile=floor(panelUv);
   float variation=fract(sin(dot(tile,vec2(8.31,27.4)))*314.3);
   vec3 view=softGlass(ray,.018*(variation-.5));
   float fresnel=.29+.53*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   vec2 offset=abs(fract(panelUv+.5)-.5);
   vec2 aa=max(vec2(.0001),fwidth(panelUv)*.52);
   vec2 frame=1.-smoothstep(vec2(.02,.012)-aa,vec2(.02,.012)+aa,offset);
   float mullion=max(frame.x,frame.y);
   float ceiling=smoothstep(.83,.845,fract(panelUv.y));
   vec3 room=vec3(.017,.037,.049)+vec3(.58,.29,.107)*twilight*step(.46,variation)*(.38+.52*ceiling);
   vec3 panes=mix(room,view*vec3(.8,.96,1.),fresnel)*(.81+.29*variation);
   outgoingLight=mix(panes,outgoingLight*vec3(.48,.44,.38),mullion);
   #include <opaque_fragment>
  `)
 }
 return material
}
