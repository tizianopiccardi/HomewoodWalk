import * as T from 'three'

// Precompute nested index sets. Within each group of eight crossed sprays,
// retain one, then two, then four at successively closer distances. The
// retained sprays widen a little to keep distant clusters optically dense.
// The same vertices, UVs, roots and normals are shared by every index set.
export const ranges=[53,88,137,198]
export function crownLevels(g){
 const n=g.attributes.position.count
 const tiers=new Float32Array(n),sets=ranges.map(()=>[])
 for(let i=0;i<n;i+=4){
  const pair=Math.floor(i/8),bit=(i/4)%2
  const rank=(pair*5+(pair>>3)*3+(bit?4:0))%8
  const tier=rank===0?(pair%2?3:4):rank<2?2:rank<4?1:0
  tiers.fill(tier,i,i+4)
  for(let j=0;j<tier;j++)sets[j].push(i,i+1,i+2,i,i+2,i+3)
 }
 g.setAttribute('tier',new T.BufferAttribute(tiers,1))
 return [g,...sets.map(indices=>{
  const reduced=new T.BufferGeometry()
  for(const [key,attribute] of Object.entries(g.attributes))reduced.setAttribute(key,attribute)
  reduced.setIndex(indices)
  return reduced
 })]
}
export const crownFade=`
 float range=length(instanceMatrix[3].xz-windOrigin);
 vec4 f=smoothstep(vec4(33.,55.,92.,143.),vec4(${ranges.map(r=>r+'.').join(',')}),vec4(range));
 float expand=1.+dot(f,vec4(.154,.19,.28,.47));
 float keep=tier<.5?1.-f.x:tier<1.5?1.-f.y:tier<2.5?1.-f.z:tier<3.5?1.-f.w:1.;
 transformed=sprayRoot+(transformed-sprayRoot)*(expand*keep);
`
