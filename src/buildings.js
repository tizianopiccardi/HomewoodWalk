import {chemLanding,chemDoor} from './entrance-sites.js'
import {museum} from './museum.js'
import {recreation,dining,amesCourt,leveringPlaza} from './student-entrances.js'
import {agora,agoraIDs} from './agora.js'
import {kriegerService,brodyService,drawDock,drawBrody} from './service-courts.js'
import {library,marylandFront,courtSide} from './campus-fronts.js'
import {libraryID,marylandID} from './forecourts.js'
import {eaves,componentEaves,splitRoof,wings} from './roof-datums.js'
import {wallFoot} from './geo.js'
import {drawSteps} from './site-steps.js'
import {muddID,muddFront} from './science-court.js'
import {mudd} from './mudd.js'
import {masonryKit} from './site-masonry.js'
import {northWalk,drawNorth} from './north-walk.js'
import {greenhouse,greenhouseID} from './greenhouse.js'
import {drawSpan} from './crossings.js'
import {signs} from './gates.js'
import {siteWalls} from './site-walls.js'
import {texture} from './landscape.js'
import {ink} from './trim.js'
import {gilmanBase,gilmanPoint,gilmanPaving} from './terraces.js'
import {arcades, deck, gilmanTunnel} from './tunnel.js'
import {breezeway} from './breezeway.js'
import {drawLatrobe} from './latrobe.js'
import {specialFace} from './elevations.js'
import {roofSurvey,fittings,stands,grandstand} from './roof-details.js'
import {entries,drawEntry} from './approaches.js'
import {hackerman} from './hall-model.js'
import {hallID} from './hackerman.js'
import {roofFrame,pierLayout} from './colonnade.js'
import {masonHall} from './mason.js'
import {elevation} from './windows.js'
import * as THREE from 'three';
import { Batch, fill, jitter, mid, paint } from './geometry.js';
import { inRing, segmentDistance } from './geo.js';
import { buildingMaterials } from './textures.js';

const point3 = ([x,z], y) => [x,y,z];
const average = points => points.reduce(([x,z],[a,b]) => [x+a/points.length,z+b/points.length],[0,0]);
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const outlineEdges = ring => ring.map((p,i) => [p,ring[(i+1)%ring.length]]);
const tileScale = { plinth:1.6, brick:1.09, stone:3, slate:4.5, glass:6, solar:8.5, flat:8, metal:5, copper:4 };
const roofColors = { slate:'#aec1d6', metal:'#91877e', flat:'#b0a697', copper:'#5c8a73', glass:'#b2d1d5', brick:'#b1775e', solar:'#c3c7ca' };
const wallColors = { brick:'#ffe2d2', stone:'#fffdf4', glass:'#afc6c4', flat:'#baa993' };

