// The dead. Every body part of every zombie is drawn in one go; the pose is worked out here, joint by joint.
import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';
import { KINDS, push, clear } from './rules.js';

const PI = Math.PI, SKIN = '#6f8560', RAW = '#5a1512', BONE = '#a89f80', SHIRT = '#d8d8d8', cap = (r, l) => new T.CapsuleGeometry(r, l, 5, 10);
const SHIRTS = ['#6d3b34', '#39506b', '#5d6640', '#77736a', '#3a3a44', '#8a6f45', '#54405f'], PANTS = ['#2f3542', '#4a4134', '#26282b', '#3f4a3a'], TONES = ['#ffffff', '#dfe8d2', '#e8dcc6', '#c8d6c4'];

function parts() {
  const make = (fn) => { const k = new Kit(); fn(k); return k.geometry(); };
  return {
    torso: make((k) => { k.add('#555', cap(.135, .12), 0, .02, 0, { rz: PI / 2, s: [1, 1, .85] }).add(SHIRT, cap(.165, .16), 0, .22, 0, { s: [1.02, 1, .74] }).ball(SHIRT, .235, 0, .42, -.01, [1, .86, .7], 14).add(SHIRT, cap(.085, .3), 0, .53, -.01, { rz: PI / 2 }).add(SKIN, cap(.058, .1), 0, .64, .02, { rx: .25 }); k.ball(RAW, .12, .1, .3, .085, [1, 1.15, .6]); for (let i = 0; i < 3; i++) k.add(BONE, new T.TorusGeometry(.085, .012, 5, 10, 2.4), .1, .245 + i * .055, .1, { rx: PI / 2, rz: -.5 }); k.box('#8f8f8f', .015, .3, .012, 0, .4, .152).box('#a0a0a0', .13, .05, .02, -.07, .56, .1, { rz: .4 }).box('#a0a0a0', .13, .05, .02, .07, .56, .1, { rz: -.4 }); for (let i = 0; i < 7; i++) k.add(i % 2 ? SHIRT : '#b5b5b5', new T.ConeGeometry(.045, .13, 4), Math.cos(i * .9) * .15, .05, Math.sin(i * .9) * .11, { rx: PI }); }),
    head: make((k) => { k.ball(SKIN, .118, 0, .16, 0, [.92, 1.1, 1.04], 16).add(SKIN, cap(.062, .06), 0, .075, .055, { rx: -.35, s: [1.15, 1, .9] }).box('#2a0f0d', .085, .035, .03, 0, .085, .108); for (let i = 0; i < 5; i++) k.box(BONE, .012, .02, .012, -.03 + i * .015, .1, .117).box(BONE, .012, .016, .012, -.03 + i * .015, .073, .113); for (const e of [-1, 1]) k.ball('#1c1a17', .032, e * .043, .175, .094, [1, .9, .6]).ball(SKIN, .03, e * .108, .15, -.005, [.4, 1, .7], 8).ball('#5d7050', .04, e * .06, .125, .075, [1, .8, .7], 8); k.add('#5d7050', new T.ConeGeometry(.02, .05, 5), 0, .14, .122, { rx: -.3 }).ball('#2c2620', .121, 0, .195, -.022, [.95, .95, 1], 14).ball(RAW, .05, .07, .235, .05, [1, .7, 1], 8); for (let i = 0; i < 8; i++) k.box('#2c2620', .03, .09, .012, -.09 + i * .026, .13, -.115, { rx: .15 }); }),
    eyes: make((k) => { for (const e of [-1, 1]) k.ball('#ffffff', .0145, e * .043, .175, .111, 1, 8); }),
    arm: make((k) => { k.ball(SHIRT, .08, 0, 0, 0).add(SHIRT, cap(.062, .15), 0, -.11, 0); for (let i = 0; i < 5; i++) k.add('#c0c0c0', new T.ConeGeometry(.03, .08, 4), Math.cos(i * 1.26) * .045, -.22, Math.sin(i * 1.26) * .045, { rx: PI }); }),
    fore: make((k) => { k.add(SKIN, cap(.045, .06), 0, .04, 0).add(SKIN, cap(.041, .19), 0, -.12, 0, { s: [1, 1, .9] }).ball(RAW, .035, .02, -.1, .025, [1, 1.7, .7], 8).box(SKIN, .075, .09, .034, 0, -.29, 0); for (let i = 0; i < 4; i++) k.add('#596b4d', cap(.0095, .06), -.028 + i * .019, -.365, .012, { rx: -.35 }).add('#596b4d', cap(.008, .04), -.028 + i * .019, -.415, .034, { rx: -.8 }); k.add('#596b4d', cap(.011, .05), .045, -.31, .02, { rz: .6 }); }),
    thigh: make((k) => { k.add('#c9c9c9', cap(.085, .27), 0, -.19, 0, { s: [.95, 1, 1] }); }),
    shin: make((k) => { k.ball('#c9c9c9', .072, 0, 0, 0).add('#bdbdbd', cap(.06, .25), 0, -.19, 0).box('#5a4a3c', .1, .075, .24, 0, -.42, .05).box('#1a1815', .105, .025, .25, 0, -.465, .05).ball('#5a4a3c', .05, 0, -.41, .15, [1, .8, 1], 8); for (let i = 0; i < 4; i++) k.add('#9b9b9b', new T.ConeGeometry(.03, .08, 4), Math.cos(i * 1.57) * .045, -.36, Math.sin(i * 1.57) * .045, { rx: PI }); }),
  };
}

