// The dead. Each body part is drawn for the whole horde in one go; the pose is worked out here, joint by joint.
import * as T from '../vendor/three.module.js';
import { KINDS, push, clear } from './rules.js';
import { META, baked, clothing, headOf, jointsOf, picture } from './humans.js';
import { painted, CLOTH, HAIR, SKIN } from './characters.js';

const PI = Math.PI, SIZE = .95;
const SHIRTS = ['#8a4a40', '#48658a', '#6f7a4a', '#8b867a', '#4a4a58', '#a5854f', '#694f78'], PANTS = ['#4c5a72', '#6d5f4a', '#3d4146', '#56694f'], TONES = ['#ffffff', '#e6eed8', '#eee2cc', '#d2dfd0'], HAIRS = ['#2b2622', '#4e3a2c', '#6d4a34', '#77736c'];
/** Two casts: the men in hoodies, the women in jackets, with a few faces each. */
const CASTS = [
  { garment: 0, looks: [{ skin: 0, face: 1, hairStyle: 0, unique: 3, age: 0, beard: 1 }, { skin: 2, face: 0, hairStyle: 7, unique: 8, age: 1, beard: 0 }, { skin: 1, face: 2, hairStyle: 1, unique: 14, age: 2, beard: 2 }].map((look) => ({ ...look, sex: 0, body: 1 })) },
  { garment: 2, looks: [{ skin: 0, face: 0, hairStyle: 2, unique: 5, age: 0 }, { skin: 3, face: 2, hairStyle: 2, unique: 12, age: 1 }].map((look) => ({ ...look, sex: 1, body: 1 })) },
];
const PARTS = { torso: ['spine', 'chest', 'clavicle.R', 'clavicle.L'], hips: ['pelvis'], ...Object.fromEntries(['R', 'L'].flatMap((s) => [['arm' + s, ['arm.' + s]], ['fore' + s, ['fore.' + s]], ['hand' + s, ['hand.' + s, 'fingers.' + s, 'tips.' + s]], ['thigh' + s, ['thigh.' + s]], ['shin' + s, ['shin.' + s, 'foot.' + s, 'toe.' + s]]])), head: ['neck', 'head', 'jaw'] };
/** The triangles of a model that belong to some bones, with its small detail merged: cell(x, y, z) is how fine to keep it. */
function carve(source, bones, { cell, zone = null, keep = .34, shape = null } = {}) {
  const ids = new Set(bones.map((name) => META.bones.indexOf(name))), { position, normal, uv, skinIndex, skinWeight } = source.attributes, index = source.index.array, share = new Float32Array(position.count), seen = new Map(), to = new Int32Array(position.count), out = [], from = [];
  for (let i = 0; i < position.count; i++) for (let k = 0; k < 4; k++) if (ids.has(skinIndex.array[i * 4 + k])) share[i] += skinWeight.array[i * 4 + k] / 255;
  const at = (i, k) => position.array[i * 3 + k] + (shape ? shape[i * 3 + k] * .5 : 0);
  for (let i = 0; i < position.count; i++) {
    const fine = cell(at(i, 0), at(i, 1), at(i, 2)), id = [Math.round(at(i, 0) / fine), Math.round(at(i, 1) / fine), Math.round(at(i, 2) / fine), Math.round(uv.getX(i) * 9), Math.round(uv.getY(i) * 9)].join();
    if (!seen.has(id)) { seen.set(id, from.length); from.push(i); }
    to[i] = seen.get(id);
  }
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    if (Math.max(share[a], share[b], share[c]) < keep || zone && !zone(a) || to[a] === to[b] || to[b] === to[c] || to[a] === to[c]) continue;
    out.push(to[a], to[b], to[c]);
  }
  const used = new Map(), place = [], compact = out.map((i) => { if (!used.has(i)) { used.set(i, place.length); place.push(from[i]); } return used.get(i); }), g = new T.BufferGeometry();
  const take = (size, get) => new Float32Array(place.flatMap((i) => Array.from({ length: size }, (_, k) => get(i, k))));
  g.setAttribute('position', new T.BufferAttribute(take(3, at), 3)); g.setAttribute('normal', new T.BufferAttribute(take(3, (i, k) => normal.array[i * 3 + k]), 3)); g.setAttribute('uv', new T.BufferAttribute(take(2, (i, k) => uv.getComponent(i, k)), 2));
  if (source.attributes.zones) g.setAttribute('zones', new T.BufferAttribute(take(4, (i, k) => source.attributes.zones.getComponent(i, k)), 4));
  g.setIndex(compact);
  return g;
}

