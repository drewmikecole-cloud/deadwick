// Draws the land around town: mountains, the dry lake and its yacht, the prison grounds and the farms.
import * as T from '../vendor/three.module.js';
import { Kit, canvasTex } from './kit.js';
import { townPaint } from './town.js';
import { coastalLand } from './coast.js';
import { BEACH, BOATS, DOCKS, FARMS, FARM_LANE, HARVEST, HAY, LAKE, PASS, PONDS, PRISON, PRISON_BUS, YACHT, bankAt, bowAt, depth, fenceOf, rise } from './valley.js';

const PI = Math.PI, hash = (n) => { const s = Math.sin(n * 78.233) * 43758.5453; return s - Math.floor(s); };
/** The same paint, but seen from much further away: for things that stand out above the town. */
function farther(material, thick, most) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (q, r) => { before?.call(material, q, r); q.fragmentShader = q.fragmentShader.replace('#include <fog_fragment>', `float haze=max(0.,fogDensity-.0165); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(min(.95,${most.toFixed(3)}+haze*8.),1.-exp(-vFogDepth*(${thick.toFixed(5)}+haze*.42))));`); };
  material.customProgramCacheKey = () => `farther-${thick}-${most}`;
  return material;
}
export const landmarkPaint = farther(townPaint(), .0048, .88);
const put = (kit, parent, material) => { const mesh = new T.Mesh(kit.geometry(), material); mesh.receiveShadow = true; parent.add(mesh); return mesh; };

function mountains(group) {
  const line = []; for (let v = -430; v < -200; v += 9) line.push(v); for (let v = -200; v < 200; v += 4) line.push(v); for (let v = 200; v <= 430; v += 9) line.push(v);
  const n = line.length, jog = (i, j) => (hash(i * 7.3 + j * 131.7) - .5) * 1.6, spots = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = line[i] + jog(i, j), z = line[j] + jog(j + 500, i); spots.push([x, rise(x, z), z]); }
  const position = [], color = [], paint = new T.Color(), tone = new T.Color(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), normal = new T.Vector3();
  const face = (p, q, r) => {
    if (p[1] + q[1] + r[1] <= 0) return;
    a.fromArray(p); b.fromArray(q); c.fromArray(r); normal.subVectors(b, a).cross(c.clone().sub(a)).normalize();
    const y = (a.y + b.y + c.y) / 3, h = hash(a.x * 3.1 + b.z * 1.7), up = normal.y;
    paint.set(h > .5 ? '#6f6a62' : '#7d766a'); if (y < 26 && up > .42) paint.lerp(tone.set('#4d5b34'), .75 * (1 - y / 30)); if (y > 54 + h * 12 && up > .3) paint.set('#e4e9ee'); paint.multiplyScalar(.86 + h * .26);
    for (const v of [a, b, c]) { position.push(v.x, v.y - (v.y <= 0 ? .3 : 0), v.z); color.push(paint.r, paint.g, paint.b); }
  };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = spots[j * n + i], q = spots[j * n + i + 1], r = spots[(j + 1) * n + i], s = spots[(j + 1) * n + i + 1]; face(p, r, q); face(q, r, s); }
  const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3)); geometry.computeVertexNormals();
  group.add(new T.Mesh(geometry, farther(new T.MeshLambertMaterial({ vertexColors: true }), .0036, .8)));
  // pines on the lower slopes
  const k = new Kit(), at = [], M = new T.Matrix4(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0); k.rod('#3a2c20', .16, .24, 1.6, 0, .6, 0, 5); for (let i = 0; i < 3; i++) k.add(i % 2 ? '#2c4230' : '#36503a', new T.ConeGeometry(1.8 - i * .45, 2.9, 6), 0, 2.4 + i * 1.6, 0, { ry: i });
  for (let i = 0; i < 9000 && at.length < 620; i++) { const x = (hash(i + .1) - .5) * 420, z = (hash(i + .7) - .5) * 420, d = depth(x, z); if (d > 1.6 && d < 20) at.push([x, rise(x, z) - .5, z]); }
  const pines = new T.InstancedMesh(k.geometry(), farther(new T.MeshLambertMaterial({ vertexColors: true }), .0062, .9), at.length);
  at.forEach(([x, y, z], i) => { const s = .8 + hash(i * 3.3) * .9; pines.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), turn.setFromAxisAngle(up, i), new T.Vector3(s, s * (.9 + hash(i) * .5), s))); });
  pines.computeBoundingSphere(); group.add(pines);
}

