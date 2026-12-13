import * as T from 'three'

// A ring of bursts in one draw. Only upload the new slot on a throw.
// Trajectory and tumble use the event seed. No particle network traffic.
const slots=32,pieces=76
export function confetti(scene,reduced){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const stride=8,stream=new T.InstancedInterleavedBuffer(new Float32Array(slots*stride),stride, pieces)
 stream.setUsage(T.DynamicDrawUsage)
 g.setAttribute('fromTime',new T.InterleavedBufferAttribute(stream,4,0))
 g.setAttribute('toSeed',new T.InterleavedBufferAttribute(stream,4,4))
 g.instanceCount=0
 const clock={value:0}
 const m=new T.ShaderMaterial({
  uniforms:{clock},side:T.DoubleSide,transparent:false,
  vertexShader:`
   uniform float clock;
   attribute vec4 fromTime,toSeed;
   varying vec3 tint;
   float hash(float x){return fract(sin(x)*10213.271);}
   void main(){
    float i=mod(float(gl_InstanceID),${pieces}.);
    float t=clock-fromTime.w;
    if(t<0.||t>2.45){gl_Position=vec4(2.,2.,2.,1.);return;}
    float id=toSeed.w+i*17.31;
    float a=hash(id)*6.283185,h=hash(id+5.),spin=hash(id+13.);
    float u=min(1.,t/(.38+.09*spin)),v=max(0.,t-.38-.09*spin);
    vec3 p=mix(fromTime.xyz,toSeed.xyz,u);
    p.y+=u*(1.-u)*2.1+v*(2.2*h+.35)-1.38*v*v;
    p.xz+=vec2(cos(a),sin(a))*(.12*u+v*(.48+1.34*spin))+.09*sin(8.*t+a)*u;
    float rot=a+t*(4.+7.*spin);
    vec2 q=position.xy*vec2(.036,.081)*(.65+spin*.68)*(1.-smoothstep(1.39,2.,v));
    q.x*=cos(t*14.+a);
    vec4 center=modelViewMatrix*vec4(p,1.);
    center.xy+=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*q;
    gl_Position=projectionMatrix*center;
    vec3 colors[6]=vec3[6](vec3(.06,.59,1.),vec3(1.,.59,.055),vec3(1.,.074,.164),vec3(.056,.9,.54),vec3(.59,.18,1.),vec3(1.));
    tint=colors[int(mod(i,6.))]*(.91+.62*cos(rot));
   }`,
  fragmentShader:`varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m)
 mesh.name='Confetti';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 let slot=0,until=0
 return {
  burst({from,to,seed}){
   const now=performance.now()
   if(now>until){g.instanceCount=0;slot=0}
   const start=slot*stride
   stream.array.set([...from,now*.001,...to,seed%4096],start)
   stream.addUpdateRange(start,stride);stream.needsUpdate=true
   g.instanceCount=Math.max(g.instanceCount,(slot+1)*pieces)
   slot=(slot+1)%slots
   until=now+(reduced.matches?850:2420)
  },
  update(time){
   clock.value=time*.001
   const last=mesh.visible
   mesh.visible=time<until
   return mesh.visible||last
  }
 }
}

// Attach paper to animated joints. All tagged visitors share one draw and
// no buffer is allocated until a hit actually comes into view.
export function confettiCoats(scene){
 const palette=[0xffdc55,0xff5582,0x40edbd,0x55ceff,0xf788ff,0xffffff].map(c=>new T.Color(c))
 const local=new T.Object3D(),world=new T.Matrix4()
 let batch,n=0
 function add(actor,remaining,seed){
  if(!batch){
   batch=new T.InstancedMesh(new T.BoxGeometry(.027,.046,.008),
    new T.MeshBasicMaterial(),256*48)
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   batch.frustumCulled=false;batch.name='Confetti tags'
   scene.add(batch)
  }
  const {chest,head,limbs}=actor.rig
  actor.root.updateMatrixWorld()
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<48;i++){
   let joint=chest
   if(i<28){
    const h=rand()*.36
    local.position.set((rand()-.5)*.237,h,i<16?-.148:h<.185?.312:.26)
   }else if(i<34){
    joint=head
    local.position.set((rand()-.5)*.138,.172+rand()*.053,-.152)
   }else{
    joint=limbs[i%2].upper
    const a=rand()*Math.PI*2
    local.position.set(.075*Math.cos(a),-rand()*.19,.087*Math.sin(a))
   }
   local.scale.setScalar(Math.min(1,remaining/600)*(.72+.55*rand()))
   local.rotation.set(0,0,rand()*Math.PI)
   local.updateMatrix()
   batch.setMatrixAt(n,world.multiplyMatrices(joint.matrixWorld,local.matrix))
   batch.setColorAt(n++,palette[i%palette.length])
  }
 }
 function flush(){
  if(!batch)return
  batch.visible=!!n
  batch.count=n
  if(n)for(const a of [batch.instanceMatrix,batch.instanceColor]){
   a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
  }
  n=0
 }
 return {add,flush}
}
