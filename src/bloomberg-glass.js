import * as T from 'three'
import {reflectedLight,skyUniforms,dusk} from './sky.js'

// Shared back wall and entrance lettering. The view through each storey
// shifts with the eye and meets a floor or ceiling at steep angles.
function lobby(){
 const atlas=document.createElement('canvas')
 atlas.width=1024;atlas.height=1024
 const c=atlas.getContext('2d')
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const gradient=c.createLinearGradient(0,0,0,416)
 for(const [t,color] of [[0,'#b78656'],[.18,'#fff1ce'],[.74,'#dbc39f'],[1,'#745337']])gradient.addColorStop(t,color)
 // Pack a high lounge and a ground-floor cafe into the same atlas row.
 c.save();c.scale(1,.5)
 rect(gradient,0,0,1024,416)
 // Architectural screens, bookshelves and pendant strips behind the glazing.
 rect('#534b44',0,102,268,246)
 for(let j=0;j<4;j++){
  for(let i=0;i<28;i++){
   const h=22+(i*11+j*13)%20
   rect(['#dfcba5','#80593d','#a59078','#557477'][(i*7+j)%4],8+i*9,153+j*50-h,7,h)
  }
  rect('#af8358',0,154+j*50,268,7)
 }
 rect('#795330',650,0,212,360)
 for(let x=650;x<862;x+=8)rect('#e6b882',x,0,4,360)
 for(const x of [36,380,736]){
  rect('#706554',x+98,0,2,86)
  rect('#fffde2',x,85,197,7)
 }
 for(const x of [64,295,762]){
  rect('#503b2c',x,318,152,9)
  for(const dx of [10,119]){
   rect('#43372e',x+dx,322,6,80)
   rect('#685345',x+dx+12,306,36,48)
   rect('#4e4131',x+dx+25,345,4,51)
  }
 }
 rect('#756558',479,249,107,74)
 rect('#655342',460,311,148,54)
 for(const x of [12,604,933]){
  rect('#ae9577',x,0,37,412)
  rect('#f6e4ca',x+15,0,28,412)
 }
 c.translate(0,416)
 rect(gradient,0,0,1024,416)
 rect('#75604c',26,93,445,256)
 for(let x=32;x<468;x+=11)rect('#b78b67',x,93,5,237)
 rect('#62432c',3,278,505,83)
 rect('#ede0c9',0,268,515,12)
 for(const x of [88,214,340]){
  rect('#564c46',x,118,105,72)
  for(let j=0;j<4;j++)rect('#ae9984',x+13,132+j*12,78,3)
 }
 for(const x of [56,220,387,730,878]){
  rect('#473226',x,0,3,135)
  rect('#675345',x-21,134,45,17)
  rect('#fffcdf',x-19,151,41,9)
 }
 for(const x of [704,884]){
  rect('#7f6755',x,299,119,7)
  rect('#675244',x+51,304,13,79)
  rect('#594742',x+91,288,44,53)
  rect('#473c35',x+106,341,7,44)
 }
 rect('#ad815b',558,0,51,410)
 rect('#ebc999',565,0,27,410)
 c.restore()
 rect('#1a2429',0,416,1024,96)
 c.fillStyle='#edece7';c.textAlign='center';c.font='bold 35px Arial';c.letterSpacing='3px'
 c.save();c.translate(512,0);c.scale(1.6,1)
 c.fillText('B L O O M B E R G',0,456)
 c.fillText('S T U D E N T   C E N T E R',0,497)
 c.restore()
 // A distant tree line for grazing reflections, in the same sampler.
 rect('#fff',0,512,1024,512)
 rect('#121c14',0,834,1024,190)
 for(let i=0;i<4200;i++){
  const x=i*79%1024,r=1+i*3%8
  const y=749+33*Math.sin(x*.031)+22*Math.cos(x*.079)+10*Math.sin(x*.34)+i*47%145
  c.fillStyle=i%3?'#26362b':'#1d3027'
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 const map=new T.CanvasTexture(atlas)
 map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 return map
}

// Opaque, depth-writing glass. The facade, signs and path lights share a
// single culled material. No transparent sorting, interior meshes or lights.
export function centerGlass(){
 const material=new T.MeshLambertMaterial({name:'Bloomberg facade',side:T.DoubleSide,vertexColors:true})
 const interior=lobby()
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms,{twilight:dusk,interior:{value:interior}})
  s.vertexShader='varying vec2 pane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npane=uv;')
  s.fragmentShader=reflectedLight+`
   varying vec2 pane;
   uniform sampler2D interior;
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float viewCos=clamp(dot(n,eye),.06,1.);
   vec2 grid=fract(pane);
   vec2 aa=max(vec2(.0002),fwidth(pane)*.54);
   vec2 edge=abs(fract(pane+.5)-.5);
   vec2 frame=1.-smoothstep(vec2(.017,.007)-aa,vec2(.017,.007)+aa,edge);
   float post=max(frame.x,frame.y);
   float type=vColor.r;
   if(type>.88){
    outgoingLight=texture2D(interior,vec2(pane.x,.506+.082*pane.y)).rgb*.73;
   }else if(type>.63){
    outgoingLight=vec3(1.,.82,.55)*(.58+2.8*twilight);
   }else{
    float shift=fract(sin(dot(floor(pane),vec2(3.2,7.5))+vColor.g)*274.2);
    vec3 ray=reflect(-eye,n);
    vec3 sky=softGlass(ray,.02*(shift-.5));
    vec3 trim=vec3(.009,.014,.019);
    if(type>.12&&type<.38){
     vec3 metal=vec3(.15,.19,.24)*(.9+.12*shift)+sky*.35;
     outgoingLight=mix(metal*(1.-twilight*.58),trim,.28*post);
    }else{
     float vertical=eye.y>0.?grid.y:1.-grid.y;
     float t=min(3.7/viewCos,4.54*vertical/max(.0001,abs(eye.y)));
     vec2 back=pane-vec2(dot(eye,vec3(-n.z,0.,n.x))/1.56,eye.y/4.54)*t;
     float height=back.y-floor(pane.y);
     float offset=fract(floor(pane.y)*.38+vColor.g);
     float rowWidth=min(fwidth(t)*.34,.1);
     float floorUV=pane.y<1.?.598:.801;
     vec3 wall=texture2D(interior,vec2(back.x/9.+offset,floorUV+.194*height)).rgb;
     if(height>.999){
      float row=abs(fract(t*.54)-.5);
      wall=vec3(.7,.54,.36)+vec3(1.25,1.04,.82)*(1.-smoothstep(.005,.034+rowWidth,row))*step(.13,fract(back.x*.49));
     }
     if(height<.001)wall=vec3(.19,.15,.12);
     if(type>.4&&pane.y<2.)wall=vec3(.27,.52,.53);
     vec3 room=wall*mix(vec3(.051,.077,.089),vec3(1.15,.84,.58)*(.65+.47*offset),twilight);
     float slab=1.-smoothstep(.035,.043,edge.y);
     room=mix(room,vec3(.041,.049,.055),slab*.9);
     float fresnel=pow(1.-viewCos,3.);
     float trees=texture2D(interior,vec2(dot(ray,vec3(.47,0.,.68)),clamp(.24+.94*ray.y+.015*shift,.03,.46))).g;
     vec3 reflection=sky*vec3(.25,.49,.74)*(.44+.46*fresnel)*(.42+.58*trees);
     vec3 glass=room*(1.-.77*fresnel)+reflection;
     if(type>.04&&type<.12)glass*=.26;
     if(pane.y<0.)glass*=.23;
     glass*=mix(.44,1.,smoothstep(.005,.18,vColor.b-pane.y));
     outgoingLight=mix(glass*(.92+.13*shift),trim,post);
    }
   }
   #include <opaque_fragment>
  `)
 }
 return material
}
