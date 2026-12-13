// Scale only the 3D buffers. React quickly to sustained missed frames, but
// take ten seconds of headroom to raise the resolution again.
export class RenderBudget{
 scale=1
 seconds=0
 frames=0
 headroom=0
 skip=16
 reset(){
  this.skip=16;this.seconds=0;this.frames=0;this.headroom=0
 }
 sample(dt){
  if(dt<=0||dt>.25){this.reset();return false}
  if(this.skip>0){this.skip--;return false}
  this.seconds+=dt;this.frames++
  if(this.seconds<1)return false
  const fps=this.frames/this.seconds,old=this.scale
  // Brief stalls during normal play get a full two-second window.
  if(fps>=32&&this.seconds<2)return false
  this.seconds=0;this.frames=0
  if(fps<46){
   this.scale=Math.max(.64,old-(fps<30?.2:.1))
   this.headroom=0
  }else if(fps>=56){
   if(++this.headroom>=5){this.scale=Math.min(1,old+.08);this.headroom=0}
  }else this.headroom=0
  if(this.scale!==old){this.skip=12;return true}
  return false
 }
}
