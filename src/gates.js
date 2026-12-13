import * as T from 'three'
import {masonryKit} from './site-masonry.js'


// East Gate, looking down the driveway from Charles Street. The large
// gate leaves stand open behind the piers and the small walks stay usable.
const angle=Math.atan2(.77,-.64),c=Math.cos(angle),s=Math.sin(angle)
const gate=(u,v)=>[270.28+c*u+s*v,92.17-s*u+c*v]
export function gateBlock(x,z){
 const a=x-270.28,b=z-92.17,u=Math.abs(a*c-b*s),v=a*s+b*c
 return (Math.abs(v)<.62&&(Math.abs(u-2.68)<.71||u>4.03&&u<8.35))||
  (v> -2.42&&v<0&&Math.abs(u-2.52)<.22)
}
function inscription(ink,scene,point,y,a,w,h,lines){
 const group=new T.Group()
 group.position.set(point[0],y,point[1]);group.rotation.y=a;scene.add(group)
 ink(group,w,h,0,0,0,ctx=>{
  ctx.fillStyle='#373637'
  for(const [text,size,y] of lines){
   ctx.font=size+'px Georgia'
   ctx.fillText(text,0,y,1930)
  }
 })
}
export function signs(scene,surface,B,ink){
 const {block,rod,stone}=masonryKit(B,gate)
 for(const sign of [-1,1]){
  const y=surface(...gate(sign*2.68,0))
  const column=(x,r,a,b,k='plinth')=>block(sign*x-r,sign*x+r,-r,r,y+a,y+b,k)
  for(const x of [2.68,4.69]){
   const big=x<4,h=big?3.04:2.59,r=big?.436:.36
   column(x,r+.072,-.29,.49,'brick')
   column(x,r,.49,h,'brick')
   column(x,r+.035,h,h+.093)
   column(x,r+.053,h+.093,h+(big?.492:.178))
   column(x,r+.097,h+(big?.492:.178),h+(big?.574:.23))
   if(big){
    column(x,r+.056,h+.574,h+.68)
    column(x,.36,h+.68,h+.821)
    for(const [a,b,u,v] of [[0,.109,.12,.154],[.109,.294,.154,.095],[.294,.479,.095,.164],[.479,.622,.164,.016]])
     rod([x*sign,0,y+h+.82+a],[x*sign,0,y+h+.82+b],u,stone,16,v)
    inscription(ink,scene,gate(sign*x,r+.062),y+h+.283,angle,.773,.27,[[sign===-1?'E A S T':'G A T E',261,6]])
   }
  }
  const span=(a,b,d,h,H,k)=>block(a*sign,b*sign,-d,d,y+h,y+H,k)
  span(5,8.29,.234,-.77,1.6,'brick');span(5,8.29,.272,1.6,1.696)
  span(5.53,7.56,.281,.41,1.41)
  for(const [text,h,t] of [['JOHNS HOPKINS',1.128,.239],['U N I V E R S I T Y',.916,.145],['HOMEWOOD CAMPUS',.669,.121]])
   inscription(ink,scene,gate(sign*6.54,.288),y+h,angle,1.86,t,[[text,291,0]])
  for(let i=0;i<17;i++){
   const x=2.48*sign,v=-.143*i
   rod([x,v,y+.096],[x,v,y+2.84+.06*Math.cos(i*.45)],.022)
  }
  for(const z of [.18,.54,2.39,2.65])rod([sign*2.48,0,y+z],[sign*2.48,-2.28,y+z],.032)
 }
 const angleL=Math.PI/2+.053
 inscription(ink,scene,[-25.93+1.521*Math.sin(angleL),169.77+1.521*Math.cos(angleL)],16.37+4.184,angleL,2.96,.258,[['L E V E R I N G   H A L L',241,0]])
}