export function pondBanks(group) {
  const kit = new Kit();
  const ripples = canvasTex(256, 256, (canvas) => {
    canvas.fillStyle = '#486e70';
    canvas.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 320; i++) {
      const x = hash(i + .2) * 256, z = hash(i + .7) * 256, w = 6 + hash(i + 1) * 28;
      const line = canvas.createLinearGradient(x, z, x + w, z);
      line.addColorStop(0, '#9ac1b800');
      line.addColorStop(.45, i % 3 ? '#9ac1b83b' : '#233d4d59');
      line.addColorStop(1, '#9ac1b800');
      canvas.fillStyle = line;
      canvas.fillRect(x, z, w, 1);
    }
  });
  const water = new T.MeshLambertMaterial({ map: ripples, color: '#92afaa' });
  for (const { x, z, rx, rz } of PONDS) {
    const flat = new T.CircleGeometry(1, 48).rotateX(-PI / 2);
    kit.add('#695f44', flat, x, -.011, z, { s: [rx + 2.4, 1, rz + 2.4], pat: 4 });
    const pool = new T.Mesh(flat, water);
    pool.scale.set(rx, 1, rz);
    pool.position.set(x, .018, z);
    group.add(pool);
    for (let i = 0; i < 44; i++) {
      const a = i / 44 * 2 * PI, px = x + Math.cos(a) * (rx + .35), pz = z + Math.sin(a) * (rz + .35);
      if (Math.abs(pz - z) < 3 || i % 7 < 2) continue;
      for (let stem = 0; stem < 3; stem++) kit.rod(stem % 2 ? '#78814c' : '#5c7145', .015, .025, .36 + hash(i + stem) * .5, px + stem * .15, .27, pz + stem * .12, 5, { rz: stem * .13 });
      kit.ball('#80786a', .31 + hash(i) * .27, px - .2, .13, pz, [1.4, .65, 1], 7);
    }
  }
  put(kit, group, landmarkPaint);
}

function lake(group) {
  const kit = new Kit(), { x, z, rx, rz, bank } = LAKE;
  kit.add('#a08f70', new T.CircleGeometry(1, 72).rotateX(-PI / 2), x, -.022, z, { s: [rx + 1, 1, rz + 1], pat: 4 }).add('#83765c', new T.CircleGeometry(1, 48).rotateX(-PI / 2), x + 8, -.014, z, { s: [rx * .62, 1, rz * .55], pat: 4 });
  for (let i = 0; i < 90; i++) { const a = hash(i) * PI * 2, r = Math.sqrt(hash(i + 40)) * .92; if (Math.abs(x + Math.cos(a) * rx * r - YACHT.x - 8) < 46 && Math.abs(Math.sin(a) * rz * r) < 13) continue; kit.ball(i % 3 ? '#8b8172' : '#6e675c', .1 + hash(i + 9) * .24, x + Math.cos(a) * rx * r, .04, z + Math.sin(a) * rz * r, [1, .55, 1.2], 6); }
  put(kit, group, landmarkPaint);
  // the banks: a ring of earth that sinks away at the ramps
  const round = 220, wide = 8, position = [], color = [], index = [], paint = new T.Color();
  for (let i = 0; i <= round; i++) for (let j = 0; j <= wide; j++) {
    const a = i / round * PI * 2, dx = Math.cos(a), dz = Math.sin(a), r = 1 / Math.hypot(dx / rx, dz / rz) + j / wide * bank, px = x + dx * r, pz = z + dz * r, y = bankAt(px, pz);
    position.push(px, y + (j && j < wide ? .015 : -.05), pz); paint.set(j < 3 ? '#8f7e60' : j < 6 ? '#6f6845' : '#46532f').multiplyScalar(.55 + hash(i * 9 + j) * .16); color.push(paint.r, paint.g, paint.b);
    if (i < round && j < wide) { const p = i * (wide + 1) + j; index.push(p, p + 1, p + wide + 1, p + 1, p + wide + 2, p + wide + 1); }
  }
  const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3)); geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
  const ring = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); ring.receiveShadow = true; group.add(ring);
  // docks and small boats, high and dry
  const wood = new Kit();
  for (const { x: dx, z: dz, w, d } of DOCKS) {
    wood.box('#7d6446', w, .12, d, dx, 1.62, dz, { pat: 1 }); for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) wood.rod('#54422f', .13, .16, 2.5, dx + s * (w / 2 - .1), 1.2, dz - d / 2 + i * d / 5, 7);
    wood.add('#c4502f', new T.TorusGeometry(.34, .09, 8, 16), dx + w / 2 + .06, 1.3, dz + d * .3, { ry: PI / 2 });
  }
  BOATS.forEach(([bx, bz, along], n) => wood.at(bx, 0, bz, along ? PI / 2 : 0, (k) => {
    const hull = ['#3f6a7a', '#a8483a', '#d9d5c6', '#4d6b4a', '#c08a3a'][n];
    k.at(0, .05, 0, 0, (q) => { for (let i = 0; i < 8; i++) { const w = [1.6, 2, 2.15, 2.15, 2.05, 1.75, 1.25, .6][i]; q.box(hull, w, .75, .81, 0, .55, -2.8 + i * .8, { rz: .1 }).box('#ece6d4', w + .1, .12, .81, .08, .98, -2.8 + i * .8, { rz: .1 }).box('#4b3a2a', Math.max(.2, w - .3), .03, .8, .08, 1.05, -2.8 + i * .8, { rz: .1 }); } q.box('#2b3236', .4, .75, .35, 0, 1.15, -3.3); if (n % 2) q.box('#ece6d4', 1.3, 1, 1.5, .1, 1.5, 0, { rz: .1 }).box('#27343c', 1.34, .45, 1.2, .12, 1.65, 0, { rz: .1 }); });
  }));
  put(wood, group, landmarkPaint);
}

