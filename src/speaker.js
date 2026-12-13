import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {footShadow} from './visitor.js'

// Local -Z is the front of the cabinet. The center of the grille is
// also the acoustic origin, even if the dancer is behind the listener.
export function speakerSite(x,z,angle,free,surface){
 for(const side of [1,-1]){
  const u=x+side*1.13*Math.cos(angle),v=z-side*1.13*Math.sin(angle)
  // Jay's glTF faces local +Z. Turn the -Z grille toward the viewing
  // side and toe it in slightly toward the center of the performance.
  const y=surface(u,v),a=angle+Math.PI-side*.21
  let clear=true
  for(const dx of [-.29,.29])for(const dz of [-.16,.16]){
   const X=u+dx*Math.cos(a)+dz*Math.sin(a),Z=v-dx*Math.sin(a)+dz*Math.cos(a)
   if(!free(X,Z)||Math.abs(surface(X,Z)-y)>.032)clear=false
  }
  if(clear&&free(u,v))return {x:u,z:v,y,angle:a,side,
   source:[u-.147*Math.sin(a),y+.226,v-.147*Math.cos(a)]}
 }
}

let template
function cabinet(){
 const parts=[]
 const rubber='#181c23',blue='#224765',rim='#8197a5',wire='#303744',black='#101316'
 function part(geometry,color,x,y,z,rotation=0){
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.rotateX(rotation);g.translate(x,y,z)
  const rgb=new T.Color(color),colors=new Float32Array(3*g.attributes.position.count)
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(g)
 }
 const box=(x,y,z,w,h,d,r,color)=>part(new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z)
 const ring=(x,r,t,z,color)=>part(new T.TorusGeometry(r,t,6,36),color,x,.19,z)
 const disc=(x,r,z,color)=>part(new T.CylinderGeometry(r,r,.005,36),color,x,.19,z,Math.PI/2)
 // Rubber end caps, folding handle, brushed controls and non-slip feet.
 box(0,.19,0,.574,.332,.273,.057,blue)
 box(0,.19,-.011,.542,.301,.269,.045,rubber)
 for(const s of [-1,1]){
  box(s*.261,.19,0,.073,.337,.276,.033,rubber)
  // Skids run down to the terrain beneath both grass and raised pavers.
  box(s*.215,-.009,0,.104,.126,.204,.016,black)
  box(s*.144,.378,0,.033,.095,.046,.012,rubber)
  part(new T.CylinderGeometry(.01,.01,.049,12),rim,s*.144,.367,0,Math.PI/2)
  const x=s*.127
  disc(x,.119,-.148,black)
  ring(x,.114,.006,-.154,rim)
  ring(x,.104,.007,-.154,'#497c9d')
  disc(x,.098,-.156,wire)
  ring(x,.085,.008,-.158,rubber)
  disc(x,.063,-.158,'#252e38')
  ring(x,.036,.003,-.16,black)
  disc(x,.034,-.163,wire)
 }
 box(0,.427,0,.318,.034,.049,.015,rubber)
 box(0,.425,0,.21,.041,.053,.014,'#303945')
 box(0,.356,-.073,.212,.008,.063,.004,black)
 for(const x of [-.068,-.037,.037,.068])
  part(new T.CylinderGeometry(.012,.014,.008,14),rim,x,.363,-.073)
 box(0,.19,-.152,.021,.061,.013,.005,'#66cbe3')
 box(0,.257,-.15,.012,.012,.009,.004,'#94fae8')
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.16})
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 cabinet;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncabinet=position;')
  shader.fragmentShader='varying vec3 cabinet;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(cabinet.z<-.155 && length(vec2(abs(cabinet.x)-.127,cabinet.y-.19))<.098){
    vec2 grid=cabinet.xy*196.;
    grid.x+=mod(floor(grid.y),2.)*.5;
    float holes=smoothstep(.24,.38,length(fract(grid)-.5));
    diffuseColor.rgb*=mix(.67,.12+holes,.99-smoothstep(1.1,2.6,length(vViewPosition)));
   }`)
 }
 const mesh=new T.Mesh(mergeGeometries(parts),material)
 mesh.name='Portable speaker'
 mesh.receiveShadow=true
 return mesh
}
export function speaker(site){
 const box=(template??=cabinet()).clone()
 const {side,y}=site.speaker
 box.position.set(side*1.13,y-site.y+.022,0)
 box.rotation.y=site.speaker.angle-site.angle
 const shadow=footShadow()
 shadow.scale.set(1.24,1,1.16)
 shadow.position.y=.006
 box.add(shadow)
 return box
}
