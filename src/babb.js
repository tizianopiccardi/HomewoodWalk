// The service drive runs BELOW the field road. The seven-metre DEM samples
// both sides of its retaining wall in one triangle. Resolve them separately.
const clamp=t=>Math.min(1,Math.max(0,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export const babbWall=id=>String(id)==='455610438'
export function roadLevel(x){
 return 20.06-.14*smooth((x-142)/22)+.17*smooth((x-169)/31)
}
export function babbGrade(x,z,raw){
 const weight=smooth((x-139)/7)*smooth((207-x)/7)*smooth((z+255)/6)*smooth((-224-z)/5)
 if(!weight)return raw
 const north=-243.09+1.667*clamp((x-152.513)/4.616)+.922*clamp((x-157.129)/5.252)-1.733*clamp((x-162.381)/36.613)
 const south=-230.921-.0424*(x-148.854)
 const west=148.639+Math.max((z+235.255)*.04961,-(z+235.255)*.49445)
 const inset=Math.min(z-north,south-z,x-west)
 // Short level apron at the loading door, then a uniform climb with
 // parabolic transitions to the apron and the street at the east end.
 const t=clamp((x-155)/(199.36-155)),k=.14
 const slope=(t<k?t*t/(2*k):t>1-k?1-k-(1-t)**2/(2*k):t-k/2)/(1-k)
 const top=roadLevel(x),drive=16.37+3.69*slope
 const h=top+(drive-top)*smooth((inset+.064)/.028)
 return raw+(h-raw)*weight
}
