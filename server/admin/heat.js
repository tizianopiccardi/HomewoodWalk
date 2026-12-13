const canvas=document.getElementById('heat'),out=document.getElementById('readout'),hot=document.getElementById('hot')
const areas=[['Keyser Quad',63,73],['Gilman Hall',9,73],['The Beach',226,69],['Homewood Field',41,-408],['Wyman Quad',77,240],['Decker Quad',-26,362],['Freshman Quad',164,-135],['Mudd Hall',55,-96],['Babb Field',130,-278],['San Martin',-239,-63],['Homewood Museum',196,11],['Levering Hall',-21,168],['Brody Commons',139,111],['Mason Hall',-27,409],['Shriver Hall',76,308],['Bloomberg Student Center',197,256],['Hodson Hall',-65,222],['Hackerman Hall',11,301],['Recreation Center',9,-282]]
const colors=[[47,157,187],[55,215,187],[248,231,116],[255,132,63],[230,47,67]]
let plan,loading,heat=[],points=[]
const duration=ms=>ms<1000?'<1s':ms<60000?Math.floor(ms/1000)+'s':ms<3600000?Math.floor(ms/60000)+'m '+Math.floor(ms/1000)%60+'s':Math.floor(ms/3600000)+'h '+Math.floor(ms/60000)%60+'m'
function describe([,,ms,x,z]){
 let name='Campus',best=165
 for(const [label,a,b] of areas){
  const d=Math.hypot(x-a,z-b)
  if(d<best){name='Near '+label;best=d}
 }
 return name+' · '+duration(ms)
}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!plan||!w)return
 const c=canvas.getContext('2d'),dpr=Math.min(devicePixelRatio,2)
 canvas.width=w*dpr;canvas.height=h*dpr;c.scale(dpr,dpr)
 const wide=w>h,scale=Math.min((wide?w:h)/1420,(wide?h:w)/770)
 const screen=(x,z)=>[w/2+scale*(wide?z+64:x+61),h/2+scale*(wide?-x-61:z+64)]
 function trace(p){
  c.beginPath();for(const [x,z] of p)c.lineTo(...screen(x,z))
 }
 c.save();trace(plan.border);c.closePath();c.fillStyle='#214854';c.fill()
 c.strokeStyle='#729299';c.lineWidth=1.1;c.stroke();c.clip()
 c.strokeStyle='#51747b';c.lineWidth=Math.max(.6,2*scale)
 for(const p of plan.paths){trace(p);c.stroke()}
 c.fillStyle='#6d8996';c.strokeStyle='#a2b6be';c.lineWidth=.55
 for(const p of plan.buildings){trace(p);c.closePath();c.fill();c.stroke()}
 // Sum kernels before coloring so the result is independent of draw order.
 const R=Math.max(13,39*scale),grid=new Float32Array(w*h)
 points=heat.map(([x,z,ms])=>[...screen(x,z),ms,x,z]).sort((a,b)=>b[2]-a[2])
 let max=0
 for(const [u,v,ms] of points){
  for(let y=Math.max(0,Math.floor(v-R));y<=Math.min(h-1,v+R);y++)
   for(let x=Math.max(0,Math.floor(u-R));x<=Math.min(w-1,u+R);x++){
    const q=((x-u)**2+(y-v)**2)/(R*R)
    if(q<1)max=Math.max(max,grid[y*w+x]+=ms*(1-q)**4)
   }
 }
 if(max){
  const layer=document.createElement('canvas');layer.width=w;layer.height=h
  const l=layer.getContext('2d'),im=l.createImageData(w,h)
  for(let i=0;i<grid.length;i++)if(grid[i]){
   const t=Math.sqrt(grid[i]/max)*4,j=Math.min(3,Math.floor(t))
   for(let k=0;k<3;k++)im.data[i*4+k]=colors[j][k]+(colors[j+1][k]-colors[j][k])*(t-j)
   im.data[i*4+3]=245*Math.min(1,t*1.45)
  }
  l.putImageData(im,0,0);c.drawImage(layer,0,0)
 }
 c.restore()
 c.textAlign='center';c.font='600 '+(w<500?10:12)+'px system-ui';c.lineJoin='round'
 c.strokeStyle='#102b3a';c.lineWidth=3;c.fillStyle='white'
 const labels=[]
 for(const i of [0,3,5,6,9,7,4,2,8,13,16]){
  const [title,x,z]=areas[i],[a,b]=screen(x,z),u=Math.max(52,Math.min(w-52,a)),v=b-16
  if(v<13||labels.some(([m,n])=>Math.abs(m-u)<105&&Math.abs(n-v)<22))continue
  labels.push([u,v]);c.strokeText(title,u,v);c.fillText(title,u,v)
 }
 c.fillText(wide?'←  N':'↑  N',32,29)
 hot.textContent=points.length?'Most time in one square · '+describe(points[0]):'No time recorded in this period.'
 canvas.setAttribute('aria-label','Time spent in '+points.length+' squares. '+hot.textContent)
 out.hidden=true
}
canvas.onpointerdown=canvas.onpointermove=e=>{
 let nearest,d=22
 for(const p of points){
  const r=Math.hypot(p[0]-e.offsetX,p[1]-e.offsetY)
  if(r<d){nearest=p;d=r}
 }
 out.hidden=!nearest
 if(!nearest)return
 out.textContent=describe(nearest)
 out.style.left=Math.max(3,Math.min(canvas.clientWidth-out.offsetWidth-3,nearest[0]-out.offsetWidth/2))+'px'
 out.style.top=Math.max(3,nearest[1]-44)+'px'
}
canvas.onpointerleave=()=>{out.hidden=true}
new ResizeObserver(draw).observe(canvas)
export function heatmap(cells){
 heat=cells
 if(plan)return draw()
 loading??=fetch('/admin/plan.json').then(r=>r.json()).then(data=>{plan=data;draw()}).catch(()=>{loading=null;hot.textContent='Map unavailable. Retrying…'})
}