function drawRoof(batches, outer, holes, top, roof) {
  const [shape, sourceMaterial, riseTag, orientation, colorTag] = roof;
  const kind = roofColors[sourceMaterial] ? sourceMaterial : shape === 'flat' || !shape ? 'flat' : 'slate';
  const color = paint(colorTag === 'white' && kind === 'flat' ? '#e8e4da' : roofColors[kind]);
  const batch = batches[kind], frame = roofFrame(outer);
  const uv = p => frame.local(p).map(v=>v / tileScale[kind]);
  const sloped = !!shape && shape !== 'flat';
  const rise = sloped ? (riseTag ?? Math.min(kind === 'slate' ? 5.2 : 3.6, frame.h*.25)) : 0;
  const tri = (a,b,c) => batch.triangle(point3(a, a[2] ?? top),point3(b,b[2] ?? top),point3(c,c[2] ?? top),color,[uv(a),uv(b),uv(c)]);
  const elevated = (p,y) => [p[0],p[1],y];
  const level = p => point3(p,top);

  if (shape === 'dome') {
    const center = average(outer);
    const at = (p,angle) => elevated(mix(center,p,Math.cos(angle)),top + rise * Math.sin(angle));
    for (const [a,b] of outlineEdges(outer)) for (let j = 0; j < 7; j++) {
      const p = j*Math.PI/14, q = (j+1)*Math.PI/14;
      tri(at(a,p),at(b,p),at(b,q));
      tri(at(a,p),at(b,q),at(a,q));
    }
  } else if (rise && outer.length === 4 && !holes.length) {
    const [p0,p1,p2,p3] = outer;
    const first = Math.hypot(p1[0]-p0[0],p1[1]-p0[1]) < Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
    const side = (first === (orientation !== 'across')) ? 0 : 1;
    const [a,b,c,d] = [0,1,2,3].map(i => outer[(i+side)%4]);
    const p = mid(a,b), q = mid(c,d);
    const setback = shape === 'pyramidal' ? .5 : shape === 'gabled' || shape === 'round' ? 0 : Math.min(.45, frame.h/frame.w*.48);
    if (shape === 'round') {
      const span = (u,v,t) => elevated(mix(u,v,t),top + rise*Math.sin(t*Math.PI));
      for (let i = 0; i < 10; i++) {
        const low = i/10, high = (i+1)/10;
        tri(span(a,b,low),span(d,c,low),span(d,c,high));
        tri(span(a,b,low),span(d,c,high),span(a,b,high));
        tri(a,span(a,b,low),span(a,b,high));
        tri(d,span(d,c,low),span(d,c,high));
      }
    } else {
      const r = elevated(mix(p,q,setback),top+rise), s = elevated(mix(q,p,setback),top+rise);
      tri(a,b,r);
      tri(c,d,s);
      tri(b,c,s);
      tri(b,s,r);
      tri(d,a,r);
      tri(d,r,s);
    }
  } else if (rise) {
    const edges = [outer,...holes].flatMap(outlineEdges);
    const slope = rise / Math.min(8, Math.max(1.8,frame.h * .45));
    const y = p => top + Math.min(rise, slope * Math.min(...edges.map(([a,b]) => segmentDistance(...p,a,b))));
    fill(batch,outer,holes,p=>point3(p,y(p)),color,4,uv);
  } else {
    fill(batch,outer,holes,level,color,0,uv);
  }
}

function wallFace(batch,a,b,bottom,top,color,kind) {
  const period = tileScale[kind];
  const u = period ? Math.hypot(b[0]-a[0],b[1]-a[1])/period : 0;
  const start=kind==='brick'?jitter(...a)*.87:0;
  const uv = period && [[start,bottom/period],[u+start,bottom/period],[u+start,top/period],[start,top/period]];
  batch.quad(point3(a,bottom),point3(b,bottom),point3(b,top),point3(a,top),color,uv);
}

function ringWall(batch,ring,bottom,top,color,kind) {
  for (const [a,b] of outlineEdges(ring)) wallFace(batch,a,b,bottom,top,color,kind);
}

function clipToBox(polygon, left, bottom, right, top) {
  let clipped = polygon;
  for (const [axis, limit, sign] of [[0,left,1],[0,right,-1],[1,bottom,1],[1,top,-1]]) {
    if (clipped.length < 3) return [];
    const next = [];
    for (const [a,b] of outlineEdges(clipped)) {
      const stays = (a[axis]-limit)*sign >= 0, enters = (b[axis]-limit)*sign >= 0;
      if (stays) next.push(a);
      if (stays !== enters) next.push(mix(a,b,(limit-a[axis])/(b[axis]-a[axis])));
    }
    clipped = next;
  }
  return clipped.length >= 3 ? clipped : [];
}

