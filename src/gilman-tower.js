import * as T from 'three'

// Local +X points north along the east elevation. The two railings, clock
// case and octagon are proportioned from Gilman-quad and Gilman-vane.
const white='#f5f4ed',stone='#e0e0da',shadow='#b5b8b6',lead='#5b676a'
const copper='#91c8c0',rib='#71a59c',iron='#1c303c',gold='#c4a158'
const pi=Math.PI
const cube=(w,h,d)=>new T.BoxGeometry(w,h,d)
const turned=(section,n=8)=>new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),n)
const rod=(a,b,r,n=6)=>{
 const dir=b.clone().sub(a)
 const m=a.clone().lerp(b,.5)
 return new T.CylinderGeometry(r,r,dir.length(),n).applyQuaternion(
  new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())).translate(m.x,m.y,m.z)
}
const arc=(r,t,angle=pi)=>new T.TorusGeometry(r,t,6,24,angle)
const line=(points,r,n=16)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,5)
const centralZ=-7
const clockY=26.45
export function gilmanTower(root,add,ink){
 const place=(g,x,y,z,c=white)=>add(g,x,y,centralZ+z,c)
 function face(angle){
  const put=(g,x,y,z,c=white)=>place(g.translate(x,y,z).rotateY(angle),0,0,0,c)
  return {put,box:(x,y,z,w,h,d,c)=>put(cube(w,h,d),x,y,z,c)}
 }
 const front=face(0)
 highWindow(front)
 // Square lower entablature, clock stage, and plinth below the eight arches.
 for(const [y,size,h,c] of [
  [20.98,9.22,.24,stone],[21.16,9.56,.14],[21.31,9.96,.2],[21.435,10.02,.054,lead],
  [21.51,9.12,.14,stone],[22.2,6.57,1.45],[22.68,6.75,.15,stone],
  [22.82,6.59,.14],[25.19,6.22,4.66,stone],[27.64,6.49,.27],
  [27.93,6.57,.34,stone],[28.16,6.73,.14],[28.4,6.95,.17],
  [28.53,7.17,.11],[28.613,7.18,.057,lead],[28.71,6.35,.14],
  [29.56,4.24,1.81,stone],[30.39,4.4,.13],[30.51,4.57,.12],[30.6,4.6,.062,lead]
 ])place(cube(size,h,size),0,y,0,c)
 const dial=ink(root,1.77,1.77,0,clockY,centralZ+3.234,c=>{
  c.fillStyle='#faf8ef';c.fillRect(-1024,-1024,2048,2048)
  c.strokeStyle='#33363b';c.fillStyle='#1c2430';c.lineWidth=14
  for(const r of [994,911,598,572]){c.beginPath();c.arc(0,0,r,0,2*pi);c.stroke()}
  c.font='bold 301px Georgia,serif'
  const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  for(let i=0;i<60;i++){
   c.fillRect(-9,-991,18,i%5?48:83)
   if(i%5===0)c.fillText(numerals[i/5],0,-742,342)
   c.rotate(pi/30)
  }
 },true)
 for(let i=0;i<4;i++){
  const a=i*pi/2,side=face(a)
  if(i){
   const copy=dial.clone()
   copy.rotation.y=a;copy.position.set(3.234*Math.sin(a),clockY,centralZ+3.234*Math.cos(a))
   root.add(copy)
  }
  clockFace(side,i===0)
  terrace(side,4.15,21.58,1.05,15)
  terrace(side,2.88,28.78,.95,8)
  for(const [h,z,n,w] of [[20.79,4.57,30,.105],[21.015,4.73,20,.16],[28.29,3.367,19,.133]]){
   for(let j=0;j<n;j++)side.box((j-(n-1)/2)*(2*z-.32)/(n-1),h,z,w,.173,.285)
  }
 }
 belfry(place,face)
 weathervane(place,face)
}

