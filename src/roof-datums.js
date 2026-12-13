// Metres above the shared 55 m datum, NOT heights relative to a footprint
// centroid. Ground can differ by a full storey between opposite doors.
// See references/exterior/roof-levels.json and scripts/roof-levels.py.
// Slopes use perimeter returns below dormers, flat roofs their modal level.
// Composite halls are split at the changes in the LiDAR cross-sections.
export const eaves={
 r13354736:32.1,r2408709:25.35,w1063724821:12.17,w1312934763:22.75,w1312934764:27.05,
 w134680371:20.86,w134680644:25.1,w134681110:25.55,w134681371:25.47,w134682012:25.61,
 w167364633:27.84,w180508452:24.82,w180508453:29.35,w180508454:28.68,w180508455:22.62,
 w180508457:26.45,w180508458:20.7,w180508459:31.95,w180508461:28.5,w180508462:28.4,
 w180508463:19.82,w180508464:19.6,w180508465:25.95,w180508468:19.3,
 w180508471:29.49,w180508472:31.88,w180508473:31.88,w180508477:29.54,w180508479:22.6,
 w180508485:16.17,w180508489:29.06,w180508490:29.29,w180508501:33.28,w180508503:33.22,
 w180508504:33.45,w180508505:25.47,w180508506:32.09,w180508507:10.08,w180563675:14.05,
 w180563676:20.44,w193901020:4.62,w271583785:31,w298618895:24.35,w336379456:22.9,
 w336385474:8.62,w336387596:.97,w337096270:33.95,w337107478:25.43,w348785846:18.69,
 w442592150:3.06,w455610442:24.87,w455637568:24.03,w51724691:18.19,w51724692:22.89,
 w51724694:30.41,w51724697:19.64,w51724698:18.04,w51724699:29.2,w51724700:28.66,
 w883600112:49.03,w965755599:22.15
}
export const componentEaves={
 w180508469:33.37,w506249424:22.39,w992218076:22.34,w1075100235:25.34,
 w1075100234:25.7,w1075100233:25.7,w1075100232:26.96,
 w1024881080:26.91,w1024881081:26.82,w1024881082:27.2
}
// East and south courts sit below the Keyser roof ridge. The diamond
// behind Mudd has a separate, much lower roof. [axis, cut, low eave, rise]
export const wings={
 r2408709:[0,104.05,19.23,5.47],
 w180508501:[1,130.8,25.86,5.74],
 w180508503:[1,130.04,27.15,5.56],
 w180508459:[1,-120.72,22.7,6.05]
}
const c=Math.cos(.049),s=Math.sin(.049)
export const aligned=([x,z])=>[c*x-s*z,s*x+c*z]
const world=([u,v])=>[c*u+s*v,c*v-s*u]
export function splitRoof(record,clip){
 const [p,holes,,,,,,id]=record
 const [axis,cut,base,rise]=wings[id]
 const reversed=id==='w180508459'
 return [false,true].map(low=>{
  const box=[-2000,-2000,2000,2000]
  box[axis+(low===reversed?2:0)]=cut
  const cutRing=ring=>clip(ring.map(aligned),...box).map(world)
  const q=cutRing(p),h=holes.map(cutRing).filter(a=>a.length>=3)
  const seam=(a,b)=>[a,b].every(p=>Math.abs(aligned(p)[axis]-cut)<1e-5)
  const roof=low?(reversed?['pyramidal','slate',3.53]:['flat','flat']):['hipped','slate',rise]
  return {record:[q,h,...record.slice(2)],top:low?base:eaves[id],seam,roof,low}
 })
}
