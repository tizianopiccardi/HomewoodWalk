import * as T from 'three'

// Local +z points down the stair. Split courses at staggered joints, extend
// each nosing, and use the same dimensions for the walking surface.
export function flight(detail,{top,start,width,steps,rise,run,splay=0,pickets=false}){
 const iron='#292f32'
 const put=(g,x,y,z,c)=>detail(g.translate(x,y,z),c)
 const piece=(x,y,z,w,h,d,c)=>put(new T.BoxGeometry(w,h,d),x,y,z,c)
 const marble=['#eeeae5','#e0dedb','#e7e4e2','#e6e2db','#dcdad8','#e9e7e3']
 for(let i=0;i<steps;i++){
  const span=width+splay*i,y=top-i*rise,z=start+run*(i+.5)
  const foot=top-steps*rise-1.25
  piece(0,(y-.034+foot)/2,z,span,y-.034-foot,run,'#a09c97')
  const pitch=span/Math.round(span/1.95)
  for(let l=-span/2,k=0;l<span/2-.001;k++){
   const r=Math.min(span/2,l+pitch*(i%2&&k===0?.5:1))
   const tint=marble[(k*5+i*3+Math.floor(k*i/3))%marble.length]
   piece((l+r)*.5,y-.026,z+.015,r-l-.009,.052,run+.025,tint)
   piece((l+r)*.5,y-.052-rise*.5,z,r-l-.009,rise,run-.006,'#ccc9c5')
   l=r
  }
 }
 const end=start+steps*run
 for(const s of [-1,1]){
  const x=(width*.5-.19)*s,gap=pickets?steps*2:Math.ceil(steps/3)
  const y=top+.95
  const slope=(steps-1)*rise
  const beam=(h,r,c)=>put(new T.BoxGeometry(r,r,Math.hypot(slope,end-start)+.15).rotateX(Math.atan2(slope,end-start)),x,y+h-slope*.5,(start+end)*.5,c)
  beam(0,.052,iron);beam(-.034,.027,'#47453e')
  if(pickets)beam(-.73,.03,iron)
  for(let i=0;i<=gap;i++){
   const t=i/gap,z=start+t*(end-start),height=1.066+(i===gap?.14:0)
   const r=i===0||i===gap||!pickets?.023:.013
   put(new T.CylinderGeometry(r,r,height,8),x,y-t*slope-height/2,z,iron)
   if(i===0||i===gap)put(new T.SphereGeometry(.05,12,8),x,y-t*slope+.03,z,iron)
  }
 }
 return (x,z)=>Math.abs(x)<(width+splay*(steps-1))*.5&&z>=start&&z<=end
  ?top-Math.min(steps-1,Math.floor((z-start)/run))*rise:-Infinity
}

// Scrollwork and raised garlands on the two tympana, kept in the same stone batch.
export function cartouche(detail,y,z,scale,crest=false){
 const put=(g,c='#eee9de')=>detail(g.scale(scale,scale,scale).translate(0,y,z),c)
 const line=(pts,r,c)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,.095))),36,r,6),c)
 for(const side of [-1,1]){
  const points=[[.21,-.65],[.68,-.55],[1.06,-.44],[1.55,-.07],[1.81,-.14],[1.74,-.34],[1.61,-.25]]
  line(points.map(([x,y])=>[x*side,y]),.057)
  line([[.52,.43],[.89,.19],[1.44,.03],[1.89,-.16],[2.19,-.38],[2.42,-.36]].map(([x,y])=>[x*side,y]),.058)
  for(let i=0;i<15;i++){
   const x=.73+i*.102
   put(new T.SphereGeometry(.12,9,6).scale(.51,1.51,.62).rotateZ(-side*(.5+i%2)).translate(x*side,.35-.35*x,.12),i%2?'#d2cabe':'#fdf5e5')
  }
 }
 put(new T.CylinderGeometry(.61,.69,.16,40).rotateX(Math.PI/2).scale(.84,1,1),'#cac5bd')
 put(new T.TorusGeometry(.59,.066,8,40).scale(.84,1,1).translate(0,0,.11))
 if(crest){
  const colors=['#385573','#8c4740','#b79048','#49576a']
  for(let i=0;i<4;i++)put(new T.CircleGeometry(.44,12,i*Math.PI/2,Math.PI/2).scale(.86,1,1).translate(0,0,.128),colors[i])
  put(new T.BoxGeometry(.72,.084,.063).translate(0,0,.138))
  put(new T.BoxGeometry(.077,.84,.064).translate(0,0,.14))
 }
 for(let i=-2;i<=2;i++)put(new T.SphereGeometry(.105,10,6).translate(.14*i,.76-.032*i*i,.12))
}
