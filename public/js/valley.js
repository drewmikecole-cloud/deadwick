// The land around Deadwick: mountains, the dry lake, the prison grounds and the farms. Shapes and places only, no drawing.
export const VALLEY_HALF = 200;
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
  const ragged = (noise(x / 9, z / 9) - .5) * 7, edge = Math.max(Math.abs(x), Math.abs(z)) - 193 + ragged * .7;
  const { half, points, clearing } = PASS;
  const north = Math.min(-114 - z + ragged, Math.min(toLine(x, z, points) - half, Math.hypot(x - clearing.x, z - clearing.z) - clearing.r) + Math.max(0, ragged) * .6);
  return Math.max(edge, north, ...CRAGS.map(([cx, cz, r]) => r - Math.hypot(x - cx, z - cz) + ragged));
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
  { x: x + e * (w / 4 + 1), z: z + s * d / 2, w: w / 2 - 2, d: .16 }, { x: x + s * w / 2, z: z + e * (d / 4 + 1), w: .16, d: d / 2 - 2 },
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
  for (const { x, z, w, d } of DOCKS) add(x, z, w, d, 1.7);
  const right = YACHT.x + YACHT.w / 2; for (let u = 0; u < YACHT.bow; u += 2) add(right + u + 1, YACHT.z, 2, bowAt(u + .6) * 2, YACHT.h + 2);
  add(YACHT.x - YACHT.w / 2 - YACHT.stern / 2, YACHT.z, YACHT.stern, YACHT.d - 2, 1.2);
  return made = list;
}
