// Deadwick: the game itself. You, the shooting, the waves, the shops and the screen.
import * as T from '../vendor/three.module.js';
import { GUNS, wave, push, rayBox, rayBall, rayPost, clear, Field } from './rules.js';
import { solids as townSolids, SHOPS, SPAWNS } from './plan.js';
import { buildTown } from './town.js';
import { Zombies } from './zombies.js';
import { Arms } from './arms.js';
import { Input } from './input.js';
import { wake, play, mute, isMuted, rest } from './sound.js';

const $ = (id) => document.getElementById(id), body = document.body, touch = matchMedia('(pointer: coarse)').matches, EYE = 1.66, MAX = touch ? 16 : 24;
const R = new T.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = !touch; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; let ratio = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 1, .08, 220); cam.rotation.order = 'YXZ'; const town = buildTown(scene, { low: touch }), solids = townSolids(), field = new Field(solids), horde = new Zombies(scene, MAX + 14, touch), arms = new Arms(), input = new Input($('view'));
const torch = new T.SpotLight('#fff0cf', 22, 42, .56, .75, .85); scene.add(torch, torch.target); const burst = new T.PointLight('#ffb35a', 0, 15, 1.6); scene.add(burst);
const save = { get best() { try { return JSON.parse(localStorage.getItem('deadwick.best')) || null; } catch { return null; } }, set best(v) { try { localStorage.setItem('deadwick.best', JSON.stringify(v)); } catch { /* no storage */ } } };

