import {wymanApron,quadPoint} from './breezeway.js'
import {recPaving} from './entrance-sites.js'
import {servicePaving} from './service-courts.js'
import {bridgeIds} from './crossings.js'
import * as THREE from 'three';
import { paint } from './geometry.js';
import { clipPolygon, terrainDraper } from './terrain-drape.js';
import { inRing } from './geo.js';
import { baseballField, footballField, tennisCourt } from './sport-surfaces.js';

const regionColors = {
  lawn:'#a4ba83', wood:'#819b69', water:'#719ca4', pitch:'#81aa69',
  garden:'#91ab73', plaza:'#cbbb9f', parking:'#a8aaa1', court:'#779aa5',
  diamond:'#96af76', track:'#af8372'
};
const paths = {
  trail:'#c9bb9d', path:'#e5d5b2', brick:'#b98c73',
  sidewalk:'#e2d8bd', steps:'#d3c1a5', crossing:'#e7dfcb', stream:'#83aab1',
  arterial:'#818783', road:'#93978e', service:'#a6a89b'
};
const roadKinds = new Set(['arterial','road','service']);

function polygon(drape, outer, holes, color, lift, feature) {
  const ring = points=>points.map(([x,z])=>new THREE.Vector2(x,z));
  const faces = THREE.ShapeUtils.triangulateShape(ring(outer),holes.map(ring));
  const vertices = outer.concat(...holes);
  for (const [a,b,c] of faces) {
    const triangle=[vertices[a],vertices[b],vertices[c]]
    drape.triangle(triangle,color||courseAxis(triangle),lift,feature)
  }
}

// Store the local brick axis in the otherwise unused vertex color. On an
// edging ribbon, use the most nearly longitudinal edge of the triangle.
function courseAxis(points) {
  let len=0, result=new THREE.Color(1,0,0)
  for(const [i,[x,z]] of points.entries()){
    const [u,v]=points[(i+1)%points.length]
    const d=Math.hypot(u-x,v-z)
    if(d>len){
      len=d
      let a=Math.atan2(v-z,u-x)
      for(const base of [.049,Math.PI*.5-.049,-.049]){
        const aligned=base+Math.round((a-base)/(Math.PI*.5))*Math.PI*.5
        if(Math.abs(aligned-a)<.021){a=aligned;break}
      }
      result.setRGB(Math.cos(a),Math.sin(a),0)
    }
  }
  return result
}

function strip(drape, points, width, color, lift, feature) {
  const line = points.filter((p,i)=>i===0 || p[0]!==points[i-1][0] || p[1]!==points[i-1][1]);
  if (line.length<2) return;
  const normals = line.slice(1).map(([x,z],i)=>{
    const dx=x-line[i][0], dz=z-line[i][1], len=Math.hypot(dx,dz);
    return [-dz/len,dx/len];
  });
  const closed = line[0][0]===line.at(-1)[0] && line[0][1]===line.at(-1)[1];
  const half = width*.5;
  const rails = line.map(([x,z],i)=>{
    const prev = normals[i-1] ?? (closed ? normals.at(-1) : normals[0]);
    const next = normals[i] ?? (closed ? normals[0] : normals.at(-1));
    const nx=prev[0]+next[0], nz=prev[1]+next[1], len=Math.hypot(nx,nz);
    const mx = len>1e-5 ? nx/len : next[0], mz = len>1e-5 ? nz/len : next[1];
    const stretch = half/Math.max(.5,mx*next[0]+mz*next[1]);
    return [[x+mx*stretch,z+mz*stretch],[x-mx*stretch,z-mz*stretch]];
  });
  for (let i=1;i<rails.length;i++) {
    const [a,b] = rails[i-1], [c,d] = rails[i];
    const tint=color||courseAxis([line[i-1],line[i]])
    drape.triangle([a,b,c],tint,lift,feature);
    drape.triangle([b,d,c],tint,lift,feature);
  }
}

function sportPainter(drape,feature) {
  let level = .218;
  const area = (shape,color)=>polygon(drape,shape,[],paint(color),level+=.002,feature);
  return {
    area,
    turf:(shape,holes,color)=>polygon(drape,shape,holes,paint(color),.228,feature),
    ink:(shape,holes,color)=>polygon(drape,shape,holes,paint(color),.295,feature),
    line:(points,width,color,lift=.29)=>strip(drape,points,width,paint(color),lift,feature),
    inside:([x,z],shape)=>inRing(x,z,shape),
    clippedArea:(frame,outline,color)=>{
      const winding = frame.reduce((sum,a,i)=>{
        const b=frame[(i+1)%frame.length];
        return sum+a[0]*b[1]-b[0]*a[1];
      },0)>0 ? 1 : -1;
      let shape = outline;
      for (let i=0;i<frame.length && shape.length>=3;i++) {
        const a=frame[i], b=frame[(i+1)%frame.length];
        shape=clipPolygon(shape,p=>winding*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])));
      }
      if (shape.length>=3) area(shape,color);
    }
  };
}

