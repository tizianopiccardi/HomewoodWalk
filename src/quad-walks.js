// Measurements follow the mapped garden edges. The two older views of
// Ames and Levering agree on the layout, but not on seasonal furniture.
import {quadPoint,quadLocal} from './breezeway.js'
import {inRing} from './geo.js'

export const amesPatio=[
 [-42.72,12.49],[-25.5,12.49],[-25.5,16.4],[-28.94,16.4],[-28.94,19.64],
 [-32.18,19.64],[-32.18,22.65],[-25.5,22.65],[-25.5,23.94],[-32.15,23.94],
 [-32.15,24.07],[-36.06,24.07],[-36.06,23.94],[-42.72,23.94],[-42.72,22.65],
 [-36.01,22.65],[-36.01,19.64],[-39.11,19.64],[-39.11,16.4],[-42.72,16.4]
].map(p=>quadPoint(...p))
export const amesPiers=Array.from({length:6},(_,i)=>-41.2+2.84*i)
export const amesBeds=[[-42.72,-36.06],[-32.15,-25.5]]
export const amesTables=[[-37.43,17.92],[-30.8,17.92]]
export const leveringTables=[[.05,163.6],[5.5,163.34],[-.9,172.51],[6.5,172.14]]
function byTable(tables,x,z){
 return tables.some(([a,b])=>Math.abs(x-a)<.69&&Math.abs(z-b)<1.25)
}
export function plazaObstacle(x,z){
 if(x> -2&&x<8&&z>161&&z<175)return byTable(leveringTables,x,z)
 if(x<25||x>46||z<139||z>155)return false
 const [u,v]=quadLocal(x,z)
 if(Math.abs(v-16.1)<.46&&amesPiers.some(a=>Math.abs(u-a)<.46))return true
 if(Math.abs(v-24.93)<.38&&amesBeds.some(([l,r])=>u>l-.21&&u<r+.21))return true
 return byTable(amesTables,u,v)
}

export function preparePlazas(data){
 if(data.plazasReady)return
 data.plazasReady=true
 data.land.push([amesPatio,[],'plaza','ames-patio','Ames Hall courtyard'])
 // San Martin Drive, August 2026. Brick continues to the sidewalk,
 // with an island to the south of the path through Blaustein Plaza.
 const olin=data.land.find(p=>p[3]==='w1058578056')
 if(olin){
  const bed=[[-188.9,189.95],[-182.8,189.3],[-181.9,187.2],[-187.8,184.65],[-189.1,185.8]]
  // End each return square to its sidewalk segment. Keep the original
  // wall corners and replace just the inset mouth of the plaza.
  olin[0]=[[-182.42,195.82],[-178.5,188.2],[-177.25,184.67],[-176.52,181.95],...olin[0].slice(2,-1)]
  olin[1].push(bed)
  data.beds?.push([bed,[]])
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
   const x=-188.56+.86*i+.12*Math.sin(j*7),z=185.2+.84*j+.17*Math.cos(i*8)
   if(inRing(x,z,bed))data.shrubs.push([x,z,.79+.26*Math.sin(i+2*j),0])
  }
  for(let i=0;i<6;i++)data.shrubs.push([-183.34+.81*i,180.49-.12*Math.sin(i*2),.9+.16*Math.cos(i*3),0])
 }
 for(const [l,r] of amesBeds)for(let u=l+.5;u<r-.2;u+=.72)
  data.shrubs.push([...quadPoint(u,24.38),.98+.09*Math.cos(u*3),0])
 // Bare mulch at the tree bases on the two quads. Paving wins at edges.
 for(const [x,z,h] of data.trees){
  if(!(x>16&&x<114&&z>36&&z<109||x>54&&x<95&&z>157&&z<298))continue
  const radius=Math.min(2.4,Math.max(.75,(h||10)*.12))
  data.beds?.push([Array.from({length:16},(_,i)=>{
   const t=Math.PI*i/8
   return [x+radius*Math.cos(t),z+radius*Math.sin(t)]
  }),[]])
 }
}
