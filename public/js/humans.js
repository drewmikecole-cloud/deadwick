// Loads the baked people (public/models/, made by scripts/bake_humans.py from MakeHuman's CC0 assets) and shapes one
// from a look: body, face, hair and clothes all follow the same places on the skin, so everything fits everybody.
import * as T from '../vendor/three.module.js';

const at = (name) => new URL(`../models/${name}`, import.meta.url), browser = typeof document !== 'undefined';
const load = async (url, tries = 3) => { try { const answer = await fetch(url, tries < 3 ? { cache: 'reload' } : {}); if (!answer.ok) throw new Error(`${answer.status} ${url}`); return await answer.arrayBuffer(); } catch (error) { if (tries < 2) throw error; await new Promise((go) => setTimeout(go, 600)); return load(url, tries - 1); } };
const read = async (name) => { if (browser) return load(at(name)); const { readFile } = await import('node:fs/promises'); return new Uint8Array(await readFile(at(name))).buffer; };
// the numbers travel as text in a .json file: not every web server hands out a .bin
const [META, { base64 }] = (await Promise.all([read('humans.json'), read('humans-data.json')])).map((file) => JSON.parse(new TextDecoder().decode(file)));
const letters = atob(base64), bytes = new Uint8Array(letters.length); for (let i = 0; i < bytes.length; i++) bytes[i] = letters.charCodeAt(i);
const bin = bytes.buffer;
export { META };
const KINDS = { h: Int16Array, H: Uint16Array, B: Uint8Array, f: Float32Array }, opened = new Map();
/** One baked array, by name. */
export function baked(name) {
  if (!opened.has(name)) { const [kind, start, length] = META.arrays[name]; opened.set(name, new KINDS[kind](bin, start, length)); }
  return opened.get(name);
}
const places = new Map();
function placesOf(name) { // back to metres
  if (!places.has(name)) { const from = baked(name), out = new Float32Array(from.length); for (let i = 0; i < out.length; i++) out[i] = from[i] / 16000 + (i % 3 === 1 ? .95 : 0); places.set(name, out); }
  return places.get(name);
}

export const HAIRS = ['short02', 'short04', 'ponytail01', 'bob02', 'long01', 'braid01', 'afro01'];
export const AGES = ['young', 'middleage', 'old'], RACES = ['caucasian', 'asian', 'african'], EYES = ['brown', 'green', 'blue', 'grey'];
const pictures = new Map();
if (browser) {
  const names = [...AGES.flatMap((age) => RACES.flatMap((race) => ['male', 'female'].map((sex) => `skin-${age}-${race}-${sex}`))), ...HAIRS.map((name) => 'hair-' + name), ...EYES.map((name) => 'eye-' + name), 'brow-0', 'brow-1', 'brow-2', 'lashes', 'cloth-hoodie', 'cloth-hoodie-normal', 'cloth-jacket', 'cloth-jacket-normal', 'cloth-coat', 'shoes-0', 'shoes-1'];
  await Promise.all(names.map((name) => new Promise((done) => {
    const image = new Image(); let again = 2;
    image.onload = () => { const map = new T.Texture(image); map.flipY = false; map.anisotropy = 4; if (!name.endsWith('normal')) map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true; pictures.set(name, map); done(); };
    // a picture that will not come is asked for again, and then done without: the game must start all the same
    image.onerror = () => { if (again--) setTimeout(() => { image.src = `${at(name + '.webp').href}?again=${again}`; }, 500); else { console.warn('Missing picture ' + name); done(); } }; image.src = at(name + '.webp').href;
  })));
}
export const picture = (name) => pictures.get(name) ?? null;

