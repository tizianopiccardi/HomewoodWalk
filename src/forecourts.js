// Dimensions are in metres. Frame u runs south along the west facades.
// v runs towards the visitor. Anchor the decks at the first nosing, so
// stone, terrain cut, eye height and collision share the very same edge.
export const libraryID='w180508454',marylandID='r2408709'
export const marylandSteps='w1038365904',librarySteps='w992080911'
export const marylandProfile=[8,13.65,14.85,1,1]
export const pierOffsets=[-7.82,-4.692,-1.564,1.564,4.692,7.82]
export function facade(x,z,dir=1){
 const c=Math.cos(.049),s=Math.sin(.049)
 const point=(u,v)=>[x+s*u-dir*c*v,z+c*u+dir*s*v]
 const local=(X,Z)=>[(X-x)*s+(Z-z)*c,dir*((Z-z)*s-(X-x)*c)]
 return {point,local}
}
export const west=facade(142.31,66.43),east=facade(166.13,65.02,-1),maryland=facade(98.6,211.48)
export function forecourtObstacle(x,z){
 if(z>54&&z<77&&x>138&&x<171){
  for(const face of [west,east]){
   const [u,v]=face.local(x,z)
   if(v>0&&v<2.37&&pierOffsets.some(p=>Math.abs(p-u)<.63)&&v>1.12)return true
   if(v>=0&&v<.48&&Math.abs(u)<8.22)return true
  }
 }
 if(z>205&&z<218&&x>92&&x<100){
  const [u,v]=maryland.local(x,z)
  if(Math.abs(u)<6.42&&v>0&&v<.68)return true
  if(Math.abs(Math.abs(u)-1.76)<.375&&v>.5&&v<5.32)return true
 }
 return false
}
