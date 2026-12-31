// One person: skin, clothes, hair and gear on a shared 26-bone rig, their poses, and what infection does to them.
import * as T from '../vendor/three.module.js';
import { colorsFor } from './campaign.js';
import { HAIRS, META, baked, clothPlaces, clothing, headOf, jointsOf, picture } from './humans.js';

const SIZE = .95; // the source bodies are a little tall for our doors
const GRAIN = `
float hash3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float lump(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);}
float lumps(vec3 p){return lump(p)*.55+lump(p*2.3)*.3+lump(p*5.1)*.15;}
varying vec3 vRest;uniform float sick;`;
/** Adds a few lines of our own to the standard material. Everybody shares the same compiled programs. */
export function painted(material, kind, uniforms, head, body) {
  material.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, uniforms);
    const zones = kind === 'skin';
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;${zones ? 'attribute vec4 zones;varying vec4 vZones;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position;${zones ? 'vZones=zones;' : ''}`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\n${GRAIN}\n${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
  material.customProgramCacheKey = () => 'person-' + kind;
  return material;
}
export const SKIN = [`varying vec4 vZones;uniform vec3 hairTone;uniform float beard,shaved;`, `{
vec3 c=diffuseColor.rgb;c*=mix(1.,.16,step(.474,vMapUv.x)*step(.745,vMapUv.y)*step(vMapUv.x,.604));float fine=hash3(floor(vRest*1500.)),soft=lumps(vRest*60.);
float stubble=vZones.x*beard*smoothstep(.25,.75,fine*.65+soft*.5+beard*.32);c=mix(c,hairTone*(.55+.5*fine),clamp(stubble,0.,.93));
c=mix(c,mix(c,hairTone*.7,.55+.35*fine),vZones.w*shaved);
if(sick>0.){float grey=dot(c,vec3(.35,.5,.15)),blot=lumps(vRest*28.),vein=1.-smoothstep(0.,.05,abs(lumps(vRest*42.+3.)-.5));
c=mix(c,vec3(.80,.86,.72)*(grey*.85+.08),.78*sick);c=mix(c,vec3(.27,.17,.20)*(grey+.35),smoothstep(.52,.78,blot)*.62*sick);c=mix(c,vec3(.24,.27,.30),vein*.32*sick);
c*=1.-vZones.z*.68*sick;c=mix(c,vec3(.17,.10,.10),vZones.y*.6*sick);
float gore=smoothstep(.40,.62,lumps(vRest*vec3(75.,30.,75.)+9.))*max(vZones.x*.8,vZones.y);c=mix(c,vec3(.11,.008,.006),gore*.9*sick);}
diffuseColor.rgb=c;}`];
export const CLOTH = ['', `{
vec3 c=diffuseColor.rgb;c*=.90+.2*lumps(vRest*7.);
if(sick>0.){float dirt=smoothstep(.36,.75,lumps(vRest*6.+4.))+.5*smoothstep(.6,0.,vRest.y);c=mix(c,vec3(.115,.095,.07),clamp(dirt,0.,1.)*.62*sick);
float blood=smoothstep(.57,.61,lumps(vRest*vec3(9.,6.,9.)+11.))*smoothstep(.55,1.15,vRest.y);c=mix(c,vec3(.085,.010,.008),blood*.9*sick);
float rip=abs(lumps(vec3(vRest.x*7.,vRest.y*34.,vRest.z*7.)+2.)-.5);c*=1.-.82*sick*smoothstep(.022,.0,rip)*smoothstep(.56,.62,lumps(vRest*8.+21.));}
diffuseColor.rgb=c;}`];
export const HAIR = [`uniform float line,front;`, `if(line>0.&&vRest.y>line+(vRest.z-front)*.42)discard;diffuseColor.rgb*=1.-.35*sick;`];

