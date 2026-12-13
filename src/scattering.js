import * as T from 'three'
import {FullScreenQuad,Pass} from 'three/addons/postprocessing/Pass.js'

// Integrate in-scattered sunlight only to the first visible surface. March the
// same light-space depth used to shade leaves, walls and paving. A low-resolution
// target doubles as a soft highlight buffer for lens diffusion.
export class Scattering extends Pass{
 constructor(ao,lighting,camera){
  super()
  this.needsSwap=false
  this.ao=ao;this.lighting=lighting
  this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  this.uniforms={
   depth:{value:null},shadowTex:{value:null},farTex:{value:null},source:{value:null},
   invProjection:{value:camera.projectionMatrixInverse},viewToWorld:{value:camera.matrixWorld},
   farTransform:{value:lighting.far.shadow.matrix},shadowTransform:{value:lighting.light.shadow.matrix},sun:{value:lighting.direction},
   tint:{value:lighting.light.color},strength:{value:1}
  }
  this.quad=new FullScreenQuad(new T.ShaderMaterial({
   uniforms:this.uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    #include <packing>
    varying vec2 coord;
    uniform sampler2D depth,shadowTex,farTex,source;
    uniform mat4 invProjection,viewToWorld,shadowTransform,farTransform;
    uniform vec3 sun,tint;
    uniform float strength;
    void main(){
     vec4 view=invProjection*vec4(coord*2.-1.,texture2D(depth,coord).r*2.-1.,1.);
     vec3 ray=mat3(viewToWorld)*normalize(view.xyz);
     float distanceToScene=length(view.xyz/view.w);
     float d=min(distanceToScene,40.);
     vec3 start=(shadowTransform*viewToWorld[3]).xyz;
     vec3 stride=mat3(shadowTransform)*ray*(d/14.);
     float noise=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     float light=0.;
     for(int i=0;i<14;i++){
      vec3 testPoint=start+stride*(float(i)+noise);
      float wall=unpackRGBAToDepth(texture2D(shadowTex,testPoint.xy));
      light+=step(testPoint.z-.0001,wall);
     }
     float cosine=max(0.,dot(ray,sun));
     float phase=.07+.89*pow(cosine,7.)+1.95*pow(cosine,78.);
     vec3 air=tint*strength*phase*d*light*.000146;
     // Sample a second interval beyond the local canopy. Integrate only
     // visible air and attenuate across the longer path to the observer.
     if(distanceToScene>40.){
      float ds=(min(distanceToScene,154.)-40.)/6.;
      vec3 origin=viewToWorld[3].xyz;
      float inscatter=0.;
      for(int j=0;j<6;j++){
       float t=40.+ds*(float(j)+noise);
       vec3 point=origin+ray*t;
       vec3 uvz=(farTransform*vec4(point,1.)).xyz;
       float wall=unpackRGBAToDepth(texture2D(farTex,uvz.xy));
       float heightWeight=clamp(1.+(14.-point.y)*.04,.12,1.3);
       inscatter+=step(uvz.z-.00018,wall)*heightWeight*exp(-.012*t);
      }
      air+=tint*strength*(.17+.39*cosine*cosine)*inscatter*ds*.00172;
     }
     vec3 highlights=vec3(0.);
     vec2 pix=1./vec2(textureSize(source,0));
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec3 c=texture2D(source,coord+vec2(float(i),float(j))*pix).rgb;
      highlights+=clamp(c-.67,0.,5.);
     }
     float sceneLuma=dot(texture2D(source,coord).rgb,vec3(.2126,.7152,.0722));
     gl_FragColor=vec4(air+highlights*.015,log2(clamp(sceneLuma,.004,4.)));
    }`
  }))
 }
 setSize(w,h){this.target.setSize(Math.ceil(w/3),Math.ceil(h/3))}
 render(renderer,write,read){
  const u=this.uniforms
  u.source.value=read.texture;u.depth.value=this.ao.beautyRenderTarget.depthTexture
  u.farTex.value=this.lighting.far.shadow.map?.texture
  u.shadowTex.value=this.lighting.light.shadow.map?.texture
  u.strength.value=this.lighting.shafts
  renderer.setRenderTarget(this.target)
  this.quad.render(renderer)
 }
 dispose(){this.target.dispose();this.quad.material.dispose();this.quad.dispose()}
}
