import {wallFoot} from './geo.js'
import {clearSill} from './openings.js'
import {dusk,skyUniforms,reflectedLight} from './sky.js'
import * as T from 'three'
import {Batch,paint,jitter} from './geometry.js'

// The alpha channel stores the sash coverage. Hardware prefilters the painted
// wood, its bevels and the glass together down to a single pixel per opening.
function sashMap() {
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=1024
 const c=canvas.getContext('2d')
 c.fillStyle='#ebe9de';c.fillRect(0,0,512,1024)
 const width=121,height=161
 for(let j=0;j<6;j++)for(let i=0;i<4;i++){
  const x=14+i*width,y=20+j*height+(j>=3?15:0)
  c.fillStyle='#9b9587';c.fillRect(x-2,y-2,width-5,height-7)
  c.fillStyle='#514c43';c.fillRect(x,y,width-8,height-10)
  c.clearRect(x+2,y+3,width-12,height-14)
 }
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=8
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function windowMaterial(){
 const map=sashMap()
 const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,skyUniforms,{twilight:dusk})
  s.fragmentShader=reflectedLight+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec4 lattice=texture2D(map,vMapUv);
    float coverage=lattice.a;
    vec2 edge=min(vMapUv,1.-vMapUv);
    float recess=.47+.53*smoothstep(0.,.063,min(edge.x,edge.y*1.6));
    diffuseColor.rgb=lattice.rgb*recess;
   `)
   .replace('#include <color_fragment>','')
   .replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 cell=floor(vMapUv*vec2(4.,6.));
    float wobble=sin(dot(cell,vec2(23.13,11.75))+vColor.b*25.);
    vec3 environment=softGlass(ray,.009*wobble);
    float grazing=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    vec3 interior=mix(vec3(.010,.014,.017),vec3(.119,.104,.084),vColor.r);
    float shade=1.-smoothstep(vColor.g-.014,vColor.g+.014,1.-vMapUv.y);
    vec3 blinds=vec3(.18,.168,.149)*(.8+.2*vColor.b);
    float fold=.902+.098*sin(257.*vMapUv.y)*(1.-smoothstep(.005,.022,fwidth(vMapUv.y)));
    float coating=(.186+.45*grazing)*(.76+.45*vColor.b);
    vec3 glass=mix(interior,blinds*fold,shade)*.43+environment*coating*vec3(.89,.988,1.06);
    float frameShade=smoothstep(.006,.085,edge.x)*smoothstep(.018,.085,edge.y);
    glass*=mix(.54,1.,frameShade);
    glass*=1.-.36*smoothstep(.89,.99,vMapUv.y);
    glass+=vec3(.012,.021,.035)*(.5+ray.y);
    glass*=1.-twilight*.79;
    float lit=step(.57,vColor.r);
    vec3 warm=mix(vec3(1.12,.45,.138),vec3(.96,.71,.39),vColor.b);
    float drop=.43+.57*smoothstep(.1,.87,vMapUv.y);
    glass+=lit*twilight*warm*drop*mix(1.,.35,shade)*(.52+.4*vColor.r);
    outgoingLight+=glass*recess*(1.-coverage);
    #include <opaque_fragment>
   `)
 }
 return material
}

export function windowPane(batch,point,key){
 const seed=jitter(key,761)
 const color=new T.Color().setRGB(jitter(key,11),seed<.58?-.03:(seed-.58)*1.76,jitter(key,43))
 batch.quad(point(0,0),point(1,0),point(1,1),point(0,1),color,[[0,0],[1,0],[1,1],[0,1]])
}

export function mountWindows(root,openings){
 const batch=new Batch()
 for(const [x,y,z,w,h] of openings)windowPane(batch,(a,b)=>[x+(a-.5)*w,y+(b-.5)*h,z],x+2*y)
 const mesh=batch.mesh(windowMaterial());mesh.receiveShadow=true;root.add(mesh)
}

