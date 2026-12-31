// The rules of the game, without any graphics, so that they can be tested by themselves.
export const HALF = 36; // the town runs from -36 to 36 in x and z

export const GUNS = {
  pistol: { name: 'Pistol', damage: 34, pellets: 1, spread: .012, every: .17, clip: 12, spare: 60, reload: 1.15, auto: false, kick: .022, range: 70 },
  shotgun: { name: 'Shotgun', damage: 19, pellets: 9, spread: .062, every: .8, clip: 6, spare: 36, reload: 2.1, auto: false, kick: .07, range: 28 },
  rifle: { name: 'Rifle', damage: 31, pellets: 1, spread: .018, every: .105, clip: 30, spare: 150, reload: 1.8, auto: true, kick: .014, range: 90 },
  crossbow: { name: 'Crossbow', damage: 130, pellets: 1, spread: .008, every: .5, clip: 1, spare: 14, reload: 1.7, auto: false, kick: .02, range: 60, quiet: true },
  carbine: { name: 'Carbine', damage: 46, pellets: 1, spread: .01, every: .19, clip: 20, spare: 100, reload: 1.7, auto: false, kick: .018, range: 105 },
  hunting: { name: 'Hunting Rifle', damage: 145, pellets: 1, spread: .003, every: 1.05, clip: 5, spare: 30, reload: 2.3, auto: false, kick: .055, range: 150 },
  // melee: reach in metres; cleave is how many one swing can hit
  bat: { name: 'Baseball Bat', melee: true, damage: 42, every: .62, reach: 2.3, cleave: 3, shove: .5, clip: 1, spare: 0, auto: true, kick: .012, range: 0 },
  machete: { name: 'Machete', melee: true, damage: 52, every: .54, reach: 2.15, cleave: 1, shove: .2, clip: 1, spare: 0, auto: true, kick: .01, range: 0 },
  crowbar: { name: 'Crowbar', melee: true, damage: 68, every: .78, reach: 2.2, cleave: 1, shove: .4, clip: 1, spare: 0, auto: true, kick: .014, range: 0 },
};
export const MELEE = Object.keys(GUNS).filter((id) => GUNS[id].melee), LONG_ARMS = ['shotgun', 'rifle', 'crossbow', 'carbine', 'hunting'], RIFLES = ['rifle', 'carbine', 'hunting'];
export const loadout = (id) => ({ gun: id, own: { [id]: { clip: GUNS[id].clip, spare: GUNS[id].spare } } });

/** A number from 0 to 1 that is always the same for one save and one place. */
export function roll(seed, id) {
  let h = seed >>> 0;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
  h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0;
  return ((h ^ h >>> 13) >>> 0) / 4294967296;
}
/** What is waiting at a place: the id of a gun, or null for a bit of scrap. */
export function gunAt({ id, kind, gun }, seed) {
  const r = roll(seed, id);
  if (kind === 'corpse' && gun) return gun; // one authored starter pistol
  const chance = { safe: .24, rack: .32, corpse: .09, glove: .045 }[kind] ?? 0;
  if (r >= chance) return null;
  if (gun) return gun;
  if (kind === 'safe' || kind === 'rack') return LONG_ARMS[Math.floor(roll(seed, id + '-model') * LONG_ARMS.length)];
  return kind === 'glove' || r < .065 ? 'pistol' : r < .079 ? 'shotgun' : 'hunting';
}
export const ACCESS = { carChance: .38, houseKeyChance: .6, reach: 1.75, windowWidth: 1.6, sill: .72, lintel: 2.13 };
export const residential = ({ type }) => type === 'Home' || type === 'Mansion' || type === 'Apartment';
/** Which of its hiding places the note with a safe's code is in. */
export const noteOf = (safe, seed) => safe.notes[Math.floor(roll(seed, safe.id + '-note') * safe.notes.length)];
export const safeCode = (seed, id) => String(1000 + Math.floor(roll(seed, id + '-code') * 9000));
export const KINDS = {
  walker: { health: 1, speed: 1.25, damage: 16, size: 1, points: 60 },
  runner: { health: .7, speed: 3.7, damage: 12, size: .94, points: 80 },
  brute: { health: 5.5, speed: 1.55, damage: 34, size: 1.42, points: 250 },
};

