// Wooded paths and the curved garden walls immediately north and west of
// Decker Quad. Anchors come from the door and step nodes on the map.
import {segmentDistance} from './geo.js'
import {paint,Batch} from './geometry.js'
import {flight} from './architecture.js'
import {windowPane} from './windows.js'
function entrance(id,x,z,angle,top,start,count,run,rise,width,curve){
 const c=Math.cos(angle),s=Math.sin(angle)
 const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
 const local=(X,Z)=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]
 const walls=[]
 for(const side of [-1,1]){
  const line=curve.map(([u,v])=>point(u,side*v))
  for(let i=1;i<line.length;i++)walls.push([line[i-1],line[i]])
 }
 return {id,point,local,top,start,count,run,rise,width,walls}
}
export const entries=[
 entrance('w180508465',-78.59,315.23,-.055,13.493,14.78,3,1.36/3,.524/3,5.34,[[15,2.71],[15,5],[14.93,8],[14.66,11.03],[14.37,12.34]]),
 entrance('w134682012',-34.26,274.44,Math.PI/2-.054,13.937,7.29,4,.255,.1275,5.69,[[7.29,2.88],[7.29,5],[7.48,9],[7.82,13],[8.39,17],[9.24,21],[10.09,24.6]]),
 entrance('w180508458',-25.93,169.77,-.053,16.37,1.98,11,.362,.142,4.4,[])
]
export function entryBlock(x,z){
 if(x> -9||x< -84||z<144||z>343)return false
 if(z>221.29&&z<261.62&&Math.abs(x+82.08-.049*(z-241.49))<1.14)return true
 for(const {id,local,width,start,count,run,walls} of entries){
  const [u,v]=local(x,z)
  if(u<-.45||u>16.9||Math.abs(v)>25.3)continue
  if(u<.61&&Math.abs(v)<1.87)return true
  if(id==='w134682012'&&u<1.06&&Math.abs(v)<21.04)return true
  if(id==='w180508458'&&u<start&&Math.abs(Math.abs(v)-width/2)<.23)return true
  if(u>start-.22&&u<start+count*run+.24&&Math.abs(Math.abs(v)-width/2+.19)<.235)return true
  if(walls.some(([a,b])=>segmentDistance(x,z,a,b)<.53))return true
 }
 return false
}
export function entryFloor(x,z){
 if(x> -9||x< -84||z<144||z>343)return -Infinity
 for(const {local,top,width,start,count,run,rise} of entries){
  const [u,v]=local(x,z)
  if(u>=0&&u<=start+count*run&&Math.abs(v)<width/2)
   return top-rise*Math.max(0,Math.min(count-1,Math.floor((u-start)/run)))
 }
 return -Infinity
}
export function entryPaths(data){
 // Ames ground views 0–1 and the north service court in Gilman 1.
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const z=119.08+1.06*i,x=side*(3.38+.245*i)
   data.shrubs.push([x,z,3.8+.34*Math.sin(i*4),1])
  }
 }
 const widths={w969935303:5.34,w969935304:5.34,w1012592031:5.69,w1012592032:5.69,w323155521:4.41,w323155531:3.95,w194169487:3.15}
 for(const path of data.paths)if(widths[path[3]])path[1]=widths[path[3]]
 for(const [i,{point,start,width}] of entries.entries()){
  data.paths.push([[point(0,0),point(start+.22,0)],width,'brick','court-'+i])
  if(i===2)continue
  for(const side of [-1,1]){
   const bed=[[.51,3],[2.8,3],[3.85,4.55],[3.87,7.41],[.51,7.9]].map(([u,v])=>point(u,v*side))
   data.beds.push([bed,[]])
   for(let j=0;j<5;j++)data.shrubs.push([...point(1.87,side*(3.66+.87*j)),1+.11*Math.sin(j),0])
   const edge=i?7.93:15.67
   data.beds.push([[[edge,3.01],[edge+1,3.03],[edge+1.68,4.24],[edge+1.62,6.77],[edge,9.13]].map(([u,v])=>point(u,v*side)),[]])
   for(const [v,h] of [[3.87,.83],[4.72,.69],[5.3,.47],[5.96,.5],[6.54,.61],[7.24,.5]])
    data.shrubs.push([...point(edge+.64,side*v),h,0])
  }
 }
}
export function courtPaving(tiles){
 const batch=new Batch(),feature=tiles.features.push({kind:'running',id:'raised-courts'})-1
 for(const {point,width,start,top} of entries.slice(0,2)){
  const pos=(u,v)=>{const [x,z]=point(u,v);return [x,top,z]}
  const [x,z]=point(0,0),[a,b]=point(1,0)
  const r=width/2
  batch.quad(pos(0,-r),pos(0,r),pos(start,r),pos(start,-r),paint('#fff').setRGB(a-x,b-z,0))
 }
 const mesh=batch.mesh()
 mesh.receiveShadow=true;mesh.userData.groundFeatures=new Uint16Array(batch.count).fill(feature)
 tiles.meshes.push(mesh)
}

