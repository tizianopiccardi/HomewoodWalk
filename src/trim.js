import * as T from 'three'
import {normalTexture,texture} from './landscape.js'

// World-scale stone courses and fine plaster grain on the geometry of the
// steps, capitals, rails and cornices. Keep continuous UVs across coplanar seams.
export function limestone(geometry){
 const p=geometry.attributes.position,n=geometry.attributes.normal
 const uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
  const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
  uv[i*2]=(x>z&&x>y?p.getZ(i):p.getX(i))*.32
  uv[i*2+1]=(y>x&&y>z?p.getZ(i):p.getY(i))*.32
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 const material=new T.MeshStandardMaterial({
  map:texture('white_plaster_02'),normalMap:normalTexture('white_plaster_02'),
  normalScale:new T.Vector2(.38,.38),vertexColors:true,roughness:.88
 })
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec3 stone=texture2D(map,vMapUv).rgb;
   vec3 grain=texture2D(map,vMapUv*3.73).rgb;
   diffuseColor.rgb*=clamp(stone*vec3(1.18,1.28,1.54)+grain*.58+.401,.57,1.12);
  `)
 }
 return material
}

export function ink(root,w,h,x,y,z,draw,disc=false){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=disc?1024:192
 const ctx=canvas.getContext('2d')
 ctx.translate(canvas.width/2,canvas.height/2)
 ctx.scale(.5,.5);ctx.textAlign='center';ctx.textBaseline='middle';draw(ctx)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const mesh=new T.Mesh(disc?new T.CircleGeometry(w*.5,96):new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,alphaTest:.25}))
 mesh.position.set(x,y,z);mesh.receiveShadow=true;root.add(mesh)
 return mesh
}
export function trim(root,box,add){
 ink(root,3.02,.55,0,7.13,-4.86,c=>{
  c.fillStyle='#534e42';c.font='178px Georgia,serif';c.fillText('G I L M A N   H A L L',0,4)
 })
 // Fanlight and double doors.
 const brass='#b39857',glass='#1c313e',ivory='#e4e4db'
 box(0,4.27,-5,3.2,5.17,.18,ivory)
 for(const s of [-1,1]){
  const x=s*.683
  // Paneled timber doors beneath the glazed fanlight.
  box(x,3.42,-4.88,1.347,3.32,.13,'#635039')
  for(const u of [-.303,.303])for(const [y,h] of [[2.381,.937],[3.952,1.841]]){
   box(x+u,y,-4.808,.527,h,.045,'#493c31')
   box(x+u,y,-4.782,.468,h-.071,.034,'#695741')
  }
  box(3.039*s,3.788,-5.934,.532,2.157,.164,ivory)
  box(3.039*s,3.788,-5.83,.427,2.045,.062,glass)
  box(3.039*s,3.788,-5.784,.028,2.04,.05,ivory)
  for(let j=-2;j<=2;j++)box(3.039*s,3.788+j*.346,-5.781,.44,.032,.053,ivory)
  box(.143*s,2.75,-4.695,.057,.58,.087,brass)
 }
 add(new T.CircleGeometry(1.34,64,0,Math.PI),0,5.19,-4.852,glass)
 add(new T.TorusGeometry(1.34,.09,10,64,Math.PI),0,5.19,-4.79,ivory)
 add(new T.TorusGeometry(.62,.035,8,44,Math.PI),0,5.19,-4.767,ivory)
 for(let i=1;i<10;i++){
  const a=i*Math.PI/10
  add(new T.BoxGeometry(1.32,.034,.048).rotateZ(a),.66*Math.cos(a),5.19+.66*Math.sin(a),-4.775,ivory)
 }
}