function highWindow({box,put}){
 const z=4.23,y=19.23,r=.706
 box(0,18.01,z,1.43,2.48,.085,iron)
 put(new T.CircleGeometry(r,36,0,pi),0,y,z+.046,iron)
 for(const s of [-1,1]){
  box(s*.768,18.0,z+.018,.126,2.51,.16)
  box(s*.92,y,z+.06,.296,.184,.18,stone)
 }
 for(const [radius,w,c] of [[.762,.063,white],[.84,.026,shadow]])put(arc(radius,w),0,y,z+.05,c)
 put(new T.CylinderGeometry(.182,.116,.386,4).rotateY(pi/4),0,20.11,z+.07,stone)
 for(let i=-1;i<=1;i++)box(i*.35,18,z+.08,.044,2.49,.04)
 for(let i=0;i<6;i++)box(0,y-.49*i,z+.08,1.43,.049,.045)
 for(const s of [-1,1])for(const x of [-.35,0,.35]){
  put(line([[x,0,0],[x+s*.057,.285,0],[x+s*.23,.477,0],[x+s*.35,.597,0]],.022,7),0,y,z+.089)
 }
 box(0,16.728,z+.06,1.96,.147,.26)
}

function clockFace({box,put},front){
 // Paired pilasters, raised white dial surround, keystone and laurel swags.
 for(const s of [-1,1])for(const d of [1.98,2.815]){
  const x=d*s
  box(x,25.22,3.167,.537,4.79,.164)
  for(const [y,w,h,t,c] of [[22.97,.695,.19,.31,stone],[23.137,.61,.127,.26],
   [27.66,.619,.155,.26],[27.817,.748,.175,.32,white]])box(x,y,3.17,w,h,t,c)
 }
 box(0,27.592,3.141,3.49,.078,.11)
 const disk=(r,d)=>new T.CylinderGeometry(r,r,d,56).rotateX(pi/2)
 put(disk(1.195,.116),0,clockY,3.153,white)
 for(const [r,w,c] of [[1.15,.053,stone],[1.063,.041,white],[.949,.047,shadow],[.892,.029,white]]){
  put(new T.TorusGeometry(r,w,7,56),0,clockY,3.219,c)
 }
 box(0,27.577,3.267,.165,.335,.17)
 box(0,27.757,3.277,.226,.066,.21,stone)
 for(const [a,l,w] of [[.3,.59,.079],[3.65,.835,.053]]){
  put(cube(w,l+.159,.045).rotateZ(-a),Math.sin(a)*(l-.159)/2,clockY+Math.cos(a)*(l-.159)/2,3.282,iron)
 }
 put(disk(.085,.069),0,clockY,3.319,lead)
 box(0,23.556,3.134,2.46,.797,.11)
 box(0,23.556,3.202,2.255,.612,.044,stone)
 box(0,23.556,3.23,2.129,.522,.024)
 for(const s of [-1,1]){
  put(line([[0,24.76,0],[s*.595,24.46,0],[s*1.042,24.47,0],[s*1.441,24.801,0]],.052),0,0,3.169)
  put(line([[0,24.865,0],[s*.86,25.113,0],[s*1.295,25.714,0],[s*1.405,26.506,0]],.074),0,0,3.17)
  for(let j=0;j<(front?18:9);j++){
   const t=(j+.5)*1.604/(front?18:9)
   put(new T.SphereGeometry(.106,6,4).scale(.69,1.43,.62).rotateZ(s*(t-1.46+(j%2?-.57:.57))),
    s*1.413*Math.sin(t),clockY-1.587*Math.cos(t),3.205,j%2?white:stone)
  }
  put(new T.CylinderGeometry(.043,.072,.398,6),s*1.425,24.589,3.162)
 }
}

// Each face owns its left corner urn. The next face shares it.
function terrace({box,put},d,y,h,count){
 const col=turned([[0,0],[.073,0],[.05,.079],[.038,.19],[.083,.42],[.068,.51],[.045,.56],[.062,.625],[0,.625]],6).scale(1,h,1)
 for(const s of [-1,1])for(let j=0;j<count;j++){
  const x=.37+(j+.5)*(d-.72)/count
  put(col.clone(),x*s,y,d)
 }
 box(0,y+.67*h,d,d*2,.115,.206)
 box(0,y+.758*h,d,d*2,.064,.252,stone)
 for(const x of [-d,0]){
  box(x,y+.375*h,d,.555,.75*h,.55)
  box(x,y+.366*h,d+.277,.401,.556*h,.027,shadow)
  box(x,y+.366*h,d+.298,.345,.493*h,.033)
  box(x,y+.766*h,d,.682,.102,.665,stone)
  box(x,y+.842*h,d,.615,.086,.608)
 }
 put(turned([[.175,0],[.175,.088],[.087,.142],[.086,.209],[.186,.253],[.223,.547],[.257,.596],
  [.239,.654],[.161,.735],[.066,.755],[.066,.824],[0,.894]],12),-d,y+.875*h,d)
}

