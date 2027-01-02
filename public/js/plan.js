// The map of Deadwick: where everything stands. x runs east, z runs south, in metres; two roads cross in the middle.
import { carBoxes } from './cars.js';
import { FURNITURE, containers, layout } from './interiors.js';
import { ACCESS, residential } from './rules.js';
import { FARMS, HARVEST, VALLEY_HALF, YACHT, valleySolids } from './valley.js';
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
/** More of them, all over the valley, in Community Mode only: x, z, turn, paint, type. */
const PARKED = [
  [37.4, 17, 0, '#8a4b32', 'sedan'], [-37.4, -28, 3.14, '#46586b', 'van'], [62, -3.2, 1.57, '#6b7f5a', 'pickup'], [-68, 3.3, -1.57, '#a8a294', 'sedan'], [3.3, -76, 3.14, '#7a6a9a', 'sedan'], [-3.3, 83, 0, '#9a4438', 'pickup'], [37.4, -70, 0, '#d0c9b4', 'van'], [-40.5, 74, .1, '#3f6f7a', 'sedan'], [88, -3.4, -1.5, '#5a4a3c', 'van'],
  [-126, -28, 0, '#44546a', 'van'], [-126, 12, .4, '#77787a', 'sedan'], [119, -64, 0, '#8c3a2e', 'pickup'], [119, 34, 3.14, '#55703f', 'pickup'], [118.5, 118, .1, '#c08a3a', 'pickup'], [7.5, 104, .3, '#b8b2a2', 'sedan'], [38, -158, 1.2, '#4a5a44', 'pickup'], [-26, 131, .9, '#8d8a80', 'van'],
];
export const VEHICLES = [...CARS.map(([x, z, yaw, paint], i) => ({ x, z, yaw, paint, type: ['sedan', 'pickup', 'sedan', 'van'][i % 4] })), ...PARKED.map(([x, z, yaw, paint, type]) => ({ x, z, yaw, paint, type }))];
export const LAMPS = [[-5.2, -5.2, 1], [5.2, 5.2, 1], [5.2, -22, 1], [-5.2, 27, 1], [24, -5.2, 0], [-24, 5.2, 0], [30, 5.2, 0], [-34, -5.2, 0]]; // x, z, is it still burning
export const FIRES = [[-7.6, 7.4], [8.4, -7.2]];
export const CRATES = [[7.2, 20.4, 1.1], [8.2, 21.2, .9], [-19.4, 13.2, 1.1], [-8.2, -7.6, 1], [25.6, 20.4, 1.2], [-31.6, 6.4, 1.1], [-30.4, 6.9, .9], [6.9, -27.4, 1.1], [31.8, -23.6, 1.2]];
export const TREES = [[-8.4, -30, 1.1], [8.4, -8.7, .8], [33.2, -20.8, 1], [-32.6, 31.5, 1.2], [-8, 11.6, .8], [32.8, 11.6, 1.1], [-12, 32.6, 1], [13, -33.4, 1], [33, 34, 1]];
export const STICK_PILES = [
  [3, 4.1], [7.25, -3], [-7, 10], [-8, -27], [32, 10], [29, 33], [-28, 32],
  [8, -48], [29, -75], [-6, 56], [61, -65], [94, 37], [-50, 5], [-97, -60], [-3, -118], [-22, -150], [118, -60], [118, 92], [-112, 60], [-112, -60], [60, 108],
].map(([x, z], index) => ({ id: `sticks-${index}`, name: 'Fallen sticks', x, z }));
export const GATHER_TREES = [...TREES, [8, -45, 1.15], [29, -75, 1.2], [-6, 54, 1.05], [61, -63, 1.15], [94, 36, 1.05], [-53, 8, 1.25], [-97, -60, 1.25], [-5, -110, 1.3], [38, -178, 1.3], [56, -154, 1.2], [30, -159, 1.1], [120, -58, 1.2], [119, 90, 1.15], [-113, 62, 1.3], [-124, 58, 1.2], [-113, -57, 1.25], [62, 106, 1.2], [-60, 107, 1.3]]
  .map(([x, z, size], index) => ({ id: `timber-${index}`, name: 'Timber tree', x, z, size }));