// ---- what flies about: blood, sparks, stains on the ground, tracks of bullets and things to pick up
const BITS = 420, bits = Array.from({ length: BITS }, () => ({ t: 0, p: new T.Vector3(0, -9, 0), v: new T.Vector3() })), bitGeo = new T.BufferGeometry(), bitPos = new Float32Array(BITS * 3).fill(-9), bitCol = new Float32Array(BITS * 3); bitGeo.setAttribute('position', new T.BufferAttribute(bitPos, 3)); bitGeo.setAttribute('color', new T.BufferAttribute(bitCol, 3)); const cloud = new T.Points(bitGeo, new T.PointsMaterial({ size: .075, vertexColors: true })); cloud.frustumCulled = false; scene.add(cloud); let bit = 0; const tint = new T.Color();
function splash(p, n, color, force, dir) { tint.set(color); for (let i = 0; i < n; i++) { const b = bits[bit]; b.t = .5 + Math.random() * .5; b.p.copy(p); b.v.set(Math.random() - .5, Math.random() * .9, Math.random() - .5).multiplyScalar(force); if (dir) b.v.addScaledVector(dir, force * .55 * Math.random()); tint.toArray(bitCol, bit * 3); bit = (bit + 1) % BITS; } bitGeo.attributes.color.needsUpdate = true; }
const STAINS = 70, stains = new T.InstancedMesh(new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#4a0d0a', transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), STAINS), sm = new T.Matrix4(); stains.frustumCulled = false; stains.count = 0; let stain = 0; scene.add(stains);
function spill(x, z, r) { sm.compose(V.set(x + (Math.random() - .5) * .4, .012 + stain * .0002, z + (Math.random() - .5) * .4), new T.Quaternion().setFromAxisAngle(UP, Math.random() * 6), new T.Vector3(r * (.7 + Math.random() * .6), 1, r * (.6 + Math.random() * .5))); stains.setMatrixAt(stain, sm); stain = (stain + 1) % STAINS; stains.count = Math.max(stains.count, stain || STAINS); stains.instanceMatrix.needsUpdate = true; }
const trails = Array.from({ length: 12 }, () => { const m = new T.Mesh(new T.BoxGeometry(.006, .006, 1), new T.MeshBasicMaterial({ color: '#ffd890', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 0 }; }); let trail = 0;
const V = new T.Vector3(), W = new T.Vector3(), D = new T.Vector3(), UP = new T.Vector3(0, 1, 0), drops = [];
function drop(x, z) { const kind = Math.random() < .5 ? 'ammo' : 'health', g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(.42, .3, .3), new T.MeshBasicMaterial({ color: kind === 'ammo' ? '#3b86a8' : '#4d9a55' })), l = new T.MeshBasicMaterial({ color: '#f3efe2' }); g.add(m); if (kind === 'health') g.add(new T.Mesh(new T.BoxGeometry(.2, .06, .32), l), new T.Mesh(new T.BoxGeometry(.06, .2, .32), l)); else for (const x of [-.1, 0, .1]) { const b = new T.Mesh(new T.BoxGeometry(.05, .18, .32), l); b.position.x = x; g.add(b); } g.position.set(x, .8, z); scene.add(g); drops.push({ g, kind, t: 22 }); }

// ---- you
const me = { x: 3, z: 9, y: 0, vy: 0, yaw: 0, pitch: 0, health: 100, most: 100, calm: 9, gun: 'pistol', own: {}, points: 0, cool: 0, reload: 0, walk: 0, speed: 0, shake: 0, kills: 0, heads: 0, bloom: 0 };
let state = 'menu', n = 0, queue = [], health = 0, pace = 1, gap = 1, next = 0, pause = 0, time = 0, aimed = 0, last = 0, beat = 0, stepAt = 0, shown = {}, gained = 0, gainT = 0;
const set = (id, text) => { if (shown[id] !== text) { shown[id] = text; $(id).innerHTML = text; } }, say = (big, small = '') => { const e = $('say'); e.innerHTML = big + (small ? `<small>${small}</small>` : ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const enter = (s) => { state = s; body.className = (s === 'play' ? '' : s) + (input.mode === 'touch' ? ' touching' : ''); input.on = s === 'play'; if (s !== 'play') { input.release(); document.exitPointerLock?.(); } }, own = () => me.own[me.gun];

function menuText() {
  const best = save.best; $('sound').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; $('play').textContent = state === 'paused' ? 'Go on' : state === 'over' ? 'Try again' : 'Play';
  $('menu').querySelector('h1').textContent = state === 'over' ? 'You died' : state === 'paused' ? 'Paused' : 'Deadwick';
  $('lead').textContent = state === 'over' ? `You held out until wave ${n}, with ${me.kills} zombies down and ${me.heads} of them by headshot.` : state === 'paused' ? `Wave ${n}. The dead are waiting politely.` : 'The dead of the town are up and walking. Hold out as long as you can.';
  $('score').textContent = best ? `Best: wave ${best.wave}, ${best.kills} zombies` : '';
  $('how').innerHTML = input.mode === 'touch' ? 'Left thumb walks, right thumb looks. Push the stick all the way up to run. <b>Aim for the head</b>, and spend your points at the lit boards.' : input.mode === 'pad' ? 'Sticks walk and look. <b>RT</b> fires, <b>LT</b> aims, <b>X</b> reloads, <b>Y</b> swaps guns, <b>B</b> buys, <b>LB</b> runs.' : '<b>W A S D</b> walk, <b>Shift</b> run, <b>mouse</b> look and fire, <b>right button</b> aim, <b>R</b> reload, <b>Q</b> or <b>1 2 3</b> change gun, <b>E</b> buy at the lit boards, <b>Esc</b> pause.';
}
function begin() {
  horde.clear(); for (const d of drops.splice(0)) scene.remove(d.g); stains.count = stain = 0; Object.assign(me, { x: 3, z: 9, y: 0, vy: 0, yaw: .25, pitch: 0, health: 100, most: 100, calm: 9, gun: 'pistol', own: { pistol: { clip: 12, spare: Infinity } }, points: 0, cool: 0, reload: 0, kills: 0, heads: 0, shake: 0, bloom: 0 }); n = 0; queue = []; pause = 3; field.at = -1; arms.show('pistol'); enter('play'); say('Deadwick', 'They are coming');
}
function go() { wake(); rest(false); if (state === 'paused') enter('play'); else begin(); if (input.mode === 'mouse') input.lock(); }
function stop() { if (state !== 'play') return; enter('paused'); menuText(); rest(true); }
$('play').onclick = go; $('sound').onclick = () => { wake(); mute(!isMuted()); menuText(); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && input.mode === 'mouse') stop(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

const earn = (p) => { me.points += p; gained += p; gainT = 1.2; }, panTo = (x, z) => { const a = Math.atan2(-(x - me.x), -(z - me.z)) - me.yaw; return -Math.sin(a) * .8; };
function nextWave() { n++; const w = wave(n); queue = w.list; health = w.health; pace = w.pace; gap = w.gap; next = .4; say(`Wave ${n}`, n === 3 ? 'Some of them can run' : n === 5 ? 'Something big is with them' : `${queue.length} of them`); play('wave'); }
function spawn(kind) { const far = SPAWNS.map((s) => [s, Math.hypot(s[0] - me.x, s[1] - me.z)]).filter(([, d]) => d > 11).sort((a, b) => a[1] - b[1]).slice(0, 7), [s] = far[Math.floor(Math.random() * far.length)]; return horde.add(kind, s[0] + (Math.random() - .5) * 2.4, s[1] + (Math.random() - .5) * 2.4, health, pace); }

function hurt(z) {
  if (state !== 'play') return; const c = Math.hypot(z.x - me.x, z.z - me.z); if (c > 2.6) return; me.health -= z.damage; me.calm = 0; me.shake = 1; play('hurt'); $('from').style.transform = `rotate(${(me.yaw - Math.atan2(-(z.x - me.x), -(z.z - me.z))) * 180 / Math.PI}deg)`; $('from').style.opacity = 1; navigator.vibrate?.(60);
  if (me.health <= 0) { me.health = 0; const b = save.best; if (!b || n > b.wave || n === b.wave && me.kills > b.kills) save.best = { wave: n, kills: me.kills }; play('over'); enter('over'); menuText(); }
}
/** One bullet: the first wall or zombie on its way. */
function bullet(o, d, g) {
  let wall = d.y < 0 ? -o.y / d.y : Infinity; const ground = wall; for (const s of solids) wall = Math.min(wall, rayBox(o, d, s)); let best = Math.min(wall, g.range), who = null, head = false;
  for (const z of horde.list) { if (z.health <= 0 || z.rise < .35) continue; const a = rayBall(o, d, z.head.x, z.head.y, z.head.z, .155 * z.size), b = rayPost(o, d, z.x, z.z, .27 * z.size * z.wide, .05, 1.42 * z.size * Math.min(1, z.rise)); if (a < best) { best = a; who = z; head = true; } if (b < best - (head && who === z ? .25 : 0)) { best = b; who = z; head = false; } }
  return { t: best, who, head, wall: !who && wall <= g.range, ground: ground === wall };
}
function shoot(want) {
  const g = GUNS[me.gun], a = own(); if (me.cool > 0 || me.reload > 0) return; if (!a.clip) { if (a.spare) reload(); else { play('empty'); me.cool = .3; } return; }
  a.clip--; me.cool = g.every; arms.fire(); play(me.gun); burst.intensity = 40; me.bloom = Math.min(1, me.bloom + .35);
  cam.updateMatrixWorld(); const o = cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  if (input.mode !== 'mouse' && !bullet(o, f, g).who) { let best = input.mode === 'touch' ? .075 : .05, to = null; for (const z of horde.list) { if (z.health <= 0 || z.rise < .6) continue; for (const y of [z.head.y, 1.1 * z.size]) { V.set(y === z.head.y ? z.head.x : z.x, y, y === z.head.y ? z.head.z : z.z).sub(o); const l = V.length(); V.divideScalar(l); const q = V.angleTo(f); if (q < best && l < g.range && bullet(o, V, g).who === z) { best = q; to = V.clone(); } } } if (to) f.copy(to); } // thumbs get a little help
  const hits = new Map(), wide = g.spread * (want.aim ? me.gun === 'shotgun' ? .75 : .15 : 1 + me.bloom * .9 + me.speed * .12);
  for (let i = 0; i < g.pellets; i++) { const q = Math.random() * 6.283, r = Math.sqrt(Math.random()) * wide; D.copy(f).addScaledVector(right, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r).normalize(); const h = bullet(o, D, g); V.copy(o).addScaledVector(D, h.t); if (h.who) { const w = hits.get(h.who) || { damage: 0, head: false, at: V.clone() }; w.damage += g.damage * (h.head ? 2.6 : 1) * (me.gun === 'shotgun' ? Math.max(.35, 1 - h.t / 32) : 1); w.head ||= h.head; hits.set(h.who, w); splash(V, g.pellets > 1 ? 4 : 9, h.head ? '#a3150f' : '#7a1510', 2.6, D); } else if (h.wall) splash(V, 4, h.ground ? '#4a4a40' : '#c9b07a', 1.6);
    if (i < 3) { const l = trails[trail]; trail = (trail + 1) % trails.length; W.copy(o).addScaledVector(right, want.aim ? 0 : .13).addScaledVector(up, -.12).addScaledVector(f, .7); l.m.position.copy(W).add(V).multiplyScalar(.5); l.m.scale.z = W.distanceTo(V); l.m.lookAt(V); l.t = .05; l.m.visible = true; } }
  for (const [z, h] of hits) { z.health -= h.damage; z.hit = Math.min(1, z.hit + h.damage / 60 / z.size); const m = $('mark'); m.className = h.head ? 'head' : ''; m.style.opacity = 1; play(h.head ? 'head' : 'hit', panTo(z.x, z.z)); if (z.health > 0) { earn(10); continue; } z.dead = 0.001; z.away = h.at.y > .9 ? 1 : -1; me.kills++; if (h.head) me.heads++; earn((h.head ? 40 : 0) + ({ walker: 60, runner: 80, brute: 250 })[z.kind]); spill(z.x, z.z, .55 * z.size); splash(h.at, 16, '#7a1510', 3.4, D); if (Math.random() < (z.kind === 'brute' ? 1 : .07)) drop(z.x, z.z); }
  me.pitch += g.kick * (want.aim ? .6 : 1); me.yaw += (Math.random() - .5) * g.kick * .5; if (!a.clip && a.spare) setTimeout(() => state === 'play' && !own().clip && reload(), 260);
}
function reload() { const g = GUNS[me.gun], a = own(); if (me.reload > 0 || a.clip === g.clip || !a.spare) return; me.reload = g.reload; play('reload'); }
function swap(id) { const list = Object.keys(GUNS).filter((k) => me.own[k]); id ??= list[(list.indexOf(me.gun) + 1) % list.length]; if (!me.own[id] || id === me.gun) return; me.gun = id; me.reload = 0; me.cool = .25; arms.show(id); }
function buy(s) {
  const has = me.own[s.kind], g = GUNS[s.kind], cost = has ? Math.round(s.cost / 2) : s.cost; if (me.points < cost || s.kind === 'health' && me.most >= 200) return play('no'); if (has && has.spare >= g.spare && has.clip === g.clip) return play('no');
  me.points -= cost; play('buy'); if (g) { me.own[s.kind] = { clip: g.clip, spare: g.spare }; swap(s.kind); } else if (s.kind === 'ammo') fill(); else { me.most += 25; me.health = me.most; }
}
const fill = () => { for (const [k, a] of Object.entries(me.own)) { a.spare = GUNS[k].spare; a.clip = GUNS[k].clip; } };

function player(dt, w) {
  const slow = 1 - .55 * aimed; me.yaw -= w.look.x * slow; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - w.look.y * slow)); const s = Math.sin(me.yaw), c = Math.cos(me.yaw), top = w.aim ? 2.4 : w.run && w.y < -.4 && !w.fire ? 6.3 : 4.1, vx = (w.x * c + w.y * s) * top, vz = (-w.x * s + w.y * c) * top, k = Math.min(1, dt * 11); me.vx = (me.vx || 0) + (vx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (vz - (me.vz || 0)) * k;
  const bx = me.x, bz = me.z; me.x += me.vx * dt; me.z += me.vz * dt; for (const z of horde.list) if (z.health > 0 && z.rise >= 1) { const dx = me.x - z.x, dz = me.z - z.z, d = Math.hypot(dx, dz), r = .38 + .3 * z.size; if (d < r && d > .001) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); } } push(me, .38, solids); me.speed = Math.hypot(me.x - bx, me.z - bz) / dt; me.walk += me.speed * dt * 1.75;
  if (w.did.has('jump') && me.y === 0) me.vy = 4.6; me.y += me.vy * dt; me.vy -= 14 * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } if (me.y === 0 && me.walk - stepAt > Math.PI) { stepAt = me.walk; play('step'); }
  me.cool -= dt; me.bloom = Math.max(0, me.bloom - dt * 2.4); if (me.reload > 0) { me.reload -= dt; if (me.reload <= 0) { const g = GUNS[me.gun], a = own(), take = Math.min(g.clip - a.clip, a.spare); a.clip += take; a.spare -= take; me.reload = 0; } }
  if (w.fire && (GUNS[me.gun].auto || !me.held || input.mode === 'touch')) shoot(w); me.held = w.fire; if (w.did.has('reload')) reload(); if (w.did.has('swap')) swap(); [['gun1', 'pistol'], ['gun2', 'shotgun'], ['gun3', 'rifle']].forEach(([a, g]) => w.did.has(a) && swap(g));
  me.calm += dt; if (me.calm > 4.5 && me.health < me.most) me.health = Math.min(me.most, me.health + 14 * dt);
  const shop = SHOPS.find((q) => Math.hypot(q.x - me.x, q.z - me.z) < 2.3), key = input.mode === 'touch' ? '' : input.mode === 'pad' ? 'B: ' : 'E: '; if (shop) { const cost = me.own[shop.kind] ? shop.cost / 2 : shop.cost, full = shop.kind === 'health' && me.most >= 200; set('ask', full ? 'You are as tough as they come' : `${key}${me.own[shop.kind] ? shop.text + ' ammo' : shop.text} <b>${cost}</b>`); $('ask').className = 'on' + (me.points < cost ? ' poor' : ''); if (w.did.has('use')) buy(shop); } else $('ask').className = ''; document.querySelector('[data-do=use]').hidden = !shop;
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t -= dt; d.g.rotation.y += dt * 2; d.g.position.y = .8 + Math.sin(time * 3) * .08; d.g.visible = d.t > 5 || Math.sin(d.t * 14) > 0; const got = Math.hypot(d.g.position.x - me.x, d.g.position.z - me.z) < 1.1; if (got) { play('take'); if (d.kind === 'ammo') { fill(); say('', 'Ammo filled'); } else { me.health = me.most; say('', 'Patched up'); } } if (got || d.t < 0) { scene.remove(d.g); drops.splice(i, 1); } }
}
function waves(dt) { if (pause > 0) { pause -= dt; if (pause <= 0) nextWave(); return; } next -= dt; if (queue.length && next <= 0 && horde.alive < MAX) { if (spawn(queue[0])) queue.shift(); next = gap; } if (!queue.length && !horde.alive) { pause = 7; if (n) { earn(100 + n * 20); say('Quiet, for now', 'Buy what you need'); } } }