// ---- faces
const RACE_OF = [['caucasian', { }], ['asian', { asian: [.15, .85] }], ['african', { african: [.3, .65], asian: [0, .3] }], ['african', { african: [.75, 1.05] }]];
const TONE = ['#fff4ee', '#f3d3b8', '#ffffff', '#ffffff'], LIFT = [1, 1, 1.55, 1.3];
const VARY = { 'nose-wide': .55, 'nose-long': .6, 'nose-deep': .6, 'nose-hump': .7, 'nose-tip': .6, 'nose-big': .5, 'mouth-wide': .6, lips: .55, 'mouth-high': .5, 'mouth-smile': .3, 'chin-wide': .6, 'chin-out': .5, 'chin-long': .55, jaw: .5, cheekbones: .5, cheeks: .5, 'eyes-big': .4, 'eyes-tilt': .5, 'eyes-apart': .35, 'brow-low': .45, 'brow-heavy': .5, 'brow-angry': .5, forehead: .5, temples: .4, full: .35, wide: .3, long: .25 };
const FACES = [{ oval: .55, round: .2 }, { square: .6, jaw: .5, 'chin-wide': .5 }, { tapered: .45, cheekbones: .7, cheeks: -.5, 'chin-out': .3 }];
/** Fills in whatever a look leaves open, always the same way for the same look. */
export function person(look = {}) {
  let h = 2166136261;
  for (const part of ['skin', 'hair', 'outfit', 'garment', 'body', 'face', 'hairStyle', 'gear', 'unique']) h = Math.imul(h ^ (look[part] ?? 0) + 17, 16777619) >>> 0;
  const dice = () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 1831565813 >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  dice();
  const luck = [dice(), dice(), dice(), dice(), dice()];
  const child = look.age === 3, sex = look.sex ?? (luck[0] < .5 ? 0 : 1), skin = look.skin ?? 0, age = look.age ?? (luck[1] < .55 ? 0 : luck[1] < .85 ? 1 : 2), name = ['male', 'female'][sex];
  const face = {}, more = (part, by) => { face[part] = (face[part] ?? 0) + by; };
  for (const [race, [low, high]] of Object.entries(RACE_OF[skin][1])) more(`${race}-${name}`, low + (high - low) * dice());
  for (const [part, by] of Object.entries(FACES[look.face ?? 0])) more(part, by);
  for (const [part, by] of Object.entries(VARY)) more(part, (dice() + dice() - 1) * by * (child ? .4 : sex ? .85 : 1.05));
  if (child) for (const part of ['square', 'jaw', 'cheekbones', 'chin-wide', 'chin-out']) if (face[part]) face[part] *= .3;
  if (age && !child) more(`old-${name}`, age === 1 ? .32 : .8);
  if (sex) { more('lips', .15); more('eyes-big', .12); } else if (!child) more('brow-heavy', .15);
  return { sex, skin, age, face, beard: sex || child ? 0 : look.beard ?? (luck[2] < .4 ? 0 : luck[2] < .75 ? 1 : 2), eyes: skin > 1 ? 0 : Math.floor(luck[3] * 4), shoes: luck[4] < .6 ? 0 : 1, brow: sex ? 1 : [0, 2][Math.floor(dice() * 2)], pants: Math.floor(dice() * 4),
    body: child ? 6 + sex : sex * 3 + (look.body ?? 1), texture: `skin-${AGES[child ? 0 : age]}-${RACE_OF[skin][0]}-${name}`, tone: new T.Color(TONE[skin]).multiplyScalar(LIFT[skin]) };
}

