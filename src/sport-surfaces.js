import {homewoodMarkings} from './field-markings.js'
const mix = ([x,z],[u,v],t) => [x+(u-x)*t,z+(v-z)*t];

function boxFrame([a,b,c,d]) {
  return (across,along)=>mix(mix(a,d,along),mix(b,c,along),across);
}

function rectangle(frame,left,near,right,far) {
  return [frame(left,near),frame(right,near),frame(right,far),frame(left,far)];
}

// Field linework is built from playing-surface geometry. Heights and colors
// are independent of camera zoom and every stripe keeps its field's ID.
export function footballField(draw, shape, practice=false) {
  const frame = boxFrame(practice ? [shape[0],shape[1],shape[3],shape[6]] :
    [shape[1],shape[6],shape[5],shape[2]]);
  const left=.068, right=.932, first=practice ? .06 : .132, last=practice ? .94 : .868;
  // Cut the infield out of the surround. All eleven pieces share an
  // elevation and only touch at their edges, even at stadium distance.
  draw.turf(shape,[rectangle(frame,left,first,right,last)],practice?'#739b63':'#132d50')
  for (let i=0;i<10;i++) {
    const start=first+(last-first)*i/10, end=first+(last-first)*(i+1)/10;
    const pair=practice?['#6a9565','#60875d']:['#569258','#478051']
    draw.turf(rectangle(frame,left,start,right,end),[],pair[i%2])
  }
  const outline = rectangle(frame,left,practice ? .06 : .044,right,practice ? .94 : .956);
  draw.line([...outline,outline[0]],.23,'#e5eddc');
  for (let i=0;i<=10;i++) {
    const t=first+(last-first)*i/10;
    draw.line([frame(left,t),frame(right,t)],.17,'#e6efe2');
  }
  if(!practice)homewoodMarkings(draw,frame,first,last)
  const yards=practice?50:100
  for (let i=1;i<yards;i++) {
    const t=first+(last-first)*i/yards;
    if (i%5===0) {
      if(!practice&&i%10)draw.line([frame(left,t),frame(right,t)],.105,'#e6efe2')
      continue
    }
    for (const x of [.10,.425,.575,.9]) {
      draw.line([frame(x-.008,t),frame(x+.008,t)],.12,'#cbdcc5');
    }
  }
}

export function baseballField(draw, shape) {
  const center = shape.reduce(([x,z],[a,b])=>[x+a/shape.length,z+b/shape.length],[0,0]);
  const inside = shape.map(p=>mix(center,p,.936));
  draw.area(shape,'#a7594c');
  draw.area(inside,'#739253');

  // The backstop sits at the west corner of the mapped ballpark.
  // The two straight sides locate the direction of each foul line.
  const home = [105,-315];
  const direction = [.996,-.089], cross = [.089,.996];
  const at = (along,wide)=>[home[0]+direction[0]*along+cross[0]*wide,
                            home[1]+direction[1]*along+cross[1]*wide];
  for (let offset=0;offset<150;offset+=16) {
    draw.clippedArea([at(offset,-110),at(offset+8,-110),at(offset+8,110),at(offset,110)],inside,'#81a460');
  }
  const radius = 40.4;
  const fan = [at(-5,0)];
  for (let i=0;i<=24;i++) {
    const angle=-Math.PI*.29+i*Math.PI*.58/24;
    fan.push(at(radius*Math.cos(angle),radius*Math.sin(angle)));
  }
  draw.clippedArea(fan,inside,'#ac5d50');
  const base = 27.432/Math.SQRT2;
  draw.area([at(5,0),at(base,base-4.4),at(base*2-4.6,0),at(base,-base+4.4)],'#769b59');

  const mound = Array.from({length:18},(_,i)=>{
    const angle=i*2*Math.PI/18;
    return at(18.44+Math.cos(angle)*2.65,Math.sin(angle)*2.65);
  });
  draw.area(mound,'#9b5145');
  for (const [along,wide] of [[0,0],[base,base],[base*2,0],[base,-base],[18.44,0]]) {
    draw.area([at(along-.22,wide),at(along,wide-.22),at(along+.22,wide),at(along,wide+.22)],'#f4efdb');
  }
  const boundary = side=>{
    let end=at(0,0);
    for (let t=1;t<120;t+=.5) {
      const point=at(t,t*side);
      if (!draw.inside(point,inside)) break;
      end=point;
    }
    return end;
  };
  for (const side of [-1,1]) draw.line([home,boundary(side)],.16,'#f2f0da');
}

export function tennisCourt(draw, shape) {
  const frame = boxFrame(shape);
  const outline = rectangle(frame,.07,.045,.93,.955);
  draw.line([...outline,outline[0]],.105,'#e9eddb');
  for (const x of [.178,.822]) draw.line([frame(x,.045),frame(x,.955)],.09,'#e9eddb');
  for (const t of [.24,.50,.76]) draw.line([frame(t===.50 ? .07 : .178,t),frame(t===.50 ? .93 : .822,t)],.095,'#e9eddb');
  draw.line([frame(.5,.24),frame(.5,.76)],.085,'#e9eddb');
}
