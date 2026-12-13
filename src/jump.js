// Ballistic feet in world coordinates. The walker's contact plane stays
// independent so crossing a tread or bridge never changes the launch speed.
const gravity=13.8,launch=Math.sqrt(2*gravity*.65)
export class Jump{
 active=false
 speed=0
 height=0
 start(level){
  if(this.active)return false
  this.active=true
  this.height=level
  this.speed=launch
  return true
 }
 reset(){
  this.active=false
  this.height=this.speed=0
 }
 tick(dt,ground){
  if(!this.active)return ground
  this.height+=(this.speed-gravity*dt/2)*dt
  this.speed-=gravity*dt
  if(this.height<=ground&&this.speed<=0){
   this.reset()
   return ground
  }
  // A rising stair can meet the player before the apex. Never let a
  // higher landing create a second impulse, or sink through the stairs.
  return Math.max(ground,this.height)
 }
}