// A cut-corner square gives four broad cardinal faces with four narrower
// diagonal ones. All mouldings, openings and copper courses share its plan.
const octagon=radius=>{
 const b=radius*.511
 return [[-b,radius],[b,radius],[radius,b],[radius,-b],[b,-radius],[-b,-radius],[-radius,-b],[-radius,b]]
}
function course(place,radius,y,h,c){
 const profile=new T.Shape(octagon(radius).map(([x,z])=>new T.Vector2(x,-z)))
 place(new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false}).rotateX(-pi/2),0,y,0,c)
}
function belfry(place,face){
 for(const [r,y,h,c] of [
  [1.98,30.62,.3,stone],[2.025,30.92,.089],[1.91,31.009,.16],[2,31.169,.098,stone],
  [1.947,33.987,.152],[2.019,34.139,.099,stone],[2.047,34.238,.224],[2.156,34.462,.116],
  [2.202,34.578,.103,stone],[2.211,34.681,.054,rib],[1.889,34.735,.093,copper]
 ])course(place,r,y,h,c)
 // Bronze bell and timber yoke visible through the open arches.
 place(turned([[0,31.86],[.795,31.86],[.809,31.924],[.694,31.987],[.566,32.209],[.437,32.634],
  [.403,32.89],[.274,33.016],[.108,33.06],[.108,33.396],[0,33.396]],24),0,0,0,'#514839')
 place(cube(3.526,.195,.217),0,33.326,0,'#393530')
 for(let i=0;i<8;i++){
  const {put,box}=face(i*pi/4),diagonal=i%2
  const d=diagonal?1.884*1.511/Math.SQRT2:1.884
  const w=diagonal?1.884*.489*Math.SQRT2:1.884*1.022
  const r=diagonal?.316:.435,y=33.09
  const arch=new T.Shape()
  arch.moveTo(-w/2,31.233);arch.lineTo(-w/2,34.051);arch.lineTo(w/2,34.051)
  arch.lineTo(w/2,31.233);arch.lineTo(r,31.233);arch.lineTo(r,y)
  arch.absarc(0,y,r,0,pi,false);arch.lineTo(-r,31.233);arch.closePath()
  put(new T.ExtrudeGeometry(arch,{depth:.347,bevelEnabled:false,curveSegments:10}),0,0,d-.347,stone)
  for(const s of [-1,1]){
   box(s*(r+.043),32.166,d+.013,.082,1.85,.099)
   box(s*(r+.065),y,d+.04,.141,.09,.167)
   if(!diagonal){
    box(s*.79,32.676,d+.043,.255,2.876,.127)
    box(s*.79,33.861,d+.08,.3,.207,.163)
    box(s*.79,31.334,d+.075,.311,.177,.189)
   }
  }
  put(arc(r+.042,.046),0,y,d+.029)
  put(arc(r+.119,.025),0,y,d+.012)
  box(0,31.758,d-.107,2*r,.097,.193)
  const n=diagonal?3:4
  for(let j=0;j<n;j++)put(turned([[.063,0],[.039,.095],[.076,.32],[.04,.411],[.059,.46]],6),
    r*((2*j+1)/n-1),31.26,d-.1)
 }
 // A shallow segmented dome, broad at the spring and tightening towards
 // the lantern. Standing seams follow the same profile as the roof.
 const profile=[[1.742,34.799],[1.71,35.053],[1.634,35.336],[1.49,35.61],
  [1.28,35.854],[1.007,36.05],[.702,36.199],[.43,36.326],[.36,36.39]]
 const rings=profile.map(([r,y])=>octagon(r).map(([x,z])=>new T.Vector3(x,y,z)))
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  const p=[],idx=[]
  for(const [k,ring] of rings.entries()){
   p.push(ring[i],ring[j])
   if(k){
    const a=k*2
    idx.push(a-2,a-1,a,a,a-1,a+1)
    place(rod(rings[k-1][i],ring[i],.014),0,0,0,rib)
    if(k%2)place(rod(ring[i],ring[j],.006,5),0,0,0,rib)
   }
  }
  const panel=new T.BufferGeometry().setFromPoints(p).setIndex(idx)
  panel.computeVertexNormals()
  place(panel,0,0,0,i%2?'#8bbcb4':copper)
 }
 course(place,.432,36.351,.096)
 course(place,.4,36.447,.068,rib)
 for(const [x,z] of octagon(.337))place(new T.CylinderGeometry(.041,.054,.665,8),x,36.821,z)
 place(new T.CylinderGeometry(.184,.199,.701,12),0,36.83,0,lead)
 course(place,.435,37.146,.082,stone)
 course(place,.527,37.228,.138,rib)
 place(new T.ConeGeometry(.593,.559,8).rotateY(pi/8),0,37.64,0,'#b0d6b6')
 for(const [x,z] of octagon(.488)){
  place(rod(new T.Vector3(x,37.362,z),new T.Vector3(0,37.921,0),.014),0,0,0,rib)
 }
}

