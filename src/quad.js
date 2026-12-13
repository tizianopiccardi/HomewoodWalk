import {hallPoint,hallFloor,hallLights,landing} from './hackerman.js'
import {dusk,skyUniforms,decodeSky} from './sky.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {texture,normalTexture} from './landscape.js'

// Keep a directional sheen in shade. The reflection is sampled from the same
// rotated sky and local tree line used by the windows.
function finish(options,amount){
 const mat=new T.MeshStandardMaterial({...options,vertexColors:true})
 mat.customProgramCacheKey=()=>String(amount)
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms,{twilight:dusk})
  s.fragmentShader=decodeSky+'uniform sampler2D env;uniform float turn,twilight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 direction=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 skyUv=vec2((atan(direction.z,direction.x)-turn)*.159155+.5,asin(clamp(direction.y,-1.,1.))*.31831+.5);
    vec3 skylight=clamp(sampleSky(env,skyUv),vec3(.04),vec3(1.6));
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
    float glint=mix(.08,.89,smoothstep(-.36,.38,direction.y));
    outgoingLight+=(.14+fresnel*.86)*glint*skylight*${amount.toFixed(3)}*vColor.rgb;
    #include <opaque_fragment>
  `)
 }
 return mat
}
// At 60 metres the entire bench is about 20 pixels wide. Preserve the
// timber slats, curved arm profile and legs while dropping the fasteners.
function benchDistance(wood){
 const parts=[]
 function piece(x,y,z,w,h,d,a=0){
  parts.push(new T.BoxGeometry(w,h,d).rotateX(a).translate(x,y,z))
 }
 if(wood){
  for(let i=0;i<5;i++)piece(0,.42,.244-i*.099,1.828,.044,.087)
  for(let i=0;i<3;i++)piece(0,.561+i*.131,-.202-i*.038,1.828,.11,.043,-.285)
 }else for(const x of [-.78,.78]){
  piece(x,.388,.036,.057,.05,.48)
  piece(x,.606,-.233,.047,.501,.044,-.286)
  for(const s of [-1,1])piece(x,.194,.03+s*.136,.05,.435,.045,s*.472)
  for(let j=-2;j<=2;j++)piece(x,.674-.027*j*j,.008+j*.082,.036,.038,.12,Math.atan(.658*j))
 }
 const g=mergeGeometries(parts)
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.835),3))
 return g
}
function benches(instances,surface,data,file){
 const materials=[
  finish({map:texture('rough_wood'),normalMap:normalTexture('rough_wood'),normalScale:new T.Vector2(.39,.39),
    color:0xa29289,roughness:.56,metalness:.025},.19),
  finish({color:0x363839,roughness:.38,metalness:.32},.31),
  finish({color:0xa99c86,roughness:.38,metalness:.76},.69)
 ]
 const seats=data.benches.map(([x,z,rotation])=>{
  const h=Math.max(surface(x,z)+.048,hallFloor(x,z))
  return {matrix:new T.Matrix4().makeRotationY(rotation).setPosition(x,h,z)}
 })
 let offset=0
 for(const [part,mat] of materials.entries()){
  const [count,length]=new Uint32Array(file,offset,2);offset+=8
  const raw=new Float32Array(file,offset,count*9);offset+=raw.byteLength
  const indices=new Uint16Array(file,offset,length);offset+=indices.byteLength
  const g=new T.BufferGeometry()
  const buf=new T.InterleavedBuffer(raw,9)
  g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
  g.setAttribute('normal',new T.InterleavedBufferAttribute(buf,3,3))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(buf,2,6))
  const shade=new Float32Array(count*3)
  for(let i=0;i<count;i++)shade.fill(raw[9*i+8],i*3,i*3+3)
  g.setAttribute('color',new T.BufferAttribute(shade,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  instances.register(seats,[g,part===2?null:benchDistance(part===0)],mat,{limits:[60]})
 }
}
export function furniture(scene,surface,data,file,instances){
 benches(instances,surface,data,file)
 const parts=[],glass=[],metal='#303435'
 let anchor
 function add(g,x,y,z,color=metal,set=parts){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  g.translate(x,y,z).applyMatrix4(anchor)
  const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)c.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));set.push(g)
 }
 function lathe(profile,c,n=24,set){
  add(new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),n),0,0,0,c,set)
 }
 // Washington-style fluted shaft with raised collars, flared base and lantern.
 for(const [x,z,base] of [...hallLights.map(([u,v])=>[...hallPoint(u,v),u===-10.95?landing+.357:null]),[18.08,65],[18.86,81.3],[13.7,47],[16,99],[57.7,45],[60,97],[59.7,301.4],[94.4,301.3],[-17.4,398.91],[-38.52,399.12]]){
  const feet=base??surface(x,z)
  if(base===undefined){
   const lamp=new T.PointLight(0xffbe75,0,11,2)
   lamp.position.set(x,feet+3.67,z)
   lamp.userData.lantern=38;scene.add(lamp)
  }
  anchor=new T.Matrix4().makeTranslation(x,feet,z)
  lathe([[-.1,.201],[.075,.201],[.084,.19],[.097,.194],[.118,.19],[.141,.17],[.164,.166],[.175,.18],[.202,.174],[.237,.146],[.305,.113],[.7,.086],[.75,.112],[.78,.097],[.791,.096],[.804,.112],[.81,.093],[.865,.066],[.89,.077],[.91,.064],[3.08,.045],[3.1,.07],[3.12,.068],[3.138,.087],[3.15,.073],[3.18,.083],[3.26,.125],[3.29,.125],[3.34,.178],[3.38,.18],[3.39,.133]])
  for(let i=0;i<16;i++){
   const rib=new T.CylinderGeometry(.005,.009,2.16,5).rotateX(-.0085).translate(0,0,.052)
   add(rib.rotateY(i*Math.PI/8),0,1.99,0,'#373b3c')
  }
  lathe([[3.376,.154],[3.42,.18],[3.96,.198],[4.02,.184]],'#dfded4',8,glass)
  for(let i=0;i<8;i++)add(new T.CylinderGeometry(.009,.009,.65,6).rotateX(.041).translate(0,0,.183).rotateY(i*Math.PI/4),0,3.693,0)
  lathe([[3.97,.207],[3.98,.231],[4.016,.232],[4.03,.207],[4.057,.22],[4.075,.208],[4.091,.192],[4.13,.175],[4.17,.14],[4.21,.064],[4.23,.051],[4.24,.063],[4.25,.058],[4.267,.031],[4.31,.05],[4.4,.001]])
 }
 // Pale blue vertical banner on the north lamp, visible in the Decker scan.
 {
  const [x,z]=hallPoint(-10.95,-3.49)
  anchor=new T.Matrix4().makeTranslation(x,landing+.357,z)
  for(const y of [1.69,3.04])add(new T.CylinderGeometry(.014,.014,.7,7).rotateX(Math.PI/2),0,y,-.31)
  const cloth=document.createElement('canvas');cloth.width=256;cloth.height=768
  const ctx=cloth.getContext('2d')
  ctx.fillStyle='#8fc8ee';ctx.fillRect(0,0,256,768)
  ctx.fillStyle='#132d51';ctx.textAlign='center';ctx.font='bold 77px Georgia'
  for(const [i,letter] of [...'HOPKINS'].entries())ctx.fillText(letter,128,136+i*91)
  const fabric=new T.CanvasTexture(cloth);fabric.colorSpace=T.SRGBColorSpace;fabric.anisotropy=4
  const banner=new T.PlaneGeometry(.457,1.338,12,8)
  const pos=banner.attributes.position
  for(let j=0;j<pos.count;j++)pos.setZ(j,.017*Math.cos(22*pos.getX(j)+pos.getY(j))*(1-1.87*pos.getY(j)**2))
  banner.computeVertexNormals();banner.rotateY(-Math.PI/2)
  const flag=new T.Mesh(banner,new T.MeshLambertMaterial({side:T.DoubleSide,map:fabric}))
  flag.position.set(x,landing+2.723,z-.365);flag.castShadow=flag.receiveShadow=true;scene.add(flag)
 }
 const m=new T.Mesh(mergeGeometries(parts),finish({roughness:.46,metalness:.21,side:T.DoubleSide},.29))
 m.castShadow=m.receiveShadow=true;scene.add(m)
 const shade=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,side:T.DoubleSide})
 shade.onBeforeCompile=s=>{
  s.uniforms.twilight=dusk
  s.fragmentShader='uniform float twilight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=vec3(10.,5.39,2.3)*twilight;
   #include <opaque_fragment>
  `)
 }
 scene.add(new T.Mesh(mergeGeometries(glass),shade))
 // The opal lenses share the dusk uniform.
 const finishMetal=finish({roughness:.455,metalness:.23,side:T.DoubleSide},.29)
 function copies(points,make,material=finishMetal){
  const start=parts.length
  anchor=new T.Matrix4()
  make()
  const mesh=mergeGeometries(parts.splice(start))
  const records=points.map(([x,z])=>({
   matrix:new T.Matrix4().makeRotationY(.048).setPosition(x,surface(x,z)+.018,z)
  }))
  instances.register(records,[mesh],material,{cast:material===finishMetal})
 }
 copies(data.fixtures.lights,()=>{
  lathe([[-.18,.198],[.108,.198],[.156,.15],[.23,.12],[.81,.084],[.85,.099],[.89,.065],[3.06,.043],[3.12,.095],[3.22,.165],[3.27,.184]],metal,10)
  for(let i=0;i<6;i++)add(new T.BoxGeometry(.018,.56,.021).translate(0,3.545,.155).rotateY(i*Math.PI/3),0,0,0)
  lathe([[3.79,.18],[3.81,.21],[3.85,.21],[3.94,.14],[4.006,.055],[4.074,.031],[4.11,0]],metal,10)
 })
 copies(data.fixtures.lights,()=>lathe([[3.26,.149],[3.82,.157]],'#e5e2d2',12),shade)
 copies(data.fixtures.hydrants,()=>{
  const red='#c4492d',lip='#e25937',shadow='#7a281c'
  lathe([[-.16,.126],[.09,.126],[.102,.157],[.135,.157],[.143,.128],[.512,.128],[.527,.161],[.566,.161],[.58,.141],[.639,.128],[.688,.079],[.699,.034],[.7,0]],red,20)
  lathe([[.541,.163],[.549,.163]],shadow,20)
  lathe([[.69,.061],[.718,.055],[.73,.027],[.761,.027],[.765,0]],lip,6)
  for(let i=0;i<8;i++){
   const x=.14*Math.sin(i*Math.PI/4),z=.14*Math.cos(i*Math.PI/4)
   for(const h of [.145,.58])add(new T.CylinderGeometry(.014,.014,.024,6),x,h,z,lip)
  }
  for(const angle of [-Math.PI/2,0,Math.PI/2]){
   const nozzle=(r,y,l,color,n=14)=>add(new T.CylinderGeometry(r,r,l,n).rotateX(Math.PI/2).translate(0,.344,y).rotateY(angle),0,0,0,color)
   const r=angle?.069:.088
   nozzle(r,.137,.14,red);nozzle(r+.005,.197,.012,shadow)
   nozzle(r+.01,.22,.041,lip);nozzle(r,.252,.04,red);nozzle(.026,.289,.039,metal,5)
  }
 })
 copies(data.bins,()=>{
  lathe([[-.079,.27],[.081,.27],[.12,.279],[.801,.267],[.814,.246],[.631,.213],[.63,0]],'#232725')
  lathe([[.778,.322],[.798,.335],[.819,.325],[.826,.295],[.818,.263],[.795,.248]],'#414647')
  for(let i=0;i<36;i++)add(new T.BoxGeometry(.029,.733,.021).rotateX(.033).translate(0,.444,.299).rotateY(i*Math.PI/18),0,0,0)
  lathe([[.064,.314],[.11,.314],[.117,.288]])
  lathe([[.637,.319],[.668,.319]],'#545551')
 })
}
