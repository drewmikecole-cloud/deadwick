// The dead in numbers: swarms and herds that wander through town, and the nights they come for your base. No drawing in here.
import { SCRAP_ITEMS } from './rules.js';

/** Seconds and metres. A swarm is small and quick; a horde is slow, long and best left alone. */
export const PACKS = {
  swarm: { name: 'Swarm', size: [6, 9], runners: .34, brutes: 0, first: [75, 105], gap: [95, 160], pace: 1.12 },
  horde: { name: 'Horde', size: [18, 28], runners: .05, brutes: .06, first: [190, 250], gap: [230, 340], pace: 1 },
};
export const PACK = { start: [55, 120], pass: 42, warn: 50, call: 15, spread: 5.5, arrive: 9, lasts: 260, keep: 16, slow: 1.3, retry: 18 };
/** door: how many seconds one walker needs to break it. overrun: how long they may rage inside without you. */
export const SIEGE = { first: [170, 230], gap: [260, 380], noRadio: 300, warn: 60, late: 25, lasts: 190, at: [32, 85], door: 320, sturdier: .35, reach: 2.3, brute: 3, overrun: 25, help: 34, together: 22, repair: { wood: 2 } };
export const RADIO_FIX = { parts: 3, metal: 1 };

/** Who is in a pack, front to back. day: later ones are larger. few: on a phone. */
export function packOf(kind, day, few = false, random = Math.random) {
  const { size: [low, high], runners, brutes } = PACKS[kind], n = Math.round((low + (high - low) * random() + Math.min(6, (day - 1) * .3)) * (few ? .6 : 1));
  return Array.from({ length: n }, (_, i) => i && random() < runners ? 'runner' : i > 3 && random() < brutes ? 'brute' : 'walker');
}
/** Who comes for your base. survived: how many sieges you have been through. */
export function siegeOf(survived, few = false) {
  const n = Math.round(Math.min(34, 10 + survived * 3) * (few ? .7 : 1));
  return Array.from({ length: n }, (_, i) => survived >= 1 && i % 7 === 5 ? 'runner' : survived >= 2 && i % 12 === 11 ? 'brute' : 'walker');
}
/** Where a pack walks: in from the fog on one side, past you, and out on the other. points: places you can walk between. */
export function routeOf(points, you, random = Math.random) {
  const [near, far] = PACK.start, d = (p) => Math.hypot(p.x - you.x, p.z - you.z), any = (list) => list[Math.floor(random() * list.length)];
  const start = any(points.filter((p) => d(p) > near && d(p) < far)); if (!start) return null;
  const via = any(points.filter((p) => d(p) < PACK.pass && Math.hypot(p.x - start.x, p.z - start.z) > 25)) ?? { x: you.x, z: you.z };
  const ax = you.x - start.x, az = you.z - start.z, ahead = (p) => ((p.x - you.x) * ax + (p.z - you.z) * az) / Math.hypot(ax, az), end = any(points.filter((p) => d(p) > near && ahead(p) > d(p) * .4).sort((p, q) => d(p) - d(q)).slice(0, 5)) ?? start;
  return { start, points: [via, end] };
}
/** What one second of these at a door takes off it, as a share of a whole door. */
export const wear = (kinds, level) => kinds.reduce((sum, kind) => sum + (kind === 'brute' ? SIEGE.brute : 1), 0) / (SIEGE.door * (1 + level * SIEGE.sturdier));
/** What you have towards the radio: loose parts, and whatever electronics you would take apart for it. */
export function radioStock(have, items) {
  const sum = { parts: have.parts, metal: have.metal };
  for (const [id, n] of Object.entries(items)) for (const what of ['parts', 'metal']) sum[what] += (SCRAP_ITEMS[id]?.gives[what] ?? 0) * (SCRAP_ITEMS[id]?.gives.parts || what === 'metal' ? n : 0);
  return sum;
}
export const radioReady = (sum) => sum.parts >= RADIO_FIX.parts && sum.metal >= RADIO_FIX.metal;
export const hasParts = (id) => !!SCRAP_ITEMS[id]?.gives.parts;