export function drawEntry(B,entry,surface,ringWall){
 const {point,top,width,start,count,run,rise,walls,id}=entry
 const stone=paint('#ede7dc'),clay=paint('#ffe0c8'),wood=paint('#553329'),iron=paint('#363531')
 const pos=(u,v,h)=>{const [x,z]=point(u,v);return [x,h,z]}
 function piece(p,h,t,c,kind='solid'){
  ringWall(B[kind],p,h,t,c,kind)
  const line=(i,y)=>[p[i][0],y,p[i][1]]
  for(const y of [h,t])for(let j=2;j<p.length;j++)B.solid.triangle(line(0,y),line(j-1,y),line(j,y),c)
 }
 const block=(a,b,l,r,h,t,c,kind)=>piece([point(a,l),point(a,r),point(b,r),point(b,l)],top+h,top+t,c,kind)
 const foot=Math.min(...[0,start/2,start].map(u=>surface(...point(u,0))))-.52
 const lever=id==='w180508458'
 const r=width/2
 if(lever)block(0,start,-r,r,foot-top,0,stone,'plinth')
 else for(const s of [-1,1]){
  block(0,start,r*s,(r-.154)*s,foot-top,.004,stone,'plinth')
  block(.2,start,(r-.735)*s,(r-.591)*s,-.08,.007,stone)
 }
 // Entrance surround, paired recessed doors, fanlight and cornice.
 block(-.12,.196,-1.55,1.55,-.17,3.76,stone,'plinth')
 block(.195,.215,-1.05,1.05,0,3.33,iron)
 for(const s of [-1,1]){
  block(.215,.262,s*.018,s*.986,.029,2.62,wood)
  for(const y of [.21,.8,1.44,2.05])block(.262,.302,s*.141,s*.86,y,y+.42,lever?wood:iron)
  block(.275,.352,s*.104,s*.151,.95,1.36,stone)
  block(.179,.418,s*1.11,s*1.48,0,3.49,stone,'plinth')
  block(.157,.472,s*1.05,s*1.54,3.29,3.54,stone)
 }
 if(!lever)windowPane(B.sash,(a,b)=>pos(.235,2*a-1,top+2.66+.59*b),start)
 else{
  // The segmental fanlight, paneled oak doors and recessed portico in
  // Levering 3 and 49-gf-000175. Model the side reveals below the lintel.
  const ring=(i,r,u)=>pos(u,Math.cos(i*Math.PI/30)*r,top+2.61+Math.sin(i*Math.PI/30)*r)
  const dark=paint('#213444')
  for(let i=0;i<30;i++){
   B.solid.triangle(pos(.336,0,top+2.61),ring(i,1.03,.336),ring(i+1,1.03,.336),dark)
   B.solid.quad(ring(i,1,.378),ring(i+1,1,.378),ring(i+1,1.102,.371),ring(i,1.102,.371),stone)
   if(i%3===0)B.solid.quad(ring(i,.14,.38),ring(i,1,.38),ring(i+.31,1,.38),ring(i+.31,.14,.38),stone)
  }
  for(const side of [-1,1]){
   const l=1.19*side,r=1.59*side
   block(.112,1.31,l,r,-.12,4.015,stone,'plinth')
   for(const [h,H,w] of [[.01,.22,.081],[3.51,3.69,.066],[3.72,3.81,.112],[3.82,3.94,.166]])
    block(.377,1.37+w,l-w*side,r+w*side,h,H,stone)
   for(let j=0;j<3;j++){
    const h=.134+.804*j
    block(.302,.329,side*.086,side*.922,h,h+.739,paint('#371f19'))
    block(.329,.367,side*.137,side*.87,h+.043,h+.676,paint('#84523a'))
    block(.367,.399,side*.176,side*.823,h+.096,h+.618,paint('#66402d'))
   }
   block(.388,.475,side*.096,side*.142,1.031,1.475,paint('#ca9e56'))
  }
  block(-.12,1.51,-1.814,1.814,3.91,4.51,stone)
  block(-.12,1.68,-1.982,1.982,4.504,4.649,stone)
  block(-.12,1.741,-2.019,2.019,4.649,4.737,stone)
  for(let k=-8;k<=8;k++)block(1.51,1.65,k*.208-.052,k*.208+.052,4.419,4.511,stone)
 }
 block(.08,.562,-1.72,1.72,3.48,3.74,stone,'plinth')
 block(.062,.61,-1.84,1.84,3.74,3.86,stone)
 flight((g,color)=>{
  const p=(g.index?g.toNonIndexed():g).attributes.position
  const vertex=i=>pos(p.getZ(i),p.getX(i),p.getY(i))
  const tint=paint(color)
  for(let i=0;i<p.count;i+=3)B.solid.triangle(vertex(i),vertex(i+1),vertex(i+2),tint)
 },{top,start,width,steps:count,rise,run,pickets:lever,splay:lever?.052:0})
 const level=top+.34
 function endcap([x,z],r){
  const disk=radius=>Array.from({length:24},(_,i)=>[x+radius*Math.cos(i*Math.PI/12),z+radius*Math.sin(i*Math.PI/12)])
  piece(disk(r),surface(x,z)-.37,level,clay,'brick')
  piece(disk(r+.061),level,level+.127,stone,'plinth')
  piece(disk(r-.023),level+.127,level+.196,stone,'plinth')
 }
 for(const [i,[a,b]] of walls.entries()){
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(a[1]-b[1])/d,dz=(b[0]-a[0])/d
  const pt=(t,r)=>[a[0]+(b[0]-a[0])*t+dx*r,a[1]+(b[1]-a[1])*t+dz*r]
  const ring=(r,l=0,h=1)=>[pt(l,r),pt(h,r),pt(h,-r),pt(l,-r)]
  piece(ring(.251,-.007,1.007),Math.min(surface(...a),surface(...b))-.34,level,clay,'brick')
  const n=Math.ceil(d/1.57)
  for(let j=0;j<n;j++)piece(ring(.307,j/n,(j+1)/n-.002),level,level+.122,stone,'plinth')
  if(i===0||i===walls.length/2)endcap(a,.407)
  if(i===walls.length/2-1||i===walls.length-1)endcap(b,.462)
 }
}