function weathervane(place,face){
 const y=38.68
 place(new T.CylinderGeometry(.017,.036,2.56,10),0,39.127,0,iron)
 place(new T.SphereGeometry(.163,20,12),0,38.048,0,gold)
 place(new T.TorusGeometry(.157,.013,5,20).rotateX(pi/2),0,38.048,0,lead)
 const letters={
  N:[[[-1,-1],[-1,1],[1,-1],[1,1]]],
  S:[[[1,.75],[.47,1],[-.56,1],[-1,.65],[-.91,.23],[.76,-.19],[1,-.55],[.65,-1],[-.6,-1],[-1,-.81]]],
  E:[[[1,1],[-1,1],[-1,-1],[1,-1]],[[-1,0],[.64,0]]],
  W:[[[-1,1],[-.57,-1],[0,.34],[.57,-1],[1,1]]]
 }
 for(let k=0;k<4;k++){
  // True north is rotated slightly from the portico axis.
  const {put}=face(k*pi/2-.049)
  put(new T.CylinderGeometry(.014,.014,.564,7).rotateZ(-pi/2),.282,y,0,iron)
  put(new T.SphereGeometry(.034,8,6),.438,y,0,iron)
  for(const side of [-1,1]){
   put(new T.TorusGeometry(.113,.011,5,16),.117,y+side*.117,0,iron)
   put(rod(new T.Vector3(.298,y,0),new T.Vector3(0,y+side*.331,0),.009),0,0,0,iron)
  }
  const letter='NWSE'[k]
  for(const path of letters[letter]){
   const point=([x,h])=>new T.Vector3(.654+(k>=2?-x:x)*.082,y+h*.11,0)
   for(let i=1;i<path.length;i++)put(rod(point(path[i-1]),point(path[i]),.015),0,0,0,iron)
  }
 }
 // The two split tails are a solid metal silhouette, visible from both sides.
 const vane=face(-.36)
 const flag=new T.Shape()
 flag.moveTo(-.08,.124)
 flag.bezierCurveTo(.113,.152,.243,.051,.425,.044)
 flag.lineTo(.748,-.029);flag.lineTo(.78,-.078);flag.lineTo(.397,-.077)
 flag.lineTo(.307,-.111);flag.lineTo(.617,-.318);flag.lineTo(.757,-.475)
 flag.lineTo(.361,-.286);flag.lineTo(.085,-.196);flag.lineTo(-.08,-.139);flag.closePath()
 vane.put(new T.ExtrudeGeometry(flag,{depth:.042,bevelEnabled:false}),0,39.69,-.021,iron)
 vane.put(cube(.63,.039,.046).rotateZ(-.306),-.251,39.78,0,iron)
 for(const h of [-1,1])vane.put(cube(.134,.034,.041).rotateZ(h*.62-.306),-.444,39.838+h*.038,0,iron)
 for(const h of [39.094,39.535,39.864])place(new T.SphereGeometry(.059,10,6).scale(1.39,.87,1.39),0,h,0,iron)
 place(new T.ConeGeometry(.024,.38,8),0,40.571,0,'#b6afa1')
}
