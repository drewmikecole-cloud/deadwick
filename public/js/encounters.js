// People in trouble: who needs what, where they are and how they describe it over the radio. No drawing in here.
import { DAY_SECONDS, push } from './rules.js';
import { layout } from './interiors.js';

/** gives: any one of these settles it. tool: something you must own, but keep. dead: how many zombies are around them. */
export const TROUBLE = {
  siege: { plea: 'The dead have me surrounded!', shouts: ['Help! They are all around me!', 'Get them off me!', 'Somebody! Please!'], need: 'Kill the dead around them', dead: [3, 5] },
  wounded: { plea: "I'm bleeding and I have nothing to stop it.", shouts: ['Help! I am hurt!', 'I can not walk far. Please!', 'Is anybody there?'], need: '1 medicine or 2 bandages', gives: [{ item: 'bandage', qty: 2 }, { item: 'medicine', qty: 1 }] },
  hungry: { plea: "I haven't eaten in days. I can barely stand.", shouts: ['Hey! Do you have any food?', 'Please, anything to eat!', 'Over here!'], need: '2 canned food or 3 snacks', gives: [{ item: 'snack', qty: 3 }, { item: 'food', qty: 2 }] },
  trapped: { plea: 'A shelf came down on my leg. I need somebody to pry it off.', shouts: ['I am stuck! Help!', 'Can anybody hear me?', 'My leg is pinned!'], need: 'a crowbar, a hatchet or rusty tools', tool: true },
};
export const RESCUE = { first: 35, gap: [75, 120], callFirst: 20, callGap: [80, 130], streets: 2, calls: 2, near: 24, far: 42, hear: 32, wake: 34, drain: 20, bite: .55, rep: 45, stay: DAY_SECONDS, wait: DAY_SECONDS * 2, trust: 4, childOdds: .15 };
export const between = ([low, high], random = Math.random) => low + (high - low) * random();
const any = (list, random) => list[Math.floor(random() * list.length)];
/** What kind of trouble somebody is in. Children are never put in the middle of the dead. */
export const pickTrouble = (child, indoors, random = Math.random) => any(['siege', 'siege', 'wounded', 'hungry', 'trapped'].filter((kind) => !(child && kind === 'siege') && !(kind === 'trapped' && !indoors)), random);

/** Somewhere in the open that you could walk to, out of arm's reach but within earshot of a short walk; or null. */
export function streetSpot(from, { solids, field, buildings, avoid = [] }, random = Math.random) {
  for (let i = 0; i < 60; i++) {
    const a = random() * Math.PI * 2, r = between([RESCUE.near, RESCUE.far], random), spot = { x: from.x + Math.cos(a) * r, z: from.z + Math.sin(a) * r }, free = push({ ...spot }, .9, solids);
    if (Math.abs(free.x - spot.x) + Math.abs(free.z - spot.z) > .01 || field.dist[field.cell(spot.x, spot.z)] < 0) continue;
    if (buildings.some(({ cx, cz, w, d }) => Math.abs(spot.x - cx) < w / 2 + 1 && Math.abs(spot.z - cz) < d / 2 + 1) || avoid.some((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < 12)) continue;
    return spot;
  }
  return null;
}
/** Somewhere inside a building: just inside a room, or in the hall when the dead need space around them. */
export function indoorSpot(place, kind, random = Math.random) {
  if (kind === 'siege') return { x: place.cx, z: place.cz, room: null };
  const room = any(layout(place).rooms, random);
  return { x: room.doorX + room.side * .95, z: room.doorZ, room: room.name };
}

const LOOKS = {
  Home: 'a house with a porch', Mansion: 'a big old mansion with white columns', Church: 'a church with a steeple', Garage: 'a garage with old tires by the door', Diner: 'a diner with a red and white awning', Office: 'an office block with a mast on the roof', Warehouse: 'a warehouse with a round roof', Factory: 'a factory with two tall chimneys', Hospital: 'the hospital, there is a red cross on the roof',
  School: 'a school with a clock tower', Mall: 'the shopping mall', Arena: 'the sports arena, under the dome', Police: 'a police station, blue and red lamps over the door', 'Gun Store': 'a gun store with bars on the windows', Grocery: 'a grocery with a green awning', Pharmacy: 'a pharmacy with a green cross on it', Clothing: 'a clothes shop with a pink awning', Hardware: 'a hardware store with an orange awning', Electronics: 'a phone shop with a blue awning', Apartment: 'a block of flats with balconies', Motel: 'a motel with a tall sign',
  Yacht: 'a huge white yacht on the bed of a dry lake', Prison: 'the prison, behind the high walls and watchtowers', Barn: 'a red barn on a farm',
};
const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const wayFrom = (from, to) => WAYS[Math.round(Math.atan2(to.x - from.x, from.z - to.z) / (Math.PI / 4) + 8) % 8];
/** Where a building is, the way a stranger would put it: never by name, but enough to find it. */
export function directions(place, room, buildings) {
  const r = Math.hypot(place.cx, place.cz), how = r < 40 ? 'close to' : r < 75 ? 'a good walk' : 'far', way = wayFrom({ x: 0, z: 0 }, { x: place.cx, z: place.cz });
  const mark = buildings.filter((one) => one !== place && one.type !== place.type && !['Home', 'Apartment'].includes(one.type)).sort((a, b) => Math.hypot(a.cx - place.cx, a.cz - place.cz) - Math.hypot(b.cx - place.cx, b.cz - place.cz))[0];
  const gap = Math.hypot(mark.cx - place.cx, mark.cz - place.cz);
  return `I'm in ${LOOKS[place.type]}, ${r < 40 ? `${how} the fountain, on the ${way} side` : `${how} ${way} of the fountain`}. ${gap < 60 ? `I can see ${LOOKS[mark.type].replace(/,.*/, '').replace(/^the /, 'the ')} from here, to the ${wayFrom({ x: place.cx, z: place.cz }, { x: mark.cx, z: mark.cz })}. ` : ''}${room ? `Look in the ${room.toLowerCase()}.` : 'I am in the hallway.'}`;
}
/** Can you settle it with what you have? Returns what you would hand over, true for a tool, or null. */
export function remedy(kind, { count, tool }) {
  const { gives, tool: needs } = TROUBLE[kind];
  if (needs) return tool ? true : null;
  return gives?.find(({ item, qty }) => count(item) >= qty) ?? null;
}
