import {bronzeSite} from './science-court.js'
import * as T from 'three'
import {muddLevel as y,muddPoint} from './terraces.js'
import {masonryKit} from './site-masonry.js'
import {paint} from './geometry.js'
import {ink} from './trim.js'

// South elevation. Three groups of three dark, split-light windows.
// The masonry above the entry continues over the deep covered forecourt.
export function mudd(B,tiles,scene,top){
 const {at,block,quad,floor,rod,finish,stone}=masonryKit(B,muddPoint,tiles)
 const bronze=paint('#443c33'),reveal=paint('#292729'),trim=paint('#cbb99e')
 const box=(l,r,a,b,h,H,color,kind='solid')=>block(l,r,a,b,y+h,y+H,kind,color)
 const glass=(l,r,a,h,H)=>B.glass.quad(at(l,a,y+h),at(r,a,y+h),at(r,a,y+H),at(l,a,y+H),stone,
  [[0,0],[.25,0],[.25,.6024],[0,.6024]])
 const end=top-y
 box(-3.85,3.85,-3.21,0,3.14,end,undefined,'brick')
 box(-3.85,3.85,-3.17,.01,3.1,3.14,bronze)
 for(let j=-33;j<=33;j++)box(.112*j-.025,.112*j+.025,-3.12,0,3.086,3.101,paint('#74533c'))
 for(const u of [-2.62,0,2.62])box(u-.084,u+.084,-1.37,-1.2,3.07,3.102,paint('#ffedc2'))
 box(-21.82,19.76,-.18,.091,3.43,3.86,stone,'plinth')
 box(-21.84,19.81,-.28,.137,end-.18,end+.018,trim)
 const name=new T.Group()
 name.position.set(...at(0,.113,y+3.644));name.rotation.y=.049;scene.add(name)
 ink(name,8.21,.406,0,0,0,ctx=>{
  ctx.scale(1,3.03);ctx.font='76px Helvetica';ctx.fillStyle='#50463c'
  ctx.fillText('S E E L E Y   G.   M U D D   H A L L',0,0)
 })
 for(const group of [-1,0,1])for(const i of [-1,0,1])for(const j of [0,1,2]){
  if(group===0&&!j)continue
  const x=group*10.55+i*3.21-.8*group*group,h=j?4.73+(j-1)*(end-7.84):.74,H=h+(j?2.19:2.02)
  box(x-.838,x+.838,-.146,.105,h-.06,H+.075,reveal)
  glass(x-.765,x+.765,.122,h,H)
  box(x-.024,x+.024,.118,.154,h,H-.5,bronze)
  box(x-.78,x+.78,.111,.155,H-.532,H-.466,bronze)
  box(x-.9,x+.9,-.073,.248,h-.111,h-.026,trim)
 }
 // Separate threshold, transom, sidelights, door stiles, kick plates
 // and pulls. The reflections use the same soft sky as the curtain walls.
 box(-3.83,3.83,-3.18,-3.08,-.03,3.11,reveal)
 for(let j=-3;j<3;j++){
  const a=j*.808
  glass(a,a+.808,-2.99,.034,2.36);glass(a,a+.808,-2.99,2.49,3.07)
  box(a-.028,a+.028,-3,-2.936,0,3.08,bronze)
  box(a,a+.808,-3,-2.925,0,.138,bronze)
 }
 box(-2.46,2.46,-3.06,-2.89,2.35,2.512,bronze)
 for(const s of [-1,1]){
  box(s*2.395,s*2.466,-3.13,-2.91,.016,3.09,bronze)
  for(const v of [.098,.715,.902,1.517]){
   rod([s*v,-2.8,y+.82],[s*v,-2.8,y+1.25],.018,trim)
   for(const h of [.82,1.25])rod([s*v,-2.8,y+h],[s*v,-2.98,y+h],.017,trim)
  }
 }
 floor(-3.98,3.98,-3.25,6.97,y,y-.6)
 block(-2.49,2.49,-3.1,-2.7,y-.012,y+.018)
 finish()
}

export async function scienceBronze(scene,surface){
 const [x,z]=bronzeSite,y=surface(x,z)+.19
 const data=await fetch('/assets/court-bronze.bin').then(r=>r.arrayBuffer())
 const size=new Uint32Array(data,0,1)[0],g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(data,4,size)),3))
 g.setIndex(new T.BufferAttribute(new Uint16Array(data,4+2*size),1))
 g.computeBoundingBox()
 const span=g.boundingBox.getSize(new T.Vector3())
 g.center().scale(3.30/span.x,1.70/span.y,2.44/span.z).translate(0,.848,0)
 g.computeVertexNormals()
 const root=new T.Group()
 root.rotation.y=-1.092;root.position.set(x,y,z)
 const plinth=new T.Mesh(new T.BoxGeometry(3.72,.8,2.85),new T.MeshStandardMaterial({color:'#bbb6ab',roughness:.93}))
 plinth.position.y=-.4
 const cast=new T.Mesh(g,new T.MeshStandardMaterial({color:'#675e4d',metalness:.64,roughness:.39}))
 for(const m of [plinth,cast]){m.receiveShadow=m.castShadow=true;root.add(m)}
 scene.add(root)
}