export const ARRIVAL_SALVAGE = { id: 'arrival-hardware', name: 'Broken hardware', x: 3, z: 6.6, scrap: 'hardware' };
/** Things people dropped in the streets. New ones turn up every day. */
export const LITTER = [
  ['cans', 5.4, 1.8], ['phone', -2.6, 12.4], ['cans', -5.4, -1.9], ['radio', 8.6, -4.6], ['pipe', 13.4, 5.4], ['clock', -12.6, 5.6], ['cans', 27.6, 3.6], ['toaster', 34.5, -5.6], ['battery', -20.5, 3.4], ['cans', -34.2, 4.6], ['phone', 2.6, -23.6], ['planks', -5.6, -34.4], ['tools', 5.6, 34.6], ['laptop', -3.2, 45.5], ['cans', 3.2, 62.5], ['lamp', 2.8, -54.5], ['rags', -3.4, -66.5], ['phone', 45.5, 5.6], ['cans', 58.5, -4.2], ['battery', 84.5, -4.2], ['pipe', -45.5, -4.6], ['cans', -62.5, 4.4], ['radio', -88.5, -2.8], ['utensils', 38.5, 33.4], ['cans', -38.5, -44.5], ['tools', -38.6, 38.4], ['planks', 38.4, -66.5], ['phone', 38.6, 84.5],
  ['planks', -40, 137], ['radio', -20, 135], ['cans', 24, 172], ['battery', -58, 152], ['machinery', 50, 140], ['cans', -112, -4], ['pipe', -128, 4], ['rags', -150, 8], ['phone', -172, 22], ['tools', 138, -70], ['pipe', 136, 36], ['machinery', 134, 119], ['planks', 118, -20], ['cans', -4, -124], ['lamp', 36, -170],
].map(([scrap, x, z], index) => ({ id: `litter-${index}`, scrap, x, z, qty: ['cans', 'rags', 'planks'].includes(scrap) ? 2 : 1 }));
export const WORKTABLE = { id: 'worktable', name: 'Crafting Table' };
/** The table waits in the first shelter, then moves to whichever base you claim. */
export const worktablePosition = (base) => ({
  ...WORKTABLE,
  ...((base ?? SAFEHOUSES[0]).table ?? layout(base).bench),
});
/** The storage locker of your base: its back to a wall, away from the table and from every door. */
export const lockerPosition = (base) => { const at = base ?? SAFEHOUSES[0]; return at.entry ? { x: at.cx, z: at.cz - at.door * (at.d / 2 - .5), yaw: at.door > 0 ? 0 : Math.PI } : layout(at).locker; };
/** The radio every base comes with, broken when you move in. */
export const radioPosition = (base) => layout(base).radio;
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
/** The same two shelters in Community Mode, as buildings. x, z: where you claim it, inside; entry: just outside its only door. */
const safehouse = (id, name, wall, cx, cz, w, d, door, table) => ({
  id, name, wall, cx, cz, w, d, h: 4, door, table, x: cx, z: cz + door * (d / 2 - 3.5), entry: { x: cx, z: cz + door * (d / 2 + 1.35) },
});
export const SAFEHOUSES = [
  safehouse('camp', 'Crossroads Camp', '#7b6b52', -12, -15, 11, 15, 1, { x: -15.3, z: -15.7 }),
  safehouse('garage', 'Motor Pool', '#5f706f', -15, 16, 11, 14, -1, { x: -18.3, z: 17 }),
  safehouse('pier', 'Harbor Pier Base', '#69918c', 30, 346, 14, 15, -1, { x: 26.8, z: 345 }),
  safehouse('clubhouse', 'Iron Pines Clubhouse', '#887763', -304, -5, 21, 16, 1, { x: -310, z: -5 }),
];
/** Where the other founders stand when a campaign starts: just ahead of you, in view. */
export const FOUNDER_SPOTS = [[1, 5.9], [4.9, 6.4]];
/** Where people wait in a base: close enough together to walk straight from one to the next. */
export const campSpots = (base) => layout(base).spots;
/** Where people who belong to nobody's outpost can be met. The first two are close to where you start. */
export const STRANGERS = [
  { id: 'road-trader', role: 'trader', faction: 'exchange', x: 9.6, z: 7.3 },
  { id: 'loner', role: 'survivor', x: -5, z: 13.4 },
  { id: 'north-loner', role: 'survivor', x: 5, z: -40.5 },
  { id: 'south-trader', role: 'trader', x: -5.2, z: 41.5 },
  { id: 'west-loner', role: 'survivor', x: -38.5, z: 24 },
];
export const TRADER_POSTS = { 'road-trader': 'old-diner', 'south-trader': 'south-community', 'exchange-1': 'courier' };
export const FACTIONS = [
  { id: 'lanterns', name: 'The Lanterns', x: -8, z: 5, color: '#9bd79c', trust: 30, detail: 'Rescuers who share food and shelter.' },
  { id: 'exchange', name: 'The Milepost Exchange', x: 11, z: -5, color: '#eac480', trust: 0, detail: 'Traders who deal with anyone who pays.' },
  { id: 'collectors', name: 'The Ash Collectors', x: 24, z: -7, color: '#e47e6e', trust: -50, detail: 'Brutal raiders who chain the dead at their gate, cage captives, and demand tribute at gunpoint.' },
];
export const CACHES = [
  { id: 'crossing', name: 'Crossroads Cache', x: 3, z: 2, supplies: 5 },
  { id: 'north', name: 'North Road Cache', x: 3, z: -12, supplies: 4 },
  { id: 'diner', name: 'Diner Cache', x: 10, z: 8, supplies: 4 },
  { id: 'tower', name: 'Water Tower Cache', x: -27, z: 11, supplies: 5 },
  { id: 'south', name: 'South Road Cache', x: 4, z: 24, supplies: 5 },
];