function hud(dt) {
  const a = own(); if (!a) return; set('wave', n ? `Wave ${n}` : ''); set('left', n && pause <= 0 ? `${queue.length + horde.alive} left` : ''); gainT -= dt; if (gainT < 0) gained = 0; set('points', `<b>${me.points}</b><span>${gained ? '+' + gained : ''}</span>`); set('ammo', `<small>${GUNS[me.gun].name}</small><b>${me.reload > 0 ? '··' : a.clip}</b><span>${a.spare === Infinity ? '∞' : a.spare}</span>`); $('ammo').className = a.clip <= GUNS[me.gun].clip * .25 ? 'low' : '';
  const h = Math.ceil(me.health), key = h + '/' + me.most; if (shown.life !== key) { shown.life = key; const i = $('life').querySelector('i'); i.style.width = `${h / me.most * 100}%`; i.style.background = h / me.most > .5 ? '#7ed36b' : h / me.most > .25 ? '#f0b23c' : '#e2321c'; $('life').querySelector('span').textContent = h; }
  $('cross').style.setProperty('--gap', `${5 + (me.bloom * 9 + me.speed * 1.2) * (1 - aimed) + (me.gun === 'shotgun' ? 9 : 0)}px`); $('cross').style.opacity = aimed > .6 && me.gun !== 'shotgun' ? 0 : 1; for (const id of ['mark', 'from']) { const e = $(id), o = +e.style.opacity; if (o > 0) e.style.opacity = Math.max(0, o - dt * (id === 'mark' ? 5 : .9)); } $('touch').querySelector('[data-do=aim]').classList.toggle('held', input.aim); if (body.classList.contains('touching') !== (input.mode === 'touch')) body.classList.toggle('touching', input.mode === 'touch');
}

