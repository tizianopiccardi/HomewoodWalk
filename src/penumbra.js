// Each PCF sample is compared at the receiver's depth at that texel centre.
// All receivers use the same plane construction, including two-sided faces
// with opposite winding. Normals perturbed by textures never move shadows.
export const penumbra=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2
 vec2 receiverSlope(vec3 coord, vec2 size){
   vec3 p=vec3(coord.xy*size,coord.z);
   vec3 plane=cross(dFdx(p),dFdy(p));
   if(abs(plane.z)<1e-10)return vec2(0.);
   return clamp(-plane.xy/plane.z,vec2(-.003),vec2(.003));
 }
 // Smooth quadratic filter. Weights sum to one and match at grid boundaries.
 vec3 quadratic(float f){
   return vec3(.5*(.5-f)*(.5-f),.75-f*f,.5*(.5+f)*(.5+f));
 }
 float shadowAt(sampler2D mapDepth,vec3 coord,vec2 dim,vec2 slope,float bias,float spread){
   vec2 center=coord.xy*dim;
   if(any(lessThan(center,vec2(5.)))||any(greaterThan(center,dim-5.))||
       coord.z<=0.||coord.z>=1.)return 1.;
   ivec2 cell=ivec2(center);
   vec2 f=fract(center)-.5;
   vec3 wx=quadratic(f.x),wy=quadratic(f.y);
   float total=0.,gap=0.;
   float planeZ=coord.z+bias;
   for(int i=0;i<9;i++){
     ivec2 q=ivec2(i%3,i/3)-1;
     float wall=unpackRGBAToDepth(texelFetch(mapDepth,cell+q,0));
     float dz=planeZ+dot(slope,vec2(q)-f)-wall;
     float w=wx[i%3]*wy[i/3];
     total+=w*step(dz,0.);
     gap+=w*max(0.,dz);
   }
   // The angular size of the sun controls penumbra width. Distant and
   // low-power views stop at nine taps. Only edges need the wider kernel.
   if(spread==0.||gap<.00001||total>.9999)return total;
   float radius=min(4.,spread*gap/max(.0001,1.-total));
   float blend=smoothstep(.85,2.,radius);
   if(blend==0.)return total;
   float wide=0.;
   const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
   vec2 dir=vec2(.857,.515);
   for(int i=0;i<16;i++){
     dir=spin*dir;
     vec2 d=dir*(radius*sqrt((float(i)+.5)/16.));
     ivec2 q=ivec2(floor(d+f+.5));
     float wall=unpackRGBAToDepth(texelFetch(mapDepth,cell+q,0));
     wide+=step(planeZ+dot(slope,vec2(q)-f),wall);
   }
   return mix(total,wide/16.,.75*blend);
 }
#endif
`
