import {paint} from './geometry.js'
import {masonryKit} from './site-masonry.js'
import {house,porch,museumStair} from './entrance-sites.js'

const cream=paint('#fff8e6'),wood=paint('#462e26'),shadow=paint('#3c4245')
const green=paint('#203b35'),stone=paint('#ddd6c5')
const pi=Math.PI
export function museum(B,roof){
 const {at,rod,block,quad}=masonryKit(B,house.point)
 const box=(l,r,a,b,y,t,c=cream)=>block(l,r,Math.min(a,b),Math.max(a,b),y,t,'solid',c)
 function pavilion(l,r,a,b,y,rise){
  block(l,r,a,b,17,21.76,'plinth',stone)
  block(l,r,a,b,21.76,y,'brick')
  box(l-.09,r+.09,a-.09,b+.09,21.7,21.83,stone)
  box(l-.13,r+.13,a-.13,b+.13,y-.23,y-.12)
  box(l-.24,r+.24,a-.24,b+.24,y-.12,y)
  const ring=[[l-.23,a-.23],[r+.23,a-.23],[r+.23,b+.23],[l-.23,b+.23]].map(p=>house.point(...p))
  roof(B,ring,[],y,['hipped','metal',rise])
 }
 function sash(u,v,sign,lo,h,w,shutters=false){
  const l=u-w/2,r=u+w/2,t=lo+h,d=v+sign*.067
  box(l-.062,r+.062,v,d-.015*sign,lo-.06,t+.061)
  quad('sash',[[l,d,lo],[r,d,lo],[r,d,t],[l,d,t]],paint('#ad9a82'),[[0,0],[1,0],[1,1],[0,1]])
  box(l-.095,r+.095,v,v+sign*.18,lo-.125,lo-.048,stone)
  box(l-.123,r+.123,v,v+sign*.09,t+.058,t+.264,stone)
  if(shutters)for(const side of [-1,1]){
   const x=u+side*w*.805
   box(x-w*.237,x+w*.237,v,v+sign*.094,lo-.045,t+.055,green)
   for(let j=0;j<20;j++)box(x-w*.205,x+w*.205,d,d+sign*.052,lo+j*h/20,lo+j*h/20+.036,shadow)
  }
 }
 function arch(x,v,y,r,sy=1,rays=0){
  const p=t=>[x+r*Math.cos(pi*t),v,y+sy*r*Math.sin(pi*t)]
  const mid=[x,v,y]
  for(let i=0;i<24;i++){
   const a=p(i/24),b=p((i+1)/24)
   B.solid.triangle(at(...mid),at(...a),at(...b),shadow)
   rod(a,b,.047,cream)
   if(rays&&i&&i%rays===0)rod(mid,a,.014,cream)
  }
 }
 const y=porch
 pavilion(-8.81,8.73,-8.2,8.06,26.74,2.98)
 for(const side of [-1,1]){
  const x=side*16.66
  pavilion(x-3.54,x+3.54,-9.9,1.9,25.43,1.91)
  pavilion(side<0?-13.2:8.71,side<0?-8.78:13.15,-6.2,.8,25.01,.98)
  for(const sign of [-1,1]){
   const v=sign<0?-8.2:8.06
   for(const u of [4.66,7.14])sash(u*side,v,sign,22.24,3.36,1.13,sign>0)
   for(const u of [-1.94,0,1.94])sash(x+u,sign<0?-9.9:1.9,sign,22.16,2.47,.92)
   for(const u of [10.03,11.98])sash(side*u,sign<0?-6.2:.8,sign,22.16,2.2,.82)
   // Paired chimneys and small round-headed attic windows.
   const u=6.06*side,t=4.19*sign
   block(u-.57,u+.57,t-.48,t+.48,26.5,30.2,'brick')
   block(u-.65,u+.65,t-.56,t+.56,30.19,30.38,'brick')
   box(u-.67,u+.67,t-.57,t+.57,30.37,30.45,stone)
   const q=5.98*sign,k=4.49*side
   box(k-.55,k+.55,q,sign*3.16,27,28.39)
   sash(k,q,sign,27.5,.76,.79)
   arch(k,q+sign*.1,28.34,.433,1,6)
   for(let i=0;i<16;i++){
    const end=t=>[k+.56*Math.cos(t*pi/16),28.39+.56*Math.sin(t*pi/16)]
    const [a,h]=end(i),[b,j]=end(i+1)
    quad('solid',[[a,q,h],[b,q,j],[b,sign*3.14,j],[a,sign*3.14,h]],shadow)
   }
  }
  for(const t of [-7.94,-5.4,-2.83,-.31]){
   const a=side*20.22
   quad('sash',[[a,t-.49,22.19],[a,t+.49,22.19],[a,t+.49,24.65],[a,t-.49,24.65]],stone,[[0,0],[1,0],[1,1],[0,1]])
   box(a,a+.13*side,t-.58,t+.58,22.08,22.17)
  }
 }
 // Roof polygons in the map include the porticoes. Build the entrance in
 // the recessed wall behind each porch and leave the space between open.
 for(const s of [-1,1]){
  const v=s<0?-8.2:8.06,q=s<0?-11.32:10.75,front=d=>v+s*d
  block(-3.53,3.53,Math.min(v,q),Math.max(v,q),18,y-.14,'brick')
  block(-3.55,3.55,Math.min(v,q),Math.max(v,q),y-.14,y)
  box(-1.46,1.46,v,front(.09),y,y+2.57,shadow)
  for(const side of [-1,1]){
   const x=side*.42
   box(x-.405,x+.405,front(.08),front(.15),y,y+2.45,wood)
   for(const a of [-.168,.168])for(const h of [.12,.88,1.66]){
    box(x+a-.134,x+a+.134,front(.149),front(.18),y+h,y+h+.626,paint('#301d17'))
   }
   for(const a of [.89,1.36,1.51]){
    const u=a*side
    box(u-.057,u+.057,v,front(.21),y,y+2.59)
   }
   for(let j=0;j<6;j++)box(1.34*side,.95*side,front(.09),front(.172),y+.39*j,y+.39*j+.032)
   rod([side*.105,front(.18),y+1.13],[side*.105,front(.26),y+1.13],.043,paint('#d7b568'))
  }
  box(-1.53,1.53,v,front(.218),y+2.45,y+2.58)
  arch(0,front(.19),y+2.58,1.39,.765,2)
  for(const u of [-2.97,-.99,.99,2.97]){
   const w=q-s*.48
   box(u-.36,u+.36,w-.36,w+.36,y,y+.124)
   for(const [lo,hi,r,R] of [[.12,.17,.345,.344],[.17,.27,.333,.26],[.27,3.84,.255,.207],[3.84,3.9,.235,.235],[3.9,4.03,.23,.329],[4.03,4.11,.339,.339]])
    rod([u,w,y+lo],[u,w,y+hi],r,cream,20,R)
   box(u-.34,u+.34,w-.34,w+.34,y+4.105,26.26)
  }
  box(-3.61,3.61,v,q+s*.045,26.2,26.68)
  for(let j=0;j<36;j++)box(-3.56+.2*j,-3.462+.2*j,q,q+s*.109,26.47,26.58)
  box(-3.82,3.82,v,q+s*.24,26.62,26.78)
  const p=s<0?v-.21:q+.2,peak=28.29
  B.solid.triangle(at(-3.81,p,26.78),at(3.81,p,26.78),at(0,p,peak),cream)
  for(const j of [-1,1]){
   const u=3.88*j
   quad('solid',[[u,p,26.77],[0,p,peak],[0,s*3.7,peak],[u,s*3.7,26.77]],shadow)
   rod([u,p,26.77],[0,p,peak],.12,cream,8)
   rod([u*.86,p+.05*s,26.8],[0,p+.05*s,peak-.24],.045,stone)
  }
  if(s>0)arch(0,p+.045,26.94,.62,1.16,6)
  // Uniform stone flights sharing the same datum as the door thresholds.
  const stair=museumStair(s),{n,bottom,run,width}=stair
  for(let i=0;i<n;i++){
   const a=q+s*i*run,b=a+run*s,h=y-(y-bottom)*i/n
   block(-width,width,Math.min(a,b),Math.max(a,b),19.55,h-.058,'plinth',stone)
   block(-width-.02,width+.02,Math.min(a,b)-.012,Math.max(a,b)+.012,h-.058,h)
  }
  for(const u of [width-.127,.127-width]){
   const post=t=>[u,q+s*t*n*run,y+.87-t*(y-bottom)]
   rod(post(0),post(1),.027)
   for(let j=0;j<=3;j++){
    const a=post(j/3)
    rod([u,a[1],a[2]-1],a,.023)
   }
  }
 }
}