function bloomberg(batches, outer, surface) {
  const frame = roofFrame(outer), local = outer.map(frame.local);
  const [u0,v0] = frame.low, [u1,v1] = frame.high;
  const columns = [0,.17,.39,.57,.81,1], rows = [0,.21,.39,.56,.77,1];
  const ground = Math.min(...outer.map(p=>surface(...p)));
  const tallest = Math.max(...outer.map(p=>surface(...p)))+3.6;
  for (let j=0;j<rows.length-1;j++) for (let i=0;i<columns.length-1;i++) {
    const u = u0 + frame.w*columns[i], v = v0 + frame.h*rows[j];
    const a = Math.min(u1,u0+frame.w*columns[i+1]), b = Math.min(v1,v0+frame.h*rows[j+1]);
    const ring = clipToBox(local,u,v,a,b).map(frame.world);
    if (ring.length < 3) continue;
    const [x,z] = average(ring);
    const step = Math.round(((x-194)*.092+(z-195)*.026-.65*jitter(i,j))/1.52) * 1.52;
    const top = Math.max(tallest - step, surface(x,z)+4.3);
    ringWall(batches.glass,ring,ground-.5,top-.55,paint('#cfbfa7'),'glass');
    const cap = clipToBox(local,u-.26,v-.26,a+.26,b+.26).map(frame.world);
    ringWall(batches.solid,cap,top-.55,top,paint('#e1cdb2'),'solid');
    drawRoof(batches,cap,[],top,['flat','flat',0,null,'white']);
    const panels = clipToBox(local,u+1.1,v+1.1,a-1.1,b-1.1).map(frame.world);
    if (panels.length > 2) drawRoof(batches,panels,[],top+.08,['flat','solar']);
  }
}

function canopy(batches,record,surface) {
  const [outline,id,,shape,material]=record
  const {arcade,frame,piers,rows,spans,step,radius,decker,brick}=pierLayout(record)
  const [u0,v0]=frame.low,[u1,v1]=frame.high
  const clay=paint('#ffe5d2'),stone=paint('#e6e1d6'),trim=paint('#f6f3e9'),metal=paint('#777f75')
  const top=Math.max(...outline.map(p=>surface(...p)))+(arcade?4.39:decker?3.58:brick?3.15:2.55)
  drawRoof(batches,outline,[],top,[shape,material,brick?1.1:.62])
  const box=(x,y,a,b)=>[[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]].map(frame.world)
  function band(ring,low,high,color,kind='solid'){
    ringWall(batches[kind],ring,low,high,color,kind)
    for(const y of [low,high])batches.solid.quad(...ring.map(p=>point3(p,y)),color)
  }
  for(const {u,v,x,z} of piers){
    const foot=surface(x,z)
    const ring=box(u,v,radius,radius)
    ringWall(brick?batches.brick:batches.solid,ring,foot-.16,top-(arcade?.107:.04),brick?clay:metal,brick?'brick':'solid')
    if(!brick)continue
    const collar=r=>box(u,v,radius+r,radius+r)
    band(collar(.034),foot-.13,foot+.29,stone,'plinth')
    band(collar(.047),foot+.29,foot+.322,trim)
    if(decker){
      band(collar(.032),top-.585,top-.47,stone)
      band(collar(.061),top-.49,top-.415,trim)
    }
  }
  if(!brick)return
  if(arcade){
    fill(batches.solid,outline,[],p=>point3(p,top-.103),trim)
    ringWall(batches.solid,outline,top-.107,top+.093,trim,'solid')
    for(const {u,v} of piers){
      band(box(u,v,radius+.027,radius+.027),top-1.81,top-1.64,stone)
      band(box(u,v,radius+.064,radius+.064),top-1.66,top-1.59,trim)
    }
  }
  if(decker){
    // The two covered walks flanking Mason and the Hackerman connector
    // have a flat white soffit, stepped fascias and square brick piers.
    fill(batches.solid,outline,[],p=>point3(p,top-.09),stone)
    ringWall(batches.solid,outline,top-.096,top+.026,trim,'solid')
    const center=(u0+u1)*.5
    for(const v of rows){
      const beam=r=>box(center,v,frame.w*.5,r)
      band(beam(.287),top-.44,top-.081,stone)
      band(beam(.331),top-.175,top-.092,trim)
      band(beam(.308),top-.443,top-.404,trim)
    }
    if(id==='w992710507')for(let i=0;i<spans;i++){
      const u=u0+radius+step*(i+.5),v=(v0+v1)*.5
      band(box(u,v,.069,.069),top-.19,top-.09,metal)
      band(box(u,v,.112,.112),top-.371,top-.19,trim)
    }
    return
  }
  if(frame.h<2.5)return
  // Give arched openings elsewhere a continuous brick reveal, with a
  // curved intrados spanning the full pier depth.
  for(const v of rows)for(let i=0;i<spans;i++){
    const soffit=top-(arcade?.107:.04)
    const begin=u0+step*i+2*radius,end=u0+step*(i+1)
    if(end<=begin)continue
    const point=(u,side,y)=>point3(frame.world([u,v+side*radius]),y)
    const rise=t=>arcade?
      top-1.61+1.32*Math.sqrt(Math.max(0,4*t*(1-t))):
      top-1.05+.77*Math.sin(Math.PI*t)
    const uv=(a,b)=>[a/tileScale.brick,b/tileScale.brick]
    let arc=0
    for(let j=0;j<16;j++){
      const a=begin+(end-begin)*j/16,b=begin+(end-begin)*(j+1)/16
      if(!inRing(...frame.world([a,v]),outline)||!inRing(...frame.world([b,v]),outline))continue
      const y=rise(j/16),h=rise((j+1)/16)
      for(const side of [-1,1])batches.brick.quad(point(a,side,y),point(b,side,h),point(b,side,soffit),point(a,side,soffit),clay,
        [uv(a,y),uv(b,h),uv(b,soffit),uv(a,soffit)])
      const next=arc+Math.hypot(b-a,h-y)
      batches.brick.quad(point(a,-1,y),point(b,-1,h),point(b,1,h),point(a,1,y),clay,
        [uv(arc,0),uv(next,0),uv(next,2*radius),uv(arc,2*radius)])
      arc=next
    }
  }
}

