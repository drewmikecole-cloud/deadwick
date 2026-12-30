// What a community can put up around its base: walls, doors, roofs, whole huts, and the rules for where they may go.
// Everything sits on one grid of half metres past the whole, so that walls always meet at their ends. No drawing here.
import { DAY_SECONDS } from './rules.js';

export const PIECES = {
  wall: { name: 'Wood wall', cost: { wood: 2 }, health: 160, kind: 'wall' },
  metal: { name: 'Metal wall', cost: { metal: 4, wood: 1 }, health: 420, kind: 'wall' },
  window: { name: 'Window wall', cost: { wood: 2 }, health: 110, kind: 'wall', detail: 'You can shoot through it' },
  gate: { name: 'Door', cost: { wood: 2, metal: 1 }, health: 180, kind: 'wall', detail: 'Lets your people through, not the dead' },
  roof: { name: 'Roof', cost: { wood: 1 }, health: 80, kind: 'roof' },
  spikes: { name: 'Spikes', cost: { sticks: 3, wood: 1 }, health: 90, kind: 'thing', detail: 'Hurts any zombie that walks into it' },
  bed: { name: 'Bed', cost: { wood: 2, cloth: 2 }, health: 80, kind: 'thing', detail: 'Room for one more survivor' },
  fire: { name: 'Campfire', cost: { sticks: 3 }, health: 60, kind: 'thing', detail: 'People heal faster next to it' },
  hut: { name: 'Hut', kit: true, detail: 'Four walls, a door, a window and a roof' },
  ring: { name: 'Wall around base', kit: true, detail: 'As many walls around your base as you can pay for, and a door' },
  radio: { name: 'Radio', cost: { parts: 4, metal: 2 }, health: 80, kind: 'thing', detail: 'People in trouble can call your base for help' },
};
export const BUILD = { reach: 3.2, thick: .16, high: 2.5, margin: 10, moreBeds: 4, warm: 5, warmth: 8, prick: 24, pound: 9, every: .6, back: .5, remove: 2.6, day: DAY_SECONDS };
const grid = (v) => Math.floor(v) + .5;
/** How far from the middle of the base you may build. */
export const buildRadius = (base) => Math.max(base.w, base.d) / 2 + BUILD.margin;
export const snap = ({ x, z }) => ({ x: grid(x), z: grid(z) });
/** The solid parts of a piece. turn 0 runs east to west, turn 1 north to south. A door is solid only to the dead. */
export function boxesOf({ type, x, z, turn }) {
  if (PIECES[type].kind !== 'wall') return [];
  const long = 1 + BUILD.thick / 2, thin = BUILD.thick / 2, a = turn % 2 ? { x0: x - thin, x1: x + thin, z0: z - long, z1: z + long } : { x0: x - long, x1: x + long, z0: z - thin, z1: z + thin };
  return type === 'window' ? [{ ...a, h: 1.05 }, { ...a, y0: 1.85, h: BUILD.high }] : [{ ...a, h: BUILD.high }];
}
const turned = (dx, dz, turn) => [[dx, dz], [-dz, dx], [-dx, -dz], [dz, -dx]][turn % 4];
/** The pieces of a hut, four metres square, with its door on the side that turn points to. */
export function hutAt({ x, z }, turn = 0) {
  const list = [], put = (type, dx, dz, along) => { const [a, b] = turned(dx, dz, turn); list.push({ type, x: x + a, z: z + b, turn: (along + turn) % 2 }); };
  put('gate', -1, 2, 0); put('window', 1, 2, 0); put('wall', -1, -2, 0); put('wall', 1, -2, 0);
  for (const dx of [-2, 2]) for (const dz of [-1, 1]) put('wall', dx, dz, 1);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) put('roof', dx, dz, 0);
  return list;
}
/** A wall all the way around a base, three metres out, with a door in front of the entrance. */
export function ringAround(base) {
  const { x: cx, z: cz } = snap({ x: base.cx, z: base.cz }), a = Math.ceil(base.w / 2 + 3), b = Math.ceil(base.d / 2 + 3), list = [], door = base.entry ?? base;
  for (let i = 0; i < a; i++) for (const side of [-1, 1]) list.push({ type: 'wall', x: cx - a + 1 + i * 2, z: cz + side * b, turn: 0 });
  for (let i = 0; i < b; i++) for (const side of [-1, 1]) list.push({ type: 'wall', x: cx + side * a, z: cz - b + 1 + i * 2, turn: 1 });
  const front = list.filter(({ turn, z }) => !turn && Math.sign(z - cz) === base.door).sort((p, q) => Math.abs(p.x - door.x) - Math.abs(q.x - door.x))[0];
  front.type = 'gate';
  return [front, ...list.filter((piece) => piece !== front).sort((p, q) => Math.hypot(p.x - front.x, p.z - front.z) - Math.hypot(q.x - front.x, q.z - front.z))];
}
export function totalCost(pieces) {
  const sum = {};
  for (const { type } of pieces) for (const [id, n] of Object.entries(PIECES[type].cost)) sum[id] = (sum[id] ?? 0) + n;
  return sum;
}
export const affords = (cost, materials) => Object.entries(cost).every(([id, n]) => (materials[id] ?? 0) >= n);
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
/** Why a piece cannot go somewhere, or null. bodies: people who must not end up inside a wall. */
export function obstacle(piece, { base, terrain, builds, bodies = [] }) {
  if (!base) return 'Claim a base first';
  if (Math.hypot(piece.x - base.cx, piece.z - base.cz) > buildRadius(base)) return 'Too far from your base';
  const { kind } = PIECES[piece.type];
  for (const other of builds) {
    if (PIECES[other.type].kind !== kind) continue;
    const dx = Math.abs(other.x - piece.x), dz = Math.abs(other.z - piece.z);
    if (kind !== 'wall' ? dx < (kind === 'roof' ? 2 : 1) && dz < (kind === 'roof' ? 2 : 1) : other.turn % 2 === piece.turn % 2 && (piece.turn % 2 ? dx < .5 && dz < 2 : dz < .5 && dx < 2)) return 'Something is already there';
  }
  if (kind === 'roof') return null;
  // walls may touch the walls of a building at their ends, but not stand in anything
  const half = kind === 'wall' ? .55 : .4, thin = kind === 'wall' ? .1 : .4, body = piece.turn % 2 ? { x0: piece.x - thin, x1: piece.x + thin, z0: piece.z - half, z1: piece.z + half } : { x0: piece.x - half, x1: piece.x + half, z0: piece.z - thin, z1: piece.z + thin };
  if (terrain.some((solid) => (solid.y0 ?? 0) < 2 && overlap(body, solid))) return 'Something is in the way';
  if (kind === 'wall' && piece.type !== 'gate') for (const { x, z } of bodies) { const [box] = boxesOf(piece); if (Math.hypot(x - Math.max(box.x0, Math.min(box.x1, x)), z - Math.max(box.z0, Math.min(box.z1, z))) < .4) return 'Somebody is standing there'; }
  return null;
}
/** The pieces a choice stands for at a spot, without those that cannot go there; a hut goes up whole or not at all. */
export function plan(type, spot, turn, world) {
  const wanted = type === 'hut' ? hutAt(spot, turn) : type === 'ring' ? world.base ? ringAround(world.base) : [] : [{ type, ...spot, turn: turn % 2 }];
  if (type !== 'ring') { const why = wanted.map((piece) => obstacle(piece, world)).find(Boolean) ?? null; return { pieces: wanted, why }; }
  const pieces = [], builds = [...world.builds];
  let why = wanted.length ? null : 'Claim a base first';
  for (const piece of wanted) if (!obstacle(piece, { ...world, builds })) { pieces.push(piece); builds.push(piece); }
  if (!pieces.length) why ??= 'The wall is finished';
  return { pieces, why };
}
/** As many of the pieces as the materials pay for, in order. */
export function payable(pieces, materials) {
  const left = { ...materials }, list = [];
  for (const piece of pieces) { const { cost } = PIECES[piece.type]; if (!affords(cost, left)) continue; for (const [id, n] of Object.entries(cost)) left[id] -= n; list.push(piece); }
  return list;
}
/** The built piece whose wall is closest to a point, within reach. */
export function touching(builds, { x, z }, reach) {
  let best = null, least = reach;
  for (const piece of builds) {
    const box = boxesOf(piece)[0]; if (!box) continue;
    const d = Math.hypot(x - Math.max(box.x0, Math.min(box.x1, x)), z - Math.max(box.z0, Math.min(box.z1, z)));
    if (d < least) { least = d; best = piece; }
  }
  return best;
}
