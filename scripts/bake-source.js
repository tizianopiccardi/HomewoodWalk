import {prepareCourt} from '../src/science-court.js'
import {navigation} from '../src/walk.js'
import {entryPaths} from '../src/approaches.js'
import {approach} from '../src/hackerman.js'
import {foundationPlants} from '../src/groundplants.js'
import {jitter} from '../src/geometry.js'
const tau=2*Math.PI
export async function contact(){
 const [data,planting,border,walkways,walls]=await Promise.all(['campus','planting','border','walkways','walls'].map(n=>fetch('/data/'+n+'.json').then(r=>r.json())))
 Object.assign(data,planting,walkways,{walls})
 for(const path of data.paths)path[1]=walkways.widths[path[3]]??path[1]
 data.paths.push(...walkways.extra)
 prepareCourt(data);approach(data);entryPaths(data)
 navigation(data,border)
 const plants=foundationPlants(data)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=4096
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,4096,4096)
 ctx.setTransform(2.5,0,0,2.5,2048,2048)
 ctx.shadowColor='black';ctx.shadowBlur=7
 ctx.fillStyle='#606060'
 for(const [p] of data.buildings){
  ctx.beginPath();for(const [x,z] of p)ctx.lineTo(x,z)
  ctx.closePath();ctx.fill()
 }
 ctx.shadowBlur=0
 for(const [x,z,h=10] of data.trees){
  const r=h*.48,g=ctx.createRadialGradient(x,z,0,x,z,r)
  g.addColorStop(0,'#000000fc');g.addColorStop(.072,'#100b06d8');g.addColorStop(.18,'#1f180f64');g.addColorStop(1,'#00000000')
  ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2)
 }
 for(const {x,z,radius} of data.piers){
  const r=radius*3.2,shade=ctx.createRadialGradient(x,z,radius*.75,x,z,r)
  shade.addColorStop(0,'#0a0804ec');shade.addColorStop(1,'#140c0300')
  ctx.fillStyle=shade;ctx.fillRect(x-r,z-r,2*r,2*r)
 }
 // Evergreen beds, benches and shrubs occlude diffuse skylight at their feet.
 for(const [x,z,h] of plants){
  const r=.36*h,shade=ctx.createRadialGradient(x,z,0,x,z,r)
  shade.addColorStop(0,'#27180295');shade.addColorStop(1,'#17150600')
  ctx.fillStyle=shade;ctx.fillRect(x-r,z-r,2*r,2*r)
 }
 for(const [x,z,h] of data.shrubs){
  const r=.58+h*.38
  const shade=ctx.createRadialGradient(x,z,0,x,z,r)
  shade.addColorStop(0,'#0905029c');shade.addColorStop(1,'#00000000')
  ctx.fillStyle=shade;ctx.fillRect(x-r,z-r,2*r,2*r)
 }
 for(const [x,z] of [...data.bins,...data.fixtures.lights,...data.fixtures.hydrants]){
  const shade=ctx.createRadialGradient(x,z,.06,x,z,.92)
  shade.addColorStop(0,'#08060ae9');shade.addColorStop(1,'#00000000')
  ctx.fillStyle=shade;ctx.fillRect(x-1,z-1,2,2)
 }
 for(const [x,z,r] of data.benches){
  ctx.save();ctx.translate(x,z);ctx.rotate(-r);ctx.scale(1,.41)
  const shade=ctx.createRadialGradient(0,0,.22,0,0,1.57)
  shade.addColorStop(0,'#0e0d0baa');shade.addColorStop(1,'#00000000')
  ctx.fillStyle=shade;ctx.fillRect(-1.6,-1.6,3.2,3.2);ctx.restore()
 }
 // Broad contact darkening continues past the high-detail coverage map.
 ctx.strokeStyle='#34323152'
 ctx.lineJoin='round';ctx.lineCap='round'
 for(const [line,width,kind] of data.paths){
  if(kind==='stream')continue
  ctx.beginPath();for(const [x,z] of line)ctx.lineTo(x,z)
  ctx.lineWidth=width+.4;ctx.stroke()
 }
 ctx.strokeStyle='#0b0908bb'
 for(const [,line] of walls){
  ctx.beginPath()
  for(const [x,z] of line)ctx.lineTo(x,z)
  ctx.lineWidth=.62;ctx.stroke()
 }
 lawnCoverage(ctx,data)
 return canvas
}
export function boxwood(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#303c22';c.fillRect(0,0,512,512)
 for(let i=0;i<5100;i++){
  const x=jitter(i,1)*512,y=jitter(i,2)*512,r=4+jitter(i,7)*9
  const shade=29+jitter(i,5)*34
  for(const X of [x,x<32?x+512:x-512])for(const Y of [y,y<32?y+512:y-512]){
   if(X< -28||Y< -28)continue
   c.save();c.translate(X,Y);c.rotate(jitter(i,4)*tau)
   c.fillStyle='#152613';c.beginPath();c.ellipse(0,2,r,r*.53,0,0,tau);c.fill()
   c.fillStyle='hsl(88 20% '+shade+'%)';c.beginPath();c.ellipse(0,0,r,.51*r,0,0,tau);c.fill()
   c.fillStyle='rgba(255,255,215,.22)';c.beginPath();c.ellipse(0,0,r,.51*r,0,0,Math.PI);c.fill()
   c.restore()
  }
 }
 return canvas
}
// Reuse two channels of the campus contact atlas to keep mowing confined to
// mapped lawns. Blue holds distant mulch coverage beyond the local map.
export function lawnCoverage(ctx,data){
 ctx.save()
 ctx.globalCompositeOperation='darken'
 ctx.fillStyle='#ff0000'
 ctx.fillRect(-820,-820,1640,1640)
 ctx.globalCompositeOperation='lighten'
 for(const [outer,holes,kind,,name] of data.land){
  if(kind!=='lawn')continue
  ctx.beginPath()
  for(const ring of [outer,...holes]){
   for(const [i,[x,z]] of ring.entries())i?ctx.lineTo(x,z):ctx.moveTo(x,z)
   ctx.closePath()
  }
  ctx.fillStyle=/Quad/.test(name)?'#00ff00':'#008500'
  ctx.fill('evenodd')
 }
 ctx.fillStyle='#0000ff'
 for(const [p,holes] of data.beds){
  ctx.beginPath()
  for(const ring of [p,...holes]){
   for(const [i,[x,z]] of ring.entries())i?ctx.lineTo(x,z):ctx.moveTo(x,z)
   ctx.closePath()
  }
  ctx.fill('evenodd')
 }
 ctx.restore()
}