const M = new T.Matrix4(), root = new T.Matrix4(), torso = new T.Matrix4(), J = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), S = new T.Vector3(), N = new T.Matrix4(), hips = new T.Matrix4(), OFF = new T.Matrix4(), DRAW = new T.Matrix4(), color = new T.Color(), way = { x: 0, z: 0 };
const joint = (out, parent, x, y, z, rx, ry = 0, rz = 0) => out.multiplyMatrices(parent, J.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));

export class Zombies {
  constructor(scene, max, low) {
    this.max = max; this.list = []; this.meshes = [];
    const sick = { value: 1 }, rough = low ? 1.5 : 1, even = (size) => () => size * rough;
    this.casts = CASTS.map(({ garment, looks }) => {
      const heads = looks.map(headOf), { body } = heads[0].who, wear = clothing(body, `wear${garment}`), zones = baked(`wear${garment}.zone`), place = baked(`wear${garment}.place`), kind = garment ? 'jacket' : 'hoodie';
      const cloth = painted(new T.MeshStandardMaterial({ map: picture('cloth-' + kind), normalMap: low ? null : picture(`cloth-${kind}-normal`), roughness: .92, side: T.DoubleSide }), 'cloth', { sick }, ...CLOTH);
      const leather = painted(new T.MeshStandardMaterial({ map: picture('shoes-0'), color: '#6a5d52', roughness: .7 }), 'cloth', { sick }, ...CLOTH);
      const skins = heads.map(({ who }, i) => painted(new T.MeshStandardMaterial({ map: picture(who.texture), color: who.tone, roughness: .6 }), 'skin', { sick, hairTone: { value: new T.Color('#2b2622') }, beard: { value: [0, .42, 1][who.beard] }, shaved: { value: .8 } }, ...SKIN));
      const cast = { joints: Object.fromEntries(META.bones.map((name, i) => [name, jointsOf(body)[i]])), eyeY: heads[0].eyeY, heads: [], parts: {} };
      const add = (geometry, material) => { const mesh = new T.InstancedMesh(geometry, material, max); mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = !low; mesh.setColorAt(0, color.set('#fff')); mesh.count = 0; scene.add(mesh); this.meshes.push(mesh); return mesh; };
      const top = (i) => zones[place[i]] !== 1, legs = (i) => zones[place[i]] === 1;
      cast.parts.torso = [add(carve(wear, PARTS.torso, { cell: even(.012), zone: top }), cloth)]; cast.parts.hips = [add(carve(wear, PARTS.hips, { cell: even(.014), zone: legs }), cloth), add(carve(wear, PARTS.hips, { cell: even(.014), zone: top, keep: .6 }), cloth)];
      for (const s of 'RL') {
        cast.parts['arm' + s] = [add(carve(wear, PARTS['arm' + s], { cell: even(.013), zone: top }), cloth)]; cast.parts['fore' + s] = [add(carve(wear, PARTS['fore' + s], { cell: even(.012), zone: top, keep: .3 }), cloth)];
        cast.parts['hand' + s] = [add(carve(heads[0].skin, PARTS['hand' + s], { cell: even(.0075) }), skins[0])];
        cast.parts['thigh' + s] = [add(carve(wear, PARTS['thigh' + s], { cell: even(.016), zone: legs }), cloth)]; cast.parts['shin' + s] = [add(carve(wear, PARTS['shin' + s], { cell: even(.015), zone: legs, keep: .3 }), cloth), add(carve(clothing(body, 'shoes0'), PARTS['shin' + s], { cell: even(.013) }), leather)];
      }
      heads.forEach((head, i) => {
        const [, snarl] = head.skin.morphAttributes.position, front = head.eyeZ;
        const set = { skin: add(carve(head.skin, PARTS.head, { cell: (x, y, z) => (z > front - .085 && y > head.eyeY - .13 ? .0042 : .012) * rough, shape: snarl.array }), skins[i]), eyes: add(carve(head.eyes, ['head'], { cell: even(.004) }), new T.MeshBasicMaterial({ toneMapped: false })) };
        if (head.hair) set.hair = add(carve(head.hair, PARTS.head, { cell: even(.007), keep: .1 }), painted(new T.MeshStandardMaterial({ map: picture('hair-' + ['short02', 'short04', 'ponytail01'][looks[i].hairStyle]), roughness: .75, side: T.DoubleSide, alphaTest: .35 }), 'hair', { sick, line: { value: 0 }, front: { value: 0 } }, ...HAIR));
        cast.heads.push(set);
      });
      return cast;
    });
  }
  get alive() { let n = 0; for (const z of this.list) if (z.health > 0) n++; return n; }
  clear() { for (const z of this.list) this.free(z); this.list = []; for (const mesh of this.meshes) mesh.count = 0; }
  free(z) { z.custom?.dispose(); }
  add(kind, x, z, health, pace) {
    if (this.list.length >= this.max) return null; const k = KINDS[kind], r = Math.random, any = (list) => list[Math.floor(r() * list.length)], cast = Math.floor(r() * (kind === 'brute' ? 1 : 2));
    const o = { kind, x, z, yaw: r() * 6, size: k.size * (.95 + r() * .1), wide: kind === 'brute' ? 1.25 : 1, health: health * k.health, full: health * k.health, speed: k.speed * pace * (.85 + r() * .3), damage: k.damage, phase: r() * 6, rise: 0, dead: 0, hit: 0, swing: 0, cool: 0, stuck: 0, voice: 1 + r() * 5, tilt: (r() - .5) * .5, reach: .5 + r() * .9, head: new T.Vector3(x, 1.5, z), away: r() < .5 ? 1 : -1, lx: x, lz: z };
    o.dress = { cast, face: Math.floor(r() * CASTS[cast].looks.length), shirt: any(SHIRTS), pants: any(PANTS), tone: any(TONES), hair: any(HAIRS), eyes: { walker: '#ffd75e', runner: '#ff4a2e', brute: '#ff2bd0' }[kind] };
    this.list.push(o); return o;
  }
  /** target: { x, z }. seek(zombie) can give one of them another target. bite(zombie) is called when a blow lands; moan(zombie) now and then. */
  step(dt, prey, field, solids, { bite, moan, seek, route }) {
    for (const mesh of this.meshes) mesh.count = 0; // everybody still here is written in again below
    for (let n = this.list.length - 1; n >= 0; n--) {
      const z = this.list[n]; z.hit = Math.max(0, z.hit - dt * 3.2);
      if (z.health <= 0) { z.dead += dt; if (z.dead > 6) { this.free(z); this.list.splice(n, 1); } else this.pose(z, 0); continue; }
      if (z.rise < 1) { z.rise += dt / (z.kind === 'runner' ? 1 : 1.7); this.pose(z, 0); continue; }
      const target = seek?.(z) ?? prey, dx = target.x - z.x, dz = target.z - z.z, d = Math.hypot(dx, dz) || 1, near = 1.15 + .35 * z.size; z.cool -= dt; z.voice -= dt; if (z.voice < 0) { z.voice = 3 + Math.random() * 7; moan?.(z); }
      if (z.swing > 0) { const before = z.swing; z.swing -= dt / .85; if (target.attack !== false && before > .45 && z.swing <= .45 && d < near + .5) bite?.(z); if (z.swing <= 0) { z.swing = 0; z.cool = .25; } }
      else if (target.attack !== false && bite && d < near && z.cool <= 0) z.swing = 1;
      let vx = 0, vz = 0; if (!z.swing && target !== z && d > near * .8) { if (d < 9 && clear(z.x, z.z, target.x, target.z, solids)) { vx = dx / d; vz = dz / d; } else { (route?.(target) ?? field).way(z.x, z.z, way); vx = way.x; vz = way.z; } }
      for (const o of this.list) { if (o === z || o.health <= 0) continue; const ax = z.x - o.x, az = z.z - o.z, a = Math.hypot(ax, az), want = .42 * (z.size + o.size); if (a < want && a > .001) { const k = (want - a) / want * 1.6; vx += ax / a * k; vz += az / a * k; } }
      const limp = .75 + .4 * Math.sin(z.phase * 2) * (z.kind === 'runner' ? .3 : 1), pace = z.speed * limp * (1 - .75 * z.hit); z.x += vx * pace * dt; z.z += vz * pace * dt; push(z, Math.min(.4, .34 * z.size), solids);
      const moved = Math.hypot(z.x - z.lx, z.z - z.lz) / dt; z.lx = z.x; z.lz = z.z; z.phase += dt * (1.2 + moved * 2.3 / z.size);
      const face = z.swing || d < 2.5 ? Math.atan2(dx, dz) : Math.atan2(vx, vz); if (z.swing || vx || vz) { let turn = (face - z.yaw + PI) % (PI * 2); if (turn < 0) turn += PI * 2; z.yaw += (turn - PI) * Math.min(1, dt * 6); }
      this.pose(z, moved);
    }
    for (const mesh of this.meshes) if (mesh.count) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
  }
  pose(z, moved) {
    if (z.custom) {
      const { root: model, head, pose } = z.custom;
      model.position.set(z.x, z.dead ? .07 : -(z.grave ? 1.7 : .2) * (1 - z.rise), z.z);
      model.rotation.set(-Math.min(1, z.dead * 2) * PI / 2, z.yaw, 0, 'YXZ');
      pose(z.phase / 4, moved > .1 || z.swing ? 'walk' : 'idle');
      head.getWorldPosition(z.head);
      z.head.y += .1 * model.scale.y;
      return;
    }
    const { dress } = z, cast = this.casts[dress.cast], { joints: at, parts } = cast, s = z.size * SIZE, run = z.kind === 'runner', p = z.phase, go = Math.min(1, moved / 1.1), fall = Math.min(1, z.dead * 1.9), f = fall * fall * (3 - 2 * fall), sink = Math.max(0, z.dead - 4.5) * .35, up = z.rise < 1 ? 1 - (1 - z.rise) ** 2 : 1, bob = Math.abs(Math.sin(p)) * .03 * go;
    const put = (meshes, matrix, joint, ...colors) => { OFF.makeTranslation(-joint.x, -joint.y, -joint.z); DRAW.multiplyMatrices(matrix, OFF); meshes.forEach((mesh, i) => { mesh.setMatrixAt(mesh.count, DRAW); mesh.setColorAt(mesh.count, color.set(colors[i] ?? colors[0])); mesh.count++; }); };
    const from = (a, b) => [at[b].x - at[a].x, at[b].y - at[a].y, at[b].z - at[a].z];
    root.compose(P.set(z.x, (up - 1) * 1.9 * s + .13 * f - sink, z.z), Q.setFromEuler(E.set(-f * PI / 2 * .97 * (z.away > 0 ? 1 : -1), z.yaw, 0, 'YXZ')), S.set(s * z.wide, s, s * z.wide)); E.order = 'XYZ';
    const swing = z.swing ? Math.sin((1 - z.swing) * PI) : 0, lean = (run ? .36 : .17) + swing * .3 - z.hit * .55 + (1 - up) * .3, hip = at.pelvis;
    joint(hips, root, hip.x, hip.y - .02 * go + bob, hip.z, lean * .25, Math.sin(p) * .1 * go, 0); put(parts.hips, hips, hip, dress.pants, dress.shirt);
    joint(torso, hips, ...from('pelvis', 'spine'), lean * .75, Math.sin(p) * .05 * go + z.hit * z.away * .5, Math.sin(p) * .07 + z.tilt * .25); put(parts.torso, torso, at.spine, dress.shirt);
    joint(M, torso, ...from('spine', 'neck'), -lean * .7 + .12 * Math.sin(p * .7) - z.hit * .5 + f * .4, z.tilt * .5, z.tilt + f * z.away * .5);
    const face = cast.heads[dress.face]; put([face.skin], M, at.neck, dress.tone); if (face.hair) put([face.hair], M, at.neck, dress.hair); if (z.health > 0) put([face.eyes], M, at.neck, dress.eyes); z.head.set(0, cast.eyeY - at.neck.y, .03).applyMatrix4(M);
    for (const e of [0, 1]) {
      const q = e ? 1 : -1, side = e ? 'L' : 'R', w = Math.sin(p + (e ? PI : 0)), arm = run ? -.5 + w * .9 * go : -(.55 + z.reach * (e ? .8 : 1)) + w * .16, a = arm * (1 - f) - swing * 1.1 * (e ? 1 : .8) - (1 - up) * 1.6 - f * .3;
      joint(M, torso, ...from('spine', 'arm.' + side), a - lean * .5, 0, q * (.06 + f * .9)); put(parts['arm' + side], M, at['arm.' + side], dress.shirt);
      joint(N, M, ...from('arm.' + side, 'fore.' + side), -(run ? 1.1 : .35 + .25 * z.reach) * (1 - f * .6) + swing * .3); put(parts['fore' + side], N, at['fore.' + side], dress.shirt);
      joint(M, N, ...from('fore.' + side, 'hand.' + side), run ? 0 : .4 - swing * .5, 0, -q * .1); put(parts['hand' + side], M, at['hand.' + side], dress.tone);
      const step = -w * (run ? .85 : .42) * go;
      joint(M, hips, ...from('pelvis', 'thigh.' + side), step * (1 - f) - f * .15 * q - lean * .25, 0, q * .02 + f * q * .15); put(parts['thigh' + side], M, at['thigh.' + side], dress.pants);
      joint(N, M, ...from('thigh.' + side, 'shin.' + side), (.1 + Math.max(0, Math.cos(p + (e ? PI : 0))) * (run ? 1.3 : .6) * go) * (1 - f) + f * (e ? .7 : .15)); put(parts['shin' + side], N, at['shin.' + side], dress.pants, '#ffffff');
    }
  }
}
