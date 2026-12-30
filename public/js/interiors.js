// The inside of every building: its rooms, what furniture stands in them and what can be found in it.
// No drawing in here. A building always gets the same rooms; what is hidden in them differs from save to save.
import { GOODS, roll } from './rules.js';

/** Furniture. w along the wall, d out from it, h high. loot: which table below; top: high enough and flat enough for a note. */
export const FURNITURE = {
  fridge: { w: .85, d: .75, h: 1.85, name: 'fridge', loot: 'fridge' }, stove: { w: .75, d: .7, h: .95, name: 'stove', loot: 'kitchen' }, counter: { w: 1.5, d: .65, h: .95, name: 'cupboards', loot: 'kitchen', top: true },
  table: { w: 1.4, d: .85, h: .78, top: true }, sofa: { w: 1.9, d: .85, h: .85, name: 'sofa', loot: 'cushions' }, tv: { w: 1.4, d: .5, h: 1.2, name: 'TV stand', loot: 'electric' }, bookcase: { w: 1.1, d: .4, h: 2, name: 'bookcase', loot: 'papers' },
  single: { w: 1.95, d: .95, h: .6, name: 'bed', loot: 'cushions' }, bed: { w: 1.5, d: 2.05, h: .62, name: 'bed', loot: 'cushions' }, wardrobe: { w: 1.2, d: .62, h: 2.05, name: 'wardrobe', loot: 'clothes' }, dresser: { w: 1.1, d: .5, h: .9, name: 'dresser', loot: 'clothes', top: true },
  cabinet: { w: .8, d: .5, h: 1.6, name: 'medicine cabinet', loot: 'bathroom' }, toilet: { w: .55, d: .7, h: .85 }, bath: { w: 1.65, d: .78, h: .6 },
  desk: { w: 1.45, d: .72, h: .77, name: 'desk', loot: 'desk', top: true }, files: { w: .95, d: .6, h: 1.35, name: 'filing cabinet', loot: 'papers' }, vending: { w: .95, d: .8, h: 1.85, name: 'vending machine', loot: 'snacks' },
  shelf: { w: 1.8, d: .55, h: 1.9, name: 'shelves', loot: 'storage' }, crate: { w: 1, d: .9, h: .9, name: 'crate', loot: 'storage' }, toolbench: { w: 1.7, d: .72, h: .95, name: 'tool bench', loot: 'tools', top: true }, machine: { w: 1.7, d: 1.2, h: 1.6, name: 'machine', loot: 'machine' }, drum: { w: .65, d: .65, h: .95 },
  locker: { w: 1.4, d: .5, h: 1.9, name: 'lockers', loot: 'lockers' }, ward: { w: 1, d: 2, h: .8, name: 'hospital bed', loot: 'cushions' }, cart: { w: .8, d: .5, h: .95, name: 'medical cart', loot: 'medical' }, drugs: { w: 1.7, d: .5, h: 1.9, name: 'medicine shelves', loot: 'medical' },
  school: { w: .8, d: .6, h: .75, name: 'school desk', loot: 'school' }, board: { w: 2.2, d: .16, h: 2 }, rail: { w: 1.6, d: .6, h: 1.55, name: 'clothes rail', loot: 'fashion' }, till: { w: 1.6, d: .7, h: 1, name: 'till', loot: 'desk', top: true },
  groceries: { w: 1.9, d: .6, h: 1.9, name: 'grocery shelves', loot: 'grocery' }, gadgets: { w: 1.7, d: .55, h: 1.6, name: 'phone display', loot: 'gadgets' }, hardware: { w: 1.8, d: .55, h: 1.9, name: 'hardware shelves', loot: 'tools' }, washer: { w: .7, d: .68, h: .92, name: 'washing machine', loot: 'laundry' },
  pew: { w: 2.2, d: .5, h: .95 }, altar: { w: 1.9, d: .8, h: 1, name: 'altar', loot: 'papers', top: true }, bunk: { w: 1, d: 2, h: 1.6, name: 'bunk', loot: 'cushions' },
  hay: { w: 1.6, d: 1, h: 1 }, bar: { w: 2, d: .7, h: 1.1, name: 'bar', loot: 'minibar', top: true }, engine: { w: 2.6, d: 1.3, h: 1.7, name: 'engine', loot: 'machine' },
};
/** What each kind of place may hold: [thing, how likely against the rest, most at once]. */
export const LOOT = {
  fridge: [['food', 4, 2], ['snack', 4, 2], ['water', 5, 2], ['cans', 3, 2]], kitchen: [['food', 5, 2], ['cans', 5, 3], ['utensils', 4, 1], ['toaster', 3, 1], ['snack', 3, 2], ['water', 2, 1]], snacks: [['snack', 6, 3], ['water', 5, 3], ['cans', 3, 2]], grocery: [['food', 7, 3], ['snack', 5, 3], ['water', 5, 3], ['cans', 3, 3]],
  bathroom: [['pills', 4, 2], ['bandage', 5, 2], ['medicine', 3, 1], ['rags', 3, 2], ['pipe', 2, 1]], medical: [['firstaid', 2, 1], ['pills', 4, 3], ['bandage', 6, 3], ['medicine', 6, 2], ['rags', 2, 2]], cushions: [['rags', 5, 2], ['phone', 3, 1], ['snack', 2, 1], ['cans', 2, 1]],
  clothes: [['bag', 2, 1], ['wear', 5, 1], ['rags', 5, 2], ['phone', 1, 1]], fashion: [['bag', 3, 1], ['wear', 8, 1], ['rags', 4, 3]], laundry: [['wear', 3, 1], ['rags', 6, 3], ['machinery', 1, 1]], lockers: [['bag', 2, 1], ['rounds', 2, 2], ['shells', 2, 2], ['bolts', 1, 2], ['wear', 3, 1], ['rags', 3, 1], ['phone', 3, 1], ['snack', 3, 1], ['bandage', 2, 1], ['ammo', 1, 1]],
  electric: [['radio', 4, 1], ['laptop', 2, 1], ['phone', 3, 1], ['clock', 3, 1], ['hardware', 3, 1]], gadgets: [['phone', 7, 3], ['laptop', 4, 1], ['radio', 4, 1], ['clock', 2, 1]], desk: [['map', 2, 1], ['phone', 5, 1], ['laptop', 3, 1], ['clock', 3, 1], ['snack', 3, 1], ['hardware', 1, 1]], papers: [['map', 2, 1], ['clock', 3, 1], ['phone', 3, 1], ['rags', 2, 1], ['radio', 2, 1], ['lamp', 3, 1]],
  minibar: [['water', 5, 3], ['snack', 5, 3], ['cans', 4, 3], ['food', 2, 1]],
  school: [['bag', 2, 1], ['snack', 4, 1], ['phone', 4, 1], ['rags', 2, 1]], storage: [['gas', 2, 1], ['kit', 1, 1], ['shovel', 1, 1], ['cans', 4, 3], ['tools', 3, 1], ['pipe', 4, 2], ['planks', 5, 2], ['food', 2, 2], ['hardware', 3, 1]], tools: [['kit', 3, 1], ['gas', 2, 1], ['shovel', 2, 1], ['tools', 6, 2], ['pipe', 4, 2], ['hardware', 4, 2], ['planks', 3, 2], ['battery', 2, 1]], machine: [['gas', 3, 1], ['kit', 2, 1], ['machinery', 6, 2], ['pipe', 4, 2], ['battery', 3, 1], ['hardware', 3, 1]],
};
/** Rooms: what stands along the walls, in order of importance, and what fills the middle of a large one. */
const ROOMS = {
  kitchen: { name: 'Kitchen', floor: '#b9b29c', wall: '#a9a58c', along: ['fridge', 'counter', 'stove', 'counter'], middle: 'table' }, living: { name: 'Living room', floor: '#7d5f45', wall: '#8c7a63', along: ['sofa', 'tv', 'bookcase'], middle: 'table' }, bedroom: { name: 'Bedroom', floor: '#6f6a78', wall: '#8a8294', along: ['wardrobe', 'bed', 'dresser'] },
  bathroom: { name: 'Bathroom', floor: '#9fb3b3', wall: '#8fa8a8', along: ['cabinet', 'toilet', 'bath'] }, study: { name: 'Study', floor: '#6b5140', wall: '#6d7a68', along: ['desk', 'bookcase', 'files'] }, laundry: { name: 'Laundry', floor: '#a3a69f', wall: '#93a09a', along: ['washer', 'washer', 'shelf'] },
  office: { name: 'Office', floor: '#6a7276', wall: '#8d989b', along: ['desk', 'files', 'bookcase'], middle: 'desk' }, meeting: { name: 'Meeting room', floor: '#5f6a72', wall: '#7f8b90', along: ['files', 'tv'], middle: 'table' }, breakroom: { name: 'Break room', floor: '#9a9583', wall: '#a39c86', along: ['vending', 'fridge', 'counter'], middle: 'table' },
  lockers: { name: 'Locker room', floor: '#8b9294', wall: '#7b8a8f', along: ['locker', 'locker', 'locker'], middle: 'locker' }, storage: { name: 'Storage room', floor: '#77736a', wall: '#7e7a6c', along: ['shelf', 'crate', 'shelf'], middle: 'crate' }, toolroom: { name: 'Workshop', floor: '#6c6a64', wall: '#7a7566', along: ['toolbench', 'hardware', 'drum'], middle: 'machine' },
  ward: { name: 'Ward', floor: '#b4bdb8', wall: '#a7bab4', along: ['ward', 'cabinet', 'ward'], middle: 'ward' }, surgery: { name: 'Operating room', floor: '#a9b9b7', wall: '#86aaa5', along: ['cart', 'drugs', 'cart'], middle: 'ward' }, pharmacy: { name: 'Pharmacy', floor: '#c0c4b8', wall: '#9db59d', along: ['drugs', 'drugs', 'till'], middle: 'drugs' }, waiting: { name: 'Waiting room', floor: '#8f9a94', wall: '#a3ab9b', along: ['sofa', 'vending', 'sofa'] },
  classroom: { name: 'Classroom', floor: '#8a7658', wall: '#9a9a78', along: ['board', 'bookcase'], middle: 'school' }, library: { name: 'Library', floor: '#5c4a3a', wall: '#7c6a54', along: ['bookcase', 'bookcase', 'desk'], middle: 'bookcase' }, canteen: { name: 'Canteen', floor: '#a59f8c', wall: '#a8a083', along: ['counter', 'fridge', 'vending'], middle: 'table' },
  fashion: { name: 'Clothes shop', floor: '#8b7a72', wall: '#a88d86', along: ['rail', 'rail', 'till'], middle: 'rail' }, grocery: { name: 'Grocery', floor: '#b3ae9b', wall: '#9ba884', along: ['groceries', 'fridge', 'till'], middle: 'groceries' }, gadgets: { name: 'Phone shop', floor: '#6d757f', wall: '#7f93a8', along: ['gadgets', 'gadgets', 'till'], middle: 'gadgets' }, hardware: { name: 'Hardware shop', floor: '#7d7566', wall: '#a08a5e', along: ['hardware', 'toolbench', 'till'], middle: 'hardware' },
  booths: { name: 'Dining room', floor: '#a14f45', wall: '#b8a58c', along: ['sofa', 'table', 'sofa'], middle: 'table' }, armory: { name: 'Armory', floor: '#5d646a', wall: '#6d7780', along: [] }, cells: { name: 'Cells', floor: '#6d7071', wall: '#767f82', along: ['bunk', 'bunk'] }, vestry: { name: 'Vestry', floor: '#6b5442', wall: '#8a8370', along: ['wardrobe', 'altar'] },
  concession: { name: 'Snack bar', floor: '#94775a', wall: '#a8745a', along: ['vending', 'counter', 'fridge'], middle: 'crate' }, firstaid: { name: 'First aid room', floor: '#b4bdb8', wall: '#a7bab4', along: ['drugs', 'ward', 'cart'] },
  cellblock: { name: 'Cell block', floor: '#6d7071', wall: '#767f82', along: ['single', 'toilet', 'single'], middle: 'bunk' }, showers: { name: 'Showers', floor: '#9fb3b3', wall: '#8fa8a8', along: ['locker', 'cabinet', 'toilet'] },
  galley: { name: 'Galley', floor: '#b9b29c', wall: '#c9ccc6', along: ['fridge', 'stove', 'counter'], middle: 'counter' }, cabin: { name: 'Cabins', floor: '#7a4f38', wall: '#d8d2c2', along: ['wardrobe', 'bed', 'dresser'], middle: 'dresser' }, engineroom: { name: 'Engine room', floor: '#5d646a', wall: '#7f8b8f', along: ['toolbench', 'drum', 'hardware'], middle: 'engine' }, lounge: { name: 'Lounge', floor: '#35506a', wall: '#d8d2c2', along: ['sofa', 'tv', 'sofa'], middle: 'bar' }, dining: { name: 'Dining room', floor: '#7a4f38', wall: '#cbb894', along: ['bar', 'bookcase', 'bar'], middle: 'table' },
};
/** half: half the width of the hall in the middle. rooms: left and right in turn, from the back. most: rooms to a side. part: how much of the depth has rooms. open: what stands in the rest. */
const PLANS = {
  Home: { half: 1.7, most: 3, rooms: ['kitchen', 'bedroom', 'living', 'bathroom', 'laundry', 'study'] }, Mansion: { half: 2.2, most: 3, rooms: ['kitchen', 'bedroom', 'library', 'bathroom', 'living', 'bedroom'] }, Apartment: { half: 1.7, most: 3, rooms: ['bedroom', 'kitchen', 'bathroom', 'bedroom', 'living', 'laundry'] }, Motel: { half: 1.7, most: 3, rooms: ['bedroom', 'bedroom', 'bathroom', 'laundry', 'bedroom', 'office'] },
  Church: { half: 1.7, most: 1, part: .34, rooms: ['vestry', 'storage'], open: 'pew' }, Garage: { half: 1.7, most: 1, part: .45, rooms: ['office', 'toolroom'], open: 'machine' }, Diner: { half: 2.2, most: 2, rooms: ['kitchen', 'bathroom', 'booths', 'booths'] }, Office: { half: 1.9, most: 3, rooms: ['office', 'meeting', 'breakroom', 'office', 'office', 'library'] },
  Warehouse: { half: 2.4, most: 1, part: .3, rooms: ['office', 'breakroom'], open: 'shelf' }, Factory: { half: 2.6, most: 1, part: .26, rooms: ['lockers', 'toolroom'], open: 'machine' }, Hospital: { half: 2.6, most: 4, rooms: ['ward', 'surgery', 'pharmacy', 'ward', 'ward', 'firstaid', 'waiting', 'breakroom'] }, School: { half: 2.4, most: 4, rooms: ['classroom', 'canteen', 'classroom', 'library', 'lockers', 'classroom', 'office', 'storage'] },
  Mall: { half: 3.2, most: 4, rooms: ['fashion', 'grocery', 'gadgets', 'hardware', 'pharmacy', 'fashion', 'canteen', 'booths'] }, Arena: { half: 15.4, most: 4, rooms: ['lockers', 'concession', 'lockers', 'firstaid', 'storage', 'office', 'concession', 'lockers'] },
  Police: { half: 1.9, most: 2, rooms: [] }, 'Gun Store': { half: 1.7, most: 2, rooms: [] },
  Grocery: { half: 1.7, most: 2, rooms: ['storage', 'breakroom', 'grocery', 'grocery'] }, Pharmacy: { half: 1.7, most: 2, rooms: ['pharmacy', 'storage', 'pharmacy', 'firstaid'] }, Clothing: { half: 1.7, most: 2, rooms: ['storage', 'laundry', 'fashion', 'fashion'] }, Hardware: { half: 1.7, most: 2, rooms: ['toolroom', 'storage', 'hardware', 'hardware'] }, Electronics: { half: 1.7, most: 2, rooms: ['toolroom', 'office', 'gadgets', 'gadgets'] },
  Prison: { half: 2.8, most: 4, rooms: ['cellblock', 'cellblock', 'cellblock', 'canteen', 'showers', 'cellblock', 'office', 'firstaid'] }, Barn: { half: 1.9, most: 1, part: .4, rooms: ['toolroom', 'storage'], open: 'hay' }, Yacht: { half: 12, most: 3, rooms: ['engineroom', 'galley', 'cabin', 'dining', 'cabin', 'lounge'] },
};
const THICK = .14, DOOR = 1.5, onGrid = (z) => Math.floor(z) + .5, made = new Map();
/** { half, rooms, walls, pieces, boxes } for a building: walls and furniture are solid boxes. */
export function layout(place) {
  if (made.has(place.id)) return made.get(place.id);
  const { cx, cz, w, d, h, door, type, id } = place, plan = PLANS[type], high = Math.min(2.7, h - .4), part = plan.part ?? 1, back = cz - door * (d / 2 - .16), length = (d - .32) * part, n = Math.max(1, Math.min(plan.most, Math.floor(length / 3.3)));
  const rooms = [], walls = [], pieces = [], box = (x0, x1, z0, z1, more) => walls.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h: high, ...more });
  let made_ = 0;
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const inner = cx + side * plan.half, outer = cx + side * (w / 2 - .16), a = back + door * length * i / n, b = back + door * length * (i + 1) / n, z0 = Math.min(a, b), z1 = Math.max(a, b);
    let kind = plan.rooms[made_++ % (plan.rooms.length || 1)];
    if (!plan.rooms.length) kind = [[-1, -.27], [1, -.27], [-1, .27]].some(([s, at]) => s === side && cz + at * d > z0 && cz + at * d < z1) ? 'armory' : type === 'Police' ? 'cells' : 'storage';
    const gap = Math.max(z0 + 1, Math.min(z1 - 1, onGrid((z0 + z1) / 2))), room = { kind, ...ROOMS[kind], id: `${id}-${i}${side < 0 ? 'l' : 'r'}`, side, x0: Math.min(inner, outer), x1: Math.max(inner, outer), z0, z1, doorZ: gap, doorX: inner, last: i === 0 };
    rooms.push(room);
    box(inner - THICK / 2, inner + THICK / 2, z0, gap - DOOR / 2); box(inner - THICK / 2, inner + THICK / 2, gap + DOOR / 2, z1);
    if (i < n - 1 || part < 1) box(inner, outer, b - THICK / 2, b + THICK / 2);
    furnish(room, place, pieces);
  }
  if (plan.open) { // the hall opens up towards the front
    const from = back + door * (length + 2.1), to = cz + door * (d / 2 - 2.1), deep = Math.abs(to - from), f = FURNITURE[plan.open], tight = plan.open === 'pew';
    for (const side of [-1, 1]) for (let x = plan.half + f.w / 2 + .1; x + f.w / 2 < w / 2 - (tight ? .3 : 2.1); x += f.w + 1.9) for (let t = f.d / 2; t < deep; t += f.d + (tight ? .95 : 2)) pieces.push({ type: plan.open, x: cx + side * x, z: from + door * t, face: [0, tight ? -door : door], ...sized(f, true) });
  }
  pieces.forEach((piece, i) => { piece.id = `${id}-${i}`; });
  const result = { half: plan.half, rooms, walls, pieces, boxes: pieces.filter(({ type: t }) => t !== 'board').map(({ x, z, sx, sz, h: tall }) => ({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2, h: tall })) };
  made.set(id, result);
  return result;
}
const sized = ({ w, d, h }, across) => ({ sx: across ? w : d, sz: across ? d : w, h });
function furnish(room, place, pieces) {
  const { side, x0, x1, z0, z1, along, middle } = room, wide = x1 - x0, deep = z1 - z0, safe = room.last && side < 0 && ['Home', 'Mansion'].includes(place.type), start = pieces.length;
  // along the outer wall, leaving the corner by the back wall to a gun safe where there is one
  let z = z0 + .14, end = z1 - .14;
  if (safe) { if (place.door > 0) z += .85; else end -= .85; }
  const outer = side < 0 ? x0 : x1, fits = [];
  let left = end - z;
  for (const wish of along) { const type = ['bed', 'bunk'].includes(wish) || wish === 'ward' && wide < 4 ? 'single' : wish, f = FURNITURE[type]; if (f.w <= left && f.d < wide - 1.6 && (type !== 'single' || wide > 2.7)) { fits.push(type); left -= f.w + .08; } }
  const gap = left / Math.max(1, fits.length);
  for (const type of fits) { const f = FURNITURE[type]; pieces.push({ type, room: room.id, x: outer - side * (f.d / 2 + .02), z: z + f.w / 2 + gap / 2, face: [-side, 0], ...sized(f, false) }); z += f.w + .08 + gap; }
  if (!middle) return;
  // rows across the middle of the bigger rooms, with room to walk around every one
  const f = FURNITURE[middle], reach = Math.max(0, ...pieces.slice(start).map(({ sx }) => sx)), a = Math.min(room.doorX, outer - side * reach), b = Math.max(room.doorX, outer - side * reach), inner = side < 0 ? b - 2.1 : a + 2.1, far = side < 0 ? a + 1.9 : b - 1.9, span = Math.abs(far - inner);
  if ((far - inner) * side < f.w) return;
  const across = Math.min(6, Math.floor((span + 1.9) / (f.w + 1.9))), rows = Math.min(4, Math.floor((deep - 1.9) / (f.d + 1.9)));
  for (let i = 0; i < across; i++) for (let k = 0; k < rows; k++) {
    const x = inner + side * (f.w / 2 + (across > 1 ? i * (span - f.w) / (across - 1) : (span - f.w) / 2)), at = z0 + deep * (k + 1) / (rows + 1);
    pieces.push({ type: middle, room: room.id, x, z: at, face: [0, place.door], ...sized(f, true) });
  }
}
/** Everything in a building that can be searched, with a place to stand in front of it. */
export const containers = (place) => layout(place).pieces.filter(({ type }) => FURNITURE[type].loot).map((piece) => ({ id: 'box-' + piece.id, x: piece.x + piece.face[0] * (piece.face[0] ? piece.sx : piece.sz) / 2, z: piece.z + piece.face[1] * piece.sz / 2, y: Math.min(1.35, piece.h * .7), site: place.id, room: piece.room, type: piece.type, name: FURNITURE[piece.type].name }));
/** What is in one of them in this save: [{ item, qty }], sometimes nothing. */
export function contents({ id, type }, seed) {
  if (roll(seed, id + 'empty') < .14) return [];
  const table = LOOT[FURNITURE[type].loot], found = new Map(), total = table.reduce((sum, [, odds]) => sum + odds, 0);
  for (let i = 0; i < (roll(seed, id + 'n') < .45 ? 2 : 1); i++) {
    let r = roll(seed, id + i) * total;
    const [item, , most] = table.find(([, odds]) => (r -= odds) < 0) ?? table[0];
    found.set(item, Math.max(found.get(item) ?? 0, (1 + Math.floor(roll(seed, id + i + 'q') * most)) * (GOODS[item]?.per ?? 1)));
  }
  return [...found].map(([item, qty]) => ({ item, qty }));
}
/** The clothes in one: something to put on, always the same for that save and place. */
export function garmentIn({ id }, seed) {
  const r = roll(seed, id + 'wear');
  return r < .7 ? { garment: Math.floor(roll(seed, id + 'cut') * 3), outfit: Math.floor(roll(seed, id + 'dye') * 5) } : { gear: Math.floor(roll(seed, id + 'cut') * 3) };
}