function deckerRoofs(batches,outline,top) {
  const frame = roofFrame(outline);
  const dormer = (u,v,y)=>{
    const outline = [[u-.68,v-.9],[u+.68,v-.9],[u+.68,v+.9],[u-.68,v+.9]].map(frame.world);
    ringWall(batches.solid,outline,y,y+.68,paint('#d6c9ae'),'solid');
    drawRoof(batches,outline,[],y+.68,['round','slate',.68]);
  };

  {
    const west = clipToBox(outline,-1000,-1000,37,1000);
    const east = clipToBox(outline,37,-1000,1000,1000);
    drawRoof(batches,west,[],top,['hipped','slate',3.6]);
    drawRoof(batches,east,[],top,['flat','flat',null,null,'white']);
    for (const z of [363,371,379,387,395]) {
      const [u,v] = frame.local([21.5,z]);
      if (inRing(21.5,z,west)) dormer(u,v,top+1.3);
    }
  }
}

export function createBuildings(data, terrain, scene,tiles,multiDraw=false) {
  const surface=terrain.y;
  const materials = buildingMaterials(terrain);
  const kinds = Object.keys(materials);
  // Keep small materials in one draw. Subdivide the high triangle
  // counts so the main camera and each shadow clip can cull separately.
  const cells=new Map()
  function region(id){
    if(!cells.has(id))cells.set(id,{
      batches:Object.fromEntries(kinds.map(kind=>[kind,new Batch()])),
      ranges:Object.fromEntries(kinds.map(kind=>[kind,[]]))
    })
    return cells.get(id)
  }
  const shared=region('shared')
  function addStructure(id, outline, draw) {
    const [x,z]=outline[0]||[0,0],local=region(multiDraw?id:Math.round(x/152)*100+Math.round(z/152))
    // With ordinary draws, pool the cheaper facade materials across a
    // wider area while preserving tight bounds for high-detail trim.
    const facade=multiDraw?local:region('face:'+Math.round(x/304)+','+Math.round(z/304))
    const campusBatches={},campusRanges={}
    for(const kind of kinds){
      const {batches,ranges}=kind==='solid'?local:['brick','sash','plinth'].includes(kind)?facade:shared
      campusBatches[kind]=batches[kind]
      campusRanges[kind]=ranges[kind]
    }
    const start = kinds.map(kind=>campusBatches[kind].count);
    draw(campusBatches);
    kinds.forEach((kind,index)=>{
      const end = campusBatches[kind].count;
      if (end > start[index]) campusRanges[kind].push({end,id});
    });
  }

  function building(batches, record, topOverride, partBase, wing) {
    const [outer,holes,nominal,name,sourceMaterial,roof, ,id] = record;
    if(['w1025008800','w1025008794','w1025008793'].includes(id))return;
    if(stands.has(id))return grandstand(batches,id,outer,surface,ringWall)
    const ground = outer.map(p=>surface(...p));
    const base = partBase ?? Math.min(...ground)-.28;
    const part = partBase !== undefined;
    const averageGround = ground.reduce((sum,y)=>sum+y,0)/ground.length;
    const top = id==='w180508460'?surface(-27.24,407.48)+9.1:topOverride ?? eaves[id] ?? Math.max(averageGround+nominal,Math.max(...ground)+1);
    const height = Math.max(1,top-averageGround);
    if(agoraIDs.has(id))return agora(batches,outer,top,surface,drawRoof,id)
    if (id === 'w1423472449') {
      bloomberg(batches,outer,surface);
      return;
    }
    const kind = name === 'Brody Learning Commons' ? 'glass' : wallColors[sourceMaterial] ? sourceMaterial : 'stone';
    const color = paint(wallColors[kind]).multiplyScalar(.92+jitter(...outer[0])*.16);
    const malone = id==='w298618895', mason = id==='w180508460';
    const glazed = (a,b)=>malone && (a[0]+b[0])*.5>38 && Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);
    const glass = paint('#b0c2c2');
    if(top>base)for (const ring of [outer,...holes]) for (const [a,b] of outlineEdges(ring)) {
      const material = id==='w167364633'&&brodyService(a,b)?'brick':glazed(a,b) ? 'glass' : kind;
      const foot=part?base:Math.min(base,wallFoot(a,b,surface));
      wallFace(batches[material],a,b,foot,top,material==='glass' && malone ? glass : material===kind?color:paint(wallColors[material]),material);
    }
    if(id===muddID&&!wing?.low)mudd(batches,tiles,scene,top)
    if(id==='w180508469')elevation(batches,outer,top-13.4,13.4,true,(a,b)=>Math.min(a[0],b[0])>50&&Math.max(a[1],b[1])<20,surface)
    if(id==='w180508492')elevation(batches,outer,top-14,14,true,(a,b)=>a[0]>-10&&b[0]>-10,surface)
    // The shared Jenkins–Mergenthaler plinth is already covered by its tall wing.
    if (mason) elevation(batches,outer,top-9.1,9.1,true,(a,b)=>Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1]),surface)
    if(id===libraryID)library(batches,top)
    const front=id===marylandID&&!wing?.low
    if(front)marylandFront(batches,top)
    if(id==='w180508469'||id==='w180508504')courtSide(batches,id==='w180508504')
    const omit=specialFace(batches,id,top,ringWall)
    const decker=malone
    if(decker){
      const datum=surface(15,358)-.16
      elevation(batches,outer,datum,top-datum,true,glazed,surface,true)
    }
    const chemistry=id==='w180508457'
    const atLanding=(a,b)=>a[0]===-10.33&&b[0]===-14.16
    if(chemistry){
      elevation(batches,outer,top-height*.94,height*.94,true,(a,b)=>!atLanding(a,b),surface,false,chemDoor)
      const {block}=masonryKit(batches,chemLanding.point)
      block(-.97,.97,-3.36,1,14.1,chemDoor.level)
    }
    const facade=({w180508472:13.56,w180508473:13.56,w180508504:13.32,w180508505:11.6,w134680644:11.54})[id]??
      (wing&&!wing.low?12.35:height*.94)
    if (id!==libraryID && !mason && !decker && id!=='w180508469' && kind!=='glass' && !['w180508482','w51724691','w883600112'].includes(id) && !part && id!=='w180508492' && id!=='w965755599' && height>3)
      elevation(batches,outer,top-facade,facade,!!name,(a,b)=>(chemistry&&atLanding(a,b))||wing?.seam(a,b)||(id==='w180508503'&&kriegerService(a,b))||(id==='w180508504'&&Math.max(a[0],b[0])<75&&Math.max(a[1],b[1])<15)||(front&&Math.max(a[0],b[0])<101)||omit?.(a,b)||(id===muddID&&muddFront(a,b))||glazed(a,b)||(id==='w134680371'&&a[1]<325&&b[1]<325),surface)
    if (mason) {
      drawRoof(batches,outer,[],top,['flat','flat',null,null,'white']);
      masonHall(batches,top,drawRoof,ringWall)
    } else if (malone) {
      deckerRoofs(batches,outer,top);
    } else if (data.parts[id]) {
      drawRoof(batches,outer,holes,top,['flat',roof[1] || 'flat']);
    } else if (id === 'w1025008802') {
      drawRoof(batches,outer,holes,top+.26,['flat','glass']);
    } else {
      const roofStyle=wing?.roof??roofSurvey(id,!name && !part && !roof[0] ? ['flat','flat'] : roof)
      drawRoof(batches,outer,holes,top,roofStyle);
      if(!wing)fittings(batches,id,outer,holes,top,roofStyle,ringWall,drawRoof,clipToBox)
    }

  }

  const [west,north,east,south] = data.bounds;
  const insideTerrain = ([x,z])=>x>=west && x<=east && z>=north && z<=south;
  for (const original of data.buildings) {
    let record = original;
    const [footprint,holes] = original;
    if (!footprint.every(insideTerrain)) {
      const clipped = clipToBox(footprint,west+.25,north+.25,east-.25,south-.25);
      if (clipped.length<3) continue;
      record = [clipped,holes.filter(hole=>hole.every(insideTerrain)),...original.slice(2)];
    }
    const [outline,,height,,,,,id] = record;
    if(id===greenhouseID){
      greenhouse(addStructure,outline,surface,ringWall,drawRoof)
      continue
    }
    const parts = data.parts[id];
    if(id==='w180508492')record=[outline.filter(([x])=>x < -6),...record.slice(1)];
    addStructure(id,outline,batches=>{
      if(id==='w180508452')return museum(batches,drawRoof)
      if(id==='w51724699')return recreation(batches,outline,16,scene,drawRoof,ringWall)
      if(id===hallID)return hackerman(batches,surface,drawRoof,ringWall)
      const entry=entries.find(e=>e.id===id)
      if(entry)drawEntry(batches,entry,surface,ringWall)
      if (wings[id]) {
        for(const wing of splitRoof(record,clipToBox))building(batches,wing.record,wing.top,undefined,wing)
        return
      }
      if (!parts) {
        building(batches,record);
        return;
      }
      const level = id==='w180508492'?gilmanBase:surface(...average(outline));
      const mainTop=eaves[id]??(level+(id==='w180508492'?12.9:height-.23))
      // Jenkins–Mergenthaler has a U-shaped upper storey, but the lower
      // storey closes across the north face under the flat roof. Omit only
      // the projecting west loading dock, which drawDock builds separately.
      if(id==='w965755599')record=[outline.filter(([x])=>x>=4),...record.slice(1)]
      building(batches,record,mainTop);
      for (const part of parts) {
        if(part[7]==='w992218076')continue
        const floor = part[8] ? level+part[8] : level-1;
        // The parent already supplies all exterior faces up to its eaves.
        // Draw only projecting portions and roofs of overlapping OSM parts.
        const partTop=componentEaves[part[7]]??(level+part[2])
        building(batches,part,partTop,Math.max(floor,Math.min(mainTop,partTop)));
      }
    });
  }
  addStructure('hopkins-cafe',[[131,-193.45]],B=>dining(B,scene))
  for(const f of data.steps.spans)addStructure(f.id,f.cut.outline,B=>drawSteps(B,f))
  for(const span of data.bridges.spans)addStructure(span.id,[],B=>drawSpan(B,span,surface,tiles))
  addStructure('east-gate',[[270,92]],B=>signs(scene,surface,B,ink))
  addStructure('garden-walls',[[0,0]],B=>siteWalls(B,data.walls.filter(([id])=>id!==323156044),surface))
  addStructure('brody-plaza',[[132,116]],B=>drawBrody(B,tiles))
  addStructure('mergenthaler-dock',[[-4,23]],B=>drawDock(B,tiles))
  addStructure('gilman-terrace',[[0,74]],B=>{
    const {floor,finish}=masonryKit(B,gilmanPoint,tiles)
    for(const [l,r,a,b,y] of gilmanPaving){
      floor(l,r,a,b,y,y-1.45)
    }
    finish()
  })
  addStructure('gilman-tunnel',[[0,74]],B=>gilmanTunnel(B,tiles,surface,scene,ink,texture))
  addStructure('breezeway',[[69,126]],B=>breezeway(B,tiles))
  addStructure('latrobe-ramp',[[12.22,182.4]],B=>drawLatrobe(B,tiles))
  addStructure('ames-court',[[35,144]],amesCourt)
  addStructure('levering-plaza',[[3,169]],B=>leveringPlaza(B,surface))
  for (const record of data.canopies) {
    if(record[1]==='w966518375')continue
    if(record[1]===northWalk){addStructure(northWalk,record[0],B=>drawNorth(B,tiles));continue}
    const [outline,id] = record;
    const clipped = outline.every(insideTerrain) ? outline : clipToBox(outline,west,north,east,south);
    if (clipped.length<3) continue;
    addStructure(id,clipped,batches=>canopy(batches,[clipped,...record.slice(1)],arcades.has(id)?()=>deck:surface));
  }

  const meshes = [];
  for(const kind of kinds){
    const parts=[...cells.values()].filter(p=>p.batches[kind].count)
    const material=materials[kind]
    function add(mesh,ranges){
      mesh.castShadow=kind!=='sash'
      mesh.receiveShadow=true
      mesh.userData.ranges=ranges
      scene.add(mesh)
      meshes.push(mesh)
    }
    if(!multiDraw||parts.length<2){
      for(const p of parts)add(p.batches[kind].mesh(material),p.ranges[kind])
      continue
    }
    // One submission per material. Three culls the buildings separately
    // for the eye and both shadow cameras. Ranges still index the combined
    // vertex buffer in insertion order for picking and the survey tools.
    const size=parts.reduce((n,p)=>n+p.batches[kind].count,0)
    const mesh=new THREE.BatchedMesh(parts.length,size*3,0,material)
    const ranges=[]
    let offset=0
    for(const p of parts){
      const {geometry}=p.batches[kind].mesh(material)
      if(kind==='solid')geometry.deleteAttribute('uv')
      mesh.addInstance(mesh.addGeometry(geometry))
      for(const {id,end} of p.ranges[kind])ranges.push({id,end:end+offset})
      offset+=p.batches[kind].count
      delete p.batches[kind]
    }
    add(mesh,ranges)
  }
  return meshes;
}
