// Short clicks capture the mouse. Longer gestures pan as on a map or touchscreen.
// Consume relative motion only once, even on browsers that send both event types.
export function lookControls(canvas,slider,output,enabled,turn,changed){
 let pan=null,blocked=!canvas.requestPointerLock
 const locked=()=>document.pointerLockElement===canvas
 const speed=()=>Number(slider.value)*.01
 try{slider.value=localStorage.getItem('homewood.look')||'100'}catch{}
 function readout(){output.value=slider.value+'%'}
 slider.oninput=readout;readout()
 slider.onchange=()=>{try{localStorage.setItem('homewood.look',slider.value)}catch{}}
 function release(){
  pan=null
  if(locked())document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  pan=null
  if(locked()&&!enabled())return release()
  document.body.classList.toggle('captured',locked());changed()
 })
 function denied(){blocked=true;changed()}
 document.addEventListener('pointerlockerror',denied)
 document.addEventListener('mousemove',e=>{
  if(!locked()||!enabled())return
  const scale=-.00205*speed()
  turn(e.movementX*scale,e.movementY*scale)
 })
 canvas.onpointerdown=e=>{
  if(!enabled()||locked()||pan||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  pan={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,moved:false}
 }
 canvas.onpointermove=e=>{
  if(!pan||e.pointerId!==pan.id||locked())return
  const dx=e.clientX-pan.x,dy=e.clientY-pan.y
  if(!pan.moved&&Math.hypot(dx,dy)<3)return
  pan.moved=true;pan.x=e.clientX;pan.y=e.clientY
  const scale=e.pointerType==='touch'?.004:.0031*speed()
  turn(dx*scale,dy*scale)
 }
 canvas.onpointerup=e=>{
  if(pan?.id!==e.pointerId)return
  const click=!pan.moved&&e.timeStamp-pan.start<450
  pan=null
  if(!click||document.body.classList.contains('taking')||blocked||!enabled()||e.pointerType!=='mouse')return
  try{canvas.requestPointerLock()?.catch(denied)}catch{denied()}
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pan?.id===e.pointerId)pan=null}
 window.addEventListener('blur',release)
 return {release,locked,get dragging(){return !!pan},get canLock(){return !blocked}}
}
