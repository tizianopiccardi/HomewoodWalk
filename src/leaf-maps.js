import {TextureLoader,SRGBColorSpace} from 'three'
import ash from '@tree-leaves/ash_color.png'
import oak from '@tree-leaves/oak_color.png'

const urls={ash,oak}
const maps=new Map()
const loader=new TextureLoader()

export function getBarkTexture(){return null}
export function getLeafTexture(type){
 if(!maps.has(type)){
  const map=loader.load(urls[type])
  map.premultiplyAlpha=true
  map.colorSpace=SRGBColorSpace
  maps.set(type,map)
 }
 return maps.get(type)
}
