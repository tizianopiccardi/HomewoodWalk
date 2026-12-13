// A fixed north-up plan. Cache a neighbourhood larger than the viewport
// and pan it under the marker. Only a change of neighbourhood redraws the
// campus geometry. The labels stay in screen space at every pixel ratio.
import {inRing} from './geo.js'
import {jayPins,drawJayPins} from './jay-pins.js'
const pixelsPerMetre=width=>width<190?.92:1.08
const short={
 'w965755599':'Mergenthaler Hall','w51724694':'Bloomberg Physics','w51724699':'O’Connor Center',
 'w180508454':'Eisenhower Library','w180508464':'MSE Library Annex',
 'w1312934764':'Agora Institute','w180508453':'Imagine Center',
 'w51724697':'Singer Building','w180508506':'White Athletic Center',
 'w271583785':'Bascom Labs','w336379456':'Homewood Privy','w348785846':'GovEx',
 'w180508482':'West Garage','w180508455':'Muller Building',
 'w167364633':'Brody Commons','w1423472449':'Bloomberg Student Center',
 'w442592150':'Early Learning Center','w1569841592':'Early Learning Center'
}
function anchor(ring){
 const x=ring.map(a=>a[0]),z=ring.map(a=>a[1])
 const u=(Math.min(...x)+Math.max(...x))/2,v=(Math.min(...z)+Math.max(...z))/2
 if(inRing(u,v,ring))return [u,v]
 // Keep names on the nearest wing of a U-shaped building.
 let best=Infinity,p=[u,v]
 for(const [i,a] of ring.entries()){
  const b=ring[(i+1)%ring.length],X=(a[0]+b[0])/2,Z=(a[1]+b[1])/2
  const r=Math.hypot(X-u,Z-v)
  if(r<best){best=r;p=[X,Z]}
 }
 return p
}
function splitName(text){
 if(text.length<=13&&!(text.length>9&&text.endsWith(' Hall')))return [text]
 const words=text.split(' ')
 if(words.length<2)return words
 let cut=1
 for(let i=2;i<words.length;i++){
  if(Math.abs(text.length/2-words.slice(0,i).join(' ').length)<Math.abs(text.length/2-words.slice(0,cut).join(' ').length))cut=i
 }
 return [words.slice(0,cut).join(' '),words.slice(cut).join(' ')]
}
export function minimap(canvas,data,border){
 const ctx=canvas.getContext('2d'),base=document.createElement('canvas'),g=base.getContext('2d')
 const layers=[],names=[],ppm=3,extent=176
 base.width=base.height=2*extent*ppm
 function shape(p,color,stroke,width=0,holes=[]){
  const path=new Path2D(),x=p.map(a=>a[0]),z=p.map(a=>a[1])
  for(const ring of [p,...holes]){
   for(const [i,[u,v]] of ring.entries())if(i)path.lineTo(u,v);else path.moveTo(u,v)
   if(color)path.closePath()
  }
  layers.push({path,color,stroke,width,l:Math.min(...x),r:Math.max(...x),t:Math.min(...z),b:Math.max(...z)})
  return path
 }
 const bounds=shape(border,'#17383a','#99b39e',1)
 const ground={lawn:'#2d4b41',wood:'#193735',garden:'#26443c',pitch:'#365449',water:'#163147',court:'#385b61',diamond:'#365449',plaza:'#565d55',parking:'#424d4d'}
 for(const [ring,holes,k] of data.land)if(ground[k])shape(ring,ground[k],null,0,holes)
 for(const [p,w,k] of data.paths)shape(p,null,k==='steps'?'#e4c38c':k==='stream'?'#528699':'#9c9d83',Math.max(1.25,w*.88))
 for(const [p] of data.canopies)shape(p,'#6a797b','#b3b9ac',.75)
 for(const [p,holes,,name,,,,id] of data.buildings){
  shape(p,'#526a78','#b1c2c3',.94,holes)
  if(name)names.push({lines:splitName(short[id]||name),at:anchor(p)})
 }
 for(const [text,u,v] of [['Hopkins Café',133,-197],['Homewood Field',-12,-442],['Babb Field',146,-314],['Jenkins Hall',18,-7]])names.push({lines:splitName(text),at:[u,v]})
 let cx=Infinity,cz=Infinity
 function bake(x,z){
  cx=x;cz=z
  g.setTransform(ppm,0,0,ppm,ppm*(extent-x),ppm*(extent-z))
  g.fillStyle='#102635';g.fillRect(x-extent,z-extent,extent*2,extent*2)
  g.save();g.clip(bounds)
  g.fillStyle='#24423e';g.fillRect(x-extent,z-extent,extent*2,extent*2)
  g.lineJoin='round';g.lineCap='round'
  for(const a of layers){
   if(a.l>x+extent||a.r<x-extent||a.b<z-extent||a.t>z+extent)continue
   if(a.color){g.fillStyle=a.color;g.fill(a.path,'evenodd')}
   if(a.stroke){g.strokeStyle=a.stroke;g.lineWidth=a.width;g.stroke(a.path)}
  }
  g.setLineDash([3,2]);g.lineWidth=1.45;g.strokeStyle='#ffda94'
  g.beginPath();g.moveTo(-.28,118.01);g.lineTo(-4.87,29.62);g.stroke();g.restore()
 }
 let width=0,lastX=Infinity,lastZ=Infinity,heading=Infinity,lastSites
 const size=()=>{
  const oldX=lastX
  width=canvas.clientWidth;lastX=Infinity
  if(width&&Number.isFinite(oldX))draw(oldX,lastZ,heading)
 }
 new ResizeObserver(size).observe(canvas)
 size()
 function draw(x,z,yaw){
  if(!width)width=canvas.clientWidth
  if(!width||lastSites===data.dancers&&Math.abs(lastX-x)+Math.abs(lastZ-z)<.085&&Math.abs(heading-yaw)<.002)return
  lastSites=data.dancers
  lastX=x;lastZ=z;heading=yaw
  if(Math.max(Math.abs(x-cx),Math.abs(z-cz))>46)bake(x,z)
  const r=width/2,ratio=Math.min(2,Math.max(1.5,devicePixelRatio)),pixels=Math.round(width*ratio)
  if(canvas.width!==pixels)canvas.width=canvas.height=pixels
  const scale=pixelsPerMetre(width),d=r/scale
  ctx.setTransform(pixels/width,0,0,pixels/width,pixels/2,pixels/2)
  ctx.drawImage(base,(extent+x-cx-d)*ppm,(extent+z-cz-d)*ppm,d*2*ppm,d*2*ppm,-r,-r,width,width)
  const vignette=ctx.createRadialGradient(0,0,r*.54,0,0,r)
  vignette.addColorStop(0,'#081c2c00');vignette.addColorStop(1,'#071927ac')
  ctx.fillStyle=vignette;ctx.fillRect(-r,-r,width,width)
  ctx.save();ctx.rotate(-yaw)
  const cone=ctx.createLinearGradient(0,-r*.77,0,0)
  cone.addColorStop(0,'#ffdf8a00');cone.addColorStop(1,'#ffdf8a99')
  ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r*.78,-2.19,-.95);ctx.fill()
  ctx.restore()
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
  const font=width<190?10.5:12,dy=font+1
  ctx.font='600 '+font+'px system-ui'
  const occupied=[[-13,-15,13,13],[-11,-r,11,27-r]]
  const pins=jayPins(data.dancers,x,z,scale,r,width<190?10:12.5)
  for(const {u,v,size} of pins)occupied.push([u-size,v-size,u+size,v+size])
  drawJayPins(ctx,pins)
  ctx.save();ctx.rotate(-yaw)
  ctx.fillStyle='#ffd581';ctx.strokeStyle='#18252c';ctx.lineWidth=2;ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  const visible=[]
  for(const {lines,at:[u,v]} of names){
   const a=(u-x)*scale,b=(v-z)*scale
   if(Math.hypot(a,b)<r+4)visible.push({lines,a,b})
  }
  visible.sort((p,q)=>p.a*p.a+p.b*p.b-q.a*q.a-q.b*q.b)
  const label=(line,u,v)=>{
   ctx.lineWidth=3;ctx.strokeStyle='#102633ec';ctx.strokeText(line,u,v)
   ctx.fillStyle='#fffcf0';ctx.fillText(line,u,v)
  }
  for(const {lines,a,b} of visible){
   const w=Math.max(...lines.map(l=>ctx.measureText(l).width))/2,h=lines.length*dy/2
   for(const shift of [0,b>0?14:-14,b>0?-14:14]){
    const v=b+shift,space=Math.sqrt(Math.max(0,(r-7)**2-(Math.abs(v)+h)**2))-w
    if(space<0||Math.abs(a)>space+22)continue
    const u=Math.min(space,Math.max(a,-space))
    if(occupied.some(([l,t,R,B])=>u+w+3>l&&u-w-3<R&&v+h+2>t&&v-h-2<B))continue
    occupied.push([u-w,v-h,u+w,v+h])
    lines.forEach((l,i)=>label(l,u,v-h+dy*(i+.5)))
    break
   }
  }
  ctx.font='bold 11px system-ui';label('N',0,16-r)
  ctx.fillStyle='#fff1cb'
  for(let i=0;i<32;i++){
   ctx.fillRect(-.75,-r+1,1.5,i%8===0?6:2)
   ctx.rotate(Math.PI/16)
  }
 }
 return draw
}