const M = new T.Matrix4(), root = new T.Matrix4(), torso = new T.Matrix4(), J = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), S = new T.Vector3(), NONE = new T.Matrix4().makeScale(0, 0, 0), color = new T.Color(), way = { x: 0, z: 0 };
const joint = (out, parent, x, y, z, rx, ry = 0, rz = 0) => out.multiplyMatrices(parent, J.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));

export class Zombies {
  constructor(scene, max, low) {
    this.max = max; this.list = []; const mat = new T.MeshLambertMaterial({ vertexColors: true }), g = parts(); this.mesh = {};
    for (const [k, geo] of Object.entries(g)) { const n = ['arm', 'fore', 'thigh', 'shin'].includes(k) ? max * 2 : max, m = this.mesh[k] = new T.InstancedMesh(geo, k === 'eyes' ? new T.MeshBasicMaterial({ toneMapped: false }) : mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !low && k !== 'eyes'; for (let i = 0; i < n; i++) { m.setMatrixAt(i, NONE); m.setColorAt(i, color.set('#fff')); } scene.add(m); }
    this.slots = Array.from({ length: max }, (_, i) => i);
  }
  get alive() { let n = 0; for (const z of this.list) if (z.health > 0) n++; return n; }
  clear() { for (const z of this.list) this.free(z); this.list = []; }
  free(z) { z.custom?.dispose(); for (const m of Object.values(this.mesh)) for (const i of m.count > this.max ? [z.slot * 2, z.slot * 2 + 1] : [z.slot]) m.setMatrixAt(i, NONE); this.slots.push(z.slot); }
  add(kind, x, z, health, pace) {
    if (!this.slots.length) return null; const k = KINDS[kind], r = Math.random, slot = this.slots.pop(), o = { slot, kind, x, z, yaw: r() * 6, size: k.size * (.95 + r() * .1), wide: kind === 'brute' ? 1.25 : 1, health: health * k.health, full: health * k.health, speed: k.speed * pace * (.85 + r() * .3), damage: k.damage, phase: r() * 6, rise: 0, dead: 0, hit: 0, swing: 0, cool: 0, stuck: 0, voice: 1 + r() * 5, tilt: (r() - .5) * .5, reach: .5 + r() * .9, head: new T.Vector3(x, 1.5, z), away: r() < .5 ? 1 : -1, lx: x, lz: z };
    const shirt = SHIRTS[Math.floor(r() * SHIRTS.length)], pants = PANTS[Math.floor(r() * PANTS.length)], tone = TONES[Math.floor(r() * TONES.length)], set = (m, c) => { for (const i of this.mesh[m].count > this.max ? [slot * 2, slot * 2 + 1] : [slot]) this.mesh[m].setColorAt(i, color.set(c)); this.mesh[m].instanceColor.needsUpdate = true; };
    set('torso', shirt); set('arm', shirt); set('thigh', pants); set('shin', pants); set('head', tone); set('fore', tone); set('eyes', { walker: '#ffd75e', runner: '#ff4a2e', brute: '#ff2bd0' }[kind]); this.list.push(o); return o;
  }
  /** target: { x, z }. bite(zombie) is called when a blow lands; moan(zombie) now and then. */
  step(dt, target, field, solids, { bite, moan }) {
    for (let n = this.list.length - 1; n >= 0; n--) {
      const z = this.list[n]; z.hit = Math.max(0, z.hit - dt * 3.2);
      if (z.health <= 0) { z.dead += dt; if (z.dead > 6) { this.free(z); this.list.splice(n, 1); } else this.pose(z, 0); continue; }
      if (z.rise < 1) { z.rise += dt / (z.kind === 'runner' ? 1 : 1.7); this.pose(z, 0); continue; }
      const dx = target.x - z.x, dz = target.z - z.z, d = Math.hypot(dx, dz) || 1, near = 1.15 + .35 * z.size; z.cool -= dt; z.voice -= dt; if (z.voice < 0) { z.voice = 3 + Math.random() * 7; moan?.(z); }
      if (z.swing > 0) { const before = z.swing; z.swing -= dt / .85; if (before > .45 && z.swing <= .45 && d < near + .5) bite?.(z); if (z.swing <= 0) { z.swing = 0; z.cool = .25; } }
      else if (bite && d < near && z.cool <= 0) z.swing = 1;
      let vx = 0, vz = 0; if (!z.swing && d > near * .8) { if (d < 9 && clear(z.x, z.z, target.x, target.z, solids)) { vx = dx / d; vz = dz / d; } else { field.way(z.x, z.z, way); vx = way.x; vz = way.z; } }
      for (const o of this.list) { if (o === z || o.health <= 0) continue; const ax = z.x - o.x, az = z.z - o.z, a = Math.hypot(ax, az), want = .42 * (z.size + o.size); if (a < want && a > .001) { const k = (want - a) / want * 1.6; vx += ax / a * k; vz += az / a * k; } }
      const limp = .75 + .4 * Math.sin(z.phase * 2) * (z.kind === 'runner' ? .3 : 1), pace = z.speed * limp * (1 - .75 * z.hit); z.x += vx * pace * dt; z.z += vz * pace * dt; push(z, Math.min(.4, .34 * z.size), solids);
      const moved = Math.hypot(z.x - z.lx, z.z - z.lz) / dt; z.lx = z.x; z.lz = z.z; z.phase += dt * (1.2 + moved * 2.3 / z.size);
      const face = z.swing || d < 2.5 ? Math.atan2(dx, dz) : Math.atan2(vx, vz); if (z.swing || vx || vz) { let turn = (face - z.yaw + PI) % (PI * 2); if (turn < 0) turn += PI * 2; z.yaw += (turn - PI) * Math.min(1, dt * 6); }
      this.pose(z, moved);
    }
    for (const m of Object.values(this.mesh)) m.instanceMatrix.needsUpdate = true;
  }
  pose(z, moved) {
    if (z.custom) {
      const { root: model, head, pose } = z.custom;
      model.position.set(z.x, z.dead ? .07 : -.2 * (1 - z.rise), z.z);
      model.rotation.set(-Math.min(1, z.dead * 2) * PI / 2, z.yaw, 0, 'YXZ');
      pose(z.phase / 4, moved > .1 || z.swing ? 'walk' : 'idle');
      head.getWorldPosition(z.head);
      z.head.y += .1 * model.scale.y;
      return;
    }
    const i = z.slot, m = this.mesh, s = z.size, run = z.kind === 'runner', p = z.phase, go = Math.min(1, moved / 1.1), fall = Math.min(1, z.dead * 1.9), f = fall * fall * (3 - 2 * fall), sink = Math.max(0, z.dead - 4.5) * .35, up = z.rise < 1 ? 1 - (1 - z.rise) ** 2 : 1, bob = Math.abs(Math.sin(p)) * .04 * go;
    root.compose(P.set(z.x, (up - 1) * 1.9 * s + .1 * f - sink, z.z), Q.setFromEuler(E.set(-f * PI / 2 * .97 * (z.away > 0 ? 1 : -1), z.yaw, 0, 'YXZ')), S.set(s * z.wide, s, s * z.wide)); E.order = 'XYZ';
    const swing = z.swing ? Math.sin((1 - z.swing) * PI) : 0, lean = (run ? .38 : .17) + swing * .3 - z.hit * .55 + (1 - up) * .3;
    joint(torso, root, 0, .93 + bob, 0, lean, Math.sin(p) * .13 * go + z.hit * z.away * .5, Math.sin(p) * .07 + z.tilt * .25); m.torso.setMatrixAt(i, torso);
    joint(M, torso, 0, .67, .035, -lean * .7 + .12 * Math.sin(p * .7) - z.hit * .5 + f * .4, z.tilt * .5, z.tilt + f * z.away * .5); m.head.setMatrixAt(i, M); m.eyes.setMatrixAt(i, z.health > 0 ? M : NONE); z.head.set(0, .16, 0).applyMatrix4(M);
    for (const e of [0, 1]) {
      const q = e ? 1 : -1, w = Math.sin(p + (e ? PI : 0)), arm = run ? -.5 + w * .9 * go : -(.55 + z.reach * (e ? .8 : 1)) + w * .16, a = arm * (1 - f) - swing * 1.1 * (e ? 1 : .8) - (1 - up) * 1.6 - f * .3;
      joint(M, torso, q * .235, .525, 0, a - lean * .5, 0, q * (.12 + f * .9)); m.arm.setMatrixAt(i * 2 + e, M); const elbow = M.clone(); joint(M, elbow, 0, -.25, 0, -(run ? 1.1 : .35 + .25 * z.reach) * (1 - f * .6) + swing * .3); m.fore.setMatrixAt(i * 2 + e, M);
      const step = -w * (run ? .85 : .42) * go; joint(M, root, q * .095, .93 + bob, 0, step * (1 - f) - f * .15 * q, 0, q * .03 + f * q * .15); m.thigh.setMatrixAt(i * 2 + e, M); const knee = M.clone(); joint(M, knee, 0, -.44, 0, (.1 + Math.max(0, Math.cos(p + (e ? PI : 0))) * (run ? 1.3 : .6) * go) * (1 - f) + f * (e ? .7 : .15)); m.shin.setMatrixAt(i * 2 + e, M);
    }
  }
}
