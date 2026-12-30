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
export const STICK_PILES = [
  [3, 4.1], [7.25, -3], [-7, 10], [-8, -27], [32, 10], [29, 33], [-28, 32],
  [8, -48], [29, -75], [-6, 56], [61, -65], [94, 37], [-50, 5], [-97, -60],
].map(([x, z], index) => ({ id: `sticks-${index}`, name: 'Fallen sticks', x, z }));
export const GATHER_TREES = [...TREES, [8, -45, 1.15], [29, -75, 1.2], [-6, 54, 1.05], [61, -63, 1.15], [94, 36, 1.05], [-53, 8, 1.25], [-97, -60, 1.25]]
  .map(([x, z, size], index) => ({ id: `timber-${index}`, name: 'Timber tree', x, z, size }));
export const ARRIVAL_SALVAGE = { id: 'arrival-hardware', name: 'Broken hardware', x: 3, z: 6.6, scrap: 'hardware' };
export const WORKTABLE = { id: 'worktable', name: 'Crafting Table', x: 4.75, z: 9.25 };
export const worktablePosition = (base) => ({
  ...WORKTABLE,
  ...(base ? base.type ? { x: base.cx - base.w * .18, z: base.cz + base.door * base.d * .22 } : { x: base.x + 1.65, z: base.z } : {}),
});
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

export const DISTRICT_HALF = 106;
const TYPES = {
  Home: ['#73806b', 2, 3, 1, 3],
  Mansion: ['#a39b87', 4, 5, 3, 8],
  Church: ['#88827c', 3, 3, 1, 4],
  Garage: ['#817c62', 3, 3, 1, 4],
  Diner: ['#997b6d', 3, 3, 1, 3],
  Office: ['#637e89', 4, 4, 2, 6],
  Warehouse: ['#6e7e86', 5, 4, 2, 6],
  Factory: ['#8a685b', 6, 4, 2, 7],
  Hospital: ['#a5ada6', 7, 5, 3, 8],
  School: ['#936d59', 6, 4, 2, 6],
  Mall: ['#a08b70', 8, 5, 3, 9],
  Arena: ['#63777a', 8, 5, 3, 9],
};
const site = (id, name, type, cx, cz, w, d, h, door = 1, quarter = 'Town Center') => {
  const [wall, stock, members, tier, strength] = TYPES[type];
  const scrap = ['Factory', 'Warehouse', 'Garage', 'Arena'].includes(type) ? 'machinery' : ['Diner', 'Home', 'Mansion'].includes(type) ? 'utensils' : 'hardware';
  return { id, name, type, quarter, cx, cz, w, d, h, door, wall, stock, members, tier, strength, scrap,
    x: cx, z: cz + door * (d / 2 + 1.35), loot: { x: cx + w * .23, z: cz - door * d * .23 } };
};
export const BUILDINGS = [
  ...HOUSES.map((h, i) => site(`old-home-${i}`, ['Alder Cottage', 'Bell Street House', 'North Terrace', 'Pine Street House'][i], 'Home', h.x, h.z, h.w, h.d, h.h, i === 3 ? -1 : 1)),
  site('old-church', 'St. Vale Church', 'Church', CHURCH.x, CHURCH.z, CHURCH.w, CHURCH.d, CHURCH.h),
  site('old-diner', 'Crossroads Diner', 'Diner', DINER.x, DINER.z, DINER.w, DINER.d, DINER.h, -1),
  site('old-garage', 'Crossroads Garage', 'Garage', GARAGE.x, GARAGE.z, GARAGE.w, GARAGE.d, GARAGE.h),
  site('clinic', 'Northgate Hospital', 'Hospital', 19, -61, 27, 22, 10, 1, 'Northgate'),
  site('primary', 'Northgate School', 'School', -20, -60, 27, 20, 7, 1, 'Northgate'),
  site('north-manor', 'Vale House', 'Mansion', 20, -90, 22, 15, 8, 1, 'Northgate'),
  site('north-chapel', 'Our Lady of the Pines', 'Church', -20, -88, 15, 16, 9, 1, 'Northgate'),
  site('orchard-1', 'Orchard House 12', 'Home', 52, -80, 13, 10, 5, 1, 'Orchard Heights'),
  site('orchard-2', 'Orchard House 16', 'Home', 75, -80, 12, 10, 5, 1, 'Orchard Heights'),
  site('orchard-3', 'Orchard House 22', 'Home', 91, -57, 13, 10, 5, 1, 'Orchard Heights'),
  site('orchard-4', 'Orchard House 25', 'Home', 63, -53, 13, 12, 5, 1, 'Orchard Heights'),
  site('ridge-manor', 'Ashford Manor', 'Mansion', 86, -31, 23, 18, 8, 1, 'Orchard Heights'),
  site('courier', 'Eastline Dispatch', 'Office', 52, -21, 19, 14, 7, 1, 'Market District'),
  site('mall', 'Eastline Mall', 'Mall', 77, 14, 35, 26, 10, -1, 'Market District'),
  site('finance', 'Eastline Offices', 'Office', 48, 24, 15, 15, 9, -1, 'Market District'),
  site('arena', 'County Sports Arena', 'Arena', 72, 62, 44, 32, 12, -1, 'Market District'),
  site('south-community', 'Southline Community Church', 'Church', -20, 52, 16, 15, 8, -1, 'Southline'),
  site('south-home-1', 'Railway Row House 3', 'Home', 19, 53, 13, 11, 4, -1, 'Southline'),
  site('south-home-2', 'Railway Row House 7', 'Home', 19, 73, 13, 11, 5, -1, 'Southline'),
  site('south-home-3', 'Railway Row House 9', 'Home', -19, 76, 13, 12, 5, -1, 'Southline'),
  site('south-mansion', 'Railway Superintendent House', 'Mansion', 19, 94, 21, 14, 8, -1, 'Southline'),
  site('foundry', 'Westbank Foundry', 'Factory', -72, -55, 40, 28, 10, 1, 'Westbank Works'),
  site('loading', 'Westbank Freight Warehouse', 'Warehouse', -75, -15, 32, 23, 8, 1, 'Westbank Works'),
  site('workshop', 'Rail Service Workshop', 'Garage', -55, 21, 18, 14, 6, -1, 'Westbank Works'),
  site('sorting', 'County Sorting Depot', 'Warehouse', -82, 41, 28, 23, 8, -1, 'Westbank Works'),
  site('utility', 'Westbank Utilities', 'Office', -63, 77, 22, 19, 7, -1, 'Westbank Works'),
];
export const DISTRICT_SPAWNS = [...SPAWNS, ...[-99, -38, 0, 38, 99].flatMap((n) => [[n, -101], [n, 101], [-101, n], [101, n]]), [37, -49], [36, 43], [-39, -35], [-40, 46], [0, -58], [0, 65]];
export const insideBuilding = (place, point) => Math.abs(point.x - place.cx) < place.w / 2 && Math.abs(point.z - place.cz) < place.d / 2;
export function buildingWalls(place) {
  const { cx, cz, w, d, h } = place, width = w >= 25 ? 4 : 2.6;
  const wall = (x, z, span, depth) => ({ x0: x - span / 2, x1: x + span / 2, z0: z - depth / 2, z1: z + depth / 2, h });
  const segment = (w - width) / 2;
  return [
    ...[-1, 1].flatMap((edge) => [-1, 1].map((side) => wall(cx + side * (width + segment) / 2, cz + edge * d / 2, segment, .32))),
    ...[-1, 1].map((edge) => wall(cx + edge * w / 2, cz, .32, d)),
    ...(w < 13 ? [] : [-1, 1].map((side) => ({ ...wall(cx + side * (w * .36), cz, w * .21, .25), h: 2.45 }))),
  ];
}