export function buildGroundSurfaces(data, terrain, axes, cut, instances) {
  const drape = terrainDraper(terrain,axes,cut,instances);
  const features = [];
  const register = (id,kind,name) => features.push({id,kind,name})-1;
  const palette = Object.fromEntries(Object.entries(paths).map(([kind,color])=>[kind,paint(color)]));

  const deckAxis=new THREE.Color(.9986,-.0528,0)
  data.land.forEach(([outer,holes,kind,id,name],index)=>{
    if(id==='w194169488'||id==='w1058578056'||id==='ames-patio'){
      polygon(drape,outer,holes,deckAxis,.228,register(id,'running',name))
      return
    }
    const feature = register(id,kind,name);
    polygon(drape,outer,holes,paint(regionColors[kind]),.012+index*.0003,feature);
    if (id==='w51724441') baseballField(sportPainter(drape,feature),outer);
    if (id==='w51724442') footballField(sportPainter(drape,feature),outer,true);
    if (kind==='court' && outer.length===4) tennisCourt(sportPainter(drape,feature),outer);
  });
  data.paths.forEach(([line,width,kind,id,name])=>{
    if(kind==='brick'||bridgeIds.has(id))return
    const feature = register(id,kind,name);
    if(id==='w455637554'){
      const edge=line.findIndex(([,z])=>z> -308)
      strip(drape,line.slice(0,edge+1),width,palette[kind],.188,feature)
      strip(drape,line.slice(edge,-4),2.26,new THREE.Color(.9986,-.0528,0),.211,register('rec-walk','running'))
      return
    }
    if(id==='w993649225')return
    if (roadKinds.has(kind)) {
      if (kind==='arterial') strip(drape,line,width+.85,paint('#c2c1ad'),.167,feature);
      const elevation = kind==='arterial' ? .177 : kind==='road' ? .175 : .173;
      strip(drape,line,width,palette[kind],elevation,feature);
    } else {
      const elevation = kind==='stream' ? .159 : kind==='crossing' ? .196 : .188;
      strip(drape,line,width,palette[kind],elevation,feature);
      if (id==='bloomberg-charles-steps') {
        const [[ax,az],[bx,bz]] = line;
        const dx = bx-ax, dz = bz-az, length = Math.hypot(dx,dz);
        const u = dz/length*width*.46, v = -dx/length*width*.46;
        const tread = paint('#efdfc1');
        for (let i=1;i<7;i++) {
          const x = ax+dx*i/7, z = az+dz*i/7;
          strip(drape,[[x-u,z-v],[x+u,z+v]],.13,tread,.204,feature);
        }
      }
    }
  });
  for(const [i,ring] of servicePaving.entries()){
    polygon(drape,ring,[],palette.service,.217,register('service-court-'+i,'service'))
  }
  // Brick, header and inlay share one indexed surface. In particular,
  // no two crossing path IDs can compete for the same depth sample.
  const points=data.paving.vertices.map(([x,z])=>[x/1000,z/1000])
  for(const [kind,index] of Object.entries(data.paving.faces)){
    const feature=register('paving-'+kind,kind,'Campus walk')
    const color=kind==='running'?deckAxis:kind==='course'?null:kind==='edging'?paint('#dacbb7'):palette.brick
    for(let i=0;i<index.length;i+=3){
      const face=[points[index[i]],points[index[i+1]],points[index[i+2]]]
      drape.triangle(face,color||courseAxis(face),.209,feature)
    }
  }
  polygon(drape,recPaving,[],deckAxis,.228,register('oconnor-plaza','running','Recreation circle'))
  polygon(drape,wymanApron,[],deckAxis,.228,register('wyman-steps','running','Wyman Quad'))
  const stone=paint('#ded7c8')
  strip(drape,[[-3,176.4],[9.1,175.8],[8.38,161.3],[-3.72,161.9],[-3,176.4]],
    .18,stone,.249,register('levering-seats','edging'))
  const inlay=register('ames-court','edging')
  for(const [v,l,r] of [[13,-42.72,-25.5],[16.1,-42.72,-25.5],[19.39,-39.11,-28.94],[23.15,-42.72,-25.5]])
    strip(drape,[quadPoint(l,v),quadPoint(r,v)],.15,stone,.247,inlay)
  for(const u of [-38.88,-35.82,-32.39,-29.17])
    strip(drape,[quadPoint(u,13),quadPoint(u,u< -36||u> -32?19.39:23.96)],.15,stone,.249,inlay)
  // Beds now share the terrain surface. A raised polygon would leave a
  // visible step even if both materials sampled the same blended color.
  footballField(sportPainter(drape,register('w51724389','pitch','Homewood Field')),data.field);
  return {meshes:drape.meshes(),features};
}

export function pickGroundFeature(raycaster, {meshes,features}) {
  const hit = raycaster.intersectObjects(meshes,false)[0];
  if (!hit) return undefined;
  const feature = features[hit.object.userData.groundFeatures[hit.faceIndex]];
  return {...feature,point:hit.point};
}
