// The rules of the game, without any graphics, so that they can be tested by themselves.
export const HALF = 36; // the town runs from -36 to 36 in x and z

export const GUNS = {
  pistol: { name: 'Pistol', damage: 34, pellets: 1, spread: .012, every: .17, clip: 12, spare: Infinity, reload: 1.15, auto: false, kick: .022, range: 70 },
  shotgun: { name: 'Shotgun', damage: 19, pellets: 9, spread: .062, every: .8, clip: 6, spare: 36, reload: 2.1, auto: false, kick: .07, range: 28 },
  rifle: { name: 'Rifle', damage: 31, pellets: 1, spread: .018, every: .105, clip: 30, spare: 150, reload: 1.8, auto: true, kick: .014, range: 90 },
};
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
  { name: 'Shelter', cost: 0, beds: 3, detail: 'A place for the founding squad' },
  { name: 'Infirmary', cost: 4, beds: 4, detail: 'An extra bed and faster recovery at base' },
  { name: 'Watchtower', cost: 6, beds: 5, detail: 'An extra bed and 35% less damage at base' },
];
export const COMMUNITY = {
  starters: 3, startingSupplies: 2, recruitCost: 3, claimRange: 2.8, cacheRange: 2.1,
  homeRange: 5, claimThreatRange: 6, firstWaveDelay: 3, waveSupplies: 2,
  infirmaryRecovery: 22, defendedDamage: .65, regroupTime: 1.5,
};

export const DAY_SECONDS = 90, INFECTION_SECONDS = DAY_SECONDS * 2;
export const CAMPAIGN = { firstEncounter: 12, roamingGap: 13, darkGap: 8, maxRoamers: 6, leaderSupplies: 2, autosaveGap: 5 };
export const SCRAP_ITEMS = {
  utensils: { name: 'Bent cookware', metal: 2 },
  hardware: { name: 'Broken hardware', metal: 3 },
  machinery: { name: 'Machine parts', metal: 4 },
};
export const CRAFT_RECIPES = {
  supplies: { name: 'Craft Supplies', cost: { metal: 2, sticks: 1 }, detail: 'Makes 2 supplies', output: 2 },
  timber: { name: 'Craft Supplies with Wood', cost: { metal: 2, wood: 1 }, detail: 'Makes 4 supplies', output: 4 },
  hatchet: { name: 'Craft Hatchet', cost: { metal: 3, sticks: 2 }, detail: 'Unlocks tree cutting for the whole community' },
  ammo: { name: 'Craft Ammo', cost: { metal: 2 }, detail: 'Restocks your carried shotgun and rifle' },
};
export const GATHER = { range: 1.45, benchRange: 2.35, chopRange: 1.65, wood: 3, sticks: 3, starterItems: 2 };
export const canCraft = (recipe, materials) => Object.entries(recipe.cost).every(([key, count]) => materials[key] >= count);
export const newMaterials = () => ({ metal: 0, sticks: 0, wood: 0, hatchet: false, items: { utensils: 0, hardware: 0, machinery: 0 } });
export const CLAIM_LIMITS = [1, 3, 6];
export function claimRequirements(site, { level, living, strength, count }) {
  const needs = [];
  if (count >= CLAIM_LIMITS[level]) needs.push('claim limit reached');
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
export function push(p, r, solids) {
  for (const s of solids) {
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
  return !solids.some((s) => rayBox(o, d, { x0: s.x0 - r, x1: s.x1 + r, z0: s.z0 - r, z1: s.z1 + r, h: 1 }) < l);
}

/** Which way to walk from every square metre of the town to reach one spot. */
export class Field {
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
