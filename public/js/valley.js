// The land around Hope City: mountains, the dry lake, the prison grounds, farms, beach, pier, golf course, zoo and aquarium. Shapes and places only, no drawing.
export const VALLEY_HALF = 402;
export const PONDS = [
  { id: 'millpond', name: 'Millpond', x: -224, z: 63, rx: 19, rz: 13 },
  { id: 'reedwater', name: 'Reedwater Pond', x: 216, z: 89, rx: 18, rz: 12 },
  { id: 'quarry-pool', name: 'Quarry Pool', x: -61, z: 226, rx: 18, rz: 12 },
  { id: 'golf-hazard', name: 'Clubhouse Hazard', x: -306, z: 124, rx: 16, rz: 10 },
];
// Southern Hope City Beach, Oceanfront & Pier
export const BEACH = { zSand: 298, zWater: 332, x0: -397, x1: 397 };
export const PIER = { x: 30, z0: 296, z1: 356, w: 18 };
import { TOWN_SIGNS } from './town-signs.js';

export const WELCOME_SIGNS = [
  { x: 0, z: -102, yaw: 0, sub: 'Welcome to Hope City', logo: 'hope_city_logo' },
  { x: 0, z: 290, yaw: Math.PI, sub: 'Beach & Harbor' },
  { x: -272, z: 0, yaw: Math.PI / 2, sub: 'Westgate' },
  { x: 272, z: 0, yaw: -Math.PI / 2, sub: 'Zoo & Eastside' },
  ...TOWN_SIGNS
];
export const GOLF_COURSE = {
  x0: -346, x1: -284, z0: -10, z1: 215,
  fairways: [
    { x: -315, z: 18, rx: 22, rz: 24 },
    { x: -318, z: 96, rx: 24, rz: 28 },
    { x: -312, z: 170, rx: 26, rz: 30 },
  ],
  greens: [
    { x: -306, z: 32, rx: 9, rz: 8 },
    { x: -322, z: 152, rx: 10, rz: 8 },
    { x: -298, z: 194, rx: 9, rz: 7 },
  ],
  bunkers: [
    { x: -298, z: 22, rx: 5, rz: 3.5 },
    { x: -334, z: 146, rx: 6, rz: 3.8 },
    { x: -304, z: 184, rx: 5, rz: 3.2 },
  ],
  flags: [[-306, 32], [-322, 152], [-298, 194]],
};
export const ZOO = {
  x0: 288, x1: 344, z0: -96, z1: 28,
  gate: { x: 288, z: -30, w: 9 },
  gorilla: { x: 314, z: -36, w: 30, d: 28 },
  pens: [
    { name: 'Savanna', x: 314, z: -64, w: 28, d: 18 },
    { name: 'Big Cats', x: 314, z: -8, w: 28, d: 18 },
  ],
};
export const AQUARIUM_TANK = {
  whale: { x: 62, z: 273, w: 15, d: 10, h: 4.1 },
  side: { x: 38, z: 273, w: 6, d: 10, h: 3.2 },
};
// Rectangles shared by the world and the paper map: x, z, width, depth.
export const OUTER_ROADS = [
  // Local streets link the neighborhood entrances to the existing through roads.
  [70, -67, 62, 6], [102, -33, 6, 72], [56, -39, 34, 5], // Orchard Heights
  [22, -77, 44, 6], [-13, -76, 26, 5], // Northgate
  [20, 44, 40, 5], [11, 64, 22, 5], [10, 83, 20, 5], [-19, 64, 38, 5], // Southline
  [-64, -35, 50, 6], [-57, 65, 36, 5], // Westbank Works
  [-198, 82, 20, 5], [-196, 119, 22, 5], [-225, 114, 38, 5], // Mill Creek
  [-70, 231, 130, 5], [-135, 212, 5, 40], // Cedar Flats
  [236, 55, 16, 5], [239, 80, 22, 5], [234, 115, 12, 5], [201, 102, 24, 5], // Reedbank
  [54, 260, 136, 6], [93, 246, 6, 32], // Southpoint
  [221, 0, 70, 10], [228, 47, 8, 94], [214, -39, 8, 78],
  [-218, 47, 8, 84], [-162, 46, 115, 8], [-222, -13, 8, 38],
  [-206, 92, 8, 170], [-145, 194, 115, 8], [-28, 194, 125, 8],
  [93, 166, 8, 132], [54, 194, 78, 8], [145, 228, 110, 8],
  [212, 171, 8, 114],
  // Expanded Hope City ring roads & coastal boardwalk
  [0, 294, 734, 10], // Coastal Beach Boardwalk
  [-278, 34, 8, 530], // Westgate / Golf Course Avenue
  [278, 50, 8, 500], // Zoo / Eastside Avenue
  [-244, 46, 76, 8], // Mill Creek -> Westgate
  [-248, 194, 68, 8], // Cedar -> Golf
  [254, 0, 56, 8], // Reedwater -> Zoo
  [256, 228, 52, 8], // Reedwater -> Eastside
  [30, 304, 8, 20],
  [94, 276, 7, 36], [278, 288, 8, 15], [-278, 298, 8, 12],
  [283, -30, 16, 7], [-291, 7, 28, 6],
  [-325, 281, 90, 6], [-369, 287, 6, 16],
  [323, 283, 90, 6], [367, 289, 6, 15], // Boardwalk -> Pier Base
];
export const LAKE = { x: 0, z: 150, rx: 88, rz: 34, bank: 6, high: 2.6 };
/** The way up through the northern mountains, and the clearing at the end of it. */
export const PASS = { half: 7, points: [[0, -98], [0, -126], [-26, -146], [-10, -168], [32, -166]], clearing: { x: 46, z: -166, r: 19 } };
/** Lone hills of rock between the edge of town and the edge of the valley: x, z, radius. */
export const CRAGS = [[-148, -92, 25], [-156, 98, 29]];
export const YACHT = { x: 6, z: 150, w: 64, d: 18, h: 7, bow: 22, stern: 4 };
/** Half the width of the bow, this far in front of the straight part of the hull. */
export const bowAt = (u) => YACHT.d / 2 * Math.max(0, 1 - Math.max(0, u / YACHT.bow) ** 1.9);
export const PRISON = { x0: -186, x1: -118, z0: -38, z1: 38, high: 6, gate: 3.4, towers: [[-183.5, -35.5], [-120.5, -35.5], [-183.5, 35.5], [-120.5, 35.5]], court: { x: -160, z: 17, w: 28, d: 15 } };
const farm = (id, name, x, side, house, barn, field, crop) => ({ id, name, crop, house: { x: x - 21, z: house }, barn: { x: x + 5, z: barn }, side, field, silo: { x: x + 21, z: barn - 2 }, mill: { x: x + 25, z: barn + side * 13 }, tractor: { x: x - 10, z: house + side * 14 } });
/** side: which way the house and barn face, 1 south, -1 north. */
export const FARMS = [
  farm('harrow', 'Harrow Farm', 150, 1, -80, -82, { x: 152, z: -40, w: 60, d: 34 }, 'corn'),
  farm('sorrel', 'Sorrel Farm', 150, -1, 24, 26, { x: 152, z: 65, w: 60, d: 40 }, 'wheat'),
  farm('dunmore', 'Dunmore Farm', 147, 1, 104, 106, { x: 150, z: 150, w: 60, d: 46 }, 'pumpkin'),
  farm('bracken', 'Bracken Farm', -158, 1, 213, 213, { x: -162, z: 247, w: 56, d: 28 }, 'corn'),
  farm('alder', 'Alder Creek Farm', 149, -1, 198, 198, { x: 152, z: 249, w: 52, d: 24 }, 'wheat'),
];
FARMS[1].mill.z = 40; FARMS[1].tractor.z = 38;
export const FARM_LANE = { x: 114, z0: -92, z1: 172 };
export const HAY = FARMS.flatMap(({ barn, side, house }) => [[barn.x - 7, barn.z + side * 11], [barn.x - 5.2, barn.z + side * 11.4], [barn.x + 8, barn.z + side * 10.6], [house.x + 11, house.z - side * 4]]);
export const BOATS = [[-46, 141, 1], [-62, 158, 0], [-30, 168, 1], [66, 164, 0], [72, 138, 1]]; // x, z, 1: lying along x
export const DOCKS = [{ x: -38, z: 124, w: 3, d: 17 }, { x: 44, z: 124, w: 3, d: 15 }];
export const PRISON_BUS = { x: -106, z: 7.4, w: 9.5, d: 2.6 };
/** Food left in the fields and stone in the pass; there is more every day. */
export const HARVEST = [
  ...FARMS.flatMap(({ field, crop }) => [[-17, -7], [14, 8], [2, -2]].map(([a, b]) => ({ name: { corn: 'Ripe corn', wheat: 'Sack of grain', pumpkin: 'Pumpkin' }[crop], good: 'food', crop, qty: 2, x: field.x + a, z: field.z + b }))),
  ...[[3, -114], [-14, -138], [-19, -157], [8, -168], [42, -156]].map(([x, z]) => ({ name: 'Loose stone', material: 'stone', qty: 2, x, z })),
].map((spot, i) => ({ id: `harvest-${i}`, ...spot }));

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), mix = (p, q, t) => p + (q - p) * t; return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const toLine = (x, z, points) => Math.min(...points.slice(1).map(([bx, bz], i) => { const [ax, az] = points[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); }));
/** How far into the rock a point is; nothing or less is open ground. */
export function depth(x, z) {
  const ragged = (noise(x / 9, z / 9) - .5) * 7;
  // Open south edge to Hope City Beach & Ocean; mountains ring west, east and north
  const southWall = z > 220 ? -999 : Math.abs(z) - (VALLEY_HALF - 7) + ragged * .7;
  const edge = Math.max(Math.abs(x) - (VALLEY_HALF - 7) + ragged * .7, southWall);
  const { half, points, clearing } = PASS;
  const north = Math.min(-114 - z + ragged, Math.min(toLine(x, z, points) - half, Math.hypot(x - clearing.x, z - clearing.z) - clearing.r) + Math.max(0, ragged) * .6);
  // Keep outer Westgate / Zoo lanes clear of the north cliff overhang
  const clearOuter = (x < -270 && z > -110) || (x > 270 && z > -110) ? -999 : north;
  return Math.max(edge, clearOuter, ...CRAGS.map(([cx, cz, r]) => r - Math.hypot(x - cx, z - cz) + ragged));
}
/** The height of the mountains above the valley floor. */
export function rise(x, z) {
  const d = depth(x, z);
  if (d <= 0) return 0;
  const ridge = 1 - Math.abs(noise(x / 46 + 7, z / 46) * 2 - 1), rough = noise(x / 13, z / 13 + 40);
  return Math.min(d * 1.35, 5 + d * .6) * (.55 + ridge * .85 + rough * .3) * (1 / (1 + Math.max(0, d - 110) * .006));
}
/** The banks of the dry lake, with three ramps down to the bed. */
export function bankAt(x, z) {
  const dx = x - LAKE.x, dz = z - LAKE.z, r = Math.hypot(dx, dz), e = Math.hypot(dx / LAKE.rx, dz / LAKE.rz); if (e < .9) return 0;
  const s = (1 - 1 / e) * r / LAKE.bank; if (s <= 0 || s >= 1) return 0;
  const ramp = Math.min(dz < 0 ? Math.abs(dx) : 99, Math.abs(dz) + (Math.abs(dx) < LAKE.rx * .7 ? 99 : 0)), t = Math.max(0, Math.min(1, (ramp - 4.5) / 3.5));
  return Math.sin(s * Math.PI) * LAKE.high * t * t * (3 - 2 * t);
}
/** Where the ground is too steep to walk, as boxes: squares of two metres joined into strips. */
function steep() {
  const size = 2, list = [], half = VALLEY_HALF; let open = new Map();
  for (let z = -half; z < half; z += size) {
    const next = new Map();
    for (let x = -half, from = null; x <= half; x += size) {
      const high = x < half && (depth(x + 1, z + 1) > .7 || bankAt(x + 1, z + 1) > .8);
      if (high && from === null) from = x;
      if (!high && from !== null) { const key = `${from},${x}`, box = open.get(key) ?? { x0: from, x1: x, z0: z, z1: z, h: Math.abs(z - LAKE.z) < 50 && Math.abs(from) < 100 && x < 100 ? 2.4 : 9, y0: 0 }; box.z1 = z + size; if (!open.has(key)) list.push(box); next.set(key, box); from = null; }
    }
    open = next;
  }
  return list;
}
/** Four sides of a fence with a gap in the middle of each. */
export const fenceOf = ({ x, z, w, d }) => [-1, 1].flatMap((s) => [-1, 1].flatMap((e) => [
  { x: x + e * (w / 4 + 1), z: z + s * d / 2, w: w / 2 - 2, d: .26 }, { x: x + s * w / 2, z: z + e * (d / 4 + 1), w: .26, d: d / 2 - 2 },
]));
let made = null;
/** Everything out here that you cannot walk through. */
export function valleySolids() {
  if (made) return made;
  const list = steep(), add = (x, z, w, d, h, y0 = 0) => list.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 });
  const { x0, x1, z0, z1, high, gate, towers, court } = PRISON, mx = (x0 + x1) / 2;
  for (const z of [z0, z1]) add(mx, z, x1 - x0, .8, high); add(x0, 0, .8, z1 - z0, high);
  for (const s of [-1, 1]) { const long = z1 - gate; add(x1, s * (gate + long / 2), .8, long, high); add(x1 + 1.6, s * (gate + 1.4), 2.6, 2.4, 4); add(court.x + s * 13, court.z, .3, .3, 4); }
  for (const [x, z] of towers) add(x, z, 2.6, 2.6, 12);
  add(PRISON_BUS.x, PRISON_BUS.z, PRISON_BUS.w, PRISON_BUS.d, 3);
  for (const { field, silo, mill, tractor } of FARMS) { for (const { x, z, w, d } of fenceOf(field)) add(x, z, w, d, 1.1); add(silo.x, silo.z, 4.6, 4.6, 13); add(mill.x, mill.z, 1.8, 1.8, 10); add(tractor.x, tractor.z, 2, 3.8, 2.2); }
  for (const [x, z] of HAY) add(x, z, 1.5, 1.5, 1.4);
  for (const [x, z, along] of BOATS) add(x, z, along ? 6.4 : 2.4, along ? 2.4 : 6.4, 1.7);
  for (const { x, z, rx, rz } of PONDS) for (let offset = -rz + 3; offset < rz - 3; offset += 2) {
    const width = 2 * (rx - 2) * Math.sqrt(1 - ((Math.abs(offset) + 1) / (rz - 1)) ** 2);
    add(x, z + offset, width, 2, 1);
  }
  // Ocean water wall along south beach (leaving Harbor Pier walkway open!)
  const pLeft = PIER.x - PIER.w / 2, pRight = PIER.x + PIER.w / 2;
  const ocean = VALLEY_HALF - BEACH.zWater;
  add((-VALLEY_HALF + pLeft) / 2, BEACH.zWater + ocean / 2, pLeft + VALLEY_HALF, ocean, 4);
  add((pRight + VALLEY_HALF) / 2, BEACH.zWater + ocean / 2, VALLEY_HALF - pRight, ocean, 4);
  add(PIER.x, (PIER.z1 + VALLEY_HALF) / 2, PIER.w + 2, VALLEY_HALF - PIER.z1, 4);
  // Pier side rails
  for (const s of [-1, 1]) add(PIER.x + s * (PIER.w / 2 + .2), (PIER.z0 + PIER.z1) / 2, .4, PIER.z1 - PIER.z0, 1.3);
  // Zoo Gorilla Enclosure moat/glass wall (keeps player & zombies safely outside looking in!)
  const gz = ZOO.gorilla;
  for (const s of [-1, 1]) add(gz.x, gz.z + s * gz.d / 2, gz.w, .6, 2.4);
  for (const s of [-1, 1]) add(gz.x + s * gz.w / 2, gz.z, .6, gz.d, 2.4);
  for (const { x, z, w, d } of ZOO.pens) for (const s of [-1, 1]) {
    add(x, z + s * d / 2, w, .5, 2.4);
    add(x + s * w / 2, z, .5, d, 2.4);
  }
  // Zoo outer perimeter fences with open entrance gate on the west side
  add((ZOO.x0 + ZOO.x1) / 2, ZOO.z0, ZOO.x1 - ZOO.x0, .5, 2.6);
  add((ZOO.x0 + ZOO.x1) / 2, ZOO.z1, ZOO.x1 - ZOO.x0, .5, 2.6);
  add(ZOO.x1, (ZOO.z0 + ZOO.z1) / 2, .5, ZOO.z1 - ZOO.z0, 2.6);
  add(ZOO.x0, (ZOO.z0 + (ZOO.gate.z - ZOO.gate.w / 2)) / 2, .5, (ZOO.gate.z - ZOO.gate.w / 2) - ZOO.z0, 2.6);
  add(ZOO.x0, ((ZOO.gate.z + ZOO.gate.w / 2) + ZOO.z1) / 2, .5, ZOO.z1 - (ZOO.gate.z + ZOO.gate.w / 2), 2.6);
  // Welcome sign monument posts
  for (const ws of WELCOME_SIGNS) for (const side of [-1, 1]) add(ws.x + Math.cos(ws.yaw) * side * 3.6, ws.z - Math.sin(ws.yaw) * side * 3.6, .6, .6, 3.2);
  for (const { x, z, w, d } of DOCKS) add(x, z, w, d, 1.7);
  const right = YACHT.x + YACHT.w / 2; for (let u = 0; u < YACHT.bow; u += 2) add(right + u + 1, YACHT.z, 2, bowAt(u + .6) * 2, YACHT.h + 2);
  add(YACHT.x - YACHT.w / 2 - YACHT.stern / 2, YACHT.z, YACHT.stern, YACHT.d - 2, 1.2);
  return made = list;
}
