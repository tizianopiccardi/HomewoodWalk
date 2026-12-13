// The dancer stays put. Sample the available arc once on entry, then
// ease back and forth through a clear arc near a wall or in the tunnel.
export function orbit(yaw,clear,aspect,reduced,group=false){
 const n=48,turn=2*Math.PI/n,front=yaw+Math.PI-.34
 const radius=group?Math.min(7,Math.max(4.5,3.4/aspect)):Math.min(3.12,Math.max(2.44,1.32/aspect))
 const span=Array.from({length:n},(_,i)=>{
  const a=front+i*turn,dx=Math.sin(a),dz=Math.cos(a)
  let r=0
  while(r<radius){
   const d=Math.min(radius,r+.27)
   if(!clear(dx*d,dz*d))break
   r=d
  }
  return r
 })
 const best=Math.max(...span),minimum=Math.min(best*.86,2.05)
 let start=0,size=0
 for(let i=0;i<n;i++){
  let j=0
  while(j<n&&span[(i+j)%n]>=minimum)j++
  if(j>size){start=i;size=j}
 }
 const full=size===n,length=Math.max(0,size-1)
 // Pull in before obstacles and leave space for the camera near plane.
 const radii=span.map((r,i)=>Math.min(r,span[(i+1)%n]+.22,span[(i+n-1)%n]+.22))
 let angle=full?0:start+length/2
 return function frame(camera,x,y,z,dt){
  if(!reduced){
   if(full)angle=(angle+dt*.54/turn)%n
   else angle+=dt*Math.min(.54/turn,length*.45)
  }
  const k=full?angle:start+length*(.5+.44*Math.sin((angle-start-length/2)*2/Math.max(1,length)))
  const i=Math.floor(k),t=k-i,a=front+turn*k
  const d=Math.max(.36,radii[i%n]*(1-t)+radii[(i+1)%n]*t-.08)
  const h=(group?2.15:1.35)+Math.max(0,2.1-d)*.45
  camera.position.set(x+d*Math.sin(a),y+h,z+d*Math.cos(a))
  camera.rotation.set(-Math.atan2(h-.99,d),a,0,'YXZ')
 }
}
