export const segmentDistance = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = dx * dx + dz * dz;
  const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length)) : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};

export function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], [bx, bz] = ring[i];
    if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
  }
  return inside;
}

export function terrainSurface(grid, data) {
  const { width, height, west, south, east, north, elevations } = grid;
  const [lon, lat] = data.origin, [kx, kz] = data.scale;
  const left = (west - lon) * kx, top = (lat - north) * kz;
  const dx = (east - west) * kx / (width - 1);
  const dz = (north - south) * kz / (height - 1);
  const sample = (i, j) => elevations[j * width + i] - 55;
  return triangleGrid(left, top, dx, dz, width, height, sample);
}

function triangleGrid(left, top, dx, dz, width, height, sample) {
  function y(x, z) {
    const u = Math.max(0, Math.min(width - 1, (x - left) / dx));
    const v = Math.max(0, Math.min(height - 1, (z - top) / dz));
    const i = Math.min(width - 2, Math.floor(u)), j = Math.min(height - 2, Math.floor(v));
    const a = u - i, b = v - j;
    if (a + b <= 1) return sample(i, j) * (1 - a - b) + sample(i + 1, j) * a + sample(i, j + 1) * b;
    return sample(i + 1, j + 1) * (a + b - 1) + sample(i + 1, j) * (1 - b) + sample(i, j + 1) * (1 - a);
  }
  return { left, top, dx, dz, width, height, sample, y };
}

// Nest sub-metre patches on whole grid cells. The outer row interpolates the
// original grid exactly. Only the short approaches pay for extra triangles.
export function refineTerrain(grid, patches) {
  const details=patches.map(([west,north,east,south,n,grade])=>{
    const i0=Math.floor((west-grid.left)/grid.dx), i1=Math.ceil((east-grid.left)/grid.dx)
    const j0=Math.floor((north-grid.top)/grid.dz), j1=Math.ceil((south-grid.top)/grid.dz)
    const left=grid.left+i0*grid.dx,top=grid.top+j0*grid.dz
    const width=(i1-i0)*n+1,height=(j1-j0)*n+1,dx=grid.dx/n,dz=grid.dz/n
    const values=new Float32Array(width*height)
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const x=left+i*dx,z=top+j*dz,raw=grid.y(x,z)
      values[j*width+i]=i&&j&&i<width-1&&j<height-1?grade(x,z,raw):raw
    }
    return {...triangleGrid(left,top,dx,dz,width,height,(i,j)=>values[j*width+i]),
      right:left+dx*(width-1),bottom:top+dz*(height-1),i0,i1,j0,j1}
  })
  const skip=(i,j)=>details.some(d=>i>=d.i0&&i<d.i1&&j>=d.j0&&j<d.j1)
  function y(x,z){
    for(const d of details)if(x>=d.left&&x<=d.right&&z>=d.top&&z<=d.bottom)return d.y(x,z)
    return grid.y(x,z)
  }
  return {...grid,details,skip,y}
}

// Corner elevations miss hollows midway along a facade, especially next to
// steps and below the elevated walks. Sample the length of the wall.
export function wallFoot(a,b,surface){
 const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.42))
 let low=Infinity
 for(let i=0;i<=n;i++)low=Math.min(low,surface(a[0]+dx*i/n,a[1]+dz*i/n))
 return low-.45
}
