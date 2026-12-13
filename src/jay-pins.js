// Small illustrated head derived from the mascot. Rasterize once, including
// the rim, so the map only has to blit a few icons as the camera moves.
let badge
function portrait(){
 const c=document.createElement('canvas')
 c.width=c.height=96
 const g=c.getContext('2d')
 g.translate(48,48)
 function disk(x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
 }
 function path(d,color){g.fillStyle=color;g.fill(new Path2D(d))}
 const navy='#081c35',white='#fffdf5'
 disk(0,0,48,navy);disk(0,0,44,white);disk(0,0,39,'#2083df')
 path('M-34 -7 Q-24 -31 -4 -38 Q5 -41 32 -12 L33 11 Q0 64 -33 11Z','#9adfff')
 path('M-37 -5 Q-26 -23 -10 -22 L-2 -27 L9 -22 Q31 -21 37 -5 L35 15 L0 23 L-35 15Z',navy)
 path('M-34 -1 Q-22 -17 0 -11 Q23 -17 34 -1 L34 8 Q26 9 22 5 Q20 31 0 36 Q-22 31 -22 5 L-34 8Z',white)
 for(const x of [-14,14]){
  disk(x,-1,8.7,navy);disk(x+2,-4,2.8,'white')
 }
 path('M-24 6 Q0 -7 24 6 Q18 33 0 33 Q-18 33 -24 6Z',navy)
 path('M-20 9 Q0 -8 20 9 L0 17Z','#718da5')
 path('M-9 26 Q0 20 9 26 Q0 31 -9 26Z','#ec7271')
 return c
}
// Use the same world transform as the base map. Moving the badge to clear
// the player or compass made a stationary mascot orbit a passing visitor.
export function jayPins(sites,x,z,scale,radius,size){
 const pins=[]
 for(const site of sites||[]){
  const u=(site.x-x)*scale,v=(site.z-z)*scale
  const edge=radius-Math.hypot(u,v)
  if(edge<=0)continue
  pins.push({site,u,v,size,opacity:Math.min(1,edge/size)})
 }
 return pins
}
export function drawJayPins(ctx,pins){
 if(!pins.length)return
 badge??=portrait()
 ctx.save()
 for(const {u,v,size,opacity} of pins){
  ctx.globalAlpha=opacity
  ctx.drawImage(badge,u-size,v-size,size*2,size*2)
 }
 ctx.restore()
}
