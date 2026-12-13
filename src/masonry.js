import * as T from 'three'

// The original terrain is only 179 x 226 samples. Read the same triangle
// that supports the walk at each fragment, even on very long sloping walls.
export function gradeMap({width,height,y,left,top,dx,dz}){
 const values=new Float32Array(width*height)
 for(let i=0;i<values.length;i++)values[i]=y(left+i%width*dx,top+Math.floor(i/width)*dz)
 const grid=new T.DataTexture(values,width,height,T.RedFormat,T.FloatType)
 grid.needsUpdate=true
 return {gradeGrid:{value:grid},gradeAxes:{value:new T.Vector4(left,top,1/dx,1/dz)}}
}

const atGrade=`
 uniform highp sampler2D gradeGrid;
 uniform vec4 gradeAxes;
 varying vec3 site;
 float heightAboveGrade(){
   vec2 p=(site.xz-gradeAxes.xy)*gradeAxes.zw;
   ivec2 low=clamp(ivec2(floor(p)),ivec2(0),textureSize(gradeGrid,0)-2);
   vec2 f=clamp(p-vec2(low),0.,1.);
   bool second=f.x+f.y>1.;
   ivec2 start=low+(second?ivec2(1):ivec2(0));
   int dir=second?-1:1;
   if(second)f=1.-f;
   float a=texelFetch(gradeGrid,start,0).r;
   float b=texelFetch(gradeGrid,start+ivec2(dir,0),0).r;
   float c=texelFetch(gradeGrid,start+ivec2(0,dir),0).r;
   return site.y-a-dot(vec2(b-a,c-a),f);
 }
`

const courses=`
   // Lightly tooled limestone. Fine joints follow the cap down from
   // its upper edge. Filter the joints out at grazing angles.
   vec2 course=vMapUv*vec2(1.34,3.72);
   vec2 aa=max(fwidth(course)*.52,vec2(.0001));
   course.x+=.5*mod(floor(course.y),2.);
   vec2 p=fract(course)-.5;
   vec2 bevel=vec2(.006,.012);
   vec2 joints=1.-smoothstep(bevel-aa,bevel+aa,.5-abs(p));
   joints*=1.-smoothstep(vec2(.04),vec2(.23),aa);
   vec3 stone=texture2D(map,vMapUv).rgb;
   float grains=texture2D(map,vMapUv*3.16).r;
   float slab=textureLod(map,(floor(course)+.5)*.135,4.).r;
   vec3 hue=vec3(1.18,1.27,1.51)*stone+.69*grains+.24*slab+.292;
   diffuseColor.rgb*=hue*(1.-.40*max(joints.x,joints.y));
`
const clay=`
   // Break up the repeated wall scan with a slower wash of mineral
   // colour and fine vertical run-off. Mortar is paler and more porous.
   vec3 brick=texture2D(map,vMapUv).rgb;
   float mortar=smoothstep(.32,.63,brick.g/max(.02,brick.r));
   float patina=texture2D(grain,site.xz*.146+site.y*vec2(.014,.092)).r;
   float streak=texture2D(grain,vec2((site.x+site.z)*.51,site.y*.091)).r;
   float wash=.763+.51*patina+.312*streak;
   vec3 tone=mix(vec3(1.31,1.11,1.025),vec3(1.12,1.27,1.46),mortar);
   diffuseColor.rgb*=(brick*tone+vec3(.005,.004,.003))*wash;
`

export function masonry(material,kind,grade,grain){
 material.customProgramCacheKey=()=>'campus-'+kind
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,grade,{grain:{value:grain}})
  s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsite=position;')
  const map=kind==='plinth'?courses:kind==='brick'?clay:'#include <map_fragment>'
  s.fragmentShader=atGrade+'uniform sampler2D grain;\n'+s.fragmentShader
   .replace('#include <map_fragment>',map)
   .replace('#include <color_fragment>',`
     #include <color_fragment>
     float height=heightAboveGrade();
     if(height<.86){
       float soil=texture2D(grain,site.xz*.91+site.y*.33).r;
       float damp=1.-smoothstep(.014,.18+.66*soil,height);
       float occlusion=1.-smoothstep(.01,.29,height);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.73,.716,.642),damp)*(1.-.51*occlusion);
     }
   `)
  if(kind==='brick')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',
    'float roughnessFactor=clamp(.78+.14*mortar+.41*(.27-patina),.65,.98);')
 }
}