/** The streets end at TOWN_HALF; the valley around them goes on to DISTRICT_HALF. */
export const TOWN_HALF = 106, DISTRICT_HALF = VALLEY_HALF;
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
  Clinic: ['#a5b4ad', 4, 3, 1, 4],
  School: ['#936d59', 6, 4, 2, 6],
  Mall: ['#a08b70', 8, 5, 3, 9],
  Arena: ['#63777a', 8, 5, 3, 9],
  Gym: ['#79908d', 5, 4, 2, 5],
  Zoo: ['#65734a', 5, 4, 2, 5], Aquarium: ['#456777', 6, 6, 2, 7], Hotel: ['#b4a68b', 5, 5, 2, 6],
  Police: ['#5d6f84', 5, 4, 2, 6],
  'Gun Store': ['#80694a', 4, 3, 1, 4],
  Grocery: ['#7f8f62', 4, 3, 1, 4], Pharmacy: ['#8fa79b', 4, 3, 1, 4], Clothing: ['#a07a86', 3, 3, 1, 4], Hardware: ['#a17a46', 4, 3, 1, 4], Electronics: ['#5f7894', 4, 3, 1, 4], Apartment: ['#96705c', 3, 3, 1, 4], Motel: ['#b0895f', 3, 3, 1, 4],
  Prison: ['#8d8f8a', 8, 4, 3, 8], Barn: ['#8f3b2e', 4, 3, 1, 4], Yacht: ['#e9ebe6', 9, 3, 1, 3],
};
/** The best of the salvage lies in the passage at the back, clear of the walls across it. */
const lootSpot = (place) => { const { doors } = layout(place), { cx, cz, d, door } = place; for (let t = .3; ; t = t > -.3 ? t - .02 : .3) { const z = cz - door * d * t; if (doors.every((one) => one.along === 'z' || Math.abs(one.z - z) > .8) || t < -.2) return { x: Math.floor(cx) + .5, z }; } };
const site = (id, name, type, cx, cz, w, d, h, door = 1, quarter = 'Town Center') => {
  const [wall, stock, members, tier, strength] = TYPES[type];
  const scrap = { Grocery: 'cans', Pharmacy: 'rags', Clothing: 'rags', Hardware: 'tools', Electronics: 'phone', Apartment: 'utensils', Motel: 'rags', Barn: 'tools', Yacht: 'laptop' }[type] ?? (['Factory', 'Warehouse', 'Garage', 'Arena'].includes(type) ? 'machinery' : ['Diner', 'Home', 'Mansion'].includes(type) ? 'utensils' : 'hardware');
  if (['orchard-1', 'orchard-4', 'mill-home-3', 'cedar-home-2', 'reed-home-2', 'south-home-2'].includes(id)) h = Math.max(h, 5.65);
  return { id, name, type, quarter, cx, cz, w, d, h, door, wall, stock, members, tier, strength, scrap,
    x: cx, z: cz + door * (d / 2 + 1.35), loot: lootSpot({ id, type, cx, cz, w, d, h, door }) };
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
  site('police-west', 'Westbank Police Station', 'Police', -49.5, -17, 14, 13, 6, 1, 'Westbank Works'),
  site('police-south', 'Southline Police Station', 'Police', -52, 52, 14, 12, 6, -1, 'Southline'),
  site('guns-north', 'Longfield Gun Store', 'Gun Store', 48, -48, 12, 10, 5, 1, 'Orchard Heights'),
  site('guns-south', 'Eastline Gun Store', 'Gun Store', 56, 92, 14, 11, 5, -1, 'Market District'),
  site('grocery', 'Eastline Grocery', 'Grocery', 72, -12, 14, 11, 5, 1, 'Market District'),
  site('pharmacy', 'Market Pharmacy', 'Pharmacy', 90, -12, 14, 11, 5, 1, 'Market District'),
  site('clothing', 'Westbank Outfitters', 'Clothing', -74, 12, 14, 11, 5, -1, 'Westbank Works'),
  site('hardware', 'Railway Hardware', 'Hardware', -92, 12, 14, 11, 5, -1, 'Westbank Works'),
  site('phones', 'Southline Phones and Radio', 'Electronics', -14, 92, 14, 11, 5, -1, 'Southline'),
  site('flats-west', 'Foundry Row Flats', 'Apartment', -50, -78, 14, 11, 8, 1, 'Westbank Works'),
  site('flats-north', 'Hilltop Flats', 'Apartment', 50, -94, 14, 11, 8, 1, 'Orchard Heights'),
  site('motel', 'Depot Motel', 'Motel', -84, 62, 14, 11, 4.4, -1, 'Westbank Works'),
  { ...site('yacht', 'The Meridian Star', 'Yacht', YACHT.x, YACHT.z, YACHT.w, YACHT.d, YACHT.h, -1, 'Dry Lake'), crowd: 6 },
  { ...site('prison', 'Blackridge Prison', 'Prison', -160, -19, 36, 28, 9, 1, 'Blackridge'), crowd: 9 },
  site('prison-guards', 'Blackridge Guard House', 'Police', -132, 22, 14, 12, 6, -1, 'Blackridge'),
  ...FARMS.flatMap(({ id, name, side, house, barn }) => [
    site(`farm-${id}`, `${name}house`, 'Home', house.x, house.z, 13, 10, 5, side, 'Farmland'),
    { ...site(`barn-${id}`, `${name} Barn`, 'Barn', barn.x, barn.z, 20, 16, 6, side, 'Farmland'), crowd: 3 },
  ]),
  site('lodge', 'Ironback Lodge', 'Home', 48, -170, 13, 10, 5, 1, 'Ironback Mountains'),
  site('mill-jail', 'Mill Creek County Jail', 'Prison', -227, -43, 38, 27, 9, 1, 'Mill Creek'),
  site('mill-clinic', 'Mill Creek Walk-In Clinic', 'Clinic', -199, 17, 17, 15, 5, 1, 'Mill Creek'),
  site('mill-hardware', 'Mill Creek Farm Supply', 'Hardware', -240, 29, 19, 14, 5, 1, 'Mill Creek'),
  site('mill-school', 'Mill Creek Elementary', 'School', -244, 99, 32, 22, 7, -1, 'Mill Creek'),
  site('mill-home-1', 'Mill Lane Cottage', 'Home', -186, 71, 13, 11, 5, 1, 'Mill Creek'),
  site('mill-home-2', 'Heron Street Bungalow', 'Home', -195, 108, 14, 12, 5, 1, 'Mill Creek'),
  site('mill-home-3', 'Heron Street Duplex', 'Home', -246, 126, 16, 12, 6, -1, 'Mill Creek'),
  site('cedar-gym', 'Cedar Athletic Club', 'Gym', -232, 156, 28, 20, 8, 1, 'Cedar Flats'),
  site('cedar-clinic', 'Cedar Family Practice', 'Clinic', -227, 203, 18, 14, 5, -1, 'Cedar Flats'),
  site('cedar-office', 'Cedar Agricultural Offices', 'Office', -119, 218, 24, 18, 8, -1, 'Cedar Flats'),
  site('cedar-store', 'Cedar Flats Market', 'Grocery', -122, 249, 22, 16, 6, -1, 'Cedar Flats'),
  site('cedar-home-1', 'Quarry Road House', 'Home', -92, 211, 14, 12, 5, -1, 'Cedar Flats'),
  site('cedar-home-2', 'Quarry Road Duplex', 'Home', -91, 241, 16, 14, 6, 1, 'Cedar Flats'),
  site('cedar-home-3', 'South Quarry Cottage', 'Home', -36, 243, 14, 11, 5, -1, 'Cedar Flats'),
  site('reed-jail', 'Reedwater Detention Center', 'Prison', 238, -84, 38, 28, 10, 1, 'Reedwater'),
  site('reed-mall', 'Reedwater Galleria', 'Mall', 240, -31, 38, 28, 11, 1, 'Reedwater'),
  site('reed-office', 'Reedwater Medical Offices', 'Office', 193, 30, 20, 18, 8, 1, 'Reedwater'),
  site('reed-gym', 'Reedwater Boxing Gym', 'Gym', 250, 31, 20, 17, 7, -1, 'Reedwater'),
  site('reed-school', 'Reedwater Secondary', 'School', 240, 133, 34, 26, 9, -1, 'Reedwater'),
  site('reed-home-1', 'Reedbank House 4', 'Home', 244, 65, 14, 12, 5, -1, 'Reedwater'),
  site('reed-home-2', 'Reedbank House 8', 'Home', 249, 91, 14, 12, 5, -1, 'Reedwater'),
  site('reed-home-3', 'Reedbank House 11', 'Home', 191, 112, 14, 12, 5, -1, 'Reedwater'),
  site('south-stadium', 'Founders Memorial Stadium', 'Arena', 44, 226, 46, 31, 12, -1, 'Southpoint'),
  site('south-mall', 'Southpoint Shopping Center', 'Mall', 13, 200, 35, 16, 8, 1, 'Southpoint'),
  site('south-clinic', 'Southpoint Urgent Care', 'Clinic', 77, 244, 18, 16, 6, -1, 'Southpoint'),
  site('south-office', 'Southpoint Municipal Offices', 'Office', 104, 181, 18, 16, 9, -1, 'Southpoint'),
  site('east-stadium', 'Alder Creek Fieldhouse', 'Arena', 240, 213, 40, 30, 11, -1, 'Reedwater'),
  site('east-store', 'Alder Creek Outfitters', 'Clothing', 240, 169, 22, 17, 6, -1, 'Reedwater'),
  site('south-store', 'Southpoint Electronics', 'Electronics', 7, 245, 17, 13, 5, -1, 'Southpoint'),
  site('aquarium', 'Hope City Aquarium', 'Aquarium', 52, 270, 44, 32, 8, 1, 'Harbor'),
  site('zoo-pavilion', 'Hope City Zoo Keeper Pavilion', 'Zoo', 319, 15, 24, 14, 5, -1, 'Eastside Zoo'),
  site('zoo-gift', 'Eastside Zoo Gift Shop', 'Clothing', 264, -52, 18, 14, 5, 1, 'Eastside Zoo'),
  site('oceanview-hotel', 'Oceanview Hotel', 'Hotel', -92, 314, 31, 22, 8.5, -1, 'Hope City Beach'),
  site('tidepool-motel', 'Tidepool Motel', 'Motel', -144, 313, 26, 18, 5.8, -1, 'Hope City Beach'),
  site('driftwood-motel', 'Driftwood Motel', 'Motel', 189, 313, 27, 16, 5.8, -1, 'Hope City Beach'),
  site('coral-hotel', 'Coral Bay Hotel', 'Hotel', 246, 314, 32, 20, 8.7, -1, 'Hope City Beach'),
  site('harbor-diner', 'Breakwater Diner', 'Diner', -23, 311, 22, 15, 5.5, -1, 'Harbor'),
  site('harbor-gym', 'Harbor Fitness', 'Gym', 130, 276, 26, 22, 6, 1, 'Harbor'),
  site('coast-grocery', 'Beachside Grocery', 'Grocery', 167, 278, 26, 19, 5.6, 1, 'Hope City Beach'),
  site('west-grocery', 'Westgate Fresh Market', 'Grocery', -328, 270, 27, 17, 6, 1, 'Westgate'),
  site('west-gym', 'Westgate Recreation Center', 'Gym', -307, 307, 24, 18, 6.8, -1, 'Westgate'),
  site('east-grocery', 'Eastside Grocery', 'Grocery', 313, 270, 26, 18, 6, 1, 'Eastside'),
  site('east-clinic', 'Eastside Clinic', 'Clinic', 361, 269, 23, 20, 6, 1, 'Eastside'),
  site('east-office', 'Eastside Harbor Offices', 'Office', 341, 309, 23, 20, 7, -1, 'Eastside'),
];
export const coastalSite = ({ quarter }) => ['Hope City Beach', 'Harbor', 'Eastside Zoo', 'Westgate', 'Eastside'].includes(quarter);
export const outerSite = (site) => coastalSite(site) || ['Mill Creek', 'Reedwater', 'Cedar Flats', 'Southpoint'].includes(site.quarter) || /-(bracken|alder)$/.test(site.id);
/** Guns on show: three to a police station or gun store, along the side walls. */
export const RACKS = BUILDINGS.filter(({ type }) => ['Police', 'Gun Store'].includes(type)).flatMap((place) => layout(place).racks.slice(0, 3).map(({ side, x, z }, i) => ({
  id: `rack-${place.id}-${i}`, kind: 'rack', name: place.type === 'Police' ? 'weapon locker' : 'display rack', site: place.id, side, reach: 2.1,
  x, z, ...(i === 2 ? { gun: 'pistol' } : {}),
})));
/** Every house has a gun safe by its back wall, and three places where the note with its code could be. */
export const SAFES = BUILDINGS.filter(({ type }) => ['Home', 'Mansion'].includes(type)).map((place) => {
  const { id, name, cx, cz, w, d, door } = place;
  const flat = layout(place).pieces.filter(({ type }) => FURNITURE[type].top).map(({ x, z, h, face }) => ({ x: x + face[0] * .12, y: h + .012, z: z + face[1] * .12 }));
  // in the back room on the left, in the corner; the note lies on some furniture, or hangs by the front door
  return { id: `safe-${id}`, kind: 'safe', site: id, name, door, reach: 1.9, x: cx - w / 2 + .64, z: cz - door * (d / 2 - .52), notes: [flat[0], flat.at(-1), { x: cx + 1.5, y: 1.5, z: cz + door * (d / 2 - .18), wall: true }].map((note) => note ?? { x: cx - 1.5, y: 1.5, z: cz + door * (d / 2 - .18), wall: true }) };
});
/** Those who did not make it. The first one, near where you start, always has a pistol. */
export const CORPSES = [[7.4, 1.6, 2.2, 'pistol'], [2.4, -32, .6], [-27.5, -3.2, 1.9], [23, -3.2, 4], [3.2, 31.5, 5.1], [-39, 14, .3], [38.6, -24, 2.8], [-44, -7.4, 3.5], [61, -39.5, 1.2], [-3, -73, 4.6], [38.5, 47, .9], [-36, 58, 5.6], [-22, 137, 1.4], [-126, -8, 3.9], [128, -62, .7], [-8, -160, 2.4]]
  .map(([x, z, yaw, gun], index) => ({ id: `corpse-${index}`, kind: 'corpse', name: 'body', x, z, yaw, reach: 1.7, ...(gun ? { gun } : {}) }));