const PANTS = ['#5d7591', '#4a4d55', '#8d7d60', '#3d4a5e'], SHIRTS = ['#c9c2b2', '#7f8a8c', '#4d5358'], unitBall = new T.SphereGeometry(1, 28, 18);
/** A soft box, like a stuffed bag. */
function pillow(w, h, d, hard = 3.4) {
  const g = unitBall.clone(), p = g.attributes.position, square = (v) => Math.sign(v) * Math.abs(v) ** (2 / hard);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, square(p.getX(i)) * w / 2, square(p.getY(i)) * h / 2, square(p.getZ(i)) * d / 2);
  g.computeVertexNormals();
  return g;
}
const BIND = new T.Matrix4(), bones_ = [];

export function character(look = {}) {
  const { hair, outfit } = colorsFor(look), garment = look.garment ?? 2, wear = `wear${garment}`, style = look.hairStyle ?? 0, gear = look.gear;
  const head = headOf(look), { who } = head, root = new T.Group(), owned = [], sick = { value: 0 };
  root.scale.setScalar(SIZE);
  // ---- bones: they all point the same way at rest, so turning one about x always swings it forwards or back
  const joints = jointsOf(who.body), bones = META.bones.map((name, i) => {
    const bone = new T.Bone(), parent = META.parents[i];
    bone.name = name; bone.position.copy(joints[i]);
    if (parent < 0) root.add(bone); else { bone.position.sub(joints[parent]); bones_[parent].add(bone); }
    return bones_[i] = bone;
  });
  bones[META.bones.indexOf('head')].scale.setScalar(1.045); // a touch larger than life, so that faces read from a distance
  const bone = (name) => bones[META.bones.indexOf(name)], rest = (name) => joints[META.bones.indexOf(name)];
  const stretch = who.sex && garment ? .011 : .003; // clears the collar
  const skeleton = new T.Skeleton(bones, joints.map(({ x, y, z }) => new T.Matrix4().makeTranslation(-x, -y, -z)));
  bone('neck').position.y += stretch; bone('head').position.y += stretch;
  const round = new T.Sphere(new T.Vector3(0, .9, 0), 1.35);
  function skinned(geometry, material, soft = false) {
    const mesh = new T.SkinnedMesh(geometry, material);
    mesh.bind(skeleton, BIND); mesh.boundingSphere = round; mesh.userData.soft = soft; // soft: hair and lashes, which have no hard outline
    root.add(mesh); owned.push(material);
    return mesh;
  }
  const standard = (options) => new T.MeshStandardMaterial(options), hairTone = new T.Color(who.age === 2 && look.hair !== 4 ? new T.Color(hair).lerp(new T.Color('#aaa9a5'), .6) : hair);
  // ---- skin and face
  const capped = gear === 1, bald = !head.hair;
  const body = skinned(head.skin, painted(standard({ map: picture(who.texture), color: who.tone, roughness: .58 }), 'skin', { sick, hairTone: { value: hairTone }, beard: { value: [0, .42, 1][who.beard] }, shaved: { value: bald ? .8 : .95 } }, ...SKIN));
  const eyeSkin = standard({ map: picture('eye-' + ['brown', 'green', 'blue', 'grey'][who.eyes]), roughness: .12, side: T.DoubleSide });
  skinned(head.eyes, eyeSkin, true);
  const wisps = (map, color, options = {}) => standard({ map: picture(map), color, roughness: .7, transparent: true, depthWrite: false, ...options });
  const brow = skinned(head.brow, wisps('brow-' + who.brow, hairTone.clone().multiplyScalar(.7), { polygonOffset: true, polygonOffsetFactor: -2 }), true);
  const lashes = skinned(head.lashes, wisps('lashes', '#1a1412', { side: T.DoubleSide }), true);
  const faces = [body, brow, lashes];
  const cut = head.eyeY + .052;
  if (head.hair) skinned(head.hair, painted(standard({ map: picture('hair-' + HAIRS[style]), color: hairTone.clone().multiplyScalar(1.35), roughness: .62, side: T.DoubleSide, alphaTest: .3, alphaToCoverage: true }), 'hair', { sick, line: { value: capped ? cut + .03 : 0 }, front: { value: head.eyeZ } }, ...HAIR), true);
  // ---- clothes: one fitted garment per kind, dyed part by part
  const dyed = clothing(who.body, wear).clone(), zones = baked(wear + '.zone'), place = baked(wear + '.place'), dyes = new Uint8Array(place.length * 3);
  const palette = [new T.Color(outfit).multiplyScalar(garment === 1 ? 1.18 : 1.05), new T.Color(PANTS[who.pants]), new T.Color(SHIRTS[who.pants % 3]), new T.Color('#d9d3c2')].map((c) => c.toArray().map((v) => Math.min(255, Math.round(v * 255))));
  for (let i = 0; i < place.length; i++) dyes.set(palette[zones[place[i]]], i * 3);
  dyed.setAttribute('color', new T.BufferAttribute(dyes, 3, true)); owned.push(dyed);
  const kind = ['hoodie', 'coat', 'jacket'][garment];
  const fabric = (options) => painted(standard({ roughness: .88, side: T.DoubleSide, ...options }), 'cloth', { sick }, ...CLOTH);
  skinned(dyed, fabric({ map: picture('cloth-' + kind), normalMap: picture(kind === 'coat' ? 'cloth-jacket-normal' : `cloth-${kind}-normal`), normalScale: new T.Vector2(kind === 'coat' ? .45 : 1, kind === 'coat' ? .45 : 1), vertexColors: true, roughness: kind === 'coat' ? .38 : .88 }));
  skinned(clothing(who.body, 'shoes' + who.shoes), fabric({ map: picture('shoes-' + who.shoes), color: who.shoes ? '#ffffff' : '#75685d', roughness: .6 }));

  // ---- gear, measured against the clothes it sits on
  const cloth = clothPlaces(who.body, wear), chest = bone('chest'), mid = rest('chest');
  const surface = (x, y, side = 1, reach = .024) => { let best = -1; for (let i = 0; i < cloth.length; i += 3) if (Math.abs(cloth[i] - x) < reach && Math.abs(cloth[i + 1] - y) < reach) best = Math.max(best, cloth[i + 2] * side); return best < 0 ? side * .11 : best * side; };
  const canvas = (color) => { const m = fabric({ color, roughness: .93 }); owned.push(m); return m; };
  function hang(geometry, material, x, y, z, turn = 0) {
    const mesh = new T.Mesh(geometry, material); mesh.position.set(x - mid.x, y - mid.y, z - mid.z); mesh.rotation.y = turn; chest.add(mesh); owned.push(geometry);
    return mesh;
  }
  /** A flat strap along points on the body. */
  function strap(points, width, material) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x - mid.x, y - mid.y, z - mid.z))), n = 26, xyz = [], ids = [], p = new T.Vector3(), t = new T.Vector3(), out = new T.Vector3(), side = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      curve.getPointAt(i / n, p); curve.getTangentAt(i / n, t); out.set(p.x * .55, .12, p.z + .001).normalize(); side.crossVectors(t, out).normalize(); out.crossVectors(side, t).normalize();
      for (const [a, b] of [[-1, 0], [-.8, 1], [.8, 1], [1, 0]]) xyz.push(p.x + side.x * a * width / 2 + out.x * b * .009, p.y + side.y * a * width / 2 + out.y * b * .009, p.z + side.z * a * width / 2 + out.z * b * .009);
      if (i) for (let k = 0; k < 3; k++) { const q = (i - 1) * 4 + k; ids.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3)); g.setIndex(ids); g.computeVertexNormals();
    const mesh = new T.Mesh(g, material); chest.add(mesh); owned.push(g);
  }
  const shoulder = rest('arm.L'), top = shoulder.y + .055, wide = shoulder.x * .56;
  const overShoulder = (s, low, back) => [[s * wide * 1.45, low - .15, surface(s * wide * 1.45, low - .15, -1, .05) + .03], [s * wide * 1.62, low - .13, .0], [s * wide * 1.4, low - .1, surface(s * wide * 1.4, low - .1, 1, .05) + .006], [s * wide * .98, low, surface(s * wide * .98, low) + .008], [s * wide, (low + top) / 2 - .02, surface(s * wide, (low + top) / 2 - .02) + .008], [s * wide * .98, top - .06, surface(s * wide * .98, top - .06) + .01], [s * wide * .94, top + .012, .005], [s * wide * .85, top - .06, surface(s * wide * .85, top - .06, -1) - .008], [s * wide * .75, back, surface(s * wide * .75, back, -1) - .02]];
  if (look.bag) { // a backpack that holds something: small, for hiking, or from the army
    const [w, h, d, main, dark, trim] = [, [.27, .36, .15, '#7a3f35', '#5c2f29', '#2c2a28'], [.31, .5, .2, '#3f6470', '#c58a3a', '#2a2f31'], [.36, .58, .24, '#565a3d', '#464a32', '#2f3022']][look.bag], bag = canvas(main), side = canvas(dark), web = canvas(trim), low = mid.y + .02, back = surface(0, low + .06, -1, .09), y = low + h * .1, z = back - d / 2 + .006;
    hang(pillow(w, h, d), bag, 0, y, z); hang(pillow(w * .78, h * .4, d * .42), side, 0, y - h * .2, z - d * .55); hang(pillow(w * .96, h * .22, d * 1.08), side, 0, y + h * .46, z);
    if (look.bag > 1) { hang(pillow(w * .98, .1, .1, 2.2), canvas(look.bag === 2 ? '#8b8f86' : '#6b6a4e'), 0, y - h * .56, z - .01); for (const s of [-1, 1]) hang(pillow(.08, h * .42, d * .7), side, s * w * .54, y - h * .12, z); }
    if (look.bag === 3) for (const s of [-1, 1]) hang(pillow(.11, h * .24, .07), bag, s * .075, y + h * .12, z - d * .56);
    for (const s of [-1, 1]) { hang(pillow(.02, h * .8, .014), web, s * w * .26, y + .02, z - d * .5); strap(overShoulder(s, mid.y - .02, low + .2), .055, web); }
  }
  if (gear === 0 && !look.bag) {
    const bag = canvas('#5b4c39'), trim = canvas('#39352c'), low = mid.y + .02, back = surface(0, low + .06, -1, .09);
    hang(pillow(.29, .43, .17), bag, 0, low + .06, back - .078); hang(pillow(.23, .19, .075), canvas('#6d5b43'), 0, low - .03, back - .172);
    hang(pillow(.27, .10, .185), bag, 0, low + .245, back - .078); hang(pillow(.27, .075, .075, 2.2), canvas('#4b5a4c'), 0, low + .3, back - .1);
    for (const s of [-1, 1]) { hang(pillow(.065, .19, .1), trim, s * .16, low - .02, back - .08); hang(pillow(.018, .3, .012), trim, s * .075, low + .1, back - .166); strap(overShoulder(s, mid.y - .02, low + .2), .05, trim); }
  } else if (gear === 2) {
    const shell = clothing(who.body, wear), index = shell.index.array, p = shell.attributes.position, nrm = shell.attributes.normal, keep = [], used = new Map(), hem = mid.y - .19, xyz = [], ns = [], bi = [], bw = [];
    const arms = new Set(META.bones.map((name, i) => /^(clavicle|arm|fore|hand)/.test(name) ? i : -1));
    const sleeve = (i) => { let sum = 0; for (let k = 0; k < 4; k++) if (arms.has(shell.attributes.skinIndex.array[i * 4 + k])) sum += shell.attributes.skinWeight.array[i * 4 + k]; return sum > (p.getY(i) > shoulder.y - .03 ? 190 : 100); };
    const inside = (i) => zones[place[i]] === 0 && p.getY(i) > hem && p.getY(i) < top - .004 && !sleeve(i) && !(p.getZ(i) > 0 && p.getY(i) > shoulder.y - .12 && Math.abs(p.getX(i)) < .05 + (p.getY(i) - shoulder.y + .12) * .3) && !(p.getZ(i) <= 0 && p.getY(i) > shoulder.y + .02 && Math.abs(p.getX(i)) < .07);
    const copy = (i) => { if (!used.has(i)) { used.set(i, xyz.length / 3); const by = garment ? .013 : .02; xyz.push(p.getX(i) + nrm.getX(i) * by, p.getY(i) + nrm.getY(i) * by, p.getZ(i) + nrm.getZ(i) * by); ns.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i)); for (let k = 0; k < 4; k++) { bi.push(shell.attributes.skinIndex.array[i * 4 + k]); bw.push(shell.attributes.skinWeight.array[i * 4 + k]); } } return used.get(i); };
    for (let i = 0; i < index.length; i += 3) if (place[index[i]] < zones.length && [0, 1, 2].every((k) => inside(index[i + k]))) keep.push(...[0, 1, 2].map((k) => copy(index[i + k])));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(ns, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bi), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bw), 4, true)); g.setIndex(keep); owned.push(g);
    skinned(g, fabric({ color: '#59583f', roughness: .95 }));
    const pouch = canvas('#6b684a'), dark = canvas('#3a392c');
    for (const s of [-1, 1]) for (const [y, w, h] of [[mid.y - .12, .105, .12], [mid.y + .06, .09, .085]]) { const x = s * .082, z = surface(x, y) + .035; hang(pillow(w, h, .05, 5), pouch, x, y, z, s * .3); hang(pillow(w * 1.04, h * .36, .056, 5), dark, x, y + h * .36, z + .002, s * .3); }
  }
  if (capped) { // a knitted cap, shaped over this very skull
    const points = head.skin.attributes.position.array, skull = rest('head'), cx = 0, cz = skull.z + .012, cy = cut - .01, near = [], rows = [], turns = 36;
    for (let i = 0; i < points.length; i += 3) if (points[i + 1] > cy - .03 && !(Math.abs(points[i]) > .068 && points[i + 1] < cy + .02)) near.push(points[i] - cx, points[i + 1] - cy, points[i + 2] - cz);
    const out = (dx, dy, dz) => { let far = .06; for (let i = 0; i < near.length; i += 3) far = Math.max(far, near[i] * dx + near[i + 1] * dy + near[i + 2] * dz); return far; };
    for (let a = 0; a < 15; a++) {
      const row = [], cuff = a < 5, up = cuff ? 0 : ((a - 5) / 9) ** .9 * Math.PI / 2 * .995;
      for (let b = 0; b < turns; b++) {
        const g = b / turns * Math.PI * 2, sx = Math.sin(g), sz = Math.cos(g), r = out(sx * Math.cos(up), Math.sin(up), sz * Math.cos(up));
        const tilt = (z) => (z * r) * .42 - .012;
        if (cuff) { const [d, y] = [[.004, .002], [.016, 0], [.019, .02], [.016, .04], [.007, .042]][a]; row.push([cx + sx * (r + d), cy + y + tilt(sz), cz + sz * (r + d)]); }
        else row.push([cx + sx * Math.cos(up) * (r + .015), cy + .036 * (1 - up / 1.6) + Math.sin(up) * (r + .02) + tilt(sz) * Math.cos(up), cz + sz * Math.cos(up) * (r + .015)]);
      }
      rows.push(row);
    }
    const g = new T.BufferGeometry(), ids = [], n = rows.length * turns, bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { bi[i * 4] = META.bones.indexOf('head'); bw[i * 4] = 255; }
    for (let a = 0; a + 1 < rows.length; a++) for (let b = 0; b < turns; b++) { const c = (b + 1) % turns, q = a * turns; ids.push(q + b, q + c, q + turns + b, q + c, q + turns + c, q + turns + b); }
    g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3)); g.setAttribute('skinIndex', new T.BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(bw, 4, true)); g.setIndex(ids); g.computeVertexNormals(); owned.push(g);
    skinned(g, fabric({ color: ['#3f4a45', '#5a3b34', '#3a4356', '#57523f', '#4b3f52'][(look.outfit ?? 0) % 5], roughness: 1 }));
  }

  // ---- moving
  const turned = () => sick.value > 0, limbs = ['R', 'L'].map((s) => ({ side: s === 'L' ? 1 : -1, ...Object.fromEntries(['clavicle', 'arm', 'fore', 'hand', 'fingers', 'tips', 'thigh', 'shin', 'foot', 'toe'].map((part) => [part, bone(`${part}.${s}`)])) }));
  const hip = bone('pelvis'), hipY = rest('pelvis').y, thighY = rest('thigh.L').y, ankleY = rest('foot.L').y, leg = thighY - ankleY;
  const across = (a, b) => { const y = rest(a).y - rest(b).y, z = rest(b).z - rest(a).z; return [Math.hypot(y, z), Math.atan2(z, y)]; }, [upper, upperLean] = across('thigh.L', 'shin.L'), [lower, lowerLean] = across('shin.L', 'foot.L');
  let armed = false, asleep = false;
  const stature = Math.min(1, leg / .84), reachOf = (run) => (run ? .36 : .23) * stature;
  /** k: how far through a blow, for 'strike'. */
  function pose(t, motion = 'idle', k = 0) {
    const seated = motion === 'sit', aimed = motion === 'aim', run = motion === 'run', move = run || motion === 'walk', ill = turned();
    const cycle = t * (run ? 11 : ill ? 5.3 : 7.6), reach = reachOf(run), cower = motion === 'cower', blow = motion === 'strike' ? (k < .35 ? -2.5 * (k / .35) : -2.5 + 2.9 * Math.min(1, (k - .35) / .25)) : 0, breath = Math.sin(t * 1.7), beat = move ? 1 : 0;
    const far = Math.sin(cycle) * reach, drop = move ? Math.max(.012, leg - Math.sqrt((upper + lower) ** 2 * .9985 - far * far)) : cower ? leg * .42 : motion === 'strike' ? .05 : .004;
    hip.position.y = seated ? Math.max(ankleY + lower + .035, .51) : hipY - drop;
    hip.rotation.set(run ? .07 : 0, Math.sin(cycle) * .07 * beat, Math.cos(cycle) * .025 * beat);
    bone('spine').rotation.set((seated ? -.04 : ill ? .12 : run ? .07 : .01) + breath * .006, -Math.sin(cycle) * .06 * beat, ill ? -.05 : 0);
    chest.rotation.set((ill ? .14 : run ? .06 : aimed ? .03 : 0) + breath * .012, -Math.sin(cycle) * .08 * beat, ill ? -.06 + Math.sin(cycle * .5) * .04 : 0);
    if (cower) { bone('spine').rotation.x = .42; chest.rotation.x = .34 + Math.sin(t * 21) * .008; }
    if (motion === 'strike') chest.rotation.set(.1 + (k > .35 ? .16 : -.08), k < .35 ? -.35 : .3, 0);
    bone('neck').rotation.set(ill ? .1 : run ? -.05 : 0, 0, ill ? .1 : 0);
    bone('head').rotation.set(ill ? -.26 : .02 * Math.sin(t * 1.1) - (run ? .08 : 0), aimed ? 0 : Math.sin(t * .62) * .16 + Math.sin(t * 1.02) * .05, ill ? .16 : .015);
    bone('jaw').rotation.x = ill ? .1 + .06 * Math.sin(t * 2.3) : run ? .05 : 0;
    const shut = asleep ? 1 : ill ? .12 : Math.max(0, 1 - Math.abs((t * .31 % 1) - .5) * 34);
    for (const { morphTargetInfluences: shape } of faces) { shape[0] = shut; shape[1] = ill ? .44 + .08 * Math.sin(t * 1.7) : run ? .08 : 0; }
    limbs.forEach((l, i) => {
      const { side } = l, phase = cycle + i * Math.PI, stride = Math.sin(phase), lift = Math.max(0, Math.cos(phase)), holds = armed && i === 0;
      l.clavicle.rotation.z = side * (breath * .006 + (run ? .04 : 0));
      l.arm.rotation.set(aimed ? -1.12 : seated ? -.42 : ill ? -.72 - i * .28 : move ? stride * (run ? .72 : .36) : .02 * breath, 0, aimed ? -side * .26 : side * (seated ? .02 : ill ? .06 : -.015));
      l.fore.rotation.set(aimed ? -.38 : seated ? -.72 : ill ? -.34 : run ? -1.15 : move ? -.22 - .14 * Math.max(0, -stride) : -.08, 0, seated ? -side * .22 : 0);
      if (cower) { l.arm.rotation.set(-2.15, 0, -side * .28); l.fore.rotation.set(-1.45, 0, -side * .75); }
      if (motion === 'strike' && i === 0) { l.arm.rotation.set(blow, 0, -side * .1); l.fore.rotation.set(-.55, 0, 0); }
      l.hand.rotation.set(aimed ? .1 : ill ? .35 : 0, 0, 0);
      const curl = holds || aimed ? .95 : ill ? .5 : run ? .85 : .3; l.fingers.rotation.z = -side * curl; l.tips.rotation.z = -side * curl * 1.1;
      if (seated) { l.thigh.rotation.set(-1.5, side * -.02, side * .05); l.shin.rotation.set(1.5, 0, 0); l.foot.rotation.set(0, 0, -side * .05); l.toe.rotation.x = 0; return; }
      const drag = ill && i === 1, forward = move ? stride * (drag ? .1 : reach) : 0, down = leg - drop - (move ? lift * (run ? .22 : drag ? .03 : .1) : 0);
      const length = Math.min(upper + lower - .0005, Math.hypot(forward, down)), aim = Math.atan2(forward, down) + Math.acos(T.MathUtils.clamp((upper * upper + length * length - lower * lower) / (2 * upper * length), -1, 1));
      const below = Math.atan2(forward - upper * Math.sin(aim), down - upper * Math.cos(aim)), high = -(aim - upperLean) - hip.rotation.x, low = -(below - lowerLean);
      l.thigh.rotation.set(high, -hip.rotation.y, -hip.rotation.z); l.shin.rotation.x = low - high - hip.rotation.x;
      l.foot.rotation.x = -low + (move ? lift * (stride > 0 ? -.12 : .3) : 0); l.toe.rotation.x = 0;
      if (motion === 'dive' || motion === 'swim') {
        const stroke = t * 5 + i * Math.PI;
        l.arm.rotation.set(motion === 'dive' ? -2.9 : stroke, 0, side * .13);
        l.fore.rotation.x = motion === 'dive' ? -.12 : -.42 + .28 * Math.sin(stroke);
        l.thigh.rotation.x = motion === 'dive' ? .07 : Math.sin(t * 10 + i * Math.PI) * .2;
        l.shin.rotation.x = .17;
        l.foot.rotation.x = -.35;
      }
    });
  }
  function infect(value) {
    sick.value = value ? 1 : 0;
    eyeSkin.color.set(value ? '#c9d2c4' : '#ffffff'); eyeSkin.emissive.set(value ? '#5d6658' : '#000000'); eyeSkin.emissiveIntensity = .55;
  }
  const weaponSocket = new T.Group(); weaponSocket.position.set(.012, -.085, .012); bone('hand.R').add(weaponSocket);
  infect(false); pose(0);
  return { root, head: bone('head'), body, height: head.eyeY * SIZE / 1.665, eyeY: head.eyeY * SIZE, weaponSocket, pose, infect, hold(value = true) { armed = value; }, sleep(value = true) { asleep = value; }, dispose() { root.removeFromParent(); skeleton.dispose(); for (const thing of owned) thing.dispose(); } };
}
