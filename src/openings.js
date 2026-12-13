// Keep a level lintel and a course of solid masonry below the lowest sill.
// Sample both the wall and the projecting sill over the full width. If the
// remaining aperture would be a stub, leave that bay as masonry.
export function clearSill(at,surface,u,half,nominal,height){
 let highest=-Infinity
 for(const width of [-1,-.5,0,.5,1])for(const depth of [0,.24]){
  const [x,,z]=at(u+width*(half+.17),0,depth)
  highest=Math.max(highest,surface(x,z))
 }
 const bottom=Math.max(nominal,Math.ceil((highest+.56)*10)/10)
 return nominal+height-bottom<Math.max(1.18,height*.71)?null:bottom
}