let wander = 0;
function step(dt) {
  time += dt; const w = input.read(dt); if (w.did.has('pause')) { if (state === 'play') stop(); else if (state === 'paused' && input.mode === 'pad') go(); } else if (state !== 'play' && w.did.has('start') && document.activeElement?.id !== 'sound') go();
  if (state === 'paused') return; aimed += ((state === 'play' && w.aim && me.reload <= 0 ? 1 : 0) - aimed) * Math.min(1, dt * 13);
  if (state === 'play') { player(dt, w); if (state === 'play') waves(dt); }
  if (state === 'menu') { wander += dt * .16; const g = { x: Math.cos(wander) * 8, z: Math.sin(wander) * 8 }; field.aim(g.x, g.z); if (horde.list.length < 9) { health = 60; pace = 1; const s = SPAWNS[Math.floor(Math.random() * SPAWNS.length)]; const z = horde.add(horde.list.length === 4 ? 'brute' : 'walker', s[0] * .55, s[1] * .55, 60, 1); if (z) push(z, .5, solids); } horde.step(dt, g, field, solids, {}); const a = time * .05 + .9; cam.position.set(Math.cos(a) * 15, 4.6 + Math.sin(time * .1), Math.sin(a) * 15); cam.lookAt(Math.cos(a + 1.9) * 7, 2.2, Math.sin(a + 1.9) * 7); push(V.copy(cam.position), .6, solids); cam.position.x = V.x; cam.position.z = V.z; }
  else { field.aim(me.x, me.z); horde.step(dt, me, field, solids, { bite: state === 'play' ? hurt : null, moan: (z) => { const d = Math.hypot(z.x - me.x, z.z - me.z); if (d < 30) play('moan', panTo(z.x, z.z), Math.min(1, 3.5 / (d + 1.5)), z.kind === 'brute'); } });
    me.shake = Math.max(0, me.shake - dt * 3); const low = state === 'over' ? Math.min(1.25, (me.fallen = (me.fallen || 0) + dt * 2.4)) : (me.fallen = 0), b = Math.min(1, me.speed / 4) * (1 - aimed * .8); cam.position.set(me.x, EYE + me.y + Math.abs(Math.sin(me.walk)) * -.045 * b - low, me.z); cam.rotation.set(me.pitch + Math.sin(time * 41) * .02 * me.shake, me.yaw + Math.sin(time * 37) * .02 * me.shake, Math.cos(me.walk) * .004 * b + low * .5 + me.shake * .03); }
  const fov = 74 - aimed * (me.gun === 'rifle' ? 34 : 22) + (me.speed > 5 && state === 'play' ? 4 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); }
  arms.step(dt, { walk: me.walk, speed: me.speed, look: w.look, aiming: w.aim, reload: me.reload > 0 ? 1 - me.reload / GUNS[me.gun].reload : 0, down: state === 'over' ? 1 : 0 });
  torch.intensity = state === 'menu' ? 0 : 22; D.set(0, 0, -1).applyQuaternion(cam.quaternion); torch.position.copy(cam.position).addScaledVector(V.set(1, 0, 0).applyQuaternion(cam.quaternion), .25); torch.position.y -= .2; torch.target.position.copy(cam.position).addScaledVector(D, 12); burst.position.copy(cam.position).addScaledVector(D, .9); burst.intensity = Math.max(0, burst.intensity - dt * 700);
  for (let i = 0; i < BITS; i++) { const q = bits[i]; if (q.t > 0) { q.t -= dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .02) { q.p.y = .02; q.v.set(0, 0, 0); } if (q.t <= 0) q.p.y = -9; } q.p.toArray(bitPos, i * 3); } bitGeo.attributes.position.needsUpdate = true; for (const l of trails) if (l.m.visible) { l.t -= dt; l.m.visible = l.t > 0; }
  const weak = state === 'play' ? 1 - me.health / me.most : state === 'over' ? 1 : 0; $('hurt').style.opacity = Math.max(weak > .45 ? (weak - .45) * 1.5 + .12 * Math.sin(time * 7) * weak : 0, me.shake * .7); if (state === 'play' && weak > .65 && (beat -= dt) < 0) { beat = .85; play('heart'); }
  if (state === 'play') hud(dt);
}
function size() { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = arms.cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); arms.cam.updateProjectionMatrix(); } addEventListener('resize', size);
function draw() { town.step(time, cam.position); R.clear(); R.render(scene, cam); if (state === 'play' || state === 'over') { R.clearDepth(); R.render(arms.scene, arms.cam); } }
// ---- the clock. When a machine can't keep up, the picture gets a little coarser instead of slower
let slowFor = 0, manual = false; function tick(t) { requestAnimationFrame(tick); if (manual) return; const real = Math.min(.25, (t - last) / 1000 || .016); last = t; if (state === 'paused') { step(.016); return; } slowFor = real > .024 ? slowFor + real : Math.max(0, slowFor - real * .5); if (slowFor > 2.5 && ratio > .75) { ratio = Math.max(.75, ratio * .85); slowFor = 0; size(); } step(Math.min(.05, real)); draw(); }
size(); arms.show('pistol'); enter('menu'); menuText(); addEventListener('pointerdown', () => { if (state !== 'play') setTimeout(menuText); }); requestAnimationFrame(tick);
/** For the tests: look at the game, or run it by hand. */
window.DW = { me, horde, field, solids, input, cam, R, wave: () => n, state: () => state, go, stop, draw, bare: () => { town.step(time, cam.position); R.clear(); R.render(scene, cam); }, manual: (on) => (manual = on), step, spawnAt: (k, x, z, h = 80) => { const o = horde.add(k, x, z, h, 1); if (o) o.rise = 1; return o; }, skip: (to) => { horde.clear(); queue = []; n = to - 1; pause = .01; }, buy: (k) => buy(SHOPS.find((s) => s.kind === k)), hold: () => { pause = 1e9; queue = []; }, drop };