export function elevation(batches,ring,base,height,detailed,skip,surface,decker=false,entrance=null){
 const solid=batches.solid
 const trim=paint('#d8d2c4'),cream=paint('#ece9db'),shadow=paint('#564f41'),iron=paint('#393c38')
 const dir=ring.reduce((s,[x,z],i)=>{const b=ring[(i+1)%ring.length];return s+x*b[1]-z*b[0]},0)>0?1:-1
 for(let e=0;e<ring.length;e++){
  const a=ring[e],b=ring[(e+1)%ring.length]
  if(skip?.(a,b))continue
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),top=base+height
  if(len<.1)continue
  const at=(u,y,d)=>[a[0]+(dx*u+dir*d*dz)/len,y,a[1]+(dz*u-dir*d*dx)/len]
  function block(l,r,y,t,d,c,back=0,plinth=false){
   const p=at(l,y,d),q=at(r,y,d),v=at(r,t,d),w=at(l,t,d)
   if(plinth){
    const width=(r-l)/1.6,depth=(y-t)/1.6
    batches.plinth.quad(p,q,v,w,c,[[0,depth],[width,depth],[width,0],[0,0]])
   }else solid.quad(p,q,v,w,c)
   const P=at(l,y,back),Q=at(r,y,back),V=at(r,t,back),W=at(l,t,back)
   solid.quad(w,v,V,W,c);solid.quad(p,P,Q,q,c)
   solid.quad(w,W,P,p,c);solid.quad(q,Q,V,v,c)
  }
  block(0,len,top-.38,top-.11,.16,trim)
  block(-.045,len+.045,top-.115,top+.07,.31,cream)
  if(height<4||len<(detailed?2.45:8))continue
  const rows=decker?3:Math.max(1,Math.round(height/3.86)),rise=height/rows
  const n=Math.max(1,Math.round(len/(decker?3.22:detailed?3.57:4.45)))
  const bay=len/n,half=Math.min(.743,bay*.27)
  if(detailed){
   const foot=Math.min(base-1.2,wallFoot(a,b,surface))
   block(0,len,foot,base+.34,.038,trim,0,true)
   block(0,len,base+.34,base+.47,.08,cream)
   const belt=top-rise+(decker?.58:0)
   if(rows>=3)block(0,len,belt-.075,belt+.055,.083,trim)
   if(len>10)for(const end of [.22,len-.22]){
    const [x,,z]=at(end,base,.17),toe=surface(x,z)
    block(end-.054,end+.054,toe-.08,top-.26,.162,iron,.052)
    block(end-.066,end+.066,toe-.08,toe+.32,.18,iron,.046)
    block(end-.074,end+.074,toe+.293,toe+.337,.188,shadow,.042)
    for(let i=0;i<rows;i++)block(end-.079,end+.079,base+i*rise+1,base+i*rise+1.06,.195,shadow)
   }
  }
  // The long Keyser-facing bays at Mergenthaler, Remsen and Ames
  // overlook planted strips. Their entrances are on other elevations.
  // AMR II has windows along the café patio. The doors are in the glass link.
  const patioWindows=a[0]===141.08&&b[0]===141.9
  const quadWindows=len>24&&Math.abs(dz)<2&&Math.min(a[1],b[1])>105&&Math.max(a[1],b[1])<112||len>35&&Math.abs(dz)<3&&[32.24,30.46,108.7].some(z=>Math.abs(Math.min(a[1],b[1])-z)<.01||Math.abs(Math.max(a[1],b[1])-z)<.01)
  const door=entrance?((entrance.x-a[0])*dx+(entrance.z-a[1])*dz)/len:(Math.floor(n/2)+.5)*bay
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   const doorBay=!j&&i===Math.floor(door/bay)&&len>12&&detailed&&!quadWindows&&!patioWindows
   const u=doorBay?door:(i+.5)*bay,nominal=base+j*rise+(decker?.15:.215)*rise,full=(decker?.62:.573)*rise
   if(doorBay){
    const samples=[]
    for(const du of [-1,0,1])for(const d of [.02,.62]){
     const [x,,z]=at(u+du,base,d)
     samples.push(surface(x,z))
    }
    const y=entrance?.level??(Math.max(...samples)+.055),t=y+(entrance?.level?2.35:2.63)
    if(t>nominal+full+.72)continue
    block(u-1.24,u+1.24,y-.22,t+.24,.13,trim)
    if(!entrance)block(u-1.24,u+1.24,Math.min(...samples)-.12,y,.63,cream,0,true)
    block(u-1,u+1,y-.14,t,.16,shadow)
    block(u-1.39,u+1.39,t+.21,t+.4,.31,cream)
    block(u-.9,u+.9,t-.38,t-.045,.17,paint('#21313a'))
    for(const side of [-1,1]){
     const m=u+side*.46
     block(m-.446,m+.446,y,t-.44,.198,paint('#49342a'))
     for(const [v,k] of [[.25,.55],[.94,.96]])block(m-.33,m+.33,y+v,y+v+k,.211,paint('#362721'))
     block(u+side*.107-.023,u+side*.107+.023,y+.86,y+1.19,.26,paint('#cb9c51'))
    }
    continue
   }
   if(!j&&entrance&&Math.abs(u-door)<2.34)continue
   const bot=clearSill(at,surface,u,half,nominal,full)
   if(bot===null)continue
   const l=u-half,r=u+half,t=nominal+full,h=t-bot
   // Deep stone reveals give the opening a real shadow and a parallax edge.
   block(l-.092,l,bot,t,.113,trim)
   block(r,r+.092,bot,t,.113,trim)
   block(l-.16,r+.16,bot-.135,bot+.004,.215,cream)
   block(l-.105,r+.105,t,t+.11,.12,trim)
   if(detailed&&!decker){
    block(l-.02,r+.02,bot-.058,bot,.241,trim)
    block(l-.135,r+.135,t+.095,t+.158,.159,cream)
    const foot=at(u-.164,t+.11,.141),cap=at(u+.164,t+.11,.141)
    solid.quad(foot,cap,at(u+.208,t+.345,.141),at(u-.208,t+.345,.141),trim)
   }
   windowPane(batches.sash,(f,g)=>at(l+2*half*f,bot+h*g,.042),u+bot+a[0]+a[1])
  }
 }
}
