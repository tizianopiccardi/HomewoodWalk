import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {skies} from '../src/sky-presets.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

function integrate(texture,profile){
 const {width,height,data}=texture.image
 const f=T.DataUtils.fromHalfFloat
 const zenith=new T.Vector3(),sh=new T.SphericalHarmonics3(),basis=new Array(9)
 let brightest=-1,peak
 for(let i=0;i<data.length/2;i+=4){
  if(data[i+1]>brightest){brightest=data[i+1];peak=i/4}
 }
 const altitude=Math.PI*(.5-(Math.floor(peak/width)+.5)/height)
 const turn=profile.az*Math.PI/180
 const rotation=turn-2*Math.PI*((peak%width+.5)/width-.5)
 const sun=new T.Vector3(Math.cos(turn)*Math.cos(altitude),Math.sin(altitude),Math.sin(turn)*Math.cos(altitude))
 // Integrate the sky dome against the first nine spherical harmonics. Remove the
 // high-energy solar disc (handled by the directional light) and treat the
 // lower hemisphere as diffuse bounce from stone, grasses and brick.
 const radiance=new T.Vector3()
 for(let y=4;y<height;y+=8)for(let x=4;x<width;x+=8){
  const i=4*(y*width+x)
  const lat=Math.PI*(.5-y/height),az=2*Math.PI*(x/width-.5)+rotation
  const weight=2*Math.PI**2*64*Math.cos(lat)/(width*height)
  zenith.set(Math.cos(az)*Math.cos(lat),Math.sin(lat),Math.sin(az)*Math.cos(lat))
  if(lat>0){
   radiance.set(f(data[i]),f(data[i+1]),f(data[i+2])).multiplyScalar(profile.gain)
   radiance.clampLength(0,1.63)
  }else radiance.set(.215,.19,.143)
  T.SphericalHarmonics3.getBasisAt(zenith,basis)
  for(let k=0;k<9;k++)sh.coefficients[k].addScaledVector(radiance,basis[k]*weight)
 }
 const avg=sh.getIrradianceAt(new T.Vector3(0,1,0),new T.Vector3())
 sh.scale(profile.fill/(.2126*avg.x+.7152*avg.y+.0722*avg.z))
 return {sh,rotation,sun}
}

const probes={}
for(const profile of skies){
 const source=readFileSync('references/skies/'+profile.file+'.hdr')
 const image=new HDRLoader().parse(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength))
 const {sh,rotation,sun}=integrate({image},profile)
 probes[profile.file]={sh:sh.toArray(),rotation,sun:sun.toArray()}
 const {width,height,data}=image
 const pixels=Buffer.alloc(width*height*3)
 for(let i=0,j=0;i<data.length;i+=4)for(let k=0;k<3;k++){
  const value=Math.min(24,T.DataUtils.fromHalfFloat(data[i+k])*profile.gain)
  pixels[j++]=Math.round(255*Math.log2(1+10*value)/Math.log2(241))
 }
 const ppm=Buffer.concat([Buffer.from('P6\n'+width+' '+height+'\n255\n'),pixels])
 execFileSync('cwebp',['-quiet','-m','6','-q','97','-sharp_yuv','-o','public/assets/'+profile.file+'.webp','--','-'],{input:ppm})
}
writeFileSync('src/sky-probes.json',JSON.stringify(probes,null,2)+'\n')
