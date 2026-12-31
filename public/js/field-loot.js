import { BUILDINGS, SAFEHOUSES } from './plan.js';
import { FURNITURE, layout, roomFloor } from './interiors.js';
import { PONDS } from './valley.js';
import { clear } from './rules.js';
import { upperStorey } from './storeys.js';

// These are loose items. The display name records what they were before the
// outbreak, while the inventory uses the existing stack and crafting rules.
const medical = [['bandage', 'Sterile dressing'], ['pills', 'Sealed painkillers'], ['firstaid', 'Trauma kit'], ['medicine', 'Antibiotic pack']];
const produce = [['food', 'Preserved harvest', 2], ['tools', 'Fence repair tools'], ['gas', 'Tractor fuel can']];
const supplies = [['water', 'Bottled water'], ['food', 'Packed rations'], ['rags', 'Folded blanket'], ['cans', 'Empty tins']];
const athletics = [['water', 'Team water bottle'], ['bandage', 'Athletic wrap'], ['rags', 'Training towel'], ['snack', 'Energy bar']];
const store = [['food', 'Shelf-stable groceries'], ['snack', 'Checkout snacks'], ['water', 'Sealed water bottle']];
const repair = [['kit', 'Roadside repair kit'], ['tools', 'Hand tools'], ['planks', 'Salvaged boards', 2], ['battery', 'Spare battery']];
const electronics = [['laptop', 'Work laptop'], ['radio', 'Handheld radio'], ['phone', 'Desk phone'], ['battery', 'Backup battery']];
const byType = {
  Home: supplies, Mansion: supplies, Apartment: supplies, Motel: supplies, Hotel: supplies,
  Zoo: [['bandage', 'Keeper first aid kit'], ['tools', 'Enclosure tools'], ['water', 'Keeper canteen'], ['radio', 'Zoo radio']],
  Aquarium: [['water', 'Sealed water bottle'], ['tools', 'Tank maintenance tools'], ['snack', 'Gift shop snack'], ['radio', 'Aquarium radio']],
  Prison: [['radio', 'Guard radio'], ['food', 'Canteen rations'], ['bandage', 'Infirmary dressing'], ['nines', 'Guard ammunition', 6]],
  Police: [['radio', 'Patrol radio'], ['bandage', 'Duty first aid supplies'], ['nines', 'Locker ammunition', 6]],
  School: [['snack', 'Packed lunch'], ['bandage', 'School nurse dressing'], ['laptop', 'Classroom laptop'], ['rags', 'Art smock']],
  Clinic: medical, Hospital: medical, Pharmacy: medical, Gym: athletics, Arena: athletics,
  Barn: produce, Diner: store, Grocery: store, Office: electronics, Electronics: electronics,
  Hardware: repair, Garage: repair, Factory: repair, Warehouse: repair,
  Clothing: [['rags', 'Cloth offcuts', 2], ['snack', 'Employee snack'], ['tools', 'Sewing tools']],
  Mall: [['snack', 'Food court snacks'], ['rags', 'Display fabric'], ['radio', 'Mall security radio'], ['pills', 'Pharmacy painkillers']],
  Church: supplies, Yacht: supplies,
  'Gun Store': [['nines', 'Box of pistol rounds', 8], ['shells', 'Shotgun shells', 3], ['tools', 'Cleaning tools']],
};
const byRoom = {
  firstaid: medical, sickbay: medical, consulting: medical, pharmacy: medical, ward: medical,
  weights: athletics, gym: athletics, court: athletics, lockers: athletics, showers: athletics,
  feedroom: produce, toolroom: repair, workshop: repair, kitchen: store, canteen: store,
  grocery: store, foodcourt: store, concession: store, gadgets: electronics, gadgetfloor: electronics,
};

export function looseAt(site) {
  const { pieces, boxes, walls } = layout(site);
  const obstacles = [...boxes, ...walls];
  return roomFloor(site).filter(({ spots }) => spots.length).map((room, index) => {
    const selection = byRoom[room.kind] ?? byType[site.type] ?? supplies;
    const [item, name, qty = 1] = selection[(index + site.id.length) % selection.length];
    for (const surface of pieces) {
      if (surface.room !== room.id || !FURNITURE[surface.type].top) continue;
      const [dx, dz] = surface.face, edge = (dx ? surface.sx : surface.sz) / 2 + .12;
      const reach = { x: surface.x + dx * edge, z: surface.z + dz * edge };
      if (room.spots.some(({ x, z }) => Math.hypot(x - surface.x, z - surface.z) < 1.55 &&
        clear(x, z, reach.x, reach.z, obstacles, 0))) {
        return { id: `loose-${room.id}`, site: site.id, item, name, qty, x: surface.x, y: surface.h, z: surface.z, reach };
      }
    }
    const spot = room.spots.find(({ x, z }) => Math.abs(x - site.cx) > 1.3) ?? room.spots[0];
    return { id: `loose-${room.id}`, site: site.id, item, name, qty, y: .015, ...spot, reach: spot };
  });
}

export const SITE_LOOT = new Map([...SAFEHOUSES, ...BUILDINGS].map((site) => [site.id, looseAt(site)]));
export const UPPER_LOOT = new Map(BUILDINGS.map(upperStorey).filter(Boolean).map(({ site, upper, hole }) => [
  site.id, looseAt(upper).filter(({ x, z, reach }) => [ { x, z }, reach ].every((point) =>
    point.x < hole.x0 - .35 || point.x > hole.x1 + .35 || point.z < hole.z0 - .35 || point.z > hole.z1 + .35)),
]));
const shore = [['tools', 'Fishing tackle'], ['rags', 'Waterlogged tarp'], ['water', 'Sealed drinks']];
export const SHORE_LOOT = PONDS.flatMap(({ id, x, z, rx, rz }) => shore.map(([item, name], index) => {
  const at = [{ x: x - rx - 1, z }, { x: x + rx + 1, z: z + 2 }, { x: x + 2, z: z + rz + 1 }][index];
  return { id: `loose-${id}-${index}`, item, name, qty: 1, y: .015, ...at, reach: at };
}));
