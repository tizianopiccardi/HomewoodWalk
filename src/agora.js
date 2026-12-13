import {fill,paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'

// Two independently rotated roof polygons and surveyed eave heights.
// Recess the lobby behind the perimeter steel and cantilevered upper floors.
export const agoraIDs=new Set(['w1312934763','w1312934764'])
export function agoraApproach(data){
 // The old planting survey predates the forecourt and new building.
 data.trees=data.trees.filter(([x,z])=>!(x> -180&&x< -146&&z>428&&z<445))
 data.paths.push(
  [[[-144.95,451.23],[-151.5,440.4],[-158.4,429]],4.8,'sidewalk','agora-entry'],
  [[[-175,449.2],[-167,437.2],[-171,430.2]],3,'sidewalk','agora-west']
 )
 data.land.push(
  [[[-153,441],[-164,446],[-173.5,438.4],[-155,427.4],[-147,432.7]],[],'plaza','agora-piazza']
 )
}
export function agora(B,outer,top,surface,drawRoof,id){
 const south=id==='w1312934764'
 const base=south?12.48:11.65
 const center=outer.reduce(([x,z],[u,v])=>[x+u/outer.length,z+v/outer.length],[0,0])
 const inset=([x,z],t)=>[x+(center[0]-x)*t,z+(center[1]-z)*t]
 const pale=paint('#e9eff0'),trim=paint('#9ba9b2'),grey=paint('#58646d'),warm=paint('#bd8558')
 const {quad,rod,slab}=masonryKit(B,(x,z)=>[x,z])
 const at=(p,h)=>[p[0],h,p[1]]
 const cap=(ring,y,tint)=>fill(B.solid,ring,[],p=>at(p,y),tint)
 const ground=Math.min(...outer.map(p=>surface(...p)))-.6
 const floors=south?3:2
 const rise=(top-base)/floors
 cap(outer,base,pale)
 drawRoof(B,outer,[],top,['flat','flat',0,null,'white'])
 if(south)drawRoof(B,outer.map(p=>inset(p,.12)),[],top+.06,['flat','solar'])
 for(let i=0;i<outer.length;i++){
  const a=outer[i],b=outer[(i+1)%outer.length]
  const dist=Math.hypot(b[0]-a[0],b[1]-a[1])
  const edge=(x,d=0)=>inset([a[0]+(b[0]-a[0])*x/dist,a[1]+(b[1]-a[1])*x/dist],d)
  const band=(d,lo,hi,color,l=0,r=dist)=>{
   const p=edge(l,d),q=edge(r,d)
   quad('solid',[[...p,lo],[...q,lo],[...q,hi],[...p,hi]],color)
  }
  const box=(l,r,d,e,y,h,color)=>slab([edge(l,d),edge(r,d),edge(r,e),edge(l,e)],y,h,'solid',color)
  const pane=(d,lo,hi,rows)=>{
   const p=edge(0,d),q=edge(dist,d),n=Math.max(1,Math.round(dist/1.52))/4
   quad('glass',[[...p,lo],[...q,lo],[...q,hi],[...p,hi]],pale,[[0,0],[n,0],[n,rows/1.66],[0,rows/1.66]])
  }
  pane(.155,ground,base,1)
  pane(.015,base,top,floors)
  for(let j=0;j<=floors;j++){
   const y=base+rise*j
   band(.004,y,y+.22,pale)
   band(.003,y+.22,y+.36,trim)
   box(0,dist,-.018,.019,y-.08,y+.032,pale)
  }
  const columns=Math.max(1,Math.round(dist/5.2))
  for(let j=0;j<columns;j++){
   const x=(j+.5)*dist/columns,p=edge(x,.034)
   rod([...p,surface(...p)-.61],[...p,base],.17,pale,10)
   rod([...p,base-.27],[...p,base+.01],.23,trim,10)
  }
  // Projecting blades shade the curtain wall independently of its mullions.
  const blades=Math.round(dist/.84)
  for(let j=0;j<blades;j++){
   const x=j*dist/blades
   box(x,x+.046,-.021,.016,base+.025,top+.33,j%3?trim:pale)
  }
  if(dist>10){
   const mid=dist/2
   const y=surface(...edge(mid))+.052
   box(mid-2.8,mid+2.8,-.085,.166,y+3.07,y+3.23,pale)
   box(mid-2.8,mid+2.8,-.082,.163,y+3.01,y+3.07,warm)
   for(const x of [mid-1.52,mid,mid+1.52])box(x-.045,x+.045,.138,.158,y-.35,y+3.06,grey)
   for(const x of [mid-.22,mid+.22])box(x-.025,x+.025,.126,.157,y+.71,y+1.72,pale)
  }
 }
}
