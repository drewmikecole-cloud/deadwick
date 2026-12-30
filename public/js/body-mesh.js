import * as T from '../vendor/three.module.js';

// Original mesh generated from a smooth union of anatomical volumes in bind pose.
// A single surface runs across shoulders, elbows, hips, knees and ankles.
const cache = new Map();
const corners = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const cells = [[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
const clamp = (n) => Math.max(0, Math.min(1, n));
export const ease = (n) => { const u = clamp(n); return u * u * (3 - 2 * u); };
const union = (a, b, blend) => Math.min(a, b) - Math.max(0, blend - Math.abs(a - b)) ** 2 / (4 * blend);
const oval = (x, y, z, sx, sy, sz) => (Math.hypot(x / sx, y / sy, z / sz) - 1) * Math.min(sx, sy, sz);
const segment = (x, y, z, ax, ay, bx, by, a, b, depth = 1) => {
  const dx = bx - ax, dy = by - ay;
  const f = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(x - ax - f * dx, y - ay - f * dy, z / depth) - (a + (b - a) * f);
};

export function bodyMesh(build, garment) {
  const key = `${build}:${garment}`;
  if (cache.has(key)) return cache.get(key);
  const wide = [.91, 1, 1.14][build] ?? 1, coat = garment === 1, hoodie = garment === 0;
  const shoulder = .205 * wide, hip = .096 * wide;
  function surface(x, y, z) {
    const a = Math.abs(x);
    let distance = oval(x, y - 1.22, z, .218 * wide, .302, .126 + (hoodie ? .017 : 0));
    distance = union(distance, oval(x, y - .96, z + .008, (coat ? .216 : .176) * wide, coat ? .245 : .16, .123), .09);
    distance = union(distance, segment(x,y,z,0,1.43,0,1.59,.079,.059,.86), .045);
    const arm = segment(a,y,z,shoulder,1.425,shoulder+.115,1.165,.094,.064,.87);
    const sleeve = segment(a,y,z,shoulder+.115,1.165,shoulder+.218,.928,.064,.042,.89);
    const hand = oval(a - shoulder - .236, y - .876, z - .003, .046, .073, .033);
    const upper = segment(a,y,z,hip,.894,hip+.017,.47,.106,.072,1.03);
    const lower = segment(a,y,z,hip+.017,.47,hip+.028,.104,.071,.049,1.03);
    const foot = Math.max(-y, oval(a-hip-.028,y-.069,z-.052,.074,.071,.139));
    distance = union(distance, union(union(arm,sleeve,.04),hand,.029), .065);
    return union(distance, union(union(upper,lower,.04),foot,.041), .052);
  }
  const origin = [-.62,-.026,-.26], step = .022, nx = 57, ny = 78, nz = 27;
  const index = (x,y,z) => (y * nz + z) * nx + x;
  const values = new Float32Array(nx * ny * nz);
  for (let y=0;y<ny;y++) for (let z=0;z<nz;z++) for (let x=0;x<nx;x++)
    values[index(x,y,z)] = surface(origin[0]+x*step,origin[1]+y*step,origin[2]+z*step);
  const positions=[], indices=[], weights=[], normals=[], triangles=[], lookup=new Map();
  function edge(a,b) {
    const key = a.id < b.id ? a.id * values.length + b.id : b.id * values.length + a.id;
    if (lookup.has(key)) return lookup.get(key);
    const t=a.value/(a.value-b.value);
    const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t, z=a.z+(b.z-a.z)*t, e=.004;
    const normal=new T.Vector3(surface(x+e,y,z)-surface(x-e,y,z),surface(x,y+e,z)-surface(x,y-e,z),surface(x,y,z+e)-surface(x,y,z-e)).normalize();
    const vert=positions.length/3;
    positions.push(x,y,z); normals.push(normal.x,normal.y,normal.z);
    const ax=Math.abs(x), limb=x<0?2:8;
    const armCenter=shoulder+clamp((1.425-y)/.55)*.23;
    const armWeight=Math.max(ease((ax-armCenter+.075)/.085)*ease((y-.75)/.10)*ease((1.59-y)/.12),ease((ax-.30)/.065)*ease((1.14-y)/.12));
    const thighWeight=ease((.95-y)/.21)*(1-armWeight);
    const trunk=1-armWeight-thighWeight, spine=ease((y-.89)/.28);
    const elbow=ease((1.245-y)/.153), wrist=ease((1-y)/.116);
    const knee=ease((.56-y)/.187), ankle=ease((.174-y)/.105);
    const amounts=[
      [0,trunk*(1-spine)],[1,trunk*spine],
      [limb,armWeight*(1-elbow)],[limb+1,armWeight*elbow*(1-wrist)],[limb+2,armWeight*elbow*wrist],
      [limb+3,thighWeight*(1-knee)],[limb+4,thighWeight*knee*(1-ankle)],[limb+5,thighWeight*knee*ankle],
    ].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const total=amounts.reduce((sum,[, amount])=>sum+amount,0);
    indices.push(...amounts.map(([joint])=>joint)); weights.push(...amounts.map(([, amount])=>amount/total));
    lookup.set(key,vert);
    return vert;
  }
  function tri(a,b,c) {
    const p=a*3,q=b*3,r=c*3;
    const x=positions[q]-positions[p],y=positions[q+1]-positions[p+1],z=positions[q+2]-positions[p+2];
    const u=positions[r]-positions[p],v=positions[r+1]-positions[p+1],w=positions[r+2]-positions[p+2];
    if ((y*w-z*v)*normals[p]+(z*u-x*w)*normals[p+1]+(x*v-y*u)*normals[p+2] < 0) triangles.push(a,c,b);
    else triangles.push(a,b,c);
  }
  for (let y=0;y<ny-1;y++) for (let z=0;z<nz-1;z++) for (let x=0;x<nx-1;x++) {
    const ids=corners.map(([i,j,k])=>index(x+i,y+j,z+k));
    const mask=ids.reduce((count,id)=>count+(values[id]<0),0);
    if (!mask || mask===8) continue;
    const points=corners.map(([i,j,k],n)=>({id:ids[n],value:values[ids[n]],x:origin[0]+(x+i)*step,y:origin[1]+(y+j)*step,z:origin[2]+(z+k)*step}));
    for (const cell of cells) {
      const inside=cell.filter((i)=>points[i].value<0), outside=cell.filter((i)=>points[i].value>=0);
      if (!inside.length || !outside.length) continue;
      const hit=(i,j)=>edge(points[i],points[j]);
      if (inside.length===1) tri(...outside.map((i)=>hit(inside[0],i)));
      else if (outside.length===1) tri(...inside.map((i)=>hit(outside[0],i)));
      else {
        const [a,b,c,d]=inside.flatMap((i)=>outside.map((j)=>hit(i,j)));
        tri(a,b,c); tri(b,d,c);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geometry.setIndex(triangles);
  cache.set(key,geometry);
  return geometry;
}