/** The straight part of the hull is the building's own walls; this is everything else of the ship. */
export function yachtShip(group) {
  const kit = new Kit(), { x, z, w, d, h, bow, stern } = YACHT, left = x - w / 2, right = x + w / 2, white = '#eceee9', navy = '#22354a', wood = '#9a7450', glass = '#1d2b35', steel = '#b6bdbf', side = d / 2;
  // stained low down, where the water used to stand
  for (const s of [-1, 1]) {
    for (const [from, to] of [[left, x - 2.2], [x + 2.2, right]]) kit.box(navy, to - from, 1.5, .1, (from + to) / 2, .75, z + s * (side + .2)).box('#8f7b56', to - from, .28, .12, (from + to) / 2, 1.62, z + s * (side + .2)).box('#b03a2e', to - from, .2, .12, (from + to) / 2, 1.95, z + s * (side + .2));
    kit.box(white, 4.4, h - 2.7, .5, x, (h + 2.7) / 2, z + s * side).box(white, w, 1.5, .7, x, h + .35, z + s * (side + .32), { rx: s * .16 }).box(wood, w, .1, .34, x, h + 1.13, z + s * (side + .46));
    for (const e of [-1, 1]) kit.box(steel, .18, 2.75, .7, x + e * 2.1, 1.37, z + s * side);
    kit.box(steel, 4.3, .2, .7, x, 2.76, z + s * side).box('#3b4448', 3.9, .07, 2.6, x, .03, z + s * (side + 1.4)).box('#c9a53c', 3.9, .075, .16, x, .035, z + s * (side + 2.6)); // the boarding door, folded down
    for (let i = 0; i < 15; i++) { const px = left + 2.2 + i * (w - 4.4) / 14; if (Math.abs(px - x) < 3) continue; kit.rod(steel, .46, .46, .16, px, 3.6, z + s * (side + .14), 18, { rx: PI / 2 }).rod(glass, .36, .36, .18, px, 3.6, z + s * (side + .15), 18, { rx: PI / 2 }); kit.box(glass, 2.7, .85, .1, px, 5.5, z + s * (side + .17)); }
  }
  // the bow: ribs of the hull, joined into one surface, leaning forward as they rise
  const steps = 16, tall = [0, 1.5, 1.8, h - .4, h + 1.1], shades = [navy, '#8f7b56', white, white], out = [], tones = [], tint = new T.Color(), point = (i, k, s) => { const u = i / steps, y = tall[k], lean = 1 + y / h * .22, flare = .72 + .32 * Math.min(1, y / h); return [right + u * bow * lean, y, z + s * Math.max(.05, bowAt(u * bow) * (u === 0 ? 1.03 : 1 - (1 - flare) * Math.min(1, u * 3)))]; };
  for (const s of [-1, 1]) for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) { const a = point(i, k, s), b = point(i + 1, k, s), c = point(i, k + 1, s), e = point(i + 1, k + 1, s); tint.set(shades[k]); for (const v of s > 0 ? [a, b, c, b, e, c] : [a, c, b, b, c, e]) { out.push(...v); tones.push(tint.r, tint.g, tint.b); } }
  const deck = (i) => [point(i, 4, -1), point(i, 4, 1)]; tint.set('#b08b62'); for (let i = 0; i < steps; i++) { const [a, b] = deck(i), [c, e] = deck(i + 1); for (const v of [a, b, c, b, e, c]) { out.push(v[0], h + .2, v[2]); tones.push(tint.r, tint.g, tint.b); } }
  const shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(out, 3)); shell.setAttribute('color', new T.Float32BufferAttribute(tones, 3)); shell.computeVertexNormals(); shell.setAttribute('pat', new T.Float32BufferAttribute(new Float32Array(out.length / 3), 1));
  const front = new T.Mesh(shell, landmarkPaint.clone()); front.material.side = T.DoubleSide; farther(front.material, .0048, .88); front.material.onBeforeCompile = landmarkPaint.onBeforeCompile; front.receiveShadow = true; group.add(front);
  for (const s of [-1, 1]) kit.rod(steel, .3, .3, .5, right + 13, 5, z + s * 6.2, 12, { rx: PI / 2 }).box('#4b5458', .28, 1.9, .3, right + 13.2, 4, z + s * 6.45).box('#4b5458', 1.5, .3, .3, right + 13.2, 3.1, z + s * 6.5);
  for (let i = 0; i < 16; i++) kit.add('#5a6266', new T.TorusGeometry(.2, .06, 5, 10), right + 14 + i * .32, Math.max(.1, 3 - i * .3), z - 6.8 - i * .12, { ry: i % 2 ? PI / 2 : 0 });
  // the stern: transom, bathing platform and stairs
  kit.box(white, .5, h + .9, d + .1, left - .1, (h + .9) / 2, z).box(navy, .6, 1.5, d + .2, left - .12, .75, z).box('#3a4a55', .3, 3.4, 8, left - .35, 3, z).box(white, stern, 1, d - 2, left - stern / 2, .5, z).box(wood, stern, .12, d - 2, left - stern / 2, 1.06, z, { pat: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) kit.box(white, .5, .16, 1.5, left - 2.8 + i * .3, 1.3 + i * .68, z + s * 6.6);
  // decks, one on top of the other
  kit.box(wood, w, .16, d + .3, x, h + .12, z, { pat: 1 });
  let y = h + .2;
  for (const [cx, cw, cd, ch] of [[x - 2, 50, 14.6, 3.2], [x - 3, 40, 12.6, 3], [x - 1, 27, 10.4, 2.8]]) {
    kit.box(white, cw, ch, cd, cx, y + ch / 2, z).box(glass, cw + .08, ch * .46, cd + .08, cx, y + ch * .55, z).box(white, cw + 5.5, .3, cd + 2.2, cx - 1.2, y + ch + .05, z).box(wood, cw + 5, .05, cd + 1.8, cx - 1.2, y + ch + .22, z, { pat: 1 });
    for (let i = 0; i <= Math.floor(cw / 3); i++) for (const s of [-1, 1]) kit.box(white, .3, ch * .5, .1, cx - cw / 2 + i * 3, y + ch * .55, z + s * (cd / 2 + .06));
    for (const s of [-1, 1]) for (const t of [.55, 1.05]) kit.box(steel, cw + 5.2, .05, .05, cx - 1.2, y + ch + .2 + t, z + s * (cd / 2 + 1));
    for (let i = 0; i <= 18; i++) for (const s of [-1, 1]) kit.box(steel, .05, 1.05, .05, cx - 1.2 - (cw + 5) / 2 + i * (cw + 5) / 18, y + ch + .72, z + s * (cd / 2 + 1));
    kit.box(white, 3, ch * .95, cd * .8, cx + cw / 2 + .7, y + ch * .45 + .65, z, { rz: .5 }).box(glass, 2.6, ch * .5, cd * .72, cx + cw / 2 + 1.25, y + ch * .55 + .65, z, { rz: .5 });
    y += ch + .2;
  }
  kit.box(white, 9, 2.6, 7, x + 6, y + 1.3, z).box(glass, 9.1, 1.2, 7.1, x + 6, y + 1.55, z).box(white, 11.5, .3, 8.6, x + 6, y + 2.75, z); // the bridge
  for (const s of [-1, 1]) { kit.box(navy, 4.2, 4.4, 1.7, x - 7, y + 1.9, z + s * 2.3, { rz: .16 }).box('#c9a53c', 4.4, .4, 1.8, x - 7.2, y + 3, z + s * 2.3, { rz: .16 }); for (let i = 0; i < 3; i++) kit.ball('#d9722c', .95, x - 14 + i * 9, h + 5.1, z + s * 8.6, [2.3, .85, .95], 14).box(white, 4, .16, 1.5, x - 14 + i * 9, h + 5.3, z + s * 8.6); }
  kit.box(steel, .35, 6, .35, x + 3, y + 5.6, z).box(steel, .25, .2, 5, x + 3, y + 7, z).box(white, .5, .4, 3.4, x + 3, y + 5.4, z, { ry: .5 }).ball(white, .95, x + 6, y + 3.7, z + 2, 1, 16).ball(white, .95, x + 6, y + 3.7, z - 2, 1, 16).ball('#c0392b', .16, x + 3, y + 8.7, z);
  // a helicopter pad in front, a drained pool and loungers behind
  kit.rod('#4a5459', 5.6, 5.6, .5, right + 4.5, h + .6, z, 36).add('#e9e2cf', new T.RingGeometry(4.5, 4.85, 36).rotateX(-PI / 2), right + 4.5, h + .87, z); for (const s of [-1, 1]) kit.box('#e9e2cf', .5, .02, 3.6, right + 4.5 + s * 1.1, h + .87, z); kit.box('#e9e2cf', 2, .02, .5, right + 4.5, h + .87, z);
  kit.box('#dfe6e4', 5, .5, 6.5, left + 3.6, h + .4, z).box('#6fa5b0', 4.3, .05, 5.7, left + 3.6, h + .66, z); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) kit.box('#d9d2bd', 1.9, .16, .7, left + 2 + i * 2.6, h + .5, z + s * 5.4).box('#d9d2bd', .7, .14, .7, left + 1.1 + i * 2.6, h + .75, z + s * 5.4, { rz: -.7 });
  put(kit, group, landmarkPaint);
  const name = canvasTex(1024, 128, (g) => { g.fillStyle = '#1c2f44'; g.font = 'italic 700 92px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('The Meridian Star', 512, 66, 980); });
  for (const s of [-1, 1]) { const plate = new T.Mesh(new T.PlaneGeometry(13, 1.6), new T.MeshLambertMaterial({ map: name, transparent: true, depthWrite: false })); plate.position.set(x + 17, h + .42, z + s * (side + .82)); plate.rotation.y = s > 0 ? 0 : PI; plate.rotation.x = s > 0 ? .16 : -.16; group.add(plate); }
}

function prison(group) {
  const kit = new Kit(), wire = new Kit(), { x0, x1, z0, z1, high, gate, towers, court } = PRISON, mx = (x0 + x1) / 2, wall = '#8c8a80', dark = '#4a4f50';
  kit.box('#5d5c55', x1 - x0, .03, z1 - z0, mx, -.005, 0).box('#6e5a45', court.w, .02, court.d, court.x, .016, court.z);
  for (const s of [-1, 1]) {
    kit.box('#ded8c2', court.w - 2, .012, .08, court.x, .03, court.z + s * (court.d / 2 - .8)).box('#ded8c2', .08, .012, court.d - 1.6, court.x + s * (court.w / 2 - 1), .03, court.z).rod('#3d4446', .09, .09, 3.6, court.x + s * 13, 1.8, court.z, 8).box('#ded8c2', .08, 1.1, 1.7, court.x + s * 12.6, 3.4, court.z).add('#c4502f', new T.TorusGeometry(.24, .025, 6, 16).rotateX(PI / 2), court.x + s * 12.2, 3.05, court.z);
  }
  const run = (x, z, w, d) => {
    kit.box(wall, w, high, d, x, high / 2, z, { pat: 0 }).box('#a19f94', w + .2, .3, d + .2, x, high, z).box('#6c6a62', w + .25, .7, d + .25, x, .35, z);
    const long = Math.max(w, d), along = w > d, n = Math.round(long / .9);
    for (let i = 0; i < Math.round(long / 6); i++) { const t = -long / 2 + 3 + i * 6; kit.box('#7c7a70', along ? .5 : 1.15, high, along ? 1.15 : .5, x + (along ? t : 0), high / 2, z + (along ? 0 : t)); }
    for (let i = 0; i < n; i++) wire.add('#a9b0b0', new T.TorusGeometry(.42, .018, 3, 9), x + (along ? (i + .5) / n * long - long / 2 : 0), high + .55, z + (along ? 0 : (i + .5) / n * long - long / 2), { ry: (along ? PI / 2 : 0) + .5 });
  };
  for (const z of [z0, z1]) run(mx, z, x1 - x0, .8); run(x0, 0, .8, z1 - z0); for (const s of [-1, 1]) { const long = z1 - gate; run(x1, s * (gate + long / 2), .8, long); }
  for (const [x, z] of towers) {
    kit.box(wall, 2.4, 8, 2.4, x, 4, z).box(dark, 4.4, .3, 4.4, x, 8.1, z).box('#7d8380', 4, 1, .15, x, 8.8, z - 1.95).box('#7d8380', 4, 1, .15, x, 8.8, z + 1.95).box('#7d8380', .15, 1, 4, x - 1.95, 8.8, z).box('#7d8380', .15, 1, 4, x + 1.95, 8.8, z).box('#22303a', 3.4, 1.3, 3.4, x, 9.9, z).add(dark, new T.ConeGeometry(3.4, 1.5, 4).rotateY(PI / 4), x, 11.4, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box(dark, .16, 2.4, .16, x + a * 1.9, 9.5, z + b * 1.9); kit.rod('#d9d2b0', .4, .28, .5, x + Math.sign(mx - x) * 2.1, 9.6, z - Math.sign(z) * 1.6, 12, { rx: PI / 2 });
  }
  for (const s of [-1, 1]) { const z = s * (gate + 1.4); kit.box(wall, 2.6, 4, 2.4, x1 + 1.6, 2, z).box(dark, 3, .3, 2.8, x1 + 1.6, 4.1, z).box('#22303a', 1.5, 1, 2.5, x1 + 1.6, 2.1, z); for (let i = 0; i < 9; i++) kit.box('#3d4446', .07, 4.4, .07, x1 - .7, 2.2, s * (gate + .4 + i * .32)); }
  kit.box('#a19f94', 1, 1.6, gate * 2 + .4, x1, 5.6, 0).box('#c4502f', .2, .2, 5.4, x1 + 3.4, 3.2, 2.4, { rx: .75 });
  const { x, z, w, d } = PRISON_BUS; // the transport that never got in
  kit.box('#d8d6c9', w, 2.1, d, x, 1.75, z).box('#2b4a6a', w + .04, .4, d + .04, x, 1.2, z).box('#22303a', w - 1.2, .75, d + .06, x + .1, 2.25, z).box('#22303a', .08, 1, d - .5, x - w / 2 - .02, 2.1, z); for (let i = 0; i < 14; i++) kit.box('#7d8380', .05, .8, d + .12, x - w / 2 + 1 + i * .6, 2.25, z); for (const a of [-.32, .32]) for (const s of [-1, 1]) kit.rod('#1c1f20', .5, .5, .3, x + a * w, .5, z + s * (d / 2 - .1), 16, { rx: PI / 2 });
  put(kit, group, landmarkPaint); put(wire, group, landmarkPaint);
  const board = canvasTex(1024, 128, (g) => { g.fillStyle = '#23282a'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#c5b887'; g.lineWidth = 6; g.strokeRect(8, 8, 1008, 112); g.fillStyle = '#eee6c4'; g.font = '700 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BLACKRIDGE STATE PRISON', 512, 66, 960); });
  const plate = new T.Mesh(new T.PlaneGeometry(6.6, .85), new T.MeshLambertMaterial({ map: board })); plate.position.set(x1 + .55, 5.7, 0); plate.rotation.y = PI / 2; group.add(plate);
}

const CROP = {
  corn: { gap: [.95, 1.9], high: 2.1, soil: '#5a4630', draw: (k) => { k.rod('#8a8a45', .025, .035, 2.1, 0, 1.05, 0, 5); for (let i = 0; i < 7; i++) k.at(0, .4 + i * .23, 0, -i * 2.2, (q) => { const c = i % 2 ? '#6f7f38' : '#8b8d45'; q.add(c, new T.PlaneGeometry(.38, .1).rotateX(-PI / 2), .17, .1, 0, { rz: .6 }).add(c, new T.PlaneGeometry(.3, .1).rotateX(-PI / 2), .46, .19, 0, { rz: -.15 }).add(c, new T.CircleGeometry(.055, 3).rotateX(-PI / 2), .68, .06, 0, { rz: -1, s: [4, 1, 1] }); }); k.box('#d3a63c', .09, .28, .09, .08, 1.15, .04, { rz: -.25 }).add('#a8874a', new T.ConeGeometry(.05, .34, 5), 0, 2.2, 0); } },
  wheat: { gap: [.85, .95], high: .9, soil: '#6b5636', draw: (k) => { for (let i = 0; i < 6; i++) k.add(i % 2 ? '#c9a855' : '#b8944a', new T.ConeGeometry(.035, .95, 3), Math.cos(i * 1.05) * .22, .45, Math.sin(i * 1.05) * .22, { rz: Math.cos(i) * .2, rx: Math.sin(i * 2) * .2 }).box('#d8bb6c', .06, .2, .06, Math.cos(i * 1.05) * .27, .92, Math.sin(i * 1.05) * .27); } },
  pumpkin: { gap: [2.3, 2.6], high: .4, soil: '#57452f', draw: (k) => { k.ball('#c9702a', .3, 0, .24, 0, [1, .78, 1], 10).rod('#5b6a34', .03, .045, .16, 0, .5, 0, 5); for (let i = 0; i < 5; i++) k.add('#5a6e38', new T.CircleGeometry(.24, 6).rotateX(-PI / 2), Math.cos(i * 1.3) * .62, .1 + (i % 2) * .06, Math.sin(i * 1.3) * .62, { rz: .25 }); } },
};
function farms(group) {
  const kit = new Kit(), yard = new Kit(), fields = [], up = new T.Vector3(0, 1, 0);
  yard.box('#6a5940', 5, .016, FARM_LANE.z1 - FARM_LANE.z0, FARM_LANE.x, -.012, (FARM_LANE.z0 + FARM_LANE.z1) / 2);
  const sails = [];
  for (const { field, crop, house, barn, side, silo, mill, tractor } of FARMS) {
    const { gap, soil, draw } = CROP[crop], shape = new Kit(), at = [];
    yard.box(soil, field.w, .02, field.d, field.x, -.004, field.z, { pat: 5 }).box('#6a5940', barn.x - FARM_LANE.x + 14, .016, 7, (barn.x + 14 + FARM_LANE.x) / 2, -.009, house.z + side * 10.5);
    draw(shape); let n = 0;
    for (let x = -field.w / 2 + 1; x < field.w / 2 - .8; x += gap[0]) for (let z = -field.d / 2 + 1; z < field.d / 2 - .8; z += gap[1]) { n++; const px = field.x + x + (hash(n) - .5) * .3, pz = field.z + z + (hash(n + .5) - .5) * .4; if (hash(n * 1.7) < .1 || Math.abs(x) < 1.3 || Math.abs(z) < 1.3 || HARVEST.some((one) => Math.hypot(one.x - px, one.z - pz) < 1.3)) continue; at.push([px, pz]); }
    const plants = new T.InstancedMesh(shape.geometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), at.length), M = new T.Matrix4(), q = new T.Quaternion();
    at.forEach(([x, z], i) => { const s = .8 + hash(i * 2.9) * .4; plants.setMatrixAt(i, M.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, i * 1.9), new T.Vector3(s, s, s))); });
    plants.computeBoundingSphere(); plants.receiveShadow = true; group.add(plants); fields.push({ plants, field });
    for (const { x, z, w, d } of fenceOf(field)) { const long = Math.max(w, d), along = w > d; for (const y of [.45, .95]) kit.box('#77654c', along ? long : .06, .12, along ? .06 : long, x, y, z, { pat: 1 }); for (let i = 0; i <= Math.round(long / 3); i++) { const t = -long / 2 + i * long / Math.round(long / 3); kit.box('#63523c', .14, 1.2, .14, x + (along ? t : 0), .6, z + (along ? 0 : t)); } }
    kit.rod('#aeb4b2', 2.2, 2.2, 11, silo.x, 5.5, silo.z, 22).ball('#8f9796', 2.25, silo.x, 11, silo.z, [1, .75, 1], 20); for (let i = 0; i < 9; i++) kit.rod('#8f9796', 2.25, 2.25, .1, silo.x, .8 + i * 1.2, silo.z, 22); for (let i = 0; i < 18; i++) kit.box('#5d6566', .5, .05, .05, silo.x, .6 + i * .6, silo.z + side * 2.35);
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.rod('#6d7476', .05, .08, 9.2, mill.x + a * .5, 4.5, mill.z + b * .5, 6, { rz: a * .055, rx: -b * .055 }); for (let i = 1; i < 6; i++) kit.box('#6d7476', 1.5 - i * .14, .06, .06, mill.x, i * 1.5, mill.z + .6 - i * .05).box('#6d7476', .06, .06, 1.5 - i * .14, mill.x + .6 - i * .05, i * 1.5, mill.z);
    const wheel = new Kit(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; wheel.box('#c5c9c4', .36, 1.5, .03, Math.sin(a) * 1, Math.cos(a) * 1, 0, { rz: -a, ry: .4 }); } wheel.rod('#8a4a35', .16, .16, .4, 0, 0, 0, 10, { rx: PI / 2 }); const sail = put(wheel, group, landmarkPaint); sail.position.set(mill.x, 9.4, mill.z + side * .6); sails.push(sail); kit.box('#8a4a35', .04, .8, 1.6, mill.x, 9.5, mill.z - side * 1.5);
    kit.at(tractor.x, 0, tractor.z, 0, (k) => { k.box('#a8392c', 1, .9, 2.1, 0, 1.05, .75).box('#8c2f25', 1.3, .3, 1.5, 0, .85, -.9).box('#22282b', .7, .15, .6, 0, 1.15, -.9).box('#22282b', .7, .6, .1, 0, 1.45, -1.2).rod('#2b3032', .06, .06, 1.1, .3, 1.95, 1, 7).rod('#2b3032', .22, .22, .04, 0, 1.6, -.25, 12, { rx: .9 }); for (const s of [-1, 1]) k.rod('#1d2021', .82, .82, .4, s * .95, .82, -.95, 20, { rz: PI / 2 }).rod('#d3a63c', .4, .4, .42, s * .95, .82, -.95, 12, { rz: PI / 2 }).rod('#1d2021', .44, .44, .28, s * .72, .44, 1.45, 16, { rz: PI / 2 }).rod('#d3a63c', .2, .2, .3, s * .72, .44, 1.45, 10, { rz: PI / 2 }); });
  }
  HAY.forEach(([x, z], i) => kit.rod('#c2a157', .72, .72, 1.4, x, .72, z, 18, { rx: PI / 2, ry: i * .3 }).rod('#a98843', .42, .42, 1.42, x, .72, z, 14, { rx: PI / 2, ry: i * .3 }));
  put(kit, group, landmarkPaint); put(yard, group, landmarkPaint);
  return ({ x, z }, time) => { for (const sail of sails) sail.rotation.z = time * .7; for (const { plants, field } of fields) plants.visible = Math.hypot(Math.max(0, Math.abs(x - field.x) - field.w / 2), Math.max(0, Math.abs(z - field.z) - field.d / 2)) < 95; };
}

/** Adds it all to a group. Returns what has to be done every frame. */
export function buildLand(group) {
  const ground = new Kit();
  ground.box('#3c4a2a', 860, .02, BEACH.zWater + 430, 0, -.045, (BEACH.zWater - 430) / 2);
  for (let i = 0; i < PASS.points.length - 1; i++) { const [ax, az] = PASS.points[i], [bx, bz] = PASS.points[i + 1], long = Math.hypot(bx - ax, bz - az); ground.box('#6b6048', 5.4, .016, long + 3, (ax + bx) / 2, -.02 + i * .002, (az + bz) / 2, { ry: Math.atan2(bx - ax, bz - az) }); }
  ground.add('#6b6048', new T.CircleGeometry(12, 28).rotateX(-PI / 2), PASS.clearing.x, -.004, PASS.clearing.z);
  for (let i = 0; i < 60; i++) { const [ax, az] = PASS.points[i % 4], [bx, bz] = PASS.points[i % 4 + 1], t = hash(i + 3), s = i % 2 ? 1 : -1, off = 4.4 + hash(i) * 1.6, long = Math.hypot(bx - ax, bz - az); ground.ball(i % 3 ? '#6f6a62' : '#847c6f', .18 + hash(i + 8) * .4, ax + (bx - ax) * t - (bz - az) / long * off * s, .08, az + (bz - az) * t + (bx - ax) / long * off * s, [1, .7, 1.2], 6); }
  put(ground, group, landmarkPaint);
  mountains(group); lake(group); prison(group);
  const moveFarms = farms(group), moveCoast = coastalLand(group);
  return (me, time) => { moveFarms(me, time); moveCoast(me, time); };
}