/** Everything you can't walk through: { x0, x1, z0, z1, h }. */
export function solids(expanded = false) {
  const list = [], add = (x, z, w, d, h, y0 = 0) => list.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 });
  if (expanded) list.push(...BUILDINGS.flatMap(buildingWalls));
  else {
    for (const b of HOUSES) add(b.x, b.z, b.w, b.d, b.h + 1.6);
    add(CHURCH.x, CHURCH.z, CHURCH.w, CHURCH.d, CHURCH.h + 3); add(CHURCH.tower.x, CHURCH.tower.z, CHURCH.tower.w, CHURCH.tower.w, 18);
    add(DINER.x, DINER.z, DINER.w, DINER.d, DINER.h + .4); add(GARAGE.x, GARAGE.z, GARAGE.w, GARAGE.d, GARAGE.h + .4);
  }
  if (!expanded) { const c = GARAGE.canopy; for (const a of [-1, 1]) for (const b of [-1, 1]) add(c.x + a * (c.w / 2 - .5), c.z + b * (c.d / 2 - .5), .4, .4, c.h); for (const e of [-1.7, 1.7]) add(c.x + e, c.z, .7, 1.1, 1.7); }
  for (const [x, z, turn] of CARS) { const s = Math.abs(Math.sin(turn)), c = Math.abs(Math.cos(turn)); add(x, z, 1.85 * c + 4.2 * s, 1.85 * s + 4.2 * c, 1.25); }
  for (const [x, z] of LAMPS) add(x, z, .3, .3, 5); for (const [x, z] of FIRES) add(x, z, .75, .75, 1);
  if (expanded) for (const { x, z, size } of GATHER_TREES) add(x, z, .45 * size, .45 * size, .5);
  else {
    for (const [x, z, s] of CRATES) add(x, z, s, s, s);
    for (const [x, z, s] of TREES) add(x, z, .55 * s, .55 * s, 6);
    for (const [x, z] of GRAVES) add(x, z, .85, .25, 1);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(TOWER.x + a * 1.7, TOWER.z + b * 1.7, .3, .3, 9); add(0, 0, 3.6, 3.6, 1.1); add(0, 0, 1.1, 1.1, 4);
  return Object.assign(list, expanded ? { half: DISTRICT_HALF } : {});
}
