import greenhouseSections from './greenhouse-parts.json'
import {masonryKit} from './site-masonry.js'
import {paint} from './geometry.js'
import {elevation} from './windows.js'

// The surveyed roof eaves and ridges are in local y coordinates. The canopy
// of the trees above the west and east ends is excluded from the estimates.
// Each ring follows an OSM building part, with collinear vertices removed.
export const greenhouseID='w337107477'
export function greenhouse(add,outline,surface,ringWall,drawRoof){
 const cream=paint('#e4e1cf')
 add(greenhouseID,outline,B=>ringWall(B.plinth,outline,14.15,16.12,cream,'plinth'))
 for(const [id,ring,y,peak,shape,material] of greenhouseSections)add(id,ring,B=>{
  const glazed=material==='glass'
  const [a,b,,d]=ring
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz),h=Math.hypot(d[0]-a[0],d[1]-a[1])
  const {rod,block}=masonryKit(B,(u,v)=>[a[0]+(u*dx-v*dz)/w,a[1]+(u*dz+v*dx)/w])
  // Recess adjoining end walls a few centimetres to avoid coincident faces.
  const wall=ring.map(([x,z],i)=>[x+((i===0||i===3) ? .021 : -.021)*dx/w,z+((i===0||i===3) ? .021 : -.021)*dz/w])
  if(glazed){
   ringWall(B.glass,wall,16.1,y,cream,'glass')
   for(let i=0;i<=36;i++){
    const u=w*i/36
    for(const v of [0,h]){
     rod([u,v,16.1],[u,v,y],.029,cream,5)
     rod([u,v,y+.015],[u,h/2,peak+.015],.032,cream,5)
    }
   }
   for(const v of [0,h/2,h]){
    const top=v===h/2?peak:y
    rod([0,v,top],[w,v,top],.065,cream,8)
   }
  }else{
   ringWall(B.brick,wall,15.96,y,paint('#ffe2d2'),'brick')
   const base=Math.min(y-4,15.31)
   elevation(B,wall,base,y-base,true,(p)=>p===wall[0]&&['w1024881086','w1024881088'].includes(id),surface)
   if(id==='w1024881087')for(const u of [2.2,5.48,8.76,12]){
    block(u-.46,u+.46,1.32,2.31,y,peak-.12,'brick')
    block(u-.53,u+.53,1.25,2.38,peak-.19,peak+.03,'plinth',cream)
   }
  }
  drawRoof(B,ring,[],y,[shape,material,peak-y])
 })
}
