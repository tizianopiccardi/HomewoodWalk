import {segmentDistance} from './geo.js'
// Keep the centre of campus clear. Increase distance extinction smoothly
// over the last 38 metres of the actual parcel, including the ravine.
export function boundaryFog(border,x,z,base){
 let d=38
 for(let i=0;i<border.length;i++)d=Math.min(d,segmentDistance(x,z,border[i],border[(i+1)%border.length]))
 const t=1-d/38
 return base+.131*t*t*t*(4-3*t)
}
