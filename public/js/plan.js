// The map of Deadwick: where everything stands. x runs east, z runs south, in metres; two roads cross in the middle.
export const HOUSES = [ // x, z: the middle; w, d, h: size; door: the side it faces
  { x: 14, z: -14.5, w: 10, d: 8, h: 5.4, wall: '#6f7f86', roof: '#33303a', door: 's', gable: 'x' },
  { x: 28.5, z: -14.5, w: 9, d: 8, h: 5.2, wall: '#8a7a5c', roof: '#3c2c26', door: 's', gable: 'z' },
  { x: 21, z: -28.5, w: 11, d: 7, h: 5.8, wall: '#7b4c44', roof: '#2b2d33', door: 's', gable: 'x' },
  { x: 29, z: 27, w: 8, d: 9, h: 5.4, wall: '#5e7a6a', roof: '#35302e', door: 'w', gable: 'z' },
];
export const CHURCH = { x: -27, z: -22, w: 10, d: 16, h: 6.5, tower: { x: -27, z: -12, w: 4.4, h: 13 } };
export const DINER = { x: 17, z: 13, w: 16, d: 7, h: 4 };
export const GARAGE = { x: -25.5, z: 23, w: 9, d: 10, h: 4.2, canopy: { x: -14, z: 15, w: 9, d: 8, h: 4.3 } };
export const CARS = [ // x, z, turn, paint
  [2.1, -17, .12, '#7a2f28'], [-2.4, 21, -.1, '#4d6070'], [18, 1.9, 1.52, '#a08a4a'], [-19, -2, 1.66, '#3f5a48'], [11, 25, .06, '#8c8f92'], [15.4, 25.6, -.05, '#5b3550'], [20, 25, .03, '#39506e'], [-10.5, 26, 1.5, '#7d6a55'],
];
export const LAMPS = [[-5.2, -5.2, 1], [5.2, 5.2, 1], [5.2, -22, 1], [-5.2, 27, 1], [24, -5.2, 0], [-24, 5.2, 0], [30, 5.2, 0], [-34, -5.2, 0]]; // x, z, is it still burning
export const FIRES = [[-7.6, 7.4], [8.4, -7.2]];
export const CRATES = [[7.2, 20.4, 1.1], [8.2, 21.2, .9], [-19.4, 13.2, 1.1], [-8.2, -7.6, 1], [25.6, 20.4, 1.2], [-31.6, 6.4, 1.1], [-30.4, 6.9, .9], [6.9, -27.4, 1.1], [31.8, -23.6, 1.2]];
export const TREES = [[-8.4, -30, 1.1], [8.4, -8.7, .8], [33.2, -20.8, 1], [-32.6, 31.5, 1.2], [-8, 11.6, .8], [32.8, 11.6, 1.1], [-12, 32.6, 1], [13, -33.4, 1], [33, 34, 1]];
export const GRAVES = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) if ((r * 4 + c) % 7 !== 5) GRAVES.push([-18.6 + c * 2.7, -30.5 + r * 4.1, (r * 3 + c * 5) % 4]);
export const TOWER = { x: -30.5, z: 11.5 }; // the water tower
/** Where you can buy: what, x, z, price, and which way the board looks. */
export const SHOPS = [
  { kind: 'shotgun', x: -23.6, z: -8.6, cost: 750, yaw: 0, text: 'Shotgun' },
  { kind: 'rifle', x: 20, z: 8.7, cost: 1500, yaw: Math.PI, text: 'Rifle' },
  { kind: 'ammo', x: 5.6, z: -5.6, cost: 400, yaw: -Math.PI / 4, text: 'Fill all ammo' },
  { kind: 'health', x: -20.2, z: 25.4, cost: 1000, yaw: Math.PI / 2, text: 'Tougher: +25 health' },
];
/** Where the dead climb out of the ground. */
export const SPAWNS = [[-33, -33], [-20, -33.6], [0, -33.6], [33, -33], [33.6, 0], [33, 20], [24, 33.4], [2, 33.6], [-20, 33.4], [-33.6, 20], [-33.6, 0], [-14, -21.6], [-11.4, -13.4], [-16.8, -28.2], [9, 31], [29, -8.4]];

export const BASES = [
  { id: 'camp', name: 'Crossroads Camp', x: 3, z: -5 },
  { id: 'garage', name: 'Motor Pool', x: -14, z: 12 },
];
export const FACTIONS = [
  { id: 'lanterns', name: 'The Lanterns', x: -8, z: 5, color: '#9bd79c', trust: 30, detail: 'Rescuers who share food and shelter.' },
  { id: 'exchange', name: 'The Milepost Exchange', x: 11, z: -5, color: '#eac480', trust: 0, detail: 'Traders who deal with anyone who pays.' },
  { id: 'collectors', name: 'The Ash Collectors', x: 24, z: -7, color: '#e47e6e', trust: -50, detail: 'Raiders who take supplies by force.' },
];
export const CACHES = [
  { id: 'crossing', name: 'Crossroads Cache', x: 3, z: 2, supplies: 5 },
  { id: 'north', name: 'North Road Cache', x: 3, z: -12, supplies: 4 },
  { id: 'diner', name: 'Diner Cache', x: 10, z: 8, supplies: 4 },
  { id: 'tower', name: 'Water Tower Cache', x: -27, z: 11, supplies: 5 },
  { id: 'south', name: 'South Road Cache', x: 4, z: 24, supplies: 5 },
];

/** Everything you can't walk through: { x0, x1, z0, z1, h }. */
export function solids() {
  const list = [], add = (x, z, w, d, h, y0 = 0) => list.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 });
  for (const b of HOUSES) add(b.x, b.z, b.w, b.d, b.h + 1.6); add(CHURCH.x, CHURCH.z, CHURCH.w, CHURCH.d, CHURCH.h + 3); add(CHURCH.tower.x, CHURCH.tower.z, CHURCH.tower.w, CHURCH.tower.w, 18); add(DINER.x, DINER.z, DINER.w, DINER.d, DINER.h + .4); add(GARAGE.x, GARAGE.z, GARAGE.w, GARAGE.d, GARAGE.h + .4);
  { const c = GARAGE.canopy; for (const a of [-1, 1]) for (const b of [-1, 1]) add(c.x + a * (c.w / 2 - .5), c.z + b * (c.d / 2 - .5), .4, .4, c.h); for (const e of [-1.7, 1.7]) add(c.x + e, c.z, .7, 1.1, 1.7); }
  for (const [x, z, turn] of CARS) { const s = Math.abs(Math.sin(turn)), c = Math.abs(Math.cos(turn)); add(x, z, 1.85 * c + 4.2 * s, 1.85 * s + 4.2 * c, 1.25); }
  for (const [x, z] of LAMPS) add(x, z, .3, .3, 5); for (const [x, z] of FIRES) add(x, z, .75, .75, 1); for (const [x, z, s] of CRATES) add(x, z, s, s, s); for (const [x, z, s] of TREES) add(x, z, .55 * s, .55 * s, 6); for (const [x, z] of GRAVES) add(x, z, .85, .25, 1);
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(TOWER.x + a * 1.7, TOWER.z + b * 1.7, .3, .3, 9); add(0, 0, 3.6, 3.6, 1.1); add(0, 0, 1.1, 1.1, 4);
  return list;
}