export const TRAITS = [
  { name: 'Tough', detail: '+25 max health', maxHealth: 125 },
  { name: 'Fleet-footed', detail: '15% faster movement', speed: 1.15 },
  { name: 'Deadeye', detail: '25% tighter shot spread', spread: .75 },
  { name: 'Field Medic', detail: '50% faster recovery', recovery: 1.5 },
  { name: 'Quick Hands', detail: '25% shorter reloads', reload: .75 },
  { name: 'Scavenger', detail: '+1 supply per cache opened', scavenging: 1 },
];
const NAMES = ['Ari', 'Bea', 'Cal', 'Dara', 'Ellis', 'Fern', 'Inez', 'Jules', 'Kit', 'Lena', 'Milo', 'Noor', 'Owen', 'Ren', 'Sam', 'Tess'];
export const SHELTERS = [
  { name: 'Shelter', cost: 0, beds: 5, detail: 'Room for 5 people' },
  { name: 'Infirmary', cost: 4, beds: 8, detail: 'Room for 8 people, and faster recovery at base' },
  { name: 'Watchtower', cost: 6, beds: 12, detail: 'Room for 12 people, and 35% less damage at base. Draws hostile demands.' },
  { name: 'Compound', cost: 9, beds: 16, detail: 'Room for 16 people, stronger walls and 45% less damage at base' },
  { name: 'Citadel', cost: 13, beds: 20, detail: 'Room for 20 people, hardened defenses and 55% less damage at base' },
];
export const TRIBUTE = { first: [110, 165], gap: [190, 290], supplies: [3, 6], wait: 40, cageRange: 2.8 };
export const defenseScale = (level) => level >= 4 ? .45 : level === 3 ? .55 : level === 2 ? COMMUNITY.defendedDamage : 1;
export const COMMUNITY = {
  starters: 3, startingSupplies: 2, recruitCost: 3, claimRange: 2.8, cacheRange: 2.1,
  homeRange: 5, doorRange: 2.8, claimThreatRange: 6, firstWaveDelay: 3, waveSupplies: 2,
  infirmaryRecovery: 22, defendedDamage: .65, regroupTime: 1.5,
};

/** People walking with you: speeds in m/s, distances in metres. */
export const SQUAD = { walk: 3.4, jog: 5.2, run: 7.8, stop: 2, slack: .7, radius: .32, room: .85, talkRange: 3, stuckTime: 3 };

