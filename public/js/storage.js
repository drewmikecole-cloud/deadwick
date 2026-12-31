// What fits where: your pack, backpacks, the trunk of a car and the locker at your base. No drawing in here.
// A stack is up to so many of one thing and takes one place. Guns, clothes and spare backpacks take one place each.
import { GOODS, GUNS, MATERIALS, SCRAP_ITEMS } from './rules.js';

export const STORE = { pack: 10, helper: 4, trunk: 6, locker: 100, reach: 1.9 };
/** One to a person. slots: how many more stacks that lets your group carry. */
export const BAGS = { 1: { name: 'Small backpack', slots: 4 }, 2: { name: 'Hiking backpack', slots: 7 }, 3: { name: 'Military backpack', slots: 10 } };
const STACKS = { food: 5, snack: 8, water: 6, bandage: 6, pills: 6, medicine: 4, firstaid: 2, ammo: 5, nines: 60, rounds: 90, shells: 36, bolts: 24, kit: 2, gas: 1 };
export const stackOf = (id) => id in MATERIALS ? 20 : STACKS[id] ?? (id in SCRAP_ITEMS ? 6 : 1);
export const slotsFor = (id, qty) => Math.ceil(qty / stackOf(id));
/** The part of what you carry that this thing is counted in. */
export const shelfOf = (materials, id) => id in materials.goods ? materials.goods : id in materials.items ? materials.items : materials;
const kinds = [...Object.keys(MATERIALS), ...Object.keys(GOODS), ...Object.keys(SCRAP_ITEMS)];
export const stackable = (id) => kinds.includes(id);
/** Everything in your pack, as rows: { id, qty } or { id: 'wear', look, at } or { id: 'bag', kind, at }. */
export const packRows = (materials) => [
  ...kinds.map((id) => ({ id, qty: shelfOf(materials, id)[id] })).filter(({ qty }) => qty > 0),
  ...materials.bags.map((kind, at) => ({ id: 'bag', kind, qty: 1, at })), ...materials.wardrobe.map((look, at) => ({ id: 'wear', look, qty: 1, at })),
];
export const packSlots = (materials) => packRows(materials).reduce((sum, { id, qty }) => sum + slotsFor(id, qty), 0);
/** How many stacks you can carry: you, whoever walks with you, and everybody's backpack. */
export const capacity = (you, helpers) => [you, ...helpers].reduce((sum, { look }, i) => sum + (i ? STORE.helper : STORE.pack) + (BAGS[look?.bag]?.slots ?? 0), 0);
/** How many of something still fit in your pack. */
export function roomFor(materials, limit, id) {
  const have = shelfOf(materials, id)[id] ?? 0, size = stackOf(id), free = Math.max(0, limit - packSlots(materials));
  return free * size + (have > 0 ? slotsFor(id, have) * size - have : 0);
}
/** Puts a thing in a trunk or locker, topping up stacks first. Returns how many went in. */
export function put(list, limit, thing) {
  if (!stackable(thing.id)) { if (list.length >= limit) return 0; list.push({ ...thing, qty: 1 }); return 1; }
  const size = stackOf(thing.id); let left = thing.qty;
  for (const row of list) if (row.id === thing.id && left > 0) { const n = Math.min(left, size - row.qty); row.qty += n; left -= n; }
  while (left > 0 && list.length < limit) { const n = Math.min(left, size); list.push({ id: thing.id, qty: n }); left -= n; }
  return thing.qty - left;
}
/** Takes n of a row out, and drops the row once it is empty. */
export function take(list, at, n = Infinity) {
  const row = list[at]; if (!row) return null;
  const qty = Math.min(n, row.qty); row.qty -= qty; if (row.qty <= 0) list.splice(at, 1);
  return { ...row, qty };
}
export const countIn = (list, id) => list.reduce((sum, row) => sum + (row.id === id ? row.qty : 0), 0);
/** Takes n of something from wherever it is in the list. Returns how many there were. */
export function takeKind(list, id, n) { let left = n; for (let i = list.length - 1; i >= 0 && left > 0; i--) if (list[i].id === id) left -= take(list, i, left).qty; return n - left; }
export const nameOf = ({ id, kind }) => id === 'bag' ? BAGS[kind].name : id.startsWith('gun:') ? GUNS[id.slice(4)].name : MATERIALS[id] ?? GOODS[id]?.name ?? SCRAP_ITEMS[id]?.name ?? 'Clothes';
/** Which backpack is hidden in a place that holds one. */
export const bagFrom = (r) => r < .55 ? 1 : r < .88 ? 2 : 3;