export const GLOVE_BOXES = VEHICLES.map(({ x, z }, index) => ({ id: `glove-${index}`, car: index, kind: 'glove', name: 'glove compartment', x, z, reach: 2.2 }));
export const GUN_SPOTS = [...RACKS, ...CORPSES, ...GLOVE_BOXES];
export const DISTRICT_SPAWNS = [...SPAWNS, ...[-99, -38, 0, 38, 99].flatMap((n) => [[n, -101], [n, 101], [-101, n], [101, n]]), [37, -49], [36, 43], [-39, -35], [-40, 46], [0, -58], [0, 65],
  [-60, 140], [-20, 172], [30, 130], [70, 150], [0, 106], [-130, 5], [-170, 28], [-138, -30], [-112, 20], [-112, -24], [-110, 80], [-110, -100], [124, -20], [180, -66], [152, -40], [120, 40], [186, 60], [152, 65], [116, 120], [184, 122], [150, 150], [118, 180], [0, -118], [-25, -145], [10, -166], [50, -152],
  [-210, -20], [-204, 52], [-210, 127], [-204, 171], [-193, 224], [-128, 230], [-42, 199], [15, 220], [78, 223], [215, 234], [210, 146], [237, 106], [214, 42], [205, -46], [215, -70], [283, -29], [278, 18], [-278, 20], [-274, 127], [-266, 279], [-112, 293], [0, 298], [114, 294], [272, 294], [364, 290]].filter(([x, z]) => !SAFEHOUSES.some((place) => insideBuilding(place, { x, z })));
