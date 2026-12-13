import * as T from 'three'
import {jitter} from './geometry.js'

// Preserve the generator's exact branch centres and tip positions. Store its
// growth order so the trunk can be refined independently of the twigs.
export function grow(tree){
 const limbs=[]
 const generate=tree.generateBranch
 tree.generateBranch=function(b){
  limbs.push({start:this.branches.verts.length/3,...b})
  generate.call(this,b)
 }
 tree.generate()
 tree.generateBranch=generate
 return limbs
}
const V=T.Vector3,tau=2*Math.PI
export function wood(source,limbs,variant,lod=0){
 const {position:p,normal:n}=source.attributes
 const pos=[],index=[],uv=[],color=[],seams=[]
 const R=limbs[0].radius,seed=variant*13.7
 const roots=Array.from({length:7},(_,i)=>({
  a:tau*(i+.61*jitter(i,seed+9))/7,
  spread:.09+.12*jitter(i,seed+8),
  size:.54+1.19*jitter(i,seed+5)
 }))
 const branchSockets=limbs.filter(b=>b.level===1&&b.segmentCount!==limbs[0].segmentCount)
 for(const [id,b] of limbs.entries()){
  const main=id===0,primary=b.level===1
  // Same centre lines and silhouettes at a distance. Drop subpixel twigs
  // before reducing the facets on the main limbs.
  if(lod>=2&&b.level>=5-lod)continue
  const stride=b.segmentCount+1
  const sides=lod===3?(main?5:3):lod?(main?(lod===1?10:6):primary?5:3):main?36:primary?10:b.segmentCount
  const centers=[],radii=[],dirs=[]
  for(let j=0;j<=b.sectionCount;j++){
   const i=b.start+stride*j,center=new V()
   for(let k=0;k<b.segmentCount;k++)center.add(new V().fromBufferAttribute(p,i+k))
   center.divideScalar(b.segmentCount)
   centers.push(center)
   radii.push(center.distanceTo(new V().fromBufferAttribute(p,i)))
   dirs.push(new V().fromBufferAttribute(n,i))
  }
  const path=new T.CatmullRomCurve3(centers)
  const count=lod===3?(main?7:3):lod?(main?10:primary?5:Math.min(b.sectionCount,2)):main?19:primary?8:b.sectionCount
  const rows=Array.from({length:count+1},(_,i)=>i/count)
  if(main&&!lod)rows.splice(1,0,.011,.021,.034)
  if(primary&&!lod)rows.splice(1,0,.06,.095)
  let prev,arc=0
  const start=pos.length/3
  for(const [row,t] of rows.entries()){
   const j=t*b.sectionCount,k=Math.min(Math.floor(j),b.sectionCount-1),mix=j-k
   const center=path.getPoint(t),axis=path.getTangent(t)
   if(prev)arc+=prev.distanceTo(center)
   prev=center
   const e1=dirs[k].clone().lerp(dirs[k+1],mix)
   const e2=new V().crossVectors(e1,axis).normalize()
   e1.crossVectors(axis,e2)
   const radius=radii[k]*(1-mix)+radii[k+1]*mix
   const y=center.y/R
   const close=main?branchSockets.filter(l=>Math.abs(l.origin.y-center.y)<R*1.6):[]
   const base=start+row*(sides+1)
   seams.push([base,base+sides])
   for(let u=0;u<=sides;u++){
    const angle=tau*u/sides
    const dir=e1.clone().multiplyScalar(Math.cos(angle)).addScaledVector(e2,Math.sin(angle))
    let swell=0,shade=1
    if(main){
     const a=Math.atan2(dir.z,dir.x)
     // Asymmetric buttress roots run under the lawn and taper into fluting.
     for(const root of roots){
      const da=a-root.a+.106*Math.sin(1.65*y+root.a)
      const lobe=Math.exp((Math.cos(da)-1)/(root.spread**2))
      swell+=lobe*root.size*(1.45*Math.exp(-y*3.85)+.29*Math.exp(-y*.92))
     }
     swell+=.061*Math.sin(3*a+.81*y+seed)+.032*Math.sin(7*a-.5*y)+.013*Math.sin(14*a+1.3*y)
     for(const arm of close){
      const heading=new V(0,1,0).applyEuler(arm.orientation)
      const gap=(arm.origin.y-center.y)/R
      swell+=.31*Math.exp(-gap*gap*1.45)*Math.pow(Math.max(0,heading.dot(dir)),3)
     }
     shade=(.55+.45*(1-Math.exp(-y*1.41)))*(.94+.065*Math.sin(4*a+y))
    }else if(primary){
     const d=arc/Math.max(.1,b.radius)
     swell=.18*Math.exp(-((d-1.45)**2)*3.2)+.043*Math.sin(3*angle+d)
     shade=.71+.29*Math.min(d*.61,1)
    }
    const point=center.clone().addScaledVector(dir,radius*(1+swell))
    const h=point.y/R
    // A gentle bend below the first fork, shared across all attached limbs.
    const low=1-T.MathUtils.smoothstep(h,1.3,5.6)
    point.x+=R*.24*Math.sin(1.28*h)*low
    point.z+=R*.14*Math.sin(1.64*h)*low
    pos.push(...point)
    const phase=main?.045*Math.sin(3*angle+arc*.12):jitter(id,45)
    const rate=main?2:1
    uv.push(rate*u/sides+.017*Math.sin(arc*.57+angle*4),phase+arc*rate/(tau*b.radius*(variant===1?1:2)))
    color.push(shade,shade,shade)
    if(row&&u){
     const a=base+u-sides-2
     index.push(a,a+sides+1,a+1,a+1,a+sides+1,a+sides+2)
    }
   }
  }
 }
 const mesh=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',color,3]])
  mesh.setAttribute(name,new T.Float32BufferAttribute(data,size))
 mesh.setIndex(index);mesh.computeVertexNormals()
 const norm=mesh.attributes.normal
 for(const [i,j] of seams){
  const avg=new V().fromBufferAttribute(norm,i).add(new V().fromBufferAttribute(norm,j)).normalize()
  norm.setXYZ(i,...avg);norm.setXYZ(j,...avg)
 }
 mesh.computeBoundingSphere()
 return mesh
}
