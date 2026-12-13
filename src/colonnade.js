import {northWalk,northPiers} from './north-walk.js'
import {quadPoint,quadColumns} from './breezeway.js'
import {inRing} from './geo.js'

const outlineEdges = ring => ring.map((p,i) => [p,ring[(i+1)%ring.length]]);
export function roofFrame(points) {
  const [a,b] = outlineEdges(points).reduce((prev, edge) =>
    Math.hypot(edge[1][0]-edge[0][0],edge[1][1]-edge[0][1]) > Math.hypot(prev[1][0]-prev[0][0],prev[1][1]-prev[0][1]) ? edge : prev);
  let angle = Math.atan2(b[1]-a[1],b[0]-a[0]);
  let frame;
  for (let attempt = 0; attempt < 2; attempt++) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const local = ([x,z]) => [x*cos+z*sin,z*cos-x*sin];
    const world = ([u,v]) => [u*cos-v*sin,u*sin+v*cos];
    const uv = points.map(local);
    const low = [Math.min(...uv.map(p=>p[0])),Math.min(...uv.map(p=>p[1]))];
    const high = [Math.max(...uv.map(p=>p[0])),Math.max(...uv.map(p=>p[1]))];
    const w = high[0]-low[0], h = high[1]-low[1];
    frame = { local, world, low, high, w, h };
    if (w >= h) break;
    angle += Math.PI/2;
  }
  return frame;
}

// Share the actual pier locations between the geometry, contact shadows
// and walk collision. The central passage from Decker Quad stays clear.
export function pierLayout([outline,id,,,,wall]){
  const frame=roofFrame(outline)
  const [u0,v0]=frame.low,[,v1]=frame.high
  // The OSM canopy rings include short perpendicular returns. The two
  // long arcades occupy the narrow web, not the full bounding rectangle.
  const walks={
    w966518387:[9.18,13.32,7],
    w966518389:[6.56,11.32,7]
  }
  if(id===northWalk)return {frame,piers:northPiers,brick:false}
  if(id==='w966518375'){
    const piers=[]
    for(const v of [-16.31,-10.99])for(const u of quadColumns){
      const [x,z]=quadPoint(u,v)
      piers.push({x,z,radius:.39})
    }
    return {frame,piers,brick:false}
  }
  const arcade=walks[id]
  const brick=!!arcade||wall==='brick',decker=brick&&['w992710503','w992710507','w992710514'].includes(id)
  const spans=arcade?arcade[2]:id==='w992710507'?3:Math.max(1,Math.round(frame.w/(brick?3:4.5)))
  const radius=arcade?.369:brick?.242:.11,inset=id==='w336381492'?1.43:radius,step=(frame.w-2*inset)/spans
  const rows=arcade?[v0+arcade[0]+radius,v0+arcade[1]-radius]:[v0+frame.h*.26,v1-frame.h*.26]
  const piers=[]
  for(const v of rows)for(let i=0;i<=spans;i++){
    const u=u0+inset+step*i
    const [x,z]=frame.world([u,v])
    if(inRing(x,z,outline))piers.push({u,v,x,z,radius})
  }
  return {arcade,frame,piers,rows,spans,step,radius,decker,brick}
}