export function insideBuilding(place, point) { return Math.abs(point.x - place.cx) < place.w / 2 && Math.abs(point.z - place.cz) < place.d / 2; }
const doorWidth = ({ w }) => w >= 25 ? 4 : 2.6;
/** The openings of a building, as the solid boxes that shut them. A shelter has one, other buildings one at each end. */
export const doorways = (place) => (place.entry ? [place.door] : [-1, 1]).map((edge) => {
  const x = place.cx, z = place.cz + edge * place.d / 2, width = doorWidth(place);
  return { x, z, width, edge, x0: x - width / 2, x1: x + width / 2, z0: z - .16, z1: z + .16, h: 2.7 };
});
const windows = new WeakMap();
export function entryWindow(place) {
  if (!residential(place)) return null;
  if (windows.has(place)) return windows.get(place);
  const { cx, cz, w, d } = place, { walls, boxes } = layout(place);
  let best = null, distance = Infinity;
  for (const side of [1, -1]) for (let offset = -d / 2 + 1.2; offset <= d / 2 - 1.2; offset += .28) {
    const x = cx + side * w / 2, z = cz + offset;
    const inside = { x: x - side * .95, z }, outside = { x: x + side * .95, z };
    const blocked = [...walls, ...boxes].some((wall) => inside.x > wall.x0 - .43 && inside.x < wall.x1 + .43 && z > wall.z0 - .43 && z < wall.z1 + .43);
    const score = Math.hypot(outside.x - place.x, outside.z - place.z);
    if (!blocked && score < distance) { best = { x, z, side, inside, outside }; distance = score; }
  }
  // A few narrow rooms put furniture across the side walls. Use their end hallway instead.
  if (!best) {
    const edge = place.door, x = cx + w * .28, z = cz + edge * d / 2;
    best = { x, z, edge, inside: { x, z: z - edge * .95 }, outside: { x, z: z + edge * .95 } };
  }
  windows.set(place, best);
  return best;
}
export function buildingWalls(place) {
  const { cx, cz, w, d, h } = place, width = doorWidth(place);
  const wall = (x, z, span, depth) => ({ x0: x - span / 2, x1: x + span / 2, z0: z - depth / 2, z1: z + depth / 2, h });
  const segment = (w - width) / 2;
  const walls = [
    ...[-1, 1].flatMap((edge) => place.entry && edge !== place.door ? [wall(cx, cz + edge * d / 2, w, .32)]
      : [-1, 1].map((side) => wall(cx + side * (width + segment) / 2, cz + edge * d / 2, segment, .32))),
    ...[-1, 1].map((edge) => wall(cx + edge * w / 2, cz, .32, d)),
  ];
  const window = entryWindow(place);
  if (!window) return walls;
  const { x, z, side, edge } = window;
  const panel = walls.find((box) => side ? box.x0 < x && box.x1 > x && box.z0 < z && box.z1 > z && box.x1 - box.x0 < .4 :
    box.z0 < z && box.z1 > z && box.x0 < x && box.x1 > x && box.z1 - box.z0 < .4);
  if (!panel) return walls;
  const axis = side ? 'z' : 'x', start = axis + '0', end = axis + '1', center = side ? z : x;
  const lo = Math.max(panel[start], center - ACCESS.windowWidth / 2), hi = Math.min(panel[end], center + ACCESS.windowWidth / 2);
  return [...walls.filter((box) => box !== panel), { ...panel, [end]: lo }, { ...panel, [start]: hi },
    { ...panel, [start]: lo, [end]: hi, h: ACCESS.sill },
    { ...panel, [start]: lo, [end]: hi, y0: ACCESS.lintel, overhead: true }];
}

