import {passportUI} from './passport.js'
import {socialHud} from './social.js'
import {portrait} from './portrait.js'
import {opaqueDistance} from './mist.js'
import {instanceBatches} from './instances.js'
import {placesFloor} from './entrance-sites.js'
import {setupInfo,visitorCount} from './feedback.js'
import {playerName,connect} from './online.js'
import {orbit} from './orbit.js'
import {decodeDances} from './gestures.js'
import {cheerDuration} from './protocol.js'
import {Jump} from './jump.js'
import {minimap} from './minimap.js'
import {scienceBronze} from './mudd.js'
import {brodyFloor} from './service-courts.js'
import {prepareCourt,courtFloor} from './science-court.js'
import {northFloor} from './north-walk.js'
import {crossings} from './crossings.js'
import {inRing,terrainSurface} from './geo.js'
import {walkTitle} from './maryland-walk.js'
import {prepareCenter} from './bloomberg-site.js'
import {agoraApproach} from './agora.js'
import {passage,tunnelFloor,arcadeHeight} from './tunnel.js'
import {quadHeight,quadPoint} from './breezeway.js'
import {Stride} from './stride.js'
import {entryPaths,entryFloor} from './approaches.js'
import {approach,hallFloor} from './hackerman.js'
import {campusAudioContext,soundscape} from './soundscape.js'
import {Station} from './station.js'
import {lookControls} from './look.js'
import {atmosphere,skies} from './sky.js'
import {Scattering} from './scattering.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {Meter,film} from './camera'
import {RenderBudget} from './budget'
import {daylight} from './lighting'
import {breeze,windOrigin} from './wind'
import {N8AOPass} from 'n8ao'
import {turf} from './turf.js'
import {shriver} from './shriver.js'
import {furniture} from './quad.js'
import * as T from 'three'
import {buildWorld} from './world'
import {gilman} from './gilman'
import {navigation,drawMap,places} from './walk'
const $=s=>document.querySelector(s)
// Unlock audio during the actual gesture even when the campus is loading.
let audioContext
function unlockAudio(){
 if(audioContext||!window.AudioContext)return
 try{audioContext=campusAudioContext()}
 catch(error){console.warn('Audio unavailable at join',error)}
}
$('#enter').addEventListener('click',unlockAudio,{once:true,capture:true})
$('#join').addEventListener('submit',unlockAudio,{once:true,capture:true})
visitorCount()
const pass=passportUI()
const pendingName=playerName(pass)
let online,jays,room,orbitCamera,danceName,studio
const moves=fetch('/assets/player-dances.bin').then(r=>r.arrayBuffer()).then(decodeDances)
const canvas=$('#view'),dialog=$('dialog'),stride=new Stride(),keys=stride.keys
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(76,1,.12,opaqueDistance+12)
const params=new URLSearchParams(location.search)
const selector=$('#lighting')
const compact=matchMedia('(pointer:coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const lighting=daylight(scene,renderer,compact)
const instances=instanceBatches(scene,lighting,renderer.extensions.has('WEBGL_multi_draw'))
const budget=new RenderBudget()
let composer,meter,post,scattering,ao
if(renderer.extensions.has('EXT_color_buffer_float')){
 composer=new EffectComposer(renderer)
 ao=new N8AOPass(scene,camera,innerWidth,innerHeight)
 Object.assign(ao.configuration,{aoRadius:2.4,distanceFalloff:.85,intensity:3,halfRes:true,aoSamples:10,denoiseSamples:5,gammaCorrection:false})
 ao.beautyRenderTarget.samples=Math.min(renderer.capabilities.maxSamples,2)
 scattering=new Scattering(ao,lighting,camera)
 meter=new Meter(scattering,camera,lighting,reduced)
 post=film(meter)
 for(const pass of [ao,scattering,meter,post])composer.addPass(pass)
 $('#effects').hidden=false
 $('#effects').onchange=e=>{
  const on=e.target.checked
  post.uniforms.effects.value=on
  meter.enabled=scattering.enabled=on;meter.cut=true;dirty=true
 }
}
let x=45,z=72,yaw=1.52,pitch=.095,dirty=true
let displayRatio
function resize3D(){
 const ratio=displayRatio*budget.scale
 if(!composer){
  renderer.setPixelRatio(ratio)
  return
 }
 // Avoid multisampled color/depth resolves under persistent GPU pressure.
 // setSize reallocates the target once for both changes.
 const target=ao.beautyRenderTarget
 if(budget.scale<=.72)target.samples=0
 else if(budget.scale>=.9)target.samples=Math.min(renderer.capabilities.maxSamples,2)
 // Integer, even extents keep half-resolution depth aligned on scaled displays.
 composer.setSize(Math.max(2,2*Math.floor(innerWidth*ratio/2)),Math.max(2,2*Math.floor(innerHeight*ratio/2)))
}
function resize(){
 displayRatio=Math.min(Math.max(1.1,devicePixelRatio),1.75,Math.sqrt(3600000/(innerWidth*innerHeight)))
 if(composer)renderer.setPixelRatio(displayRatio)
 renderer.setSize(innerWidth,innerHeight,false)
 resize3D()
 budget.reset()
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true
}
window.addEventListener('resize',resize);resize()
const loaded=Promise.all(['campus','terrain','border','planting','walkways','walls'].map(n=>fetch('/data/'+n+'.json'+(n==='walkways'?'?v=fillets1':'')).then(r=>r.json())))
function nearestPlace(){
 const nearby=walkTitle(x,z)
 if(nearby)return nearby
 let best=Infinity,name
 for(const [n,u,v] of places){
  if(n==='Jay'&&Math.hypot(x-u,z-v)>6)continue
  const d=(x-u)**2+(z-v)**2
  if(d<best){best=d;name=n}
 }
 return name
}
const touch=matchMedia('(pointer:coarse)').matches
const aim=lookControls(canvas,$('#sensitivity'),$('#speed'),()=>!!online&&!dialog.open,
 (dx,dy)=>{
  if(studio?.open){studio.turn(dx,dy);dirty=true;return}
  if(orbitCamera)return
  yaw+=dx;pitch=T.MathUtils.clamp(pitch+dy,-1.46,1.46);dirty=true},labels)
function labels(){
 if(orbitCamera){
  $('#title').textContent=danceName
  $('#hint').textContent=touch?'Tap the dancer again to stop':'B to stop dancing   ·   V to cheer   ·   C confetti   ·   G fireworks'
  return
 }
 $('#title').textContent=nearestPlace()
 $('#hint').textContent=touch?'Left stick to walk  ·  Drag to look':aim.locked()?'Esc to release   ·   Shift to run   ·   Space to jump   ·   M for map':'W A S D to walk   ·   Shift to run   ·   '+(aim.canLock?'Click or drag to look':'Drag to look')+'   ·   Space to jump   ·   M for map'
}
let dirtyShadows=true
function render(){
 drawMini(x,z,yaw)
 if(!orbitCamera&&!studio?.open)camera.rotation.set(pitch,yaw,0,'YXZ')
 camera.updateMatrixWorld();updateBeds(camera);updateGrass(camera)
 jays?.update(camera,performance.now())
 lighting.update(x,floor,z,breeze.value,dirtyShadows)
 instances.update(camera)
 dirtyShadows=false
 if(composer)composer.render();else renderer.render(scene,camera)
 dirty=false
}
const [data,grid,border,planting,walkways,walls]=await loaded
Object.assign(data,planting,walkways,{walls})
for(const path of data.paths)path[1]=walkways.widths[path[3]]??path[1]
data.paths.push(...walkways.extra)
data.trees=data.trees.filter(([x,z])=>!inRing(x,z,data.field))
agoraApproach(data)
prepareCourt(data);approach(data)
entryPaths(data)
prepareCenter(data)
const model=fetch('/assets/formal-bench.bin').then(r=>r.arrayBuffer())
camera.fov=compact?71:69;camera.updateProjectionMatrix()
const bridges=data.bridges=crossings(data.paths,terrainSurface(grid,data).y)
const {free,find}=navigation(data,border)
const drawMini=minimap($('#minimap'),data,border)
scene.fog=new T.FogExp2(0xc2d1db,.0055)
const setSky=atmosphere(scene,lighting)
for(const [index,sky] of skies.entries())selector.add(new Option(sky.title,index))
async function changeLight(){
 try{
  selector.setAttribute('aria-busy','true')
  if(await setSky(+selector.value)){
   dirty=dirtyShadows=true;if(meter)meter.cut=true
   selector.removeAttribute('aria-busy')
  }
 }catch(error){console.error(error);selector.removeAttribute('aria-busy');$('#hint').textContent='Sky unavailable. Try another time of day.'}
}
selector.onchange=()=>{selector.blur();changeLight()}
const initialLight=['morning','daylight','golden','dusk'].indexOf(params.get('light'))
if(initialLight>=0)selector.selectedIndex=initialLight
const skiesReady=changeLight()
const {surface,updateTrees,updateBeds,cover}=buildWorld(scene,data,grid,instances,border)
data.wallCaps.prepare(surface)
furniture(scene,surface,data,await model,instances)
const updateGrass=turf(scene,cover,surface)
await scienceBronze(scene,surface)
const stairs=gilman(scene,surface),terrace=shriver(scene,surface)
let floor=0,inside=false
const jump=new Jump()
function takeoff(){
 stopDance()
 if(!dialog.open&&jump.start(floor))dirty=true
}
$('#jump').onpointerdown=e=>{e.preventDefault();takeoff()}
$('#jump').onclick=e=>{if(!e.detail)takeoff()}
function ground(){
 return walkingHeight(x,z,inside,floor)
}
function walkingHeight(x,z,inside=false,floor=surface(x,z)){
 const tunnel=tunnelFloor(x,z,inside,surface)
 if(Number.isFinite(tunnel))return tunnel
 const plaza=brodyFloor(x,z)
 if(Number.isFinite(plaza))return plaza
 const cap=data.wallCaps.level(x,z)
 if(Number.isFinite(cap))return cap
 const step=Math.max(placesFloor(x,z),data.steps.floor(x,z),quadHeight(x,z),northFloor(x,z),courtFloor(x,z))
 if(Number.isFinite(step))return step
 return Math.max(surface(x,z)+.04,bridges.level(x,z,floor),arcadeHeight(x,z),stairs(x,z),terrace(x,z),hallFloor(x,z),entryFloor(x,z))
}
function move(X,Z){
 if(bridges.blocked(X,Z,floor))return
 const feet=jump.active?jump.height:floor
 const level=passage(x,z,X,Z,inside,(a,b)=>free(a,b,feet))
 if(!level)return
 inside=level===2;x=X;z=Z
}
function refresh(){
 windOrigin.value.set(x,z)
 updateTrees(x,z)
}
function stopDance(){
 if(!orbitCamera)return
 orbitCamera=null
 online.stop()
 $('#dance').setAttribute('aria-pressed','false')
 $('#mode').textContent='Campus walk'
 if(meter)meter.cut=true
 camera.position.set(x,floor+1.67,z)
 dirty=true;labels()
}
function toggleDance(mob){
 if(!online||dialog.open)return
 if(orbitCamera)return stopDance()
 if(jump.active)return
 social.close();stride.clear()
 const host=mob!==undefined&&social.active()
 const centerX=host?(x+host.x)*.5:x,centerZ=host?(z+host.z)*.5:z
 orbitCamera=orbit(yaw,(dx,dz)=>{
  const u=centerX+dx,v=centerZ+dz
  if(host&&Math.hypot(dx,dz)<1.4)return true
  const layer=passage(x,z,u,v,inside,free)
  return layer===2||layer===1&&!bridges.blocked(u,v,floor)&&
   Math.max(surface(u,v),quadHeight(u,v),northFloor(u,v),data.steps.floor(u,v))<floor+.78
 },camera.aspect,reduced.matches,mob!==undefined)
 danceName=online.dance(mob)
 $('#dance').setAttribute('aria-pressed','true')
 $('#mode').textContent=host?'Flash mob · '+host.title:'Dancing · '+nearestPlace()
 if(meter)meter.cut=true
 dirty=true;labels()
}
function cheer(){
 if(!online||dialog.open||!online.cheer())return
 $('#cheer').classList.add('active')
 $('#cheering').hidden=false
 setTimeout(()=>{$('#cheer').classList.remove('active');$('#cheering').hidden=true},cheerDuration)
}
$('#dance').onclick=e=>{e.currentTarget.blur();toggleDance()}
$('#cheer').onclick=e=>{e.currentTarget.blur();cheer()}
function release(){
 aim.release();stride.clear();stick=[0,0]
}
const social=socialHud(release,()=>danceSites)
studio=portrait(canvas,release,(u,v,h)=>{
 const layer=passage(x,z,u,v,inside,free)
 return layer===2||layer===1&&!bridges.blocked(u,v,h)&&surface(u,v)<h+.81
},()=>online.photo(),()=>online.nearby())
function toggleStudio(){
 if(!online||jump.active)return
 social.close();studio.toggle()
 if(meter)meter.cut=true
 dirty=true
}
function joinMob(){
 if(online.inMob)return stopDance()
 const site=social.active()
 if(!site||studio.open)return
 social.close();release()
 // Stagger each arrival in a loose ring around Jay, facing the crowd.
 for(let i=0;i<64;i++){
  const angle=site.angle+(online.playerID+i)*2.399963
  const r=1.75+Math.floor(i/7)*1.26
  const u=site.x+Math.cos(angle)*r,v=site.z+Math.sin(angle)*r
  if(!free(u,v)||online.occupied(u,v,1.18)||Math.abs(surface(u,v)-site.y)>.55)continue
  walk(u,v,site.angle+Math.PI,-.1)
  toggleDance(social.current);return
 }
 walk(...site.view);toggleDance(social.current)
}
$('#attend').onclick=joinMob
$('#pose').onclick=cheer
$('#exitPhoto').onclick=toggleStudio
$('#photo').onclick=e=>{e.currentTarget.blur();toggleStudio()}
document.addEventListener('pointerdown',e=>{
 if(social.typing&&!e.target.closest('#chat,#talk'))social.close()
})
await Promise.all([skiesReady,moves])
function walk(u=x,v=z,heading=yaw,look=.095){
 const p=find(u,v);if(!p)return
 stopDance();social.close()
 if(online)document.activeElement?.blur()
 online?.travel()
 if(meter)meter.cut=true
 jump.reset();budget.reset();inside=false;[x,z]=p;yaw=heading;pitch=look
 floor=surface(x,z);floor=ground();refresh();camera.position.set(x,floor+1.67,z)
 labels();render()
}
setupInfo(()=>{release();social.close()})
function map(){
 if(dialog.open){dialog.close();return}
 aim.release();stride.clear();search.value='';filterPlaces()
 pass.signal("map_opened");dialog.showModal();$('aside').scrollTop=0
}
$('#mini').onclick=map;$('#mapBtn').onclick=map;$('#close').onclick=map
const search=$('#search')
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const pin=place=>{drawMap($('#map'),data,border,x,z,yaw,place)}
function filterPlaces(){
 const term=normalize(search.value)
 let first
 for(const [i,b] of [...$('#places').children].entries()){
  const label=b.textContent
  // Building queries should always open the building first. Dance stop
  // locations vary by room, but "Jay" always lists the entire company.
  const keywords=i>=places.length&&!term.startsWith('jay')?'jay mascot dance '+label.split(' · ').at(-1):label+' '+(aliases[destinations[i][0]]||'')
  b.hidden=!normalize(keywords).includes(term)
  if(!b.hidden)first??=destinations[i]
 }
 $('#empty').hidden=!!first
 pin(term?first:null)
}
const aliases={'Hopkins Café':'Hopkins Cafe Fresh Food Cafe FFC Dining AMR II',Jay:'Blue Jay mascot dance Gilman','Mergenthaler Hall':'Jenkins Merganthaler','Milton S. Eisenhower Library':'MSE','Babb Field':'Stromberg','North Breezeway':'Remsen steps','Mudd Hall':'Seeley G Mudd','Reclining Figure':'de Kooning','Bloomberg Student Center':'BSC'}
search.oninput=filterPlaces
search.onkeydown=e=>{if(e.key==='Enter')$('#places button:not([hidden])')?.click()}
const destinations=[...places]
function destination(place){
 const [name,u,v,a,look]=place
 const b=document.createElement('button');b.textContent=name
 b.onmouseenter=b.onfocus=()=>pin(place)
 b.onclick=()=>{dialog.close();walk(u,v,a,look)};$('#places').append(b)
}
for(const p of destinations)destination(p)
const primaryJay=places.findIndex(([name])=>name==='Jay')
let danceSites
function showDances(sites){
 const list=$('#places')
 const changed=sites!==danceSites
 if(changed){
  danceSites=sites
  while(destinations.length>places.length){destinations.pop();list.lastChild.remove()}
  for(const s of sites.slice(1)){
   const p=['Jay · '+s.title,...s.view]
   destinations.push(p);destination(p)
  }
  dirty=true
 }
 // Preserve focus and the location of each pin when the song advances.
 for(const [i,s] of sites.entries()){
  const button=list.children[i?places.length+i-1:primaryJay]
  button.textContent='Jay · '+s.title+' · '+s.clip.name
 }
 if(dialog.open&&(changed||search.value))filterPlaces()
}
function arrangeDances(message){
 room={...message,received:performance.now()}
 jays?.arrange(room.seed,room.elapsed)
}
$('#map').onclick=e=>{
 const r=e.target.getBoundingClientRect(),u=(e.clientX-r.x)*840/r.width-474,v=(e.clientY-r.y)*1500/r.height-810
 if(find(u,v)){dialog.close();walk(u,v)}
}
let stick=[0,0]
const pad=$('#pad')
function moveStick(e){
 const r=pad.getBoundingClientRect(),a=e.clientX-r.x-54,b=e.clientY-r.y-54,d=Math.max(39,Math.hypot(a,b))
 stick=[a/d,b/d];$('#pad i').style.transform='translate('+stick[0]*39+'px,'+stick[1]*39+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);moveStick(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))moveStick(e)}