// Separate overlay so moving visitors do not remeasure the map labels.
// The local heading arrow remains visible when multiple visitors coincide.
export function playerDots(canvas){
 const ctx=canvas.getContext('2d'),mini=document.getElementById('minimap')
 let next=0,lastCount=0
 return function draw(peers,x,z,time){
  if(!peers.size&&!lastCount||time<next&&lastCount===peers.size&&canvas.width===mini.width)return
  const width=mini.clientWidth,n=mini.width
  if(!width||!n)return
  next=time+60;lastCount=peers.size
  if(canvas.width!==n)canvas.width=canvas.height=n
  const r=width/2,scale=pixelsPerMetre(width)
  ctx.setTransform(n/width,0,0,n/width,n/2,n/2)
  ctx.clearRect(-r,-r,width,width)
  ctx.strokeStyle='#092339';ctx.lineWidth=1.6;ctx.fillStyle='#5ef2ed'
  const dot=width<190?3.2:3.8
  ctx.beginPath()
  for(const {p} of peers.values()){
   if(!p)continue
   let u=(p.x-x)*scale,v=(p.z-z)*scale
   const d=Math.hypot(u,v)
   if(d>r-dot-2)continue
   if(d<14){
    if(!d){u=0;v=14}else{u*=14/d;v*=14/d}
   }
   ctx.moveTo(u+dot,v);ctx.arc(u,v,dot,0,Math.PI*2)
  }
  ctx.stroke();ctx.fill()
 }
}
