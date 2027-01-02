import { AQUARIUM_TANK } from './valley.js';
// The inside of every building: its rooms, what furniture stands in them and what can be found in it.
// No drawing in here. A building always gets the same rooms; what is hidden in them differs from save to save.
import { GOODS, clear, roll } from './rules.js';
import { FLOORS } from './floorplans.js';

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
  reception: { w: 2.6, d: .8, h: 1.1, name: 'front desk', loot: 'desk', top: true }, bench: { w: 1.7, d: .5, h: .5 }, piano: { w: 1.5, d: .7, h: 1.25 }, pool: { w: 2.4, d: 1.35, h: .85 }, fireplace: { w: 1.7, d: .5, h: 2.4 }, longtable: { w: 2.6, d: 1, h: .78, top: true },
  lift: { w: 2.3, d: 4.4, h: 1.9 }, conveyor: { w: 3.4, d: .9, h: .95 }, pallet: { w: 2.6, d: 1, h: 3, name: 'pallet rack', loot: 'storage' }, trough: { w: 2.2, d: .7, h: .75 }, treadmill: { w: .9, d: 1.8, h: 1.3 }, scanner: { w: 1.7, d: 2.3, h: 1.9 }, furnace: { w: 2.4, d: 1.6, h: 2.5 }, pump: { w: 1.6, d: 1.6, h: 1.8 },
  console: { w: 2, d: .8, h: 1.2, name: 'control panel', loot: 'electric' }, deposit: { w: 1.8, d: .5, h: 1.9, name: 'deposit boxes', loot: 'deposit' }, plants: { w: 1.5, d: .7, h: 1.2 }, organ: { w: 2, d: .8, h: 2.4 }, font: { w: .8, d: .8, h: 1 }, easel: { w: .8, d: .7, h: 1.5 }, labbench: { w: 2, d: .8, h: .95, name: 'lab bench', loot: 'medical', top: true },
  lane: { w: 1.6, d: .6, h: 1.05 }, meat: { w: 1.8, d: .6, h: 1.95, name: 'cold shelves', loot: 'fridge' }, sewing: { w: 1.2, d: .6, h: 1, name: 'sewing table', loot: 'laundry' }, mail: { w: 1.7, d: .45, h: 1.9, name: 'mail slots', loot: 'papers' }, booth: { w: 1.9, d: 1.7, h: 1.05 }, workdesk: { w: 1.5, d: 1.2, h: 1.3, name: 'desk', loot: 'desk' }, foodstand: { w: 2.4, d: .9, h: 1.2, name: 'food stand', loot: 'kitchen' },
  hay: { w: 1.6, d: 1, h: 1 }, bar: { w: 2, d: .7, h: 1.1, name: 'bar', loot: 'minibar', top: true }, engine: { w: 2.6, d: 1.3, h: 1.7, name: 'engine', loot: 'machine' },
};
/** What each kind of place may hold: [thing, how likely against the rest, most at once]. */
export const LOOT = {
  fridge: [['food', 4, 2], ['snack', 4, 2], ['water', 5, 2], ['cans', 3, 2]], kitchen: [['food', 5, 2], ['cans', 5, 3], ['utensils', 4, 1], ['toaster', 3, 1], ['snack', 3, 2], ['water', 2, 1]], snacks: [['snack', 6, 3], ['water', 5, 3], ['cans', 3, 2]], grocery: [['food', 7, 3], ['snack', 5, 3], ['water', 5, 3], ['cans', 3, 3]],
  bathroom: [['pills', 4, 2], ['bandage', 5, 2], ['medicine', 3, 1], ['rags', 3, 2], ['pipe', 2, 1]], medical: [['firstaid', 2, 1], ['pills', 4, 3], ['bandage', 6, 3], ['medicine', 6, 2], ['rags', 2, 2]], cushions: [['rags', 5, 2], ['phone', 3, 1], ['snack', 2, 1], ['cans', 2, 1]],
  clothes: [['nines', 1, 1], ['bag', 2, 1], ['wear', 5, 1], ['rags', 5, 2], ['phone', 1, 1]], fashion: [['bag', 3, 1], ['wear', 8, 1], ['rags', 4, 3]], laundry: [['wear', 3, 1], ['rags', 6, 3], ['machinery', 1, 1]], lockers: [['nines', 3, 2], ['bag', 2, 1], ['rounds', 2, 2], ['shells', 2, 2], ['bolts', 1, 2], ['wear', 3, 1], ['rags', 3, 1], ['phone', 3, 1], ['snack', 3, 1], ['bandage', 2, 1], ['ammo', 1, 1]],
  electric: [['radio', 4, 1], ['laptop', 2, 1], ['phone', 3, 1], ['clock', 3, 1], ['hardware', 3, 1]], gadgets: [['phone', 7, 3], ['laptop', 4, 1], ['radio', 4, 1], ['clock', 2, 1]], desk: [['nines', 2, 1], ['map', 2, 1], ['phone', 5, 1], ['laptop', 3, 1], ['clock', 3, 1], ['snack', 3, 1], ['hardware', 1, 1]], papers: [['map', 2, 1], ['clock', 3, 1], ['phone', 3, 1], ['rags', 2, 1], ['radio', 2, 1], ['lamp', 3, 1]],
  deposit: [['clock', 5, 2], ['phone', 3, 1], ['nines', 2, 2], ['map', 2, 1], ['radio', 1, 1]],
  minibar: [['water', 5, 3], ['snack', 5, 3], ['cans', 4, 3], ['food', 2, 1]],
  school: [['bag', 2, 1], ['snack', 4, 1], ['phone', 4, 1], ['rags', 2, 1]], storage: [['gas', 2, 1], ['kit', 1, 1], ['shovel', 1, 1], ['cans', 4, 3], ['tools', 3, 1], ['pipe', 4, 2], ['planks', 5, 2], ['food', 2, 2], ['hardware', 3, 1]], tools: [['kit', 3, 1], ['gas', 2, 1], ['shovel', 2, 1], ['tools', 6, 2], ['pipe', 4, 2], ['hardware', 4, 2], ['planks', 3, 2], ['battery', 2, 1]], machine: [['gas', 3, 1], ['kit', 2, 1], ['machinery', 6, 2], ['pipe', 4, 2], ['battery', 3, 1], ['hardware', 3, 1]],
};
/** Rooms: what stands along the walls, in order of importance, and what fills the middle of a large one. */
const ROOMS = {
  kitchen: { name: 'Kitchen', floor: '#b9b29c', wall: '#a9a58c', along: ['fridge', 'counter', 'stove', 'counter'], middle: 'table' }, dining: { name: 'Dining room', floor: '#c1af90', wall: '#b4a37c', along: ['table', 'chair', 'chair', 'chair', 'chair'], middle: 'bench' }, living: { name: 'Living room', floor: '#7d5f45', wall: '#8c7a63', along: ['sofa', 'tv', 'bookcase'], middle: 'table' }, bedroom: { name: 'Bedroom', floor: '#6f6a78', wall: '#8a8294', along: ['wardrobe', 'bed', 'dresser'] },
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
Object.assign(ROOMS, {
  hall: { name: 'Hallway', floor: '#7a6752', wall: '#a3957c', along: [] }, commonroom: { name: 'Common room', floor: '#7d6148', wall: '#94836a', along: ['counter', 'sofa', 'fridge', 'bookcase'], middle: 'table' }, workshop: { name: 'Workshop', floor: '#6c6a64', wall: '#7d7862', along: ['toolbench', 'hardware'] }, bunkroom: { name: 'Bunk room', floor: '#6a6570', wall: '#7f8794', along: ['single', 'locker', 'single'] }, sickbay: { name: 'Sick bay', floor: '#b4bdb8', wall: '#a7bab4', along: ['single', 'cabinet', 'cart'] }, motorhall: { name: 'Vehicle hall', floor: '#5f605c', wall: '#7c827c', along: ['drum', 'toolbench', 'drum', 'hardware'], tall: true },
  dining: { name: 'Dining room', floor: '#7a4f38', wall: '#a8624f', along: ['dresser', 'bookcase'], middle: 'longtable' }, familykitchen: { name: 'Family kitchen', floor: '#b9b29c', wall: '#b9a869', along: ['fridge', 'stove', 'counter', 'counter'], middle: 'table' }, farmkitchen: { name: 'Farm kitchen', floor: '#8f7350', wall: '#b8a67c', along: ['stove', 'fireplace', 'counter', 'fridge', 'dresser', 'counter'], middle: 'longtable' }, kidsroom: { name: "Children's room", floor: '#8a7a58', wall: '#7fa3b8', along: ['single', 'dresser', 'school'] }, musicroom: { name: 'Music room', floor: '#6b4a38', wall: '#6f5a7d', along: ['piano', 'bookcase', 'sofa'] }, den: { name: 'Games room', floor: '#4f5a48', wall: '#5e7a5c', along: ['sofa', 'tv', 'bar', 'bookcase'], middle: 'pool' }, pantry: { name: 'Pantry', floor: '#8b7a60', wall: '#a89a74', along: ['groceries', 'shelf', 'drum'] }, mudroom: { name: 'Boot room', floor: '#77736a', wall: '#8a7a5e', along: ['washer', 'bench', 'wardrobe'] }, greatroom: { name: 'Great room', floor: '#7a5636', wall: '#9a7048', along: ['fireplace', 'bookcase', 'sofa', 'dresser'], middle: 'sofa', tall: true },
  foyer: { name: 'Entrance hall', floor: '#cfc8b6', wall: '#b5a78c', along: [], tall: true, tile: true }, ballroom: { name: 'Ballroom', floor: '#94683f', wall: '#c2ab74', along: ['piano', 'bench', 'bar', 'bench', 'fireplace', 'dresser'], tall: true }, conservatory: { name: 'Conservatory', floor: '#a9a89a', wall: '#7f9a78', along: ['plants', 'plants', 'plants'], middle: 'plants', tall: true, tile: true },
  nave: { name: 'Nave', floor: '#7a7468', wall: '#a59f90', along: [], fill: 'pew', tall: true, tile: true }, chancel: { name: 'Chancel', floor: '#8a7a5e', wall: '#b0a582', along: ['organ', 'altar', 'font'], tall: true }, cloakroom: { name: 'Cloakroom', floor: '#6b5442', wall: '#8a8370', along: ['wardrobe', 'bench'] }, bookroom: { name: 'Book room', floor: '#5c4a3a', wall: '#7c6a54', along: ['bookcase', 'desk'] }, crypt: { name: 'Crypt', floor: '#5a5953', wall: '#66655d', along: ['shelf', 'altar', 'crate'] },
  bay: { name: 'Repair bay', floor: '#62625e', wall: '#8a8570', along: ['toolbench', 'drum', 'hardware', 'drum'], middle: 'lift', tall: true }, partsroom: { name: 'Parts store', floor: '#6f6c62', wall: '#8b7f5c', along: ['hardware', 'shelf', 'machine'] }, dinerkitchen: { name: 'Diner kitchen', floor: '#c0bfb3', wall: '#c9c5b4', along: ['stove', 'fridge', 'stove', 'counter'], tile: true }, washroom: { name: 'Washroom', floor: '#9fb3b3', wall: '#8fa8a8', along: ['toilet', 'cabinet', 'toilet'] },
  lobby: { name: 'Lobby', floor: '#b3ada0', wall: '#8fa0a5', along: ['reception', 'sofa', 'plants', 'vending'], tile: true }, mailroom: { name: 'Mail room', floor: '#7f7a6c', wall: '#92896c', along: ['mail', 'mail', 'crate'], middle: 'longtable' }, archive: { name: 'Archive', floor: '#6f6a5f', wall: '#8b8470', along: ['files', 'files', 'bookcase'], middle: 'files' }, cubicles: { name: 'Open office', floor: '#5f6a72', wall: '#93a0a3', along: ['files', 'vending', 'files'], fill: 'workdesk' }, director: { name: "Director's office", floor: '#5a3f2f', wall: '#6b5a48', along: ['desk', 'bookcase', 'sofa'] }, vault: { name: 'Vault', floor: '#6d7478', wall: '#5f676c', along: ['deposit', 'deposit'] }, pumphall: { name: 'Pump hall', floor: '#6a706c', wall: '#6f8580', along: ['console', 'drum', 'console', 'toolbench'], fill: 'pump', tall: true }, controlroom: { name: 'Control room', floor: '#525b60', wall: '#62707a', along: ['console', 'console', 'files'] },
  racking: { name: 'Racking hall', floor: '#74736c', wall: '#7e8a8c', along: [], fill: 'pallet', tall: true }, coldstore: { name: 'Cold store', floor: '#a9b9bd', wall: '#b9cbd0', along: ['meat', 'meat', 'meat'], middle: 'meat', tile: true }, sortinghall: { name: 'Sorting hall', floor: '#77766c', wall: '#878f7c', along: ['mail', 'crate', 'mail', 'crate'], fill: 'conveyor', tall: true }, dock: { name: 'Loading dock', floor: '#6d6c66', wall: '#8a7f5c', along: ['crate', 'shelf', 'crate', 'shelf'], middle: 'crate', tall: true }, assembly: { name: 'Assembly floor', floor: '#66655f', wall: '#8a6a58', along: ['toolbench', 'drum', 'toolbench', 'drum'], fills: ['machine', 'conveyor'], tall: true }, furnace: { name: 'Furnace room', floor: '#4f4a45', wall: '#6e4a3a', along: ['furnace', 'furnace', 'drum'] },
  reception: { name: 'Reception', floor: '#c3cbc6', wall: '#b5cbc4', along: ['reception', 'sofa', 'bench', 'vending', 'bench', 'plants'], tile: true }, xray: { name: 'X-ray room', floor: '#9fadb0', wall: '#7f9298', along: ['console', 'cabinet'], middle: 'scanner', tile: true }, consulting: { name: 'Consulting room', floor: '#b4bdb8', wall: '#a4c0b2', along: ['desk', 'ward', 'cabinet'], tile: true },
  lockerhall: { name: 'Locker hall', floor: '#a39a80', wall: '#b0925c', along: [], tile: true }, artroom: { name: 'Art room', floor: '#94866c', wall: '#b88a6a', along: ['shelf', 'board', 'counter'], middle: 'easel' }, sciencelab: { name: 'Science lab', floor: '#a3a69f', wall: '#8aa39a', along: ['cabinet', 'board', 'shelf'], middle: 'labbench', tile: true }, gym: { name: 'Gym', floor: '#b07f48', wall: '#c0a878', along: ['bench', 'locker', 'bench', 'locker'], tall: true, gym: true }, weights: { name: 'Weight room', floor: '#45484a', wall: '#6a6f74', along: ['bench', 'locker'], middle: 'treadmill' }, court: { name: 'Court', floor: '#5c5a54', wall: '#7f8b90', along: [], tall: true },
  atrium: { name: 'Atrium', floor: '#c4bda9', wall: '#cbbf9f', along: [], tall: true, tile: true, atrium: true }, foodcourt: { name: 'Food court', floor: '#b98f6a', wall: '#c08a60', along: ['foodstand', 'foodstand', 'foodstand', 'foodstand', 'vending', 'vending'], middle: 'table', tall: true, tile: true },
  frontdesk: { name: 'Front desk', floor: '#8b949a', wall: '#7f93a8', along: ['reception', 'bench', 'files', 'bench'], tile: true }, interrogation: { name: 'Interrogation room', floor: '#5d646a', wall: '#565f66', along: ['files'], middle: 'table' }, evidence: { name: 'Evidence room', floor: '#6d7071', wall: '#767f82', along: ['deposit', 'shelf'] }, visiting: { name: 'Visiting room', floor: '#8a8b84', wall: '#8d9a8c', along: ['reception', 'bench', 'vending', 'bench'], fill: 'lane' }, cellhall: { name: 'Cell hall', floor: '#6d7071', wall: '#767f82', along: [] },
  gunshop: { name: 'Gun shop', floor: '#6e5a44', wall: '#8a7450', along: [], middle: 'till', racks: true }, range: { name: 'Shooting range', floor: '#5f605c', wall: '#7a7466', along: ['crate', 'locker'], middle: 'lane', targets: true }, groceryfloor: { name: 'Shop floor', floor: '#b3ae9b', wall: '#9ba884', along: ['fridge', 'till', 'fridge', 'till', 'groceries', 'groceries'], fill: 'groceries', tile: true }, pharmacyfloor: { name: 'Shop floor', floor: '#c0c4b8', wall: '#9db59d', along: ['till', 'drugs', 'bench', 'drugs'], middle: 'drugs', tile: true }, fashionfloor: { name: 'Shop floor', floor: '#8b7a72', wall: '#b58f98', along: ['rail', 'till', 'rail'], fill: 'rail' }, fitting: { name: 'Fitting rooms', floor: '#7a6a66', wall: '#a8808c', along: ['wardrobe', 'bench', 'wardrobe'] }, sewing: { name: 'Sewing room', floor: '#8b7a62', wall: '#9a8f78', along: ['sewing', 'sewing', 'rail'] },
  hardwarefloor: { name: 'Shop floor', floor: '#7d7566', wall: '#a08a5e', along: ['till', 'toolbench', 'hardware', 'hardware'], fill: 'hardware' }, lumber: { name: 'Lumber store', floor: '#7a6a50', wall: '#8f7a54', along: ['pallet', 'crate'], middle: 'crate' }, gadgetfloor: { name: 'Shop floor', floor: '#6d757f', wall: '#7f93a8', along: ['gadgets', 'till', 'tv'], fill: 'gadgets' }, repair: { name: 'Repair desk', floor: '#66686a', wall: '#7c8790', along: ['toolbench', 'desk', 'shelf'] },
  studio: { name: 'Studio flat', floor: '#84684c', wall: '#a08a72', along: ['single', 'sofa', 'fridge', 'stove'] }, mailhall: { name: 'Entrance', floor: '#a39a86', wall: '#a08c70', along: ['mail', 'bench', 'plants'], tile: true }, motellobby: { name: 'Motel lobby', floor: '#8f6a50', wall: '#b88f64', along: ['reception', 'vending', 'sofa'] }, motelroom: { name: 'Motel room', floor: '#7d5a58', wall: '#a8846c', along: ['bed', 'dresser', 'tv'] },
  saloon: { name: 'Grand saloon', floor: '#5c3c2c', wall: '#d8d2c2', along: [], tall: true }, stateroom: { name: 'Stateroom', floor: '#4f3f5a', wall: '#cfc0a0', along: ['bed', 'wardrobe', 'sofa'], middle: 'dresser' }, stalls: { name: 'Stalls', floor: '#7d6a48', wall: '#8a5a44', along: [], fill: 'trough', tall: true, straw: true }, hayloft: { name: 'Hay barn', floor: '#8b7648', wall: '#8a5a44', along: [], fill: 'hay', tall: true, straw: true }, feedroom: { name: 'Feed room', floor: '#77694c', wall: '#8b6a4c', along: ['drum', 'shelf', 'drum', 'crate'] },
  aquatanks: { name: 'Whale and reef galleries', floor: '#293b40', wall: '#21373d', along: [], tall: true, tile: true },
  bar: { name: 'Hotel bar', floor: '#594941', wall: '#786757', along: ['bar', 'bench', 'bar'], middle: 'longtable' },
  exhibit: { name: 'Exhibit hall', floor: '#283d46', wall: '#1f3640', along: ['bench', 'plants', 'bench'], tall: true, tile: true },
});
Object.assign(ROOMS.booths, { along: ['booth', 'booth', 'booth', 'counter'], middle: undefined, fill: 'booth', tile: true });
ROOMS.living.arch = ROOMS.fashion.arch = ROOMS.grocery.arch = ROOMS.gadgets.arch = ROOMS.hardware.arch = ROOMS.library.arch = ROOMS.waiting.arch = ROOMS.canteen.arch = true; // wide openings instead of a door
const THICK = .14, DOOR = 1.5, LANE = 1.35, onGrid = (z) => Math.floor(z) + .5, made = new Map();
const sized = ({ w, d, h }, across) => ({ sx: across ? w : d, sz: across ? d : w, h }), boxOf = ({ x, z, sx, sz, h }) => ({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2, h });
const over = (p, q, gap = 0) => p.x0 < q.x1 + gap && p.x1 > q.x0 - gap && p.z0 < q.z1 + gap && p.z1 > q.z0 - gap;
/** A building from the inside: { rooms, walls, doors, pieces, boxes } and the places that have to stay free: { bench, locker, spots, racks }. Walls and boxes are solid. */
export const canHaveUpperFloor = ({ type, h, d }) => h >= 5.2 && d >= 7.7 &&
  ['Home', 'Mansion', 'Apartment', 'Hotel', 'Motel', 'Hospital', 'School', 'Mall', 'Office'].includes(type);

export function layout(place) {
  if (made.has(place.id)) return made.get(place.id);
  const { cx, cz, w, d, h, door, type, id } = place, strips = place.strips ?? FLOORS[id], high = Math.min(2.7, h - .4), west = cx - w / 2 + .16, east = cx + w / 2 - .16, front = cz + door * (d / 2 - .16), length = d - .32, total = strips.reduce((sum, one) => sum + one.d, 0);
  const rooms = [], walls = [], doors = [], pieces = [], keep = [], racks = [], wall = (x0, x1, z0, z1) => { if (x1 - x0 > .03 && z1 - z0 > .03) walls.push({ x0, x1, z0, z1, h: high }); };
  if (['Home', 'Mansion'].includes(type)) keep.push({ x0: west, x1: west + 1.7, z0: cz - (door > 0 ? d / 2 : -d / 2 + 1.7), z1: cz - (door > 0 ? d / 2 - 1.7 : -d / 2) }); // the corner with the gun safe
  if (place.table) keep.push({ x0: place.table.x - 1, x1: place.table.x + 1, z0: place.table.z - .7, z1: place.table.z + 1.3 });
  let at = 0;
  const sidePassage = !place.upper && canHaveUpperFloor(place);
  const zones = strips.map((strip, i) => {
    const one = sidePassage ? { ...strip, s: Math.max(strip.s, 1.89) } : strip;
    const a = front - door * length * at / total, b = front - door * length * (at += one.d) / total;
    return { ...one, i, x0: 'LF'.includes(one.open || '-') ? west : cx - one.s, x1: 'RF'.includes(one.open || '-') ? east : cx + one.s, z0: Math.min(a, b), z1: Math.max(a, b), back: b };
  });
  for (const zone of zones) {
    const { i, z0, z1 } = zone;
    for (const side of [-1, 1]) {
      const kinds = side < 0 ? zone.left : zone.right; if (!kinds.length) continue;
      const inner = side < 0 ? zone.x0 : zone.x1, outer = side < 0 ? west : east;
      kinds.forEach((kind, k) => {
        const deep = (z1 - z0) / kinds.length, n = door > 0 ? kinds.length - 1 - k : k, a = z0 + deep * n, b = a + deep, wide = ROOMS[kind].arch && deep > 4.4 ? 2.6 : DOOR, gap = Math.max(a + wide / 2 + .2, Math.min(b - wide / 2 - .2, onGrid((a + b) / 2)));
        rooms.push({ kind, ...ROOMS[kind], id: `${id}-${i}${side < 0 ? 'l' : 'r'}${k}`, side, x0: Math.min(inner, outer), x1: Math.max(inner, outer), z0: a, z1: b, doorX: inner, doorZ: gap });
        doors.push({ x: inner, z: gap, w: wide, along: 'z' });
        wall(inner - THICK / 2, inner + THICK / 2, a, gap - wide / 2); wall(inner - THICK / 2, inner + THICK / 2, gap + wide / 2, b);
        if (n) wall(Math.min(inner, outer), Math.max(inner, outer), a - THICK / 2, a + THICK / 2);
      });
    }
    rooms.push({ kind: zone.mid, ...ROOMS[zone.mid], id: `${id}-${i}m`, side: 0, x0: zone.x0, x1: zone.x1, z0, z1, doorX: cx, doorZ: (z0 + z1) / 2 });
    const next = zones[i + 1]; if (!next) continue;
    // the wall to the next strip, with an opening in the middle; a passage that simply goes on has none
    const same = next.mid === zone.mid, half = same ? Math.min(cx - Math.max(zone.x0, next.x0), Math.min(zone.x1, next.x1) - cx) : Math.min(sidePassage ? 1.82 : ROOMS[zone.mid].tall || ROOMS[next.mid].tall || w >= 25 ? 1.8 : 1.15, zone.s === 1.3 && !zone.open || next.s === 1.3 && !next.open ? 1.15 : 9), z = zone.back;
    wall(west, cx - half, z - THICK / 2, z + THICK / 2); wall(cx + half, east, z - THICK / 2, z + THICK / 2);
    if (!same) doors.push({ x: cx, z, w: half * 2, along: 'x' });
  }
  for (const room of rooms) furnish(room, { west, east, cx, door, homely: ['Home', 'Mansion', 'Apartment', 'Motel', 'Yacht'].includes(type) || !!place.entry }, pieces, keep, racks);
  settle({ id, w, d, cx, cz, front, door, west, east, rooms, walls, doors, pieces });
  pieces.forEach((piece, i) => { piece.id = `${id}-${i}`; });
  const boxes = pieces.filter(({ type: t }) => t !== 'board').map(boxOf);
  if (id === 'aquarium') for (const { x, z, w, d, h } of Object.values(AQUARIUM_TANK)) boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
  const result = { rooms, walls, doors, pieces, boxes, racks, ...freeSpots({ cx, cz, w, d, front, door, west, east, rooms, doors, walls, boxes, table: place.table }) };
  if (!place.upper && result.desk !== result.bench) {
    const { x, z } = result.desk;
    boxes.push({ x0: x - .44, x1: x + .44, z0: z - .25, z1: z + .25, h: .82, communityDesk: true });
  }
  made.set(id, result);
  return result;
}
/** What stands in a room. The part you walk through keeps a lane free down the middle. */
function furnish(room, { west, east, cx, door, homely }, pieces, keep, racks) {
  const { side, x0, x1, z0, z1, along, middle, fill, fills } = room;
  const add = (piece) => { const box = boxOf(piece); if (!keep.some((one) => over(box, one)) && !pieces.some((one) => over(box, boxOf(one), .02))) pieces.push({ room: room.id, ...piece }); };
  /** Puts things against the walls, one by one, wherever they fit without shutting anything off. walls: which sides, [x, z] pointing into the room. */
  const arrange = (first, sides, count, sparing = false) => { // sparing: at home nobody has three baths; a large room gets a bookcase or some plants instead
    const list = sparing ? [...first, 'bookcase', 'plants', 'dresser', 'bench'] : first, most = sparing ? Math.min(count, list.length) : count;
    const wide = x1 - x0, own = pieces.filter((piece) => piece.room === room.id), start = { x: side ? room.doorX + side * .9 : cx, z: room.doorZ }, lane = side ? { x0: Math.min(room.doorX, room.doorX + side * 1.25), x1: Math.max(room.doorX, room.doorX + side * 1.25), z0: room.doorZ - .8, z1: room.doorZ + .8 } : { x0: cx - LANE, x1: cx + LANE, z0, z1 };
    let deepest = 0;
    for (let n = 0; n < most; n++) {
      const wish = list[n % list.length], type = ['bed', 'bunk', 'ward'].includes(wish) && Math.min(wide, z1 - z0) < 3.1 ? 'single' : wish, f = FURNITURE[type], options = [];
      sides.forEach(([nx, nz], rank) => { const long = nx ? z1 - z0 : wide; for (let t = f.w / 2 + .1; t <= long - f.w / 2 - .1; t += .25) options.push({ rank, piece: { type, face: [nx, nz], x: nx ? (nx > 0 ? x0 : x1) + nx * (f.d / 2 + .09) : x0 + t, z: nz ? (nz > 0 ? z0 : z1) + nz * (f.d / 2 + .09) : z0 + t, ...sized(f, !!nz) } }); });
      const placed = options.find(({ piece }) => {
        const box = boxOf(piece); if (over(box, lane) || keep.some((one) => over(box, one)) || own.some((one) => over(box, boxOf(one), .06))) return false;
        const all = [...own, piece], cells = local(room, all.filter((one) => one.type !== 'board').map(boxOf), start);
        return cells.length && all.every((one) => { if (!FURNITURE[one.type].loot) return true; const spot = frontOf(one); return cells.some((cell) => Math.hypot(cell.x - spot.x, cell.z - spot.z) < 1.25); });
      });
      if (!placed) continue;
      const piece = { room: room.id, ...placed.piece }; own.push(piece); pieces.push(piece); if (placed.piece.face[0]) deepest = Math.max(deepest, piece.sx);
    }
    return deepest;
  };
  const rows = (types, a, b, top, tight = false) => { // free-standing, with room to walk around every one
    const f = FURNITURE[types[0]], span = b - a, deep = z1 - z0, aisle = tight ? .95 : 1.95; if (span < f.w || deep < f.d + 3.6 && !tight) return;
    const across = Math.min(top, Math.max(1, Math.floor((span + 1.95) / (f.w + 1.95)))), n = tight ? Math.floor((deep - 3 + aisle) / (f.d + aisle)) : Math.min(top, Math.floor((deep - 1.9) / (f.d + aisle)));
    for (let i = 0; i < across; i++) for (let k = 0; k < n; k++) {
      const type = types[(i + k) % types.length], g = FURNITURE[type], x = a + f.w / 2 + (across > 1 ? i * (span - f.w) / (across - 1) : (span - f.w) / 2), z = tight ? z0 + 1.5 + f.d / 2 + k * (f.d + aisle) : z0 + deep * (k + 1) / (n + 1);
      if (g.w <= f.w + .3) add({ type, x, z, face: [0, tight ? -door : door], ...sized(g, true) });
    }
  };
  if (room.racks || room.kind === 'armory') for (const sign of side ? [side] : [-1, 1]) { const n = Math.floor((z1 - z0) / 2.7); for (let i = 0; i < n; i++) racks.push({ side: sign, x: (sign < 0 ? west : east) - sign * .54, z: z0 + (z1 - z0) * (i + .5) / n }); }
  if (side) {
    const reach = arrange(along, [[-side, 0], [0, 1], [0, -1], [side, 0]], along.length ? Math.max(along.length, Math.min(9, Math.round((x1 - x0) * (z1 - z0) / (middle ? 9 : 4.6)))) : 0, homely); if (!middle) return;
    if (side < 0) rows([middle], x0 + reach + 1.95, x1 - 2.05, 5); else rows([middle], x0 + 2.05, x1 - reach - 1.95, 5);
    return;
  }
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([nx]) => !nx || Math.abs((nx > 0 ? x0 : x1) - (nx > 0 ? west : east)) < .01 && !(room.racks && nx)), reach = along.length && x1 - x0 > 4.9 ? arrange(along, sides, Math.max(along.length, Math.min(12, Math.round(((x1 - x0) * 2 + (z1 - z0) * 2) / 4.5))), homely) : 0, tight = fill === 'pew', list = fills ?? (fill ? [fill] : middle ? [middle] : null);
  if (!list) return;
  for (const sign of [-1, 1]) {
    const outer = sign < 0 ? x0 : x1, touches = Math.abs(outer - (sign < 0 ? west : east)) < .01; if (!touches || Math.abs(outer - cx) - LANE < 1.2) continue;
    const near = tight ? .2 : .1, far = room.racks ? 2.3 : reach ? reach + 1.95 : tight ? .35 : 1.95;
    if (sign < 0) rows(list, x0 + far, cx - LANE - near, fill || fills ? 9 : 3, tight); else rows(list, cx + LANE + near, x1 - far, fill || fills ? 9 : 3, tight);
  }
}
/** The squares of one room that can be walked to from its door. */
function local({ x0, x1, z0, z1 }, solid, start) {
  const ax = Math.floor(x0), az = Math.floor(z0), nx = Math.ceil(x1) - ax, nz = Math.ceil(z1) - az, cells = [];
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const x = ax + i + .5, z = az + k + .5; if (x > x0 + .47 && x < x1 - .47 && z > z0 + .47 && z < z1 - .47 && !solid.some((s) => Math.hypot(x - Math.max(s.x0, Math.min(s.x1, x)), z - Math.max(s.z0, Math.min(s.z1, z))) < .41)) cells.push({ x, z }); }
  const first = cells.filter((cell) => Math.hypot(cell.x - start.x, cell.z - start.z) < 1.3).sort((p, q) => Math.hypot(p.x - start.x, p.z - start.z) - Math.hypot(q.x - start.x, q.z - start.z))[0]; if (!first) return [];
  const seen = new Set([first]), queue = [first]; while (queue.length) { const at = queue.shift(); for (const cell of cells) if (!seen.has(cell) && Math.abs(cell.x - at.x) + Math.abs(cell.z - at.z) < 1.01) { seen.add(cell); queue.push(cell); } }
  return [...seen];
}
/** The squares of a building that can be stood on, and which of them can be walked to from the front door. */
function squares({ cx, front, door, west, east, cz, d }, solid) {
  const x0 = Math.floor(west), z0 = Math.floor(cz - d / 2), nx = Math.ceil(east) - x0, nz = Math.ceil(cz + d / 2) - z0, free = (x, z) => x > west + .4 && x < east - .4 && z > cz - d / 2 + .56 && z < cz + d / 2 - .56 && !solid.some((s) => Math.hypot(x - Math.max(s.x0, Math.min(s.x1, x)), z - Math.max(s.z0, Math.min(s.z1, z))) < .41);
  const open = Array.from({ length: nx * nz }, (_, i) => free(x0 + i % nx + .5, z0 + Math.floor(i / nx) + .5)), seen = new Set(), queue = [];
  let best = -1, least = 9; open.forEach((yes, i) => { const gap = Math.hypot(x0 + i % nx + .5 - cx, z0 + Math.floor(i / nx) + .5 - (front - door)); if (yes && gap < least) { least = gap; best = i; } });
  if (best >= 0) { queue.push(best); seen.add(best); }
  while (queue.length) { const c = queue.shift(), x = c % nx; for (const [ok, e] of [[x > 0, c - 1], [x < nx - 1, c + 1], [c >= nx, c - nx], [c < nx * (nz - 1), c + nx]]) if (ok && open[e] && !seen.has(e)) { seen.add(e); queue.push(e); } }
  return [...seen].map((i) => ({ x: x0 + i % nx + .5, z: z0 + Math.floor(i / nx) + .5 }));
}
const within = ({ x, z }, room, edge = 0) => x > room.x0 + edge && x < room.x1 - edge && z > room.z0 + edge && z < room.z1 - edge;
const roomPositions = new WeakMap();
/** Reachable floor positions well inside each room, shared by loot and its defenders. */
export function roomFloor(place) {
  if (roomPositions.has(place)) return roomPositions.get(place);
  const home = layout(place);
  const { cx, cz, w, d, door } = place;
  const cells = squares({ cx, cz, d, door, front: cz + door * (d / 2 - .16), west: cx - w / 2 + .16, east: cx + w / 2 - .16 }, [...home.walls, ...home.boxes]);
  const rooms = home.rooms.map((room) => {
    const x = (room.x0 + room.x1) / 2, z = (room.z0 + room.z1) / 2;
    const spots = cells.filter((cell) => within(cell, room, .5))
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    return { ...room, spots };
  });
  roomPositions.set(place, rooms);
  return rooms;
}
/** Takes away whatever shuts off a room or cannot be reached itself. */
function settle(home) {
  for (let i = 0; i < 40; i++) {
    const cells = squares(home, [...home.walls, ...home.pieces.filter(({ type }) => type !== 'board').map(boxOf)]);
    const shut = home.rooms.find((room) => !cells.some((cell) => within(cell, room) && Math.hypot(cell.x - room.doorX - room.side * .9, cell.z - room.doorZ) < 1.3)), blocking = shut && home.pieces.filter(({ room }) => room === shut.id).sort((a, b) => Math.hypot(a.x - shut.doorX, a.z - shut.doorZ) - Math.hypot(b.x - shut.doorX, b.z - shut.doorZ))[0];
    const lost = blocking ?? home.pieces.find((piece) => { if (!FURNITURE[piece.type].loot) return false; const room = home.rooms.find(({ id }) => id === piece.room), spot = frontOf(piece); return !cells.some((cell) => within(cell, room) && Math.hypot(cell.x - spot.x, cell.z - spot.z) < 1.3); });
    if (!lost) return;
    home.pieces.splice(home.pieces.indexOf(lost), 1);
  }
}
const frontOf = (piece) => ({ x: piece.x + piece.face[0] * piece.sx / 2, z: piece.z + piece.face[1] * piece.sz / 2 });
/** Where the crafting table and the locker go if this becomes your base, and five places to stand that are in sight of one another. */
function freeSpots(home) {
  const { cx, west, east, rooms, doors, walls, boxes, table } = home, solid = [...walls, ...boxes], cells = squares(home, solid), mid = (cell) => rooms.some((room) => !room.side && within(cell, room, .2)), offDoor = (cell, gap) => doors.every((one) => Math.hypot(cell.x - one.x, cell.z - one.z) > gap);
  const empty = (x, z, hx, hz) => { const box = { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz }; return !solid.some((one) => over(box, one)) && x - hx > west - .02 && x + hx < east + .02 && z - hz > home.cz - home.d / 2 + .14 && z + hz < home.cz + home.d / 2 - .14; };
  const score = (cell) => (mid(cell) ? 4 : 0) + Math.min(4, Math.abs(cell.x - cx)) * 1.5 - (offDoor(cell, 1.7) ? 0 : 6);
  const bench = table ?? cells.filter(({ x, z }) => empty(x, z, .85, .45)).sort((a, b) => score(b) - score(a))[0];
  const wallSpot = (avoid, halfWidth = .76, separation = 2, doorClearance = .95) => { let locker = null, most = -99;
  for (const cell of cells) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // its back to a wall, its front to the room
    const room = rooms.find((one) => within(cell, one)); if (!room) continue;
    const x = nx ? (nx > 0 ? room.x0 : room.x1) + nx * .38 : cell.x, z = nz ? (nz > 0 ? room.z0 : room.z1) + nz * .38 : cell.z, away = Math.hypot(cell.x - x, cell.z - z), lane = nz && Math.abs(x - cx) < 2.4;
    if (away > 1.6 || away < .6 || !empty(x, z, nx ? .29 : halfWidth, nx ? halfWidth : .29) || lane || doors.some((one) => Math.hypot(one.x - x, one.z - z) < one.w / 2 + doorClearance) || avoid.some((one) => Math.hypot(x - one.x, z - one.z) < separation)) continue;
    const worth = (room.side ? 0 : 5) - Math.hypot(x - bench.x, z - bench.z) * .3; if (worth > most) { most = worth; locker = { x, z, yaw: Math.atan2(nx, nz) }; }
  } return locker; };
  const locker = wallSpot([bench]);
  const radioAvoid = [bench, table ? { x: cx, z: home.cz - home.door * (home.d / 2 - .5) } : locker];
  const radio = wallSpot(radioAvoid, .44) ?? wallSpot(radioAvoid, .4, 1.55, .56);
  const halls = cells.filter((cell) => mid(cell) && Math.hypot(cell.x - bench.x, cell.z - bench.z) > 1.3), open = (a, b) => clear(a.x, a.z, b.x, b.z, solid, .36);
  let spots = [];
  for (const heart of halls.sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx) || Math.abs(a.z - home.cz) - Math.abs(b.z - home.cz)).slice(0, 14)) {
    const list = [heart]; for (const cell of halls) if (list.length < 5 && list.every((one) => Math.hypot(one.x - cell.x, one.z - cell.z) > 1.3) && Math.hypot(heart.x - cell.x, heart.z - cell.z) < 7 && open(heart, cell)) list.push(cell);
    if (list.length > spots.length) spots = list; if (spots.length === 5) break;
  }
  const claimZ = table ? home.cz + home.door * (home.d / 2 - 3.5) : home.cz;
  const clearOf = [...spots, bench, locker, radio, { x: cx, z: home.cz },
    ...rooms.map((room) => ({ x: room.doorX + room.side * .95, z: room.doorZ }))].filter(Boolean);
  const desk = cells.filter(({ x, z }) => empty(x, z, .46, .28) &&
    Math.abs(x - cx) >= .85 && offDoor({ x, z }, 1.55) &&
    clearOf.every((spot) => Math.hypot(x - spot.x, z - spot.z) > 1.35))
    .sort((a, b) => Math.hypot(a.x - cx, a.z - claimZ) - Math.hypot(b.x - cx, b.z - claimZ))
    .find(({ x, z }) => {
      const block = { x0: x - .44, x1: x + .44, z0: z - .25, z1: z + .25 };
      return squares(home, [...solid, block]).length >= cells.length - 1;
    });
  return { bench, locker, radio, desk: desk ?? bench, spots };
}
/** Everything in a building that can be searched, with a place to stand in front of it. */
export const containers = (place) => layout(place).pieces.filter(({ type }) => FURNITURE[type].loot).map((piece) => ({ id: 'box-' + piece.id, x: piece.x + piece.face[0] * (piece.face[0] ? piece.sx : piece.sz) / 2, z: piece.z + piece.face[1] * piece.sz / 2, y: Math.min(1.35, piece.h * .7), site: place.id, room: piece.room, type: piece.type, name: FURNITURE[piece.type].name }));
/** What is in one of them in this save: [{ item, qty }], sometimes nothing. */
export function contents({ id, type }, seed) {
  if (roll(seed, id + 'empty') < .3) return [];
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
