import * as T from 'three'
import {FullScreenQuad,Pass} from 'three/addons/postprocessing/Pass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'

const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
const viewRay=new T.Vector3()

// Ping-pong a single pixel. Neither metering nor sun visibility requires a
// synchronous GPU readback. Store exposure and visibility in separate channels.
export class Meter extends Pass{
 constructor(scatter,camera,lighting,reduced){
  super()
  Object.assign(this,{scatter,camera,lighting,reduced,needsSwap:false,cut:true})
  this.targets=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))
  this.state={value:null}
  this.uniforms={
   previous:{value:null},pyramid:{value:scatter.target.texture},depthMap:{value:null},
   sunPos:{value:new T.Vector3()},elapsed:{value:0},cut:{value:true}
  }
  this.quad=new FullScreenQuad(new T.ShaderMaterial({
   uniforms:this.uniforms,vertexShader,depthTest:false,depthWrite:false,
   fragmentShader:`
    uniform sampler2D previous,pyramid,depthMap;
    uniform vec3 sunPos;
    uniform float elapsed;
    uniform bool cut;
    void main(){
     float logMean=textureLod(pyramid,vec2(.5),14.).a;
     float center=0.;
     for(int y=0;y<3;y++)for(int x=0;x<5;x++)
      center+=textureLod(pyramid,vec2(.18+.16*float(x),.32+.15*float(y)),4.).a;
     float mean=exp2(mix(logMean,center/15.,.54));
     float exposure=clamp(pow(.205/max(.004,mean),.31),.72,1.39);
     float visible=0.;
     if(sunPos.z>0. && all(lessThan(abs(sunPos.xy-.5),vec2(.498)))){
      for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
       vec2 uv=sunPos.xy+vec2(float(i),float(j))*.0017;
       visible+=step(.999996,texture2D(depthMap,uv).r)*.04;
      }
      visible*=1.-smoothstep(.41,.5,max(abs(sunPos.x-.5),abs(sunPos.y-.5)));
     }
     vec2 last=texture2D(previous,vec2(.5)).rg;
     vec2 rate=vec2(exposure<last.x?3.4:1.64,17.);
     vec2 state=vec2(exposure,visible);
     if(!cut)state=mix(last,state,1.-exp(-elapsed*rate));
     gl_FragColor=vec4(state,0.,1.);
    }`
  }))
 }
 render(renderer,write,read,dt){
  const u=this.uniforms
  viewRay.copy(this.lighting.direction).transformDirection(this.camera.matrixWorldInverse)
  const ahead=-viewRay.z
  viewRay.applyMatrix4(this.camera.projectionMatrix)
  u.sunPos.value.set(viewRay.x*.5+.5,viewRay.y*.5+.5,ahead)
  u.elapsed.value=Math.min(.09,dt);u.cut.value=this.cut||this.reduced.matches
  this.cut=false
  u.depthMap.value=this.scatter.ao.beautyRenderTarget.depthTexture
  u.previous.value=this.targets[1].texture
  renderer.setRenderTarget(this.targets[0]);this.quad.render(renderer)
  this.state.value=this.targets[0].texture
  this.targets.reverse()
 }
 dispose(){this.targets.forEach(t=>t.dispose());this.quad.material.dispose();this.quad.dispose()}
}

// One full-resolution pass for grading, glare and the final display transfer.
// Bloom comes from the same reduced-resolution pyramid as the exposure meter.
export function film(meter){
 const pass=new ShaderPass({
  uniforms:{tDiffuse:{value:null},effects:{value:true}},
  vertexShader,
  fragmentShader:`
    uniform sampler2D tDiffuse,atmos,meterState;
    uniform vec3 sunPos,sunTint;
    uniform bool effects;
    varying vec2 coord;
    vec3 toneCurve(vec3 c){
     // Nearly linear midtones, rolled-off highlights and a gentle toe.
     c=max(c-.0045,vec3(0.));
     vec3 toe=c*c/(c+.013);
     vec3 mid=min(toe,vec3(.49));
     vec3 bright=max(toe-.49,vec3(0.));
     return mid+.51*(1.-exp(-bright/.51));
    }
    void main(){
     vec3 rgb=texture2D(tDiffuse,coord).rgb;
     if(effects){
      vec2 state=texture2D(meterState,vec2(.5)).rg;
      vec2 size=vec2(textureSize(tDiffuse,0)),pixel=1./size;
      vec2 radial=coord-.5;
      vec2 aspect=vec2(size.x/size.y,1.);
      vec3 nearField=textureLod(atmos,coord,.65).rgb;
      vec3 middle=textureLod(atmos,coord,2.45).rgb;
      vec3 halo=textureLod(atmos,coord,4.2).rgb;
      // Local contrast on in-focus features, bounded to avoid bright outlines.
      vec3 blur=.25*(texture2D(tDiffuse,coord+vec2(pixel.x,0.)).rgb+
         texture2D(tDiffuse,coord-vec2(pixel.x,0.)).rgb+
         texture2D(tDiffuse,coord+vec2(0.,pixel.y)).rgb+
         texture2D(tDiffuse,coord-vec2(0.,pixel.y)).rgb);
      rgb+=clamp((rgb-blur)*.27,vec3(-.018),vec3(.025));
      rgb+=.79*nearField+.55*middle+.39*halo;
      if(state.y>.003){
       vec2 axis=(sunPos.xy-.5)*aspect;
       vec2 r=radial*aspect;
       float d=length(r-axis);
       float ghost=length(r+.58*axis);
       float glow=.115*exp(-4.9*d)+.58*exp(-26.*d);
       float streak=exp(-95.*abs(r.y-axis.y)-6.5*abs(r.x-axis.x));
       rgb+=state.y*(sunTint*(glow+.115*streak)+vec3(.012,.036,.028)*exp(-64.*ghost*ghost));
      }
      float rr=dot(radial,radial);
      rgb*=state.x*1.23*(1.-.62*rr);
      float luma=dot(rgb,vec3(.2126,.7152,.0722));
      rgb=mix(vec3(luma),rgb,.96);
      rgb*=mix(vec3(.91,.98,1.085),vec3(1.035,1.,.962),smoothstep(.025,.38,luma));
      rgb=toneCurve(rgb);
     }
     gl_FragColor=vec4(rgb,1.);
     #include <colorspace_fragment>
    }`
 })
 pass.uniforms.atmos={value:meter.scatter.target.texture}
 pass.uniforms.meterState=meter.state
 pass.uniforms.sunPos=meter.uniforms.sunPos
 pass.uniforms.sunTint={value:meter.lighting.light.color}
 return pass
}