pad.onlostpointercapture=()=>{stick=[0,0];$('#pad i').style.transform=''}
window.onkeydown=e=>{
 if($('#feedback').open||pass.open)return
 if(!online){
  if(e.key==='Enter'&&e.target===document.body&&!$('#welcome').hidden)$('#join').requestSubmit()
  return
 }
 if(social.typing){
  if(e.code==='Escape'){e.preventDefault();social.close()}
  return
 }
 if(studio.open){
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Escape'||e.code==='KeyP')toggleStudio()
  else if(e.code==='KeyV')cheer()
  else if(e.code==='Enter'&&!studio.reviewing){e.preventDefault();studio.shoot()}
  return
 }
 if(!dialog.open&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  if(e.code==='KeyR'||e.code==='KeyE'){e.preventDefault();pass.read(e.code==='KeyE');return}
  if(e.code==='KeyY'){e.preventDefault();social.toggle('globalChat');return}
  if(e.code==='KeyT'||e.code==='Enter'&&e.target===document.body){e.preventDefault();social.toggle();return}
  if(e.code==='KeyP'){toggleStudio();return}
  if(e.code==='KeyJ'){joinMob();return}
 }
 if(e.code==='Escape'&&!dialog.open){aim.release();document.body.classList.remove('immersive');return}
 if(!dialog.open&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyH'){document.body.classList.toggle('immersive');return}
 if(!dialog.open&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&e.code==='KeyF'&&post){
  $('#effects').click();return
 }
 if(!dialog.open&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyL'){
  selector.selectedIndex=(selector.selectedIndex+1)%skies.length;changeLight();return
 }
 if(e.target===selector&&e.code.startsWith('Arrow'))return
 if(dialog.open&&e.target===search)return
 if(!e.repeat&&e.code==='KeyM')return map()
 if(dialog.open||e.metaKey||e.ctrlKey)return
 if(!e.repeat&&!e.altKey&&e.code==='KeyB'){toggleDance();return}
 if(!e.repeat&&!e.altKey&&e.code==='KeyV'){cheer();return}
 if(e.code==='KeyG'&&!e.repeat&&!e.altKey){online.fire();return}
 if(e.code==='KeyC'&&!e.repeat&&!e.altKey){online.launch();return}
 if(e.code==='Space'&&!e.altKey){
  if(!aim.locked()&&e.target.closest?.('button,select,input,summary')&&e.target.matches(':focus-visible'))return
  e.preventDefault()
  if(!e.repeat)takeoff()
  return
 }
 if(e.code.startsWith('Arrow'))e.preventDefault()
 stride.down(e)
}
window.onkeyup=e=>stride.up(e)
window.onblur=()=>stride.clear()
document.addEventListener('visibilitychange',()=>{if(document.hidden)stride.clear()})
let prev=0,phase=0,activeUntil=0,lastRender=0
function step(time){
 requestAnimationFrame(step)
 const dt=Math.min(.066,(time-prev)/1000);prev=time
 if(!online||document.hidden){budget.reset();return}
 if(dialog.open||pass.open||$('#feedback').open){jays?.sync(time);listen(time,data.dancers,camera);budget.reset();return}
 const k=key=>Number(keys.has(key))
 const spin=k('ArrowLeft')-k('ArrowRight')
 const f=k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown')-stick[1],r=k('KeyD')-k('KeyA')+stick[0]
 if(online.inMob&&!social.active(time))stopDance()
 if(orbitCamera&&(f||r||spin))stopDance()
 yaw+=spin*dt*1.8
 const speed=(stride.running?6.3:touch?3.75:2.65)*dt/Math.max(1,Math.hypot(f,r))
 const dx=(r*Math.cos(yaw)-f*Math.sin(yaw))*speed,dz=(-r*Math.sin(yaw)-f*Math.cos(yaw))*speed
 if(f||r){
  move(x+dx,z);move(x,z+dz)
  phase+=Math.hypot(dx,dz)*4.4;refresh();dirty=true
  const title=$('#title'),place=nearestPlace()
  if(title.textContent!==place)title.textContent=place
 }
 listen(time,data.dancers,camera)
 const target=ground()
 const airborne=jump.active
 const feet=jump.tick(dt,target)
 if(airborne){
  dirty=true
  if(!jump.active)floor=target
 }
 if(Math.abs(target-floor)>.001){floor+=Math.min(1,dt*13)*(target-floor);dirty=true}
 const y=airborne?feet:floor
 if(studio.open){
  studio.frame(camera,{x,z,y,yaw})
  dirty=true
 }else if(orbitCamera){
  const host=online.inMob&&social.active(time)
  orbitCamera(camera,host?(x+host.x)*.5:x,floor,host?(z+host.z)*.5:z,dt)
  camera.updateMatrixWorld()
  dirty=true
 }else{
  // Project chat and cull visitors with this frame's walking camera.
  camera.position.set(x,y+1.67+(reduced.matches||airborne?0:Math.sin(phase)*.022),z)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.updateMatrixWorld()
 }
 pass.sample(x,z,time)
 const visitors=online.update(x,z,y,yaw,jump.active,time,dt,studio.open)
 if(online.inMob&&danceName!==online.danceName){danceName=online.danceName;labels()}
 if(dirty||spin||aim.dragging)activeUntil=time+2000
 if(!reduced.matches)breeze.value+=dt
 // Idle foliage needs at most 30 frames per second. Resume full-rate input immediately.
 if(time>activeUntil && time-lastRender<32)return
 if(dirty||spin||visitors||!reduced.matches){
  if(time<=activeUntil && budget.sample(dt))resize3D()
  lastRender=time
  render()
  if(studio.open)studio.afterRender(time)
 }
}
T.DefaultLoadingManager.onLoad=()=>{dirty=true;dirtyShadows=true}
document.body.classList.add('walk')
selector.hidden=false
$('#mode').textContent='Campus walk'
{
 const spot=params.get('walk')
 const point=places.find(([name])=>name.toLowerCase().replaceAll(' ','-')===spot)
 if(spot==='homewood-privy')walk(195.7,-84.63,2.82,.025)
 else if(spot==='croft-court')walk(137.4,251.11,1.513,.036)
 else if(spot==='hackerman-approach')walk(4.6,332,-.046,.045)
 else if(spot==='malone-wall')walk(11.65,351.55,-1.05,.053)
 else if(spot==='malone-hall')walk(11.65,351.55,-1.025,-.31)
 else if(spot==='malone-south')walk(12.15,396.8,3.56,-.305)
 else if(spot==='jenkins')walk(26.4,-34,3.19,.14)
 else if(spot==='bench')walk(16.44,55.08,2.09,-.399)
 else if(spot==='wyman-steps')walk(70.58,160.29,.049,.071)
 else if(spot==='latrobe-ramp')walk(8.1,182.6,-1.52,.018)
 else if(spot==='ames-court')walk(...quadPoint(-34.1,29.8),.049,.05)
 else if(spot==='levering-plaza')walk(-1.12,179.88,-.33,-.065)
 else if(spot==='gilman-walk')walk(15.99,52.5,3.05,-.12)
 else if(spot==='gilman-steps')walk(13.9,73.1,1.52,.34)
 else walk(...(point||places[0]).slice(1))
}
// Start loading the scene while the visitor picks a name. No socket or
// gameplay input until the form has been submitted.
document.body.dataset.loaded='true'
function preview(){
 if(online)return
 if(dirty)render()
 requestAnimationFrame(preview)
}
requestAnimationFrame(preview)
import('./jay.js').then(m=>m.dancers(scene,surface,free,data,showDances)).then(group=>{
 jays=group
 jays.arrange(room?.seed,room?room.elapsed+performance.now()-room.received:0)
}).catch(e=>console.error('Jay unavailable',e))
pass.attach(scene,walkingHeight,camera,()=>{release();social.close()},()=>{dirty=true},walk)
const name=await pendingName
const station=new Station()
const listen=soundscape($('#sound'),$('#wave'),data.trees,()=>({x,z,yaw,light:+selector.value}),
 audioContext,station)
online=connect(scene,name,others=>{
 // Separate visitors arriving at the same landmark. Keep the original
 // heading and never spawn through a wall, tree or outside the parcel.
 if(jump.active||orbitCamera||inside||studio.open)return
 const occupied=(u,v)=>others.some(p=>Math.hypot(p.x-u,p.z-v)<1.05)
 if(!occupied(x,z))return
 for(let i=0;i<24;i++){
  const a=yaw+Math.floor((i+1)/2)*.33*(i%2?1:-1)
  const u=x+Math.sin(a)*4.1,v=z+Math.cos(a)*4.1
  if(occupied(u,v)||Math.abs(surface(u,v)-floor)>.55)continue
  if(Array.from({length:12},(_,j)=>(j+1)/12).every(t=>free(x+(u-x)*t,z+(v-z)*t))){
   walk(u,v,yaw,pitch);break
  }
 }
},arrangeDances,camera,reduced,station,listen.fire,social,pass)
requestAnimationFrame(step)
document.body.dataset.ready='true'
