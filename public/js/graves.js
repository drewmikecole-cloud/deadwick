// The fallen: when a body gets up again, where a grave may be dug, and what goes on the stone. No drawing in here.
import { DAY_SECONDS } from './rules.js';

export const GRAVE = { reach: 1.9, dig: 4, apart: 1.7, stone: 2, heals: 15, most: 14, slow: .6, chance: .65, soon: [18, 35], late: [DAY_SECONDS * .4, DAY_SECONDS * 1.3], fade: 6, words: 48 };
export const HEADSTONE = { stone: 2, metal: 1 };
/** When a body will get up if nobody makes sure: always and soon with a bite in it, later and only perhaps without. Null for never. */
export function risesAt(now, bitten, random = Math.random) {
  if (!bitten && random() >= GRAVE.chance) return null;
  const [low, high] = bitten ? GRAVE.soon : GRAVE.late;
  return now + low + (high - low) * random();
}
/** The record of somebody who fell. state: 'body' lying about, 'carried', 'buried', or 'up' and walking. */
export const newRemains = ({ id, name, look }, { x, z, yaw = 0 }, now, { bitten = false, tapped = false, sick = false, from = 0, random = Math.random } = {}) => ({ id, name, look, x, z, yaw, state: 'body', tapped, sick, from, rises: tapped ? null : risesAt(now, bitten, random), grave: null, words: null, visited: 0 });
/** Is it time, and did nobody make sure? */
export const stirs = ({ state, tapped, rises }, now) => !tapped && rises !== null && now >= rises && (state === 'body' || state === 'buried');

const roads = [[0, 5.6], [39, 3.4], [-39, 3.4]], across = [[0, 5.6], [38, 3.4], [-38, 3.4]];
/** A place for a grave near a point: { x, z, open } where open means the hole is already there, or { why }. */
export function gravePlot(point, { solids, buildings, remains }) {
  const old = remains.find(({ grave, state }) => grave && state !== 'buried' && Math.hypot(grave.x - point.x, grave.z - point.z) < 1.5);
  if (old) return { ...old.grave, open: true };
  const x = Math.round(point.x * 2) / 2, z = Math.round(point.z * 2) / 2;
  if (buildings.some(({ cx, cz, w, d }) => Math.abs(x - cx) < w / 2 + .8 && Math.abs(z - cz) < d / 2 + 1.4)) return { why: 'You cannot dig indoors' };
  if (roads.some(([c, half]) => Math.abs(x - c) < half + .4) || across.some(([c, half]) => Math.abs(z - c) < half + 1)) return { why: 'The road is too hard to dig' };
  if (solids.some((s) => s.x0 < x + .55 && s.x1 > x - .55 && s.z0 < z + 1.05 && s.z1 > z - 1.05)) return { why: 'Something is in the way' };
  if (remains.some(({ grave }) => grave && Math.abs(grave.x - x) < GRAVE.apart && Math.abs(grave.z - z) < 2.7)) return { why: 'Too close to another grave' };
  return { x, z, open: false };
}
/** What a headstone says, cleaned up; a plain line if you leave it empty. */
export const epitaph = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, GRAVE.words) || 'Rest now';
