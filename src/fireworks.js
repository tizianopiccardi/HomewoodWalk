import * as T from 'three'

// A shared launch with a deterministic palette and silhouette. Up to 24
// simultaneous shells share one draw and only eight floats change per shot.
const slots=24,pieces=512
export function fireworks(scene,reduced,sound){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const buffer=new T.InstancedInterleavedBuffer(new Float32Array(slots*8),8,pieces)
 buffer.setUsage(T.DynamicDrawUsage)
 g.setAttribute('start',new T.InterleavedBufferAttribute(buffer,4,0))
 g.setAttribute('travel',new T.InterleavedBufferAttribute(buffer,4,4))
 const time={value:0},quiet={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{time,quiet},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time,quiet;
   attribute vec4 start,travel;
   varying vec3 color;
   varying vec2 p;
   float hash(float k){return fract(52.982*fract(k*.06711056));}
   void main(){
    float t=time-start.w;
    gl_Position=vec4(2.,2.,2.,1.);
    if(t<0.||t>3.2)return;
    float i=mod(float(gl_InstanceID),512.),k=travel.w;
    float size,brightness;
    vec3 pos;
    if(i<80.){
     float trail=i*.0046,age=t-trail;
     if(age<0.||age>1.)return;
     pos=start.xyz+travel.xyz*vec3(age,age*(.46+.54*age),age);
     pos.y-=trail*1.4;
     pos.xz+=.13*vec2(sin(age*26.),cos(age*26.))+trail*vec2(hash(i),hash(i+3.));
     size=i<1.?.18:.065;
     color=vec3(1.,.54+.4*hash(i),.24);
     brightness=mix(1.7,0.,trail*2.7);
    }else{
     float j=floor((i-80.)/4.),tail=mod(i,4.),u=t-1.-.052*tail;
     float h=hash(j+mod(k,100.)),life=1.09+.88*h;
     if(u<0.||u>life||quiet>.5&&tail>0.)return;
     float a=2.399963*j+k;
     float y=(j+.5)/54.-1.,r=sqrt(1.-y*y);
     vec3 dir=vec3(r*cos(a),y,r*sin(a));
     float mode=mod(k,3.);
     if(mode==1.&&j<72.)dir=vec3(cos(a),sin(a),.12*sin(a*2.)).xzy;
     if(mode==2.)dir*=.48+.52*pow(abs(cos(a*2.5)),.45);
     float spread=(1.-exp(-2.64*u))*(4.2+2.5*hash(j+35.));
     pos=start.xyz+travel.xyz+dir*spread;
     pos.y-=1.98*u*u;
     pos.x+=.43*u*u;
     vec3 hues[6]=vec3[6](vec3(.09,.54,1.),vec3(1.,.14,.46),vec3(.28,1.,.72),
       vec3(1.,.53,.085),vec3(.58,.22,1.),vec3(1.,.89,.5));
     color=hues[int(mod(k+step(.58,h)*3.,6.))];
     color=mix(color,vec3(1.,.86,.5),smoothstep(.52,1.,u/life));
     brightness=(1.-smoothstep(.43,1.,u/life))*(2.-.47*tail);
     if(u>.62&&quiet<.5)brightness*=.36+.87*hash(j+floor(15.*u));
     size=.22-.03*tail;
    }
    vec4 center=modelViewMatrix*vec4(pos,1.);
    center.xy+=position.xy*max(size,-center.z*.0022);
    gl_Position=projectionMatrix*center;
    p=position.xy;
    color*=brightness*mix(1.,.42,quiet);
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 color;
   void main(){
    float r=dot(p,p);
    float core=1.-smoothstep(.055,.12,r);
    gl_FragColor=vec4(color*(1.85*core+.37*exp(-4.2*r)),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,material)
 mesh.name='Fireworks';mesh.frustumCulled=mesh.visible=false;scene.add(mesh)
 let cursor=0,end=0
 return {
  burst({from,yaw,seed},when){
   const now=performance.now(),offset=now-when
   if(offset>3000)return
   if(now>=end){cursor=0;g.instanceCount=0}
   const a=yaw+((seed%11)-5)*.022
   const travel=[-Math.sin(a)*19,9+(seed%5),-Math.cos(a)*19]
   const i=cursor*8
   buffer.array.set([...from,when*.001,...travel,seed%1511],i)
   buffer.addUpdateRange(i,8);buffer.needsUpdate=true
   g.instanceCount=Math.max(g.instanceCount,(cursor+1)*pieces)
   cursor=(cursor+1)%slots
   end=Math.max(end,when+3200)
   if(offset<850)sound(from,travel,Math.max(0,offset*.001),seed)
  },
  update(now){
   quiet.value=Number(reduced.matches)
   time.value=now*.001
   const visible=mesh.visible
   mesh.visible=now<end
   return visible||mesh.visible
  }
 }
}
