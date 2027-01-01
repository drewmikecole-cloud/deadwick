import { canHaveUpperFloor, layout } from './interiors.js';
import { clear } from './rules.js';

export const STOREY_HEIGHT = 2.75;
const plans = {
  Home: [['bedroom', 'bathroom'], ['study', 'bedroom'], ['laundry', 'kidsroom']],
  Mansion: [['bedroom', 'musicroom'], ['study', 'bathroom'], ['library', 'bedroom']],
  Apartment: [['studio', 'bedroom'], ['laundry', 'living'], ['kitchen', 'bathroom']],
  Hotel: [['motelroom', 'motelroom'], ['laundry', 'lounge'], ['bathroom', 'motelroom']],
  Motel: [['motelroom', 'motelroom'], ['laundry', 'storage'], ['motelroom', 'bathroom']],
  Hospital: [['ward', 'ward'], ['firstaid', 'pharmacy'], ['office', 'consulting']],
  School: [['classroom', 'library'], ['artroom', 'sciencelab'], ['office', 'storage']],
  Mall: [['fashion', 'gadgets'], ['office', 'storage'], ['foodcourt', 'hardware']],
  Office: [['office', 'meeting'], ['archive', 'breakroom'], ['director', 'cubicles']],
};
const phase = (id) => Array.from(id).reduce((sum, letter, index) => sum + letter.charCodeAt(0) * (index + 1), 0);
const reserve = new WeakMap();

export function upperStorey(site) {
  if (!site) return null;
  if (reserve.has(site)) return reserve.get(site);
  reserve.set(site, null);
  const list = plans[site.type], choice = phase(site.id);
  if (!list || !canHaveUpperFloor(site)) return null;
  const narrow = site.w < 12;
  const order = [0, 1, 2].map((i) => list[(i + choice) % list.length]);
  const columns = narrow ? order.slice(0, 2) : order;
  const upper = {
    ...site, id: site.id + '-upper', h: Math.min(3.15, site.h - STOREY_HEIGHT), upper: true,
    strips: columns.map(([left, right], i) => ({
      mid: 'hall', s: narrow ? 1.92 : 2.04, open: '',
      d: .8 + (choice + i * 3) % 7 / 18, left: [left], right: [right],
    })),
  };
  const downstairs = layout(site), upstairs = layout(upper);
  const obstacles = [...downstairs.walls, ...downstairs.boxes, ...upstairs.walls, ...upstairs.boxes];
  const front = site.cz + site.door * (site.d / 2 - 1.4), length = 3.35;
  const candidates = [];
  for (const offset of [1.08, -1.08, .88, -.88, 0]) {
    for (let depth = 0; depth < site.d - length - 2; depth += .25) {
      const x = site.cx + offset, start = front - site.door * depth, end = start - site.door * length;
      if (!clear(x, start + site.door * .56, x, end - site.door * .60, obstacles, .62)) continue;
      // A side flight must leave a straight walkable route along the hall beside it.
      if (offset && !clear(site.cx - Math.sign(offset) * .37, start, site.cx - Math.sign(offset) * .37, end, downstairs.walls, .39)) continue;
      const lowEnd = start + (end - start) * .68;
      const ground = { x0: x - .61, x1: x + .61, z0: Math.min(start, lowEnd), z1: Math.max(start, lowEnd), h: 1.95 };
      const affected = downstairs.doors.filter((door) => door.along === 'z' &&
        Math.sign(door.x - site.cx) === Math.sign(offset) && door.z > ground.z0 - .5 && door.z < ground.z1 + .5).length;
      candidates.push({ x, start, end, offset, depth, ground, affected });
    }
  }
  candidates.sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset) || a.affected - b.affected || b.depth - a.depth);
  for (const { x, start, end, ground } of candidates) {
    const z0 = Math.min(start, end), z1 = Math.max(start, end);
    const hole = { x0: x - .61, x1: x + .61, z0, z1 };
    const flight = {
      site, upper, hole, x, start, end,
      lower: { x, z: start + site.door * .56 },
      landing: { x, z: end - site.door * .56 },
    };
    // These local collision lists have building walls, not a town boundary.
    flight.ground = Object.assign([ground], { half: Infinity });
    const side = site.w / 2 - .16, depth = site.d / 2 - .16;
    const { cx, cz } = site, { x0, x1 } = hole;
    const wall = (x0, x1, z0, z1, h = upper.h) => ({ x0, x1, z0, z1, h });
    flight.solids = Object.assign([...upstairs.walls, ...upstairs.boxes,
      wall(cx - side - .25, cx - side, cz - depth, cz + depth),
      wall(cx + side, cx + side + .25, cz - depth, cz + depth),
      wall(cx - side, cx + side, cz - depth - .25, cz - depth),
      wall(cx - side, cx + side, cz + depth, cz + depth + .25),
      wall(x0, x1, z0, z1, .95),
    ], { half: Infinity });
    reserve.set(site, flight);
    return flight;
  }
  return null;
}

// Floor and ceiling rectangles split around the stairwell opening.
export function slabs(x0, x1, z0, z1, hole) {
  if (!hole || hole.x0 >= x1 || hole.x1 <= x0 || hole.z0 >= z1 || hole.z1 <= z0) return [[x0, x1, z0, z1]];
  const a = Math.max(x0, hole.x0), b = Math.min(x1, hole.x1), c = Math.max(z0, hole.z0), d = Math.min(z1, hole.z1);
  return [[x0, a, z0, z1], [b, x1, z0, z1], [a, b, z0, c], [a, b, d, z1]]
    .filter(([left, right, front, back]) => right - left > .01 && back - front > .01);
}