export const DAY_SECONDS = 90, INFECTION_SECONDS = DAY_SECONDS * 2;
export const CAMPAIGN = { firstEncounter: 12, roamingGap: 13, darkGap: 8, maxRoamers: 6, leaderSupplies: 2, autosaveGap: 5 };
export const SCRAP_ITEMS = {
  cans: { name: 'Metal can', gives: { metal: 1 } }, utensils: { name: 'Bent cookware', gives: { metal: 2 } }, hardware: { name: 'Broken hardware', gives: { metal: 3 } }, machinery: { name: 'Machine parts', gives: { metal: 4 } },
  phone: { name: 'Dead phone', gives: { parts: 1 } }, radio: { name: 'Broken radio', gives: { parts: 2, metal: 1 } }, laptop: { name: 'Cracked laptop', gives: { parts: 3, metal: 1 } }, clock: { name: 'Stopped clock', gives: { parts: 1, metal: 1 } }, lamp: { name: 'Desk lamp', gives: { parts: 1, metal: 1 } }, toaster: { name: 'Old toaster', gives: { metal: 2, parts: 1 } }, battery: { name: 'Car battery', gives: { metal: 2, parts: 2 } },
  pipe: { name: 'Length of pipe', gives: { metal: 2 } }, tools: { name: 'Rusty tools', gives: { metal: 3 } }, planks: { name: 'Broken furniture', gives: { wood: 2 } }, rags: { name: 'Old rags', gives: { cloth: 1 } },
};
export const MATERIALS = { metal: 'Metal', wood: 'Wood', sticks: 'Sticks', cloth: 'Cloth', parts: 'Parts', stone: 'Stone' };
export const givesText = (gives) => Object.entries(gives).map(([id, n]) => `${n} ${id}`).join(' + ');
/** What clothes do for whoever wears them: how much of a blow gets through, and how likely a companion's bite takes. */
export const ARMOR = { garment: [1, .95, .9], gear: [1, 1, .9] };
export const armorOf = (look = {}) => (ARMOR.garment[look.garment ?? 2] ?? 1) * (ARMOR.gear[look.gear] ?? 1);
export const CRAFT_RECIPES = {
  supplies: { name: 'Craft Supplies', cost: { metal: 2, sticks: 1 }, detail: 'Makes 2 supplies', output: 2 },
  timber: { name: 'Craft Supplies with Wood', cost: { metal: 2, wood: 1 }, detail: 'Makes 4 supplies', output: 4 },
  hatchet: { name: 'Craft Hatchet', cost: { metal: 3, sticks: 2 }, detail: 'Unlocks tree cutting for the whole community' },
  shovel: { name: 'Craft Shovel', cost: { metal: 3, wood: 1 }, detail: 'Lets you dig graves for the fallen' },
  ammo: { name: 'Craft Ammo', cost: { metal: 2 }, detail: 'Restocks every gun you carry' },
  bandage: { name: 'Craft Bandages', cost: { cloth: 2 }, detail: 'Makes 2 bandages', good: 'bandage', output: 2 },
  kit: { name: 'Craft Repair Kit', cost: { metal: 4, parts: 2 }, detail: 'Makes 1 repair kit for a car', good: 'kit', output: 1 },
  bag: { name: 'Craft Small Backpack', cost: { cloth: 6 }, detail: 'Room for 4 more stacks. One to a person' },
  medicine: { name: 'Craft Medicine', cost: { cloth: 1, parts: 2 }, detail: 'Makes 1 medicine', good: 'medicine', output: 1 },
};
/** Goods for bartering that also do something for you. found: what each kind of building holds. */
export const GOODS = {
  food: { name: 'Canned food', use: 'Eat', heals: 25, detail: 'Restores 25 health', found: { Home: 2, Mansion: 3, Diner: 4, Mall: 4, School: 2, Church: 1, Grocery: 6, Apartment: 2, Motel: 1, Hotel: 3, Yacht: 5, Prison: 4, Barn: 3, Zoo: 2, Aquarium: 2 } },
  snack: { name: 'Snacks', use: 'Eat', heals: 12, detail: 'Restores 12 health', found: {} },
  water: { name: 'Bottled water', use: 'Drink', heals: 15, detail: 'Restores 15 health', found: { Grocery: 3, Hotel: 2, Gym: 3, Yacht: 4, Aquarium: 2 } },
  bandage: { name: 'Bandages', use: 'Use', heals: 40, detail: 'Restores 40 health', found: { Pharmacy: 3, Hospital: 2 } },
  medicine: { name: 'Medicine', use: 'Use', heals: 70, detail: 'Restores 70 health', found: { Hospital: 4, School: 1, Mall: 1, Arena: 1, Pharmacy: 3, Prison: 2 } },
  pills: { name: 'Painkillers', use: 'Take', heals: 30, detail: 'Restores 30 health', found: { Pharmacy: 2, Office: 1 } },
  firstaid: { name: 'First aid kit', use: 'Use', heals: 200, detail: 'Restores all health', found: { Hospital: 2, Police: 1, Prison: 1, Yacht: 1, Arena: 1 } },
  kit: { name: 'Repair kit', detail: 'Repairs one car', found: { Garage: 2, Hardware: 1, Barn: 1, Factory: 1 } },
  gas: { name: 'Gas can', detail: 'Fills the tank of one car', found: { Garage: 2, Barn: 1, Warehouse: 1, Factory: 1 } },
  nines: { name: 'Pistol rounds', use: 'Load', fits: ['pistol'], per: 12, detail: 'For the pistol', found: { Police: 36, 'Gun Store': 48, Prison: 24, Garage: 12 } },
  rounds: { name: 'Rifle rounds', use: 'Load', fits: RIFLES, per: 15, detail: 'For the rifle, carbine and hunting rifle', found: { 'Gun Store': 60, Police: 30, Prison: 30 } },
  shells: { name: 'Shotgun shells', use: 'Load', fits: ['shotgun'], per: 6, detail: 'For the shotgun', found: { 'Gun Store': 18, Police: 12 } },
  bolts: { name: 'Crossbow bolts', use: 'Load', fits: ['crossbow'], per: 4, detail: 'For the crossbow', found: { 'Gun Store': 8 } },
  ammo: { name: 'Ammo box', use: 'Load', detail: 'A quarter of a full load for every gun you carry', found: { Police: 3, 'Gun Store': 4, Garage: 1 } },
};
export const GATHER = { range: 1.45, benchRange: 2.8, chopRange: 1.65, boxRange: 1.5, wood: 5, regrow: 3, sticks: 3, starterItems: 2 };
export const canCraft = (recipe, materials) => Object.entries(recipe.cost).every(([key, count]) => materials[key] >= count);
export const newMaterials = () => ({ metal: 0, sticks: 0, wood: 0, cloth: 0, parts: 0, stone: 0, hatchet: false, shovel: false, map: false, goods: { food: 2, snack: 0, water: 1, bandage: 0, medicine: 0, pills: 0, firstaid: 0, kit: 0, gas: 0, nines: 0, rounds: 0, shells: 0, bolts: 0, ammo: 0 }, items: Object.fromEntries(Object.keys(SCRAP_ITEMS).map((id) => [id, 0])), wardrobe: [], bags: [] });
export const CLAIM_LIMITS = [1, 3, 6, 10, 15];
export function claimRequirements(site, { level, living, strength, count }) {
  const needs = [];
  if (count >= (CLAIM_LIMITS[level] ?? CLAIM_LIMITS.at(-1))) needs.push('claim limit reached');
  if (level + 1 < site.tier) needs.push(`level ${site.tier}`);
  if (living < site.members) needs.push(`${site.members} survivors`);
  if (strength < site.strength) needs.push(`${site.strength} strength`);
  return needs;
}
export const DIPLOMACY = { aidCost: 2, aidTrust: 25, hostileTrust: -25, alliedTrust: 50, attackPenalty: 35, dailySupplies: 2 };
export const HUMANS = { health: 90, damage: 9, range: 19, notice: 21, speed: 2.55, shotDelay: 2.5, radius: .28 };
export function worldClock(elapsed) {
  const hours = 8 + elapsed * 24 / DAY_SECONDS;
  const day = 1 + Math.floor(hours / 24);
  const hour = hours % 24;
  const minutes = Math.floor(hour * 60);
  const clock = [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
  const light = Math.max(0, Math.min(1, Math.sin((hour - 6) * Math.PI / 12) * 2));
  return { day, clock, light, phase: hour < 5 || hour >= 20 ? 'Night' : hour < 8 ? 'Dawn' : hour < 17 ? 'Daylight' : 'Dusk' };
}
export const factionStanding = (trust) => trust <= DIPLOMACY.hostileTrust ? 'Hostile' : trust >= DIPLOMACY.alliedTrust ? 'Allied' : trust >= 20 ? 'Friendly' : 'Neutral';
/** What a faction is to you, in the words on the map and the faction page. */
export const RELATIONS = { Allied: '#3f8f5a', Neutral: '#d39a2c', Enemies: '#c23b2a', Unidentified: '#6d6a66', Yours: '#3b78a8' };
export const relationOf = ({ met, trust }) => { if (!met) return 'Unidentified'; const standing = factionStanding(trust); return standing === 'Hostile' ? 'Enemies' : standing === 'Allied' ? 'Allied' : 'Neutral'; };
/** How a faction feels about you before you have met: [trust, odds]. It differs from save to save. */
export const IMPRESSIONS = { lanterns: [[55, .5], [30, .5]], exchange: [[50, .2], [0, .6], [-30, .2]], collectors: [[-50, .75], [-10, .25]] };
export function firstImpression(id, seed) { let r = roll(seed, 'impression-' + id); return (IMPRESSIONS[id].find(([, odds]) => (r -= odds) < 0) ?? IMPRESSIONS[id][0])[0]; }
export const MEET = 17; // metres at which you can make out who somebody is
export function infectionTime(seconds) {
  const hours = Math.max(0, Math.ceil(seconds * 24 / DAY_SECONDS));
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h`;
}

export function newSurvivor(roster, random = Math.random) {
  const available = NAMES.filter((name) => !roster.some((member) => member.name === name));
  const name = available[Math.floor(random() * available.length)] ?? `Survivor ${roster.length + 1}`;
  const unused = TRAITS.filter((trait) => !roster.some((member) => member.health > 0 && member.trait === trait));
  const traitPool = unused.length ? unused : TRAITS;
  const trait = traitPool[Math.floor(random() * traitPool.length)];
  const most = trait.maxHealth ?? 100;
  return { name, trait, health: most, most, calm: 9, infectedUntil: null, gun: 'pistol', own: { pistol: { clip: GUNS.pistol.clip, spare: GUNS.pistol.spare } } };
}
/** Who comes in wave n, in the order they appear, and how tough they are. */
export function wave(n) {
  const count = Math.min(70, 5 + n * 3), runners = n < 3 ? 0 : Math.min(.45, .1 + (n - 3) * .05), brutes = n < 5 ? 0 : 1 + Math.floor((n - 5) / 2), list = [];
  for (let i = 0; i < count; i++) list.push((i * .618034) % 1 < runners ? 'runner' : 'walker');
  for (let i = 0; i < brutes; i++) list[Math.floor((i + 1) * count / (brutes + 1))] = 'brute';
  return { list, health: 65 + 17 * (n - 1), pace: Math.min(1.7, 1 + (n - 1) * .055), gap: Math.max(.35, 1.7 - n * .11) };
}

/** Pushes a round thing out of every solid box. Changes p. */
const CELL = 8, REACH = 3, grids = new WeakMap(), none = [];
/** The solid things around a point, for terrain with thousands of them: sorted once into squares, each with some margin. */
function around(solids, x, z) {
  if (solids.length < 400) return solids;
  let grid = grids.get(solids);
  if (!grid) {
    grid = new Map();
    for (const s of solids) for (let j = Math.floor((s.z0 - REACH) / CELL); j <= Math.floor((s.z1 + REACH) / CELL); j++) for (let i = Math.floor((s.x0 - REACH) / CELL); i <= Math.floor((s.x1 + REACH) / CELL); i++) { const key = i * 4096 + j, list = grid.get(key); if (list) list.push(s); else grid.set(key, [s]); }
    grids.set(solids, grid);
  }
  return grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? none;
}
export function push(p, r, solids) {
  for (const s of around(solids, p.x, p.z)) {
    if (p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue;
    const cx = Math.max(s.x0, Math.min(s.x1, p.x)), cz = Math.max(s.z0, Math.min(s.z1, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-6) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; continue; }
    const out = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], k = out.indexOf(Math.min(...out)); // right inside: the nearest side
    if (k === 0) p.x = s.x0 - r; else if (k === 1) p.x = s.x1 + r; else if (k === 2) p.z = s.z0 - r; else p.z = s.z1 + r;
  }
  const bound = (solids.half ?? HALF) - r - .6;
  p.x = Math.max(-bound, Math.min(bound, p.x)); p.z = Math.max(-bound, Math.min(bound, p.z)); return p;
}
/** How far along the ray it meets the box, or Infinity. */
export function rayBox(o, d, s) {
  let a = 0, b = Infinity;
  for (const [p, v, lo, hi] of [[o.x, d.x, s.x0, s.x1], [o.y, d.y, s.y0 || 0, s.h], [o.z, d.z, s.z0, s.z1]]) {
    if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) return Infinity; continue; }
    const t0 = (lo - p) / v, t1 = (hi - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); if (a > b) return Infinity;
  }
  return a;
}
export function rayBall(o, d, x, y, z, r) {
  const ox = o.x - x, oy = o.y - y, oz = o.z - z, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, k = b * b - c;
  if (k < 0) return Infinity; const t = -b - Math.sqrt(k); return t > 0 ? t : c < 0 ? 0 : Infinity;
}
/** An upright post with a round section: the body of a zombie. */
export function rayPost(o, d, x, z, r, y0, y1) {
  const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z; if (a < 1e-9) return Infinity;
  const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, k = b * b - a * c; if (k < 0) return Infinity;
  const t = Math.max(0, (-b - Math.sqrt(k)) / a), y = o.y + d.y * t; return (t > 0 || c < 0) && y >= y0 && y <= y1 ? t : Infinity;
}
/** Is there a clear straight way, wide enough to walk? */
export function clear(ax, az, bx, bz, solids, r = .42) {
  const l = Math.hypot(bx - ax, bz - az) || 1, o = { x: ax, y: .5, z: az }, d = { x: (bx - ax) / l, y: 0, z: (bz - az) / l };
  const blocks = (s) => rayBox(o, d, { x0: s.x0 - r, x1: s.x1 + r, z0: s.z0 - r, z1: s.z1 + r, h: 1 }) < l;
  if (solids.length < 400) return !solids.some(blocks);
  let last = null; // the squares along the way; each reaches far enough to cover the gaps between these steps
  for (let i = 0, n = Math.ceil(l / 4); i <= n; i++) { const list = around(solids, ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (list !== last && list.some(blocks)) return false; last = list; }
  return true;
}

/** Which way to walk from every square metre of the town to reach one spot. */
export class Field {
  /** Another one for the same ground, for walking somewhere else, without going over every wall again. */
  fork() { const other = Object.create(Field.prototype); return Object.assign(other, this, { dist: new Int32Array(this.dist.length), queue: new Int32Array(this.queue.length), at: -1 }); }
  constructor(solids, n = (solids.half ?? HALF) * 2) {
    this.n = n; this.half = n / 2; this.dist = new Int32Array(n * n); this.queue = new Int32Array(n * n); this.free = new Uint8Array(n * n).fill(1); this.at = -1;
    for (let i = 0; i < n; i++) this.free[i] = this.free[n * (n - 1) + i] = this.free[i * n] = this.free[i * n + n - 1] = 0;
    // Rasterize collision rectangles locally instead of scanning every wall for each cell.
    for (const wall of solids) {
      const low = (value) => Math.max(1, Math.floor(value + this.half - .9));
      const high = (value) => Math.min(n - 2, Math.ceil(value + this.half + .4));
      for (let j = low(wall.z0); j <= high(wall.z1); j++) for (let i = low(wall.x0); i <= high(wall.x1); i++) {
        const x = i + .5 - this.half, z = j + .5 - this.half;
        if (Math.hypot(x - Math.max(wall.x0, Math.min(wall.x1, x)), z - Math.max(wall.z0, Math.min(wall.z1, z))) < .4) this.free[j * n + i] = 0;
      }
    }
  }
  cell(x, z) { const c = (v) => Math.max(0, Math.min(this.n - 1, Math.floor(v + this.half))); return c(z) * this.n + c(x); }
  /** The nearest free cell to this one, as you can stand closer to a wall than a cell's middle. */
  near(c) { if (this.free[c]) return c; const { n } = this, i = c % n, j = (c - i) / n; for (let r = 1; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < n && y < n && this.free[y * n + x]) return y * n + x; } return c; }
  aim(x, z) {
    const start = this.near(this.cell(x, z)); if (start === this.at) return; this.at = start; const { n, dist, queue, free } = this; dist.fill(-1); dist[start] = 0; queue[0] = start; let head = 0, tail = 1;
    while (head < tail) { const c = queue[head++]; for (const s of [1, -1, n, -n]) { const e = c + s; if (free[e] && dist[e] < 0) { dist[e] = dist[c] + 1; queue[tail++] = e; } } }
  }
  /** The direction to walk in from here, written to out. */
  way(x, z, out) {
    const { n, dist } = this, own = this.near(this.cell(x, z)), here = dist[own]; let to = own, best = here; out.x = out.z = 0; if (here < 0) return out;
    if (this.free[this.cell(x, z)]) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const e = own + b * n + a; if (dist[e] >= 0 && dist[e] < best && (!a || !b || dist[own + a] >= 0 && dist[own + b * n] >= 0)) { best = dist[e]; to = e; } }
    out.x = to % n + .5 - this.half - x; out.z = Math.floor(to / n) + .5 - this.half - z; const l = Math.hypot(out.x, out.z) || 1; out.x /= l; out.z /= l; return out; // to the middle of the next square, so that corners are never cut
  }
}