/** Everything you can't walk through: { x0, x1, z0, z1, h }. */
export function solids(expanded = false) {
  const list = [], add = (x, z, w, d, h, y0 = 0) => list.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 });
  if (expanded) list.push(...[...BUILDINGS, ...SAFEHOUSES].flatMap(buildingWalls), ...valleySolids(), ...[...BUILDINGS, ...SAFEHOUSES].flatMap((place) => { const { walls, boxes } = layout(place); return [...walls, ...boxes]; }));
  else {
    for (const b of HOUSES) add(b.x, b.z, b.w, b.d, b.h + 1.6);
    add(CHURCH.x, CHURCH.z, CHURCH.w, CHURCH.d, CHURCH.h + 3); add(CHURCH.tower.x, CHURCH.tower.z, CHURCH.tower.w, CHURCH.tower.w, 18);
    add(DINER.x, DINER.z, DINER.w, DINER.d, DINER.h + .4); add(GARAGE.x, GARAGE.z, GARAGE.w, GARAGE.d, GARAGE.h + .4);
  }
  if (!expanded) { const c = GARAGE.canopy; for (const a of [-1, 1]) for (const b of [-1, 1]) add(c.x + a * (c.w / 2 - .5), c.z + b * (c.d / 2 - .5), .4, .4, c.h); for (const e of [-1.7, 1.7]) add(c.x + e, c.z, .7, 1.1, 1.7); }
  if (expanded) VEHICLES.forEach((car, i) => list.push(...carBoxes(car).map((box) => ({ ...box, car: i })))); // main.js puts them where they stand by now
  else for (const [x, z, turn] of CARS) { const s = Math.abs(Math.sin(turn)), c = Math.abs(Math.cos(turn)); add(x, z, 1.85 * c + 4.2 * s, 1.85 * s + 4.2 * c, 1.25); }
  for (const [x, z] of LAMPS) add(x, z, .3, .3, 5); for (const [x, z] of FIRES) add(x, z, .75, .75, 1);
  if (expanded) for (const { x, z } of SAFES) add(x, z, .8, .62, 1.5);
  if (expanded) for (const { x, z, size } of GATHER_TREES) add(x, z, .45 * size, .45 * size, .5);
  else {
    for (const [x, z, s] of CRATES) add(x, z, s, s, s);
    for (const [x, z, s] of TREES) add(x, z, .55 * s, .55 * s, 6);
    for (const [x, z] of GRAVES) add(x, z, .85, .25, 1);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(TOWER.x + a * 1.7, TOWER.z + b * 1.7, .3, .3, 9); add(0, 0, 3.6, 3.6, 1.1); add(0, 0, 1.1, 1.1, 4);
  return Object.assign(list, expanded ? { half: DISTRICT_HALF } : {});
}

