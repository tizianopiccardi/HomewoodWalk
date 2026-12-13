import {entranceBlock,onPortico,prepareEntrances} from './entrance-sites.js'
import {serviceBlock} from './service-courts.js'
import {forecourtObstacle} from './forecourts.js'
import {placeFurniture} from './site-furniture.js'
import {siteSteps} from './site-steps.js'
import {courtObstacle} from './science-court.js'
import {gilmanBlock} from './terraces.js'
import {northBlock} from './north-walk.js'
import {gateBlock} from './gates.js'
import {siteCollision} from './site-walls.js'
import {quadBlock,plantCourt} from './breezeway.js'
import {preparePlazas,plazaObstacle} from './quad-walks.js'
import {entryBlock} from './approaches.js'
import {hallID,hallPassage,hallObstacle,hallPoint} from './hackerman.js'
import {pierLayout} from './colonnade.js'
import {inRing,segmentDistance} from './geo.js'
import {garageCut} from './garage.js'
export const places=[
 ['Keyser Quad',45,72,1.52],['Gilman Hall',22.4,72.61,1.52,.419],['The Beach',228,77,1.44],
 ['Homewood Museum',213.01,15.77,.647,.1],['Bloomberg Student Center',195.71,257.29,-.62],
 ['Wyman Quad',77,247,3.1],['Shriver Hall',77.55,297,3.092,.193],
 ['Decker Quad',-29.42,364,3.192],['Mason Hall',-26,380,3.189,.171],
 ['Hodson Hall',-66,226,1.65],['Freshman Quad',169,-135,.3],
 ['Homewood Field',56,-400,1.45],['San Martin Center',-235,-64,.45],
 ['Hackerman Hall',...hallPoint(-21.5,1.69),-1.472,.154],
 ['Clark Hall',-53.9,319.93,1.81,.194],['Garland Hall',-32,293,.15,.167],
 ['Levering Hall',-10,169,1.52,.218],
 ['Breezeway',70.23,137.44,.071,.28],['Gilman Tunnel',.36,130.39,.05188,.042],
 ['East Gate',277.89,85.88,2.281,.081],['San Martin Footbridge',-212.95,82.18,-2.724,-.096],
 ['Mudd Hall',58.54,-86.82,.049,.14],['North Breezeway',64.75,40.72,.049,.06],
 ['Reclining Figure',63.2,-36,-1.14,-.14],['Mergenthaler Hall',30.6,45.6,.049,.25],
 ['Remsen Hall',93,41,.049,.22],['Ames Hall',32,97,3.19,.21],['Krieger Hall',89,95,3.19,.19],
 ['Milton S. Eisenhower Library',113,69,-1.52,.15],['Brody Learning Commons',151,107,3.07,.1],
 ['Malone Hall',10,365,-1.98,.19],['Maryland Hall',78,212.51,-1.52,.205],
 ['Latrobe Hall',63.5,205,1.72,.14],['Babb Field',136,-272,.12,.03],
 ['Decker Garden',-93,14,.76,.013],['Dunning Hall',62,-67,-1.52,.17],
 ['Macaulay Hall',53,-59,1.52,.18],['Bloomberg Physics',-118,-233,1.52,.2],
 ['Olin Hall',-179,188,1.12,.18],['O’Connor Recreation Center',42.7,-287.34,2.50,.15],
 ['SNF Agora Institute',-145,449,.72,.195],
 ['Hopkins Café',136.42,-177.44,.005,.065],
 ['Jay',24.695,75.493,1.62,-.137]
]
export function navigation(data,border){
 if(data.benches&&data.bins&&data.shrubs){
  prepareEntrances(data)
  plantCourt(data)
  preparePlazas(data)
  placeFurniture(data)
 }
 const structures=data.buildings.filter(([p])=>p.some(([x,z])=>inRing(x,z,border)))
 data.buildings=structures
 data.piers=data.canopies.flatMap(record=>pierLayout(record).piers)
 const obstacles=[...structures.map(([p,h,,,,,,id])=>[id==='w180508492'?p.filter(([x])=>x< -6):p,h,id]),[garageCut(data.garageRamp).outline,[]],
 ...data.land.filter(a=>a[2]==='water')]
 const boxes=obstacles.map(([p,h,id])=>{
  const x=p.map(a=>a[0]),z=p.map(a=>a[1])
  return [p,h,Math.min(...x)-1,Math.max(...x)+1,Math.min(...z)-1,Math.max(...z)+1,id]
 })
 const steps=data.steps=siteSteps(data.paths)
 const walls=data.wallCaps=siteCollision(data.walls)
 function free(x,z,feet=-Infinity){
  if(data.dancers?.some(p=>(x-p.x)**2+(z-p.z)**2<.63||
    (x-p.speaker.x)**2+(z-p.speaker.z)**2<.23))return false
  if(forecourtObstacle(x,z)||steps.blocked(x,z)||walls(x,z,feet)||gateBlock(x,z))return false
  if(courtObstacle(x,z)||northBlock(x,z)||quadBlock(x,z)||entryBlock(x,z)||hallObstacle(x,z)||!inRing(x,z,border))return false
  for(const pier of data.piers)if(Math.hypot(x-pier.x,z-pier.z)<pier.radius+.23)return false
  for(const [u,v,r] of data.benches||[]){
   const a=x-u,b=z-v
   if(Math.abs(a*Math.cos(r)-b*Math.sin(r))<1.06&&Math.abs(a*Math.sin(r)+b*Math.cos(r))<.52)return false
  }
  if(data.fixtures?.hydrants.some(([u,v])=>(x-u)**2+(z-v)**2<.145)||data.fixtures?.lights.some(([u,v])=>(x-u)**2+(z-v)**2<.105))return false
  if(data.bins?.some(([u,v])=>(x-u)**2+(z-v)**2<.22))return false
  // The surveyed footprints omit the exposed columns, rails and porticoes.
  if(entranceBlock(x,z)||plazaObstacle(x,z)||gilmanBlock(x,z)||serviceBlock(x,z))return false
  const entryX=x+27.24-.0505*(z-407.48),entryZ=z-407.48+.0505*(x+27.24)
  if(Math.abs(entryX)<4.65&&entryZ>-.82&&entryZ<1)return false
  if(Math.abs(entryZ-26.22)<.4&&[1.48,3.393].some(a=>Math.abs(Math.abs(entryX)-a)<.4))return false
  const local=x-78.75+.049*(z-321)
  if(z>308&&z<321&&Math.abs(local)>8.8&&Math.abs(local)<13.3)return false
  if(z>317.6&&z<321&&Math.abs(local)<7.6&&Math.abs(local-4.5*Math.round(local/4.5))>1.15)return false
  if(data.trees.some(([a,b,h])=>(a-x)**2+(b-z)**2<(.23+(h||10)*.017)**2))return false
  for(const [p,h,l,r,t,b,id] of boxes){
   if(x<l||x>r||z<t||z>b)continue
   if(id==='w180508452'&&onPortico(x,z))continue
   if(id===hallID&&hallPassage(x,z))continue
   if(inRing(x,z,p)&&!h.some(r=>inRing(x,z,r)))return false
   if(p.some((v,i)=>segmentDistance(x,z,v,p[(i+1)%p.length])<.36))return false
  }
  return true
 }
 function find(x,z){
  if(free(x,z))return [x,z]
  for(let d=1;d<=60;d++)for(let i=0;i<32;i++){
   const u=x+d*Math.sin(i*.19635),v=z+d*Math.cos(i*.19635)
   if(free(u,v))return [u,v]
  }
 }
 return {free,find}
}
export function drawMap(canvas,data,border,x,z,yaw,focus){
 const c=canvas.getContext('2d')
 c.resetTransform();c.clearRect(0,0,840,1500);c.translate(474,810)
 function line(p,color,width){
  c.beginPath();for(const [u,v] of p)c.lineTo(u,v)
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
 }
 line(border,'#f7f5ea');c.save();c.clip()
 for(const [p,,k] of data.land)line(p,['lawn','wood','garden','pitch'].includes(k)?'#c8d9b9':'#e8e4d7')
 for(const [u,v] of data.trees){c.fillStyle='#87ac817c';c.beginPath();c.arc(u,v,4,0,7);c.fill()}
 for(const [p,w] of data.paths)line(p,'#bfb8a7',Math.max(1.6,w))
 for(const [p] of data.buildings)line(p,'#7e9299')
 for(const [,p] of data.walls||[])line(p,'#916650',1.35)
 c.setLineDash([4,3]);line([[-.28,118.01],[-4.87,29.62]],'#826043',2);c.setLineDash([])
 line([hallPoint(-.5,0),hallPoint(21,0)],'#bfb8a7',5)
 c.restore();line(border,'#567465',2)
 const labels=[],pad=7
 c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#f7f5ea';c.fillStyle='#243e50'
 function label(name,u,v,size=18){
  c.font='bold '+size+'px system-ui'
  const w=c.measureText(name).width,left=Math.max(-461,Math.min(u-w/2,355-w))
  const top=v-size/2,bottom=v+size/2
  if(labels.some(([l,r,t,b])=>left<r+pad&&left+w>l-pad&&top<b+pad&&bottom>t-pad))return
  labels.push([left,left+w,top,bottom])
  c.strokeText(name,left,v+size*.34);c.fillText(name,left,v+size*.34)
 }
 if(focus){
  const [name,u,v]=focus
  c.save();c.fillStyle='#923411';c.beginPath()
  c.arc(u,v,16,0,7);c.stroke();c.fill()
  c.restore()
  label(name,u,v-46,23)
 }
 for(const i of [0,2,5,7,10,11,12]){
  const [name,u,v]=places[i];label(name,u,v,22)
 }
 for(const [name,u,v] of [
  ['Hopkins Café',133,-198],['Mudd',55,-129],['Gilman',-38,73],['Museum',201,-4],['Eisenhower',159,55],
  ['Levering',-46,165],['Bloomberg Student Center',234,208],['Shriver',80,349],
  ['Babb Field',147,-321],['Olin',-214,175],['Malone',29,383],['Mason',-21,427],
  ['Bloomberg Physics',-182,-232],['West Garage',-91,-96],['Decker Garden',-110,3],
  ['AMR II',184,-200],['Imagine Center',-59,-545],['Wyman Park',-166,510],['SNF Agora',-175,415],
  ['Breezeway',69,128],['Dunning',94,-58],['Brody',165,125],['Remsen',95,15],
  ['Hodson',-113,237],['Clark',-91,317],['Recreation Center',-6,-273],
  ['Singer',-316,-143],['Greenhouse',-117,45],['Muller',-184,-350]
 ])label(name,u,v)
 c.translate(x,z);c.rotate(-yaw);c.scale(.65,.65)
 line([[0,-24],[14,16],[0,10],[-14,16]],'#005ad1');c.lineWidth=3;c.strokeStyle='white';c.stroke()
}
