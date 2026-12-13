import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Approximate stationary bronze figures flanking Shriver. Build the drape
// in tapered courses with radial folds and separate sleeves, hoods and books.
export function bronzes(root){
 const parts=[]
 for(const side of [-1,1]){
  const place=(g,x,y,z)=>parts.push(g.translate(11*side+x,2.12+y,-1.14+z))
  function drape(rows,count,fold){
   const pos=[],indices=[]
   for(const [j,[height,width,depth,offset]] of rows.entries()){
    for(let i=0;i<count;i++){
     const a=Math.PI*2*i/count,k=1+fold*(Math.sin(13*a+.48*j)+.47*Math.sin(19*a-.23*j))
     pos.push(Math.sin(a)*width*k,height,offset+Math.cos(a)*depth*k)
     if(j){
      const b=j*count+i,c=j*count+(i+1)%count
      indices.push(b-count,c-count,b,b,c-count,c)
     }
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setIndex(indices);g.computeVertexNormals();place(g,0,0,0)
  }
  drape([[.12,.37,.229,-.036],[.31,.365,.22,-.025],[.63,.32,.199,0],[1.05,.26,.185,.012],[1.33,.29,.19,.02],[1.61,.35,.18,.027],[1.71,.256,.138,.021],[1.78,.113,.101,.02]],56,.072)
  const ellipsoid=(x,y,z,u,v,w)=>place(new T.SphereGeometry(1,14,11).scale(u,v,w),x,y,z)
  function limb(a,b,r,t){
   const p=new T.Vector3(...a),q=new T.Vector3(...b),axis=q.clone().sub(p)
   const g=new T.CylinderGeometry(t,r,axis.length(),16)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
   place(g,...p.lerp(q,.5))
  }
  for(const s of [-1,1]){
   ellipsoid(.142*s,.08,.108,.123,.072,.225)
   ellipsoid(.132*s,.194,.052,.103,.19,.126)
   const elbow=[s*.376,1.19,.054],hand=side*s>0?[s*.114,1.24,.312]:[s*.295,.876,.226]
   limb([s*.236,1.61,.014],elbow,.145,.109)
   limb(elbow,hand,.106,.078)
   ellipsoid(...hand,.067,.098,.061)
   limb([s*.23,1.69,.121],[s*.051,1.37,.24],.051,.041)
   ellipsoid(.126*s,1.916,.051,.038,.066,.026)
  }
  place(new T.BoxGeometry(.292,.36,.074).rotateX(-.39).rotateZ(side*.34),side*.166,1.158,.267)
  limb([0,1.64,0],[0,1.91,.037],.111,.086)
  ellipsoid(0,1.953,.057,.15,.192,.164)
  ellipsoid(0,1.889,.117,.117,.134,.12)
  ellipsoid(0,1.941,.227,.029,.046,.035)
  ellipsoid(0,2.023,.019,.153,.139,.167)
  if(side>0)ellipsoid(0,1.818,.16,.113,.112,.079)
 }
 const geom=mergeGeometries(parts.map(g=>{if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');return g}))
 const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color:0x493f35,roughness:.53,metalness:.48,side:T.DoubleSide}))
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
}