function move(points, name, k) {
  const ids = baked(`morph-${name}.at`), by = baked(`morph-${name}.by`);
  for (let i = 0; i < ids.length; i++) { const p = ids[i] * 3; points[p] += by[i * 3] / 200000 * k; points[p + 1] += by[i * 3 + 1] / 200000 * k; points[p + 2] += by[i * 3 + 2] / 200000 * k; }
}
/** Places hair, brows, lashes and eyes on a face. */
function fit(name, skin) {
  const ids = baked(name + '.fit'), mix = baked(name + '.mix'), off = baked(name + '.off'), n = ids.length / 3, out = new Float32Array(n * 3);
  const scale = META[name].scale.map(([a, b, by], axis) => Math.abs(skin[a * 3 + axis] - skin[b * 3 + axis]) / by / 100000);
  for (let i = 0; i < n; i++) for (let axis = 0; axis < 3; axis++) out[i * 3 + axis] = (skin[ids[i * 3] * 3 + axis] * mix[i * 3] + skin[ids[i * 3 + 1] * 3 + axis] * mix[i * 3 + 1] + skin[ids[i * 3 + 2] * 3 + axis] * mix[i * 3 + 2]) + off[i * 3 + axis] * scale[axis];
  return out;
}
function normalsOf(points, place, index) {
  const out = new Float32Array(points.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = place[index[i]] * 3, b = place[index[i + 1]] * 3, c = place[index[i + 2]] * 3;
    const ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2], vx = points[c] - points[a], vy = points[c + 1] - points[a + 1], vz = points[c + 2] - points[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const p of [a, b, c]) { out[p] += x; out[p + 1] += y; out[p + 2] += z; }
  }
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
  return out;
}
const spreadOut = (values, place, size, Kind = Float32Array) => { const out = new Kind(place.length * size); for (let i = 0; i < place.length; i++) for (let k = 0; k < size; k++) out[i * size + k] = values[place[i] * size + k]; return out; };
/** name: which triangles; points: where its places are; own: a different name for the skin weights. */
function geometry(name, points, shapes = []) {
  const place = baked(name + '.place'), index = baked(name + '.index'), g = new T.BufferGeometry(), attribute = (id, array, size, normal = false) => g.setAttribute(id, new T.BufferAttribute(array, size, normal));
  attribute('position', spreadOut(points, place, 3), 3); attribute('normal', spreadOut(normalsOf(points, place, index), place, 3), 3); attribute('uv', baked(name + '.uv'), 2, true);
  attribute('skinIndex', spreadOut(baked(name + '.bones'), place, 4, Uint8Array), 4); attribute('skinWeight', spreadOut(baked(name + '.weights'), place, 4, Uint8Array), 4, true);
  g.setIndex(new T.BufferAttribute(index, 1));
  if (shapes.length) { g.morphTargetsRelative = true; g.morphAttributes.position = shapes.map((shape) => new T.BufferAttribute(spreadOut(shape.map((v, i) => v - points[i]), place, 3), 3)); }
  return g;
}

const clothes = new Map();
/** Clothes and shoes are the same for everyone with that build, so they are made once. */
export function clothing(body, name) {
  const key = body + name;
  if (!clothes.has(key)) clothes.set(key, geometry(name, placesOf(`body${body}.${name}`)));
  return clothes.get(key);
}
export const clothPlaces = (body, name) => placesOf(`body${body}.${name}`);
export const jointsOf = (body) => { const j = baked(`body${body}.joints`); return META.bones.map((_, i) => new T.Vector3(j[i * 3], j[i * 3 + 1], j[i * 3 + 2])); };

const heads = new Map();
/** Everything that belongs to one face. Kept for a while: the same person appears in the world, the menu and as a portrait. */
export function headOf(look) {
  const who = person(look), style = look.hairStyle ?? 0, key = JSON.stringify([who.body, who.face, style, who.brow]);
  if (heads.has(key)) { const kept = heads.get(key); heads.delete(key); heads.set(key, kept); return { who, ...kept }; }
  const skin = placesOf(`body${who.body}.skin`).slice();
  for (const [part, by] of Object.entries(who.face)) move(skin, part, by);
  const shut = skin.slice(), snarl = skin.slice(); move(shut, 'blink', 1); move(snarl, 'snarl', 1);
  const made = { skin: geometry('skin', skin, [shut, snarl]), points: skin };
  made.skin.setAttribute('zones', new T.BufferAttribute(spreadOut(baked('skin.zones'), baked('skin.place'), 4, Uint8Array), 4, true));
  const along = (name) => geometry(name, fit(name, skin), [fit(name, shut), fit(name, snarl)]);
  Object.assign(made, { brow: along('brow-' + who.brow), lashes: along('lashes'), eyes: geometry('eyes', fit('eyes', skin)) });
  if (HAIRS[style]) made.hair = geometry('hair-' + HAIRS[style], fit('hair-' + HAIRS[style], skin));
  const eye = made.eyes.attributes.position; made.eyeY = 0; made.eyeZ = 0;
  for (let i = 0; i < eye.count; i++) { made.eyeY += eye.getY(i) / eye.count; made.eyeZ = Math.max(made.eyeZ, eye.getZ(i)); }
  heads.set(key, made);
  if (heads.size > 48) { const [oldest, { skin: a, brow, lashes, eyes, hair }] = heads.entries().next().value; heads.delete(oldest); for (const g of [a, brow, lashes, eyes, hair]) g?.dispose(); }
  return { who, ...made };
}
