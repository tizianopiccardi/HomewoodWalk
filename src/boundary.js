import {inRing,segmentDistance} from './geo.js'

// Bake the outside fade into terrain and paving once. A camera at the
// boundary can look back across the entire campus without changing the air.
export function boundaryFade(border){
 const samples=new Map()
 return (x,z)=>{
  // Reuse samples for the duplicated vertices in the draped paths. Leave
  // one full coarse terrain diagonal clear before starting the transition.
  const u=Math.round(x/4),v=Math.round(z/4),key=u*1024+v
  if(samples.has(key))return samples.get(key)
  x=u*4;z=v*4
  let distance=0
  if(!inRing(x,z,border)){
   distance=44
   for(let i=0;i<border.length;i++){
    const a=border[i],b=border[(i+1)%border.length]
    if(x<Math.min(a[0],b[0])-distance||x>Math.max(a[0],b[0])+distance||
       z<Math.min(a[1],b[1])-distance||z>Math.max(a[1],b[1])+distance)continue
    distance=Math.min(distance,segmentDistance(x,z,a,b))
   }
  }
  const t=Math.max(0,(distance-14)/30)
  const fade=t*t*(3-2*t)
  samples.set(key,fade)
  return fade
 }
}
