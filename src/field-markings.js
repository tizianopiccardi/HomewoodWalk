// Chamfered athletic lettering. Each pair of digits is a vertex on the
// 6 × 8 cap grid. Inner contours share the same drape as the painted turf.
const letters={
 J:'20 60 67 58 18 07 04 24 26 46 42 22',
 O:'10 50 61 67 58 18 07 01/22 42 46 26',
 H:'00 20 23 43 40 60 68 48 45 25 28 08',
 N:'00 20 45 40 60 68 48 23 28 08',
 S:'10 50 61 62 22 23 53 64 67 58 18 07 06 46 45 15 04 01',
 P:'00 50 61 65 56 26 28 08/22 42 44 24',
 K:'00 20 23 40 60 34 68 48 25 28 08',
 I:'00 60 62 42 46 66 68 08 06 26 22 02',
 B:'00 50 61 63 54 65 67 58 08/22 42 43 23/25 45 46 26',
 L:'00 20 26 66 68 08',
 U:'00 20 26 46 40 60 67 58 18 07',
 E:'00 60 62 22 23 53 55 25 26 66 68 08',
 A:'01 10 50 61 68 48 46 26 28 08/22 42 44 24',
 Y:'00 20 33 40 60 45 48 28 25',
 1:'01 20 40 47 67 68 08 07 27 22 02',
 2:'01 10 50 61 64 55 25 26 66 68 08 04 13 43 42 02',
 3:'00 50 61 63 54 65 67 58 08 06 46 45 15 13 43 42 02',
 4:'00 20 24 44 40 60 68 48 46 06',
 5:'00 60 62 22 23 53 64 67 58 08 06 46 45 05'
}
letters[0]=letters.O
const contours=Object.fromEntries(Object.entries(letters).map(([name,s])=>[name,
 s.split('/').map(r=>r.split(' ').map(p=>[+p[0],+p[1]]))]))
function paintText(draw,text,point,tint){
 for(const [i,char] of [...text].entries()){
  if(char===' ')continue
  const [outer,...holes]=contours[char].map(r=>r.map(([x,y])=>point(
    (i-(text.length-1)/2)*7.25+x-3,y-4)))
  draw.ink(outer,holes,tint)
 }
}

export function homewoodMarkings(draw,frame,first,last){
 const ice='#a4daff',white='#f8faf5',gold='#f8c945'
 for(const sign of [-1,1]){
  const t=sign<0?first-.044:last+.044
  paintText(draw,sign<0?'JOHNS HOPKINS':'BLUE JAYS',
   (x,y)=>frame(.5+sign*x*(sign<0?.0071:.0087),t-sign*y*.0057),ice)
 }
 for(let i=1;i<10;i++){
  const t=first+(last-first)*i/10
  for(const sign of [-1,1]){
   const a=.5+sign*.265
   paintText(draw,String(10*Math.min(i,10-i)),(x,y)=>frame(a+sign*y*.0037,t+sign*x*.00195),white)
   if(i!==5){
    const d=Math.sign(5-i),v=t-d*.019
    draw.ink([frame(a-.006,v),frame(a+.006,v),frame(a,v-d*.005)],[],white)
   }
  }
 }
 // Shared football and lacrosse turf, with the latter picked out in gold.
 const line=points=>draw.line(points,.102,gold,.301)
 const loop=(a,t,r)=>line(Array.from({length:49},(_,i)=>{
  const u=i*Math.PI/24
  return frame(a+r*Math.cos(u)/71,t+r*Math.sin(u)/116)
 }))
 line([[.113,.055],[.887,.055],[.887,.945],[.113,.945],[.113,.055]].map(p=>frame(...p)))
 for(const t of [.185,.815]){
  loop(.5,t,2.74)
  const v=.5+(t-.5)*.625
  line([frame(.113,v),frame(.887,v)])
 }
 for(const a of [.235,.765])line([frame(a,.302),frame(a,.698)])
 loop(.5,.5,3.05)
}
