import * as THREE from 'three';

export const paint = hex => new THREE.Color(hex);
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const jitter = (x, z) => (Math.sin(x * 13.485 + z * 78.319) * 43758.5453 % 1 + 1) % 1;
const v2 = ([x, z]) => new THREE.Vector2(x, z);

export class Batch {
  positions = [];
  colors = [];
  uvs = [];
  constructor(textured = true) { this.textured = textured; }
  get count() { return this.positions.length / 9; }
  triangle(a, b, c, color, uv) {
    this.positions.push(...a, ...b, ...c);
    if (this.textured && uv) this.uvs.push(...uv[0], ...uv[1], ...uv[2]);
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b);
  }
  quad(a, b, c, d, color, uv) {
    this.triangle(a, b, c, color, uv && [uv[0], uv[1], uv[2]]);
    this.triangle(c, d, a, color, uv && [uv[2], uv[3], uv[0]]);
  }
  mesh(material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.uvs.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }
}

export function fill(batch, outer, holes, at, color, maxEdge = 0, uv) {
  const faces = THREE.ShapeUtils.triangulateShape(outer.map(v2), holes.map(ring => ring.map(v2)));
  const points = outer.concat(...holes);
  function tile(a, b, c) {
    const length = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    if (maxEdge) {
      const ab = length(a, b), bc = length(b, c), ca = length(c, a);
      if (Math.max(ab, bc, ca) > maxEdge * maxEdge) {
        if (ab >= bc && ab >= ca) { const m = mid(a, b); tile(a, m, c); tile(m, b, c); }
        else if (bc >= ca) { const m = mid(b, c); tile(a, b, m); tile(a, m, c); }
        else { const m = mid(c, a); tile(a, b, m); tile(m, b, c); }
        return;
      }
    }
    batch.triangle(at(a), at(c), at(b), color, uv && [uv(a), uv(c), uv(b)]);
  }
  for (const [a, b, c] of faces) tile(points[a], points[b], points[c]);
}