export { HARVEST };
/** Every fridge, wardrobe and toolbox in town. */
export const CONTAINERS = BUILDINGS.flatMap(containers);
const storefronts = BUILDINGS.filter(({ type }) => ['Grocery', 'Pharmacy', 'Hardware', 'Electronics', 'Clothing', 'Gun Store', 'Diner'].includes(type));
const shopCounters = storefronts.flatMap((site) => CONTAINERS.filter((box) => box.site === site.id && FURNITURE[box.type].loot === 'desk').slice(0, 1).map((box) => ({
  ...box, source: 'counter', clue: `At the counter in ${site.name}`, site: site.id,
})));
const carKeyPlaces = VEHICLES.map((car, i) => {
  const candidates = i % 2 === 0 && shopCounters.length ? shopCounters : CORPSES.map((body) => ({ ...body, source: 'body' }));
  const place = candidates.reduce((best, point) => !best || Math.hypot(point.x - car.x, point.z - car.z) < Math.hypot(best.x - car.x, best.z - car.z) ? point : best, null);
  const dx = place.x - car.x, dz = place.z - car.z;
  const direction = Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 'east' : 'west' : dz > 0 ? 'south' : 'north';
  return { ...place, car: i, clue: place.clue ?? `Search a body ${Math.round(Math.hypot(dx, dz))} m ${direction}` };
});
export const carKeyPlace = (index) => carKeyPlaces[index];
export const houseKeyPlace = (house, kind) => ({
  x: house.cx + (kind === 'rock' ? -1.72 : 0),
  z: house.cz + house.door * (house.d / 2 + (kind === 'rock' ? 1.45 : .88)),
});
