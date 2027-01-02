import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 } from '../public/vendor/three.module.js';
import { character } from '../public/js/characters.js'; import { person } from '../public/js/humans.js';
import { GATHER, SCRAP_ITEMS, newMaterials, GUNS, LONG_ARMS, gunAt, noteOf, safeCode, wave, push, rayBox, rayBall, rayPost, clear, Field, HALF, COMMUNITY, newSurvivor, worldClock, DAY_SECONDS, INFECTION_SECONDS, claimRequirements } from '../public/js/rules.js'; import { solids, SHOPS, SPAWNS, BASES, CACHES, FACTIONS, BUILDINGS, DISTRICT_HALF, SAFEHOUSES, DISTRICT_SPAWNS, GATHER_TREES, STICK_PILES, doorways, insideBuilding, worktablePosition, campSpots, FOUNDER_SPOTS, GUN_SPOTS, SAFES, RACKS, CONTAINERS, LITTER } from '../public/js/plan.js';
import { boxesOf, buildRadius, obstacle, payable, plan, ringAround, totalCost } from '../public/js/builds.js'; import { directions, indoorSpot, pickTrouble, remedy, streetSpot } from '../public/js/encounters.js'; import { contents, garmentIn, layout } from '../public/js/interiors.js'; import { COURAGE, PERSONAS, cover, decide, isChild, newNature, preyOf, settleNature } from '../public/js/natures.js'; import { walk, skills } from '../public/js/squad.js';
const town = solids(), field = new Field(town);
test('infection keeps the same body, face and clothes, and a walking sole stays on the floor', () => {
  for (const look of [{ sex: 0, body: 2, garment: 2, gear: 0 }, { sex: 1, body: 0, garment: 1, gear: 2 }]) {
    const model = character(look), meshes = [];
    model.root.traverse((part) => { if (part.isSkinnedMesh) meshes.push(part); });
    const before = meshes.map(({ geometry }) => geometry), vertex = new Vector3();
    for (const infected of [false, true]) {
      model.infect(infected);
      assert.deepEqual(meshes.map(({ geometry }) => geometry.uuid), before.map(({ uuid }) => uuid));
      for (const t of [0, .12, .28, .44, .59]) for (const motion of ['walk', 'idle']) {
        model.pose(t, motion);
        model.root.updateMatrixWorld(true);
        let floor = Infinity;
        for (const mesh of meshes) { const { position } = mesh.geometry.attributes; for (let i = 0; i < position.count; i++) if (position.getY(i) < .06) { mesh.getVertexPosition(i, vertex); floor = Math.min(floor, mesh.localToWorld(vertex).y); } }
        assert.ok(Math.abs(floor) < .03, `sole was ${floor.toFixed(3)} m from the floor`);
      }
    }
    model.dispose();
  }
});
test('the same look is always the same person, and different ones differ', () => {
  assert.deepEqual(person({ skin: 1, unique: 5 }), person({ skin: 1, unique: 5 }));
  const crowd = Array.from({ length: 30 }, (_, unique) => person({ unique }));
  assert.equal(new Set(crowd.map(({ face }) => JSON.stringify(face))).size, 30);
  assert.ok(new Set(crowd.map(({ sex }) => sex)).size === 2 && crowd.every(({ sex, beard }) => !sex || !beard));
});
test('Community interiors and their loot are reachable from the original town', () => {
  const terrain = solids(true), expanded = new Field(terrain);
  expanded.aim(3, 9);
  assert.equal(expanded.n, DISTRICT_HALF * 2);
  assert.ok(push({ x: 72, z: 0 }, .38, terrain).x > HALF);
  assert.ok(push({ x: 72, z: 0 }, .38, town).x < HALF);
  for (const { name, x, z, loot, quarter, id } of BUILDINGS) {
    assert.ok(expanded.dist[expanded.cell(x, z)] >= 0, `${name} entrance`);
    if (['Mill Creek', 'Cedar Flats', 'Reedwater', 'Southpoint'].includes(quarter) || /-(alder|bracken)$/.test(id)) continue;
    assert.ok(expanded.dist[expanded.cell(loot.x, loot.z)] >= 0, `${name} loot`);
    assert.deepEqual(push({ ...loot }, .38, terrain), loot, name);
  }
});
test('loose indoor and shore loot has a reachable pickup position', async () => {
  const { SITE_LOOT, SHORE_LOOT } = await import('../public/js/field-loot.js');
  const { outerSite } = await import('../public/js/plan.js');
  const terrain = solids(true), field = new Field(terrain);
  field.aim(3, 9);
  const sites = [...SAFEHOUSES, ...BUILDINGS];
  for (const site of sites) assert.ok(SITE_LOOT.get(site.id).length >= 2, site.name);
  assert.ok(BUILDINGS.filter(outerSite).length >= 30);
  for (const spot of [...SITE_LOOT.values()].flat().concat(SHORE_LOOT)) {
    const site = sites.find(({ id }) => id === spot.site);
    let reachable = false;
    for (let i = 0; i < 24 && !reachable; i++) for (const r of [.45, .7, 1]) {
      const a = i * Math.PI / 12, x = spot.reach.x + Math.cos(a) * r, z = spot.reach.z + Math.sin(a) * r;
      const p = push({ x, z }, .38, terrain);
      if (p.x === x && p.z === z && Math.hypot(x - spot.x, z - spot.z) < 1.65 && field.dist[field.cell(x, z)] >= 0 &&
        (!site || insideBuilding(site, p)) && clear(x, z, spot.reach.x, spot.reach.z, terrain, 0)) reachable = true;
    }
    assert.ok(reachable, spot.id);
  }
});
test('shelters can be entered, and shutting the doors of any base seals it', () => {
  const terrain = solids(true), open = new Field(terrain);
  open.aim(3, 9);
  assert.ok(insideBuilding(SAFEHOUSES[0], worktablePosition(null)), 'the first table is indoors');
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) {
    const spot = place.entry ? place : { x: place.cx, z: place.cz }, table = worktablePosition(place);
    assert.ok(insideBuilding(place, table), place.name);
    assert.ok(open.dist[open.near(open.cell(table.x, table.z))] >= 0, place.name);
    if (place.entry) assert.deepEqual(push({ x: place.x, z: place.z }, .38, terrain), { x: place.x, z: place.z });
    const sealed = new Field(Object.assign([...terrain, ...doorways(place)], { half: terrain.half }));
    sealed.aim(3, 9);
    for (let x = Math.ceil(place.cx - place.w / 2) + 1; x < place.cx + place.w / 2 - 1; x++) for (let z = Math.ceil(place.cz - place.d / 2) + 1; z < place.cz + place.d / 2 - 1; z++) assert.ok(sealed.dist[sealed.cell(x, z)] < 0, `${place.name} leaks at ${x}, ${z}`);
    for (const [x, z] of DISTRICT_SPAWNS) if (!insideBuilding(place, { x, z })) assert.ok(sealed.dist[sealed.near(sealed.cell(x, z))] >= 0, `${place.name} cuts off ${x}, ${z}`);
  }
  for (const place of SAFEHOUSES) for (const point of [...GATHER_TREES, ...STICK_PILES, ...FACTIONS]) assert.ok(!insideBuilding(place, point), point.name);
});
test('people sent home from the start reach a free place in any base', () => {
  const terrain = solids(true), field = new Field(terrain);
  for (const [x, z] of FOUNDER_SPOTS) assert.deepEqual(push({ x, z }, .38, terrain), { x, z });
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) {
    const spots = campSpots(place);
    for (const spot of spots) {
      assert.ok(insideBuilding(place, spot), place.name);
      assert.deepEqual(push({ ...spot }, .32, terrain), spot, place.name);
    }
    field.aim(spots[0].x, spots[0].z);
    for (const spot of spots) {
      const member = { x: 1, z: 5.9, yaw: 0 };
      for (let i = 0; i < 6000 && (i < 2 || member.moving); i++) walk(member, spot, 1 / 60, { solids: terrain, field, stop: .25, hurry: !insideBuilding(place, member) });
      assert.ok(Math.hypot(member.x - spot.x, member.z - spot.z) < .3, `${place.name}: ${member.x.toFixed(1)}, ${member.z.toFixed(1)}`);
    }
  }
});
test('gun sources are reachable and most have already been picked clean', () => {
  const terrain = solids(true), field = new Field(terrain);
  field.aim(3, 9);
  // somewhere to stand within reach, in the same building
  const reachable = (spot, reach, site) => {
    for (let a = 0; a < 6.28; a += .2) for (let r = 0; r < reach - .1; r += .2) {
      const p = { x: spot.x + Math.cos(a) * r, z: spot.z + Math.sin(a) * r }, q = push({ ...p }, .38, terrain);
      if (q.x === p.x && q.z === p.z && field.dist[field.near(field.cell(p.x, p.z))] >= 0 && (!site || insideBuilding(site, p))) return true;
    }
    return false;
  };
  const home = (spot) => BUILDINGS.find(({ id }) => id === spot.site);
  for (const spot of GUN_SPOTS) assert.ok(reachable(spot, spot.reach, home(spot)), spot.id);
  assert.equal(SAFES.length, BUILDINGS.filter(({ type }) => ['Home', 'Mansion'].includes(type)).length);
  for (const safe of SAFES) {
    assert.ok(reachable(safe, safe.reach, home(safe)), safe.id);
    for (const note of safe.notes) assert.ok(insideBuilding(home(safe), note) && reachable(note, 1.7, home(safe)), safe.id + ' note');
  }
  const kinds = new Set(), codes = new Set(), places = new Set();
  for (let seed = 1; seed < 40; seed++) for (const safe of SAFES) {
    const gun = gunAt(safe, seed), code = safeCode(seed, safe.id);
    assert.ok(gun === null || LONG_ARMS.includes(gun)); assert.match(code, /^[1-9]\d{3}$/);
    if (gun) kinds.add(gun);
    codes.add(code); places.add(safe.notes.indexOf(noteOf(safe, seed)));
    assert.equal(gunAt(safe, seed), gun);
  }
  assert.deepEqual([kinds.size, places.size], [5, 3]); assert.ok(codes.size > 300);
  for (const spot of GUN_SPOTS) { const gun = gunAt(spot, 5); assert.ok(gun === null || GUNS[gun] && !GUNS[gun].melee, spot.id); }
  const rolls = Array.from({ length: 150 }, (_, i) => i + 1);
  for (const [spots, low, high] of [[RACKS, .23, .40], [SAFES, .16, .33], [GUN_SPOTS.filter(({ kind }) => kind === 'glove'), .02, .075]]) {
    const rate = rolls.flatMap((seed) => spots.map((spot) => gunAt(spot, seed))).filter(Boolean).length / (rolls.length * spots.length);
    assert.ok(rate > low && rate < high, `weapon rate ${rate}`);
  }
});
test('the brave charge, the scared hide, the defenseless shelter behind you', () => {
  const open = Object.assign([], { half: 60 }), wall = Object.assign([{ x0: 3, x1: 3.4, z0: -4, z1: 1, h: 3 }], { half: 60 }), leader = { x: 0, z: 0 };
  const one = (courage, more) => ({ courage, persona: 'dreamer', x: 1, z: 1, health: 100, most: 100, ...more }), far = [{ x: -8, z: 0 }], near = [{ x: -3, z: 0 }], here = [{ x: 0, z: 1.2 }];
  assert.equal(decide(one('brave'), far, leader, open).act, 'fight');
  assert.equal(decide(one('steady'), far, leader, open).act, 'none'); assert.equal(decide(one('steady'), near, leader, open).act, 'fight');
  assert.equal(decide(one('steady', { health: 20 }), near, leader, open).act === 'fight', false); assert.equal(decide(one('brave', { health: 20 }), near, leader, open).act, 'fight');
  const scared = decide(one('scared', { x: 3.95, z: 2.2 }), near, leader, wall); assert.equal(scared.act, 'hide'); assert.ok(scared.goal.x > 3.4, 'behind the wall');
  assert.equal(decide(one('scared'), here, leader, open).act, 'fight', 'cornered');
  for (const foes of [near, here]) assert.notEqual(decide(one('helpless'), foes, leader, open).act, 'fight');
  const behind = decide(one('helpless', { x: 4 }), near, leader, open); assert.equal(behind.act, 'shelter'); assert.ok(behind.goal.x > 1, 'you are in between');
  assert.equal(decide(one('scared'), [{ x: -5, z: 0 }], leader, open, { calm: true }).act, 'none', 'a joker nearby helps');
  assert.equal(cover({ x: 0, z: 0 }, { x: -5, z: 0 }, open), null);
  const z = { x: 0, z: 5 }, mate = { x: 0, z: 3, persona: 'grump', act: 'none' }; assert.equal(preyOf(z, leader, [mate], open), mate); assert.equal(preyOf(z, { x: 0, z: 2.6 }, [{ ...mate, persona: 'quiet' }], open), null);
});
test('children never fight, older people often cannot, and everybody has a personality', () => {
  const many = (age) => Array.from({ length: 400 }, () => newNature(age)), share = (list, courage) => list.filter((one) => one.courage === courage).length / 400;
  assert.equal(share(many(3), 'helpless'), 1); assert.ok(share(many(2), 'helpless') > .25 && share(many(0), 'helpless') < .15 && share(many(0), 'brave') > .2);
  for (const age of [0, 1, 2, 3]) for (const { courage, persona } of many(age)) assert.ok(COURAGE[courage] && !!PERSONAS[persona].child === (age === 3));
  for (const { lines } of Object.values(PERSONAS)) for (const kind of ['idle', 'fear', 'hurt', 'safe']) assert.ok(lines[kind].length);
  const child = settleNature({ look: { age: 3 }, courage: 'brave', persona: 'grump', own: { rifle: {} }, gun: 'rifle' });
  assert.ok(isChild(child) && child.courage === 'helpless' && child.gun === null && !Object.keys(child.own).length);
  const old = settleNature({ look: { age: 0 }, own: {}, gun: 'bat' }); assert.ok(COURAGE[old.courage]);
  assert.ok(character({ age: 3, sex: 1 }).eyeY < 1.25);
});
test('the menu shows what a trait really does', () => {
  assert.deepEqual(skills({ trait: { name: 'Tough' } }).map(([, value]) => value), [100, 100, 100, 100]);
  assert.deepEqual(skills({ trait: { speed: 1.15 } })[0], ['Speed', 115]);
  assert.deepEqual(skills({ trait: { spread: .75 } })[1], ['Accuracy', 133]);
  assert.deepEqual(skills({ trait: { reload: .75 } })[2], ['Reloading', 133]);
});
test('every building has rooms, and everything in them can be walked up to and searched', () => {
  const terrain = solids(true), field = new Field(terrain); field.aim(3, 9);
  const kinds = new Set(), seen = new Set(CONTAINERS.map(({ id }) => id));
  assert.equal(seen.size, CONTAINERS.length); assert.ok(CONTAINERS.length > 500 && new Set(BUILDINGS.map(({ type }) => type)).size > 18);
  for (const place of BUILDINGS) {
    const { rooms } = layout(place); assert.ok(rooms.length >= 2, place.name); rooms.forEach(({ kind }) => kinds.add(kind));
    for (const room of rooms) { const x = room.doorX + room.side * .9; assert.ok(field.dist[field.near(field.cell(x, room.doorZ))] >= 0, room.id); }
    for (const box of CONTAINERS.filter(({ site }) => site === place.id)) {
      const room = rooms.find(({ id }) => id === box.room); let ok = false;
      for (let a = 0; a < 6.28 && !ok; a += .25) for (let r = .3; r < GATHER.boxRange - .05 && !ok; r += .2) { const p = { x: box.x + Math.cos(a) * r, z: box.z + Math.sin(a) * r }, q = push({ ...p }, .38, terrain); ok = q.x === p.x && q.z === p.z && field.dist[field.cell(p.x, p.z)] >= 0 && (!room || p.x > room.x0 && p.x < room.x1 && p.z > room.z0 && p.z < room.z1); }
      assert.ok(ok, `${box.id} ${box.type}`);
    }
  }
  assert.ok(kinds.size > 18);
  for (const { id, x, z } of LITTER) { assert.deepEqual(push({ x, z }, .38, terrain), { x, z }, id); assert.ok(field.dist[field.near(field.cell(x, z))] >= 0, id); }
  const known = newMaterials(), all = new Set();
  for (const seed of [1, 2]) for (const box of CONTAINERS) for (const { item, qty } of contents(box, seed)) { all.add(item); assert.ok(qty > 0 && (item === 'wear' || item === 'map' || item === 'shovel' || item === 'bag' || item in known.goods || item in known.items), item); if (item === 'wear') { const one = garmentIn(box, seed); assert.ok((one.garment ?? one.gear) in [0, 1, 2]); } }
  for (const item of ['food', 'snack', 'water', 'bandage', 'medicine', 'wear', 'cans', 'phone', 'laptop', 'rags', 'planks', 'tools']) assert.ok(all.has(item), item);
  for (const { gives } of Object.values(SCRAP_ITEMS)) for (const id of Object.keys(gives)) assert.ok(id in known);
});
test('walls meet, huts and rings close, and nothing is built where it cannot be', () => {
  const terrain = solids(true), base = SAFEHOUSES[0], world = { base, terrain, builds: [] };
  const sealed = (pieces, point) => { const field = new Field(Object.assign([...terrain, ...pieces.flatMap(boxesOf)], { half: terrain.half })); field.aim(3, 9); return field.dist[field.cell(point.x, point.z)] < 0; };
  const spot = { x: -11.5, z: -1.5 }; assert.equal(plan('hut', spot, 0, world).why, null);
  const hut = plan('hut', spot, 0, world).pieces; assert.equal(hut.length, 12); assert.ok(sealed(hut, spot)); assert.ok(!sealed(hut.filter(({ type }) => type !== 'gate'), spot), 'the door is the only way in');
  for (const turn of [1, 2, 3]) assert.ok(sealed(plan('hut', spot, turn, world).pieces, spot));
  assert.deepEqual(totalCost(hut), { wood: 20, metal: 1 });
  assert.equal(obstacle(hut[0], { ...world, builds: hut }), 'Something is already there'); assert.equal(obstacle({ type: 'wall', x: 40.5, z: 0.5, turn: 0 }, world), 'Too far from your base'); assert.equal(obstacle({ type: 'wall', x: -17.5, z: -12.5, turn: 0 }, world), 'Something is in the way'); assert.equal(obstacle(hut[0], { ...world, base: null }), 'Claim a base first');
  assert.equal(obstacle({ type: 'wall', x: -11.5, z: -1.5, turn: 0 }, { ...world, bodies: [{ x: -11.5, z: -1.3 }] }), 'Somebody is standing there');
  assert.equal(obstacle({ type: 'wall', x: -9.5, z: -11.5, turn: 1 }, world), null, 'indoors');
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) { const ring = ringAround(place); assert.equal(ring.filter(({ type }) => type === 'gate').length, 1); assert.ok(ring.every(({ x, z }) => Math.hypot(x - place.cx, z - place.cz) <= buildRadius(place)), place.name); }
  const open = { ...world, terrain: Object.assign([], { half: 106 }) }, ring = plan('ring', spot, 0, open).pieces, inside = new Field(Object.assign(ring.flatMap(boxesOf), { half: 106 })); inside.aim(3, 9); assert.ok(inside.dist[inside.cell(-11.5, -11.5)] < 0);
  assert.equal(payable(ring, { wood: 9, metal: 1 }).length, 4);
});
test('people in trouble are somewhere you can reach, and describe it without a name', () => {
  const terrain = solids(true), field = new Field(terrain); field.aim(3, 9);
  for (let i = 0; i < 40; i++) { const spot = streetSpot({ x: 3, z: 9 }, { solids: terrain, field, buildings: BUILDINGS }); assert.ok(spot && field.dist[field.cell(spot.x, spot.z)] >= 0); const d = Math.hypot(spot.x - 3, spot.z - 9); assert.ok(d >= 24 && d <= 42.1); }
  const clues = new Set();
  for (const place of BUILDINGS) for (const kind of ['siege', 'wounded']) for (let i = 0; i < 6; i++) {
    const spot = indoorSpot(place, kind), text = directions(place, spot.room, BUILDINGS); clues.add(text);
    assert.ok(insideBuilding(place, spot) && field.dist[field.near(field.cell(spot.x, spot.z))] >= 0, place.name); assert.deepEqual(push({ x: spot.x, z: spot.z }, .3, terrain), { x: spot.x, z: spot.z }, place.name);
    assert.ok(!text.includes(place.name) && !text.includes('undefined') && /north|south|east|west/.test(text), text);
  }
  assert.ok(clues.size > 100);
  assert.match(directions(BUILDINGS.find(({ id }) => id === 'primary'), 'Library', BUILDINGS), /a school with a clock tower, a good walk north(west)? of the fountain\. .*Look in the library/);
  for (let i = 0; i < 80; i++) { assert.notEqual(pickTrouble(true, true), 'siege'); assert.notEqual(pickTrouble(false, false), 'trapped'); }
  for (const kind of ['wounded', 'hungry']) assert.equal(remedy(kind, { tool: false }), true, 'helping costs nothing'); assert.equal(remedy('trapped', { tool: false }), false); assert.equal(remedy('trapped', { tool: true }), true); assert.equal(remedy('siege', { tool: true }), false);
  assert.ok(CONTAINERS.some((box) => contents(box, 3).some(({ item }) => item === 'map')));
});
test('claim limits and site requirements are evaluated separately', () => {
  const hospital = BUILDINGS.find(({ id }) => id === 'clinic');
  assert.deepEqual(claimRequirements(hospital, { level: 0, living: 3, strength: 3, count: 1 }), ['claim limit reached', 'level 3', '5 survivors', '8 strength']);
  assert.deepEqual(claimRequirements(hospital, { level: 2, living: 5, strength: 8, count: 5 }), []);
});
test('shelters, caches and faction outposts have clear, reachable ground', () => {
  field.aim(3, 9);
  for (const { x, z, id } of [...BASES, ...CACHES, ...FACTIONS]) {
    assert.deepEqual(push({ x, z }, .38, town), { x, z }, id);
    assert.ok(field.dist[field.cell(x, z)] > 0, id);
  }
});
test('the clock rolls over at midnight and infection lasts two full days', () => {
  assert.deepEqual(worldClock(0), { day: 1, clock: '08:00', light: 2 * Math.sin(Math.PI / 6), phase: 'Daylight' });
  assert.equal(worldClock(DAY_SECONDS * 2 / 3).clock, '00:00');
  assert.equal(worldClock(DAY_SECONDS * 2 / 3).light, 0);
  assert.equal(worldClock(DAY_SECONDS).day, 2);
  assert.equal(worldClock(INFECTION_SECONDS).day, 3);
  assert.equal(worldClock(INFECTION_SECONDS).clock, '08:00');
});
test('the founding squad has distinct names and independent equipment', () => {
  const squad = [];
  for (let i = 0; i < COMMUNITY.starters; i++) squad.push(newSurvivor(squad, () => i / 3));
  assert.equal(new Set(squad.map((member) => member.name)).size, 3);
  assert.equal(new Set(squad.map((member) => member.trait.name)).size, 3);
  assert.equal(squad[0].health, 125);
  squad[0].own.pistol.clip--;
  assert.equal(squad[1].own.pistol.clip, 12);
});
test('waves grow, and new kinds join in', () => { assert.equal(wave(1).list.length, 8); assert.ok(!wave(2).list.includes('runner')); assert.ok(wave(3).list.includes('runner')); assert.ok(!wave(4).list.includes('brute')); assert.ok(wave(5).list.includes('brute')); for (let n = 1; n < 40; n++) { assert.ok(wave(n + 1).list.length >= wave(n).list.length && wave(n + 1).health > wave(n).health && wave(n).gap > 0); assert.ok(wave(n).list.every(Boolean)); } });
test('the dead can walk to you from every place they rise, and you can reach every shop', () => { field.aim(3, 9); for (const [x, z] of SPAWNS) assert.ok(field.dist[field.near(field.cell(x, z))] > 0, `spawn ${x},${z}`); for (const s of SHOPS) assert.ok(field.dist[field.near(field.cell(s.x, s.z))] > 0, `shop ${s.kind}`); });
test('a zombie that follows the field arrives, from everywhere', () => { field.aim(3, 9); const way = {}; for (const [x, z] of SPAWNS) { const p = { x, z }; let k = 0; for (; k < 1500 && Math.hypot(p.x - 3, p.z - 9) > 1.6; k++) { if (Math.hypot(p.x - 3, p.z - 9) < 9 && clear(p.x, p.z, 3, 9, town)) { const l = Math.hypot(3 - p.x, 9 - p.z); way.x = (3 - p.x) / l; way.z = (9 - p.z) / l; } else field.way(p.x, p.z, way); p.x += way.x * .1; p.z += way.z * .1; push(p, .4, town); } assert.ok(k < 1500, `stuck at ${p.x.toFixed(1)},${p.z.toFixed(1)} from ${x},${z}`); } });
test('nobody walks into walls or out of town', () => { for (let i = 0; i < 4000; i++) { const p = push({ x: (Math.random() - .5) * 90, z: (Math.random() - .5) * 90 }, .38, town); assert.ok(Math.abs(p.x) < HALF && Math.abs(p.z) < HALF); } const p = push({ x: 14, z: -10.6 }, .38, town); assert.ok(p.z >= -10.13); });
test('bullets meet what is in their way', () => { const o = { x: 0, y: 1.6, z: 0 }, d = { x: 0, y: 0, z: -1 }; assert.equal(rayBox(o, d, { x0: -1, x1: 1, z0: -5, z1: -4, h: 2 }), 4); assert.equal(rayBox(o, d, { x0: -1, x1: 1, z0: -5, z1: -4, h: 1 }), Infinity); assert.ok(Math.abs(rayBall(o, d, 0, 1.6, -3, .2) - 2.8) < 1e-9); assert.equal(rayBall(o, d, 0, 1.6, 3, .2), Infinity); assert.ok(Math.abs(rayPost(o, d, 0, -3, .3, 0, 1.7) - 2.7) < 1e-9); assert.equal(rayPost(o, d, 0, -3, .3, 0, 1.4), Infinity); assert.equal(rayPost(o, d, 0, 3, .3, 0, 1.7), Infinity); });
test('the fallen get up unless somebody makes sure, and graves only go where the ground is free', async () => {
  const { GRAVE, epitaph, gravePlot, newRemains, risesAt, stirs } = await import('../public/js/graves.js');
  const { BUILDINGS, SAFEHOUSES, CONTAINERS, solids } = await import('../public/js/plan.js');
  assert.ok(risesAt(100, true, () => .99) <= 100 + GRAVE.soon[1]); assert.equal(risesAt(100, false, () => .99), null); assert.ok(risesAt(100, false, () => 0) >= 100 + GRAVE.late[0]);
  const one = newRemains({ id: 'a', name: 'Ann', look: {} }, { x: 9, z: 9 }, 0, { bitten: true });
  assert.equal(stirs(one, 1), false); assert.equal(stirs(one, 60), true); assert.equal(stirs({ ...one, state: 'buried' }, 60), true); assert.equal(stirs({ ...one, tapped: true }, 60), false); assert.equal(stirs({ ...one, state: 'carried' }, 60), false);
  const buildings = [...BUILDINGS, ...SAFEHOUSES], ground = { solids: solids(), buildings, remains: [] };
  assert.ok(gravePlot({ x: 0, z: 20 }, ground).why); assert.ok(gravePlot({ x: buildings[0].cx, z: buildings[0].cz }, ground).why);
  const free = []; for (let x = -34; x <= 34; x++) for (let z = -34; z <= 34; z++) { const plot = gravePlot({ x, z }, ground); if (!plot.why) free.push(plot); }
  assert.ok(free.length > 40, `${free.length} places`);
  const [plot] = free, buried = { ...one, state: 'buried', grave: { x: plot.x, z: plot.z } };
  assert.ok(gravePlot(plot, { ...ground, remains: [buried] }).why); assert.equal(gravePlot(plot, { ...ground, remains: [{ ...buried, state: 'up' }] }).open, true);
  assert.equal(epitaph('  so   long '), 'so long'); assert.equal(epitaph(''), 'Rest now'); assert.ok(epitaph('x'.repeat(99)).length <= GRAVE.words);
  const { contents } = await import('../public/js/interiors.js');
  for (const seed of [1, 2, 3]) assert.ok(CONTAINERS.some((box) => contents(box, seed).some(({ item }) => item === 'shovel')), 'a shovel to be found');
});
test('the valley: rock shuts it in, and the yacht, prison, farms, lake and pass can all be walked to', async () => {
  const { bankAt, BEACH, depth, FARMS, HARVEST, LAKE, PASS, PRISON, rise, YACHT, VALLEY_HALF } = await import('../public/js/valley.js'), { DISTRICT_SPAWNS } = await import('../public/js/plan.js');
  const terrain = solids(true), land = new Field(terrain); land.aim(3, 9);
  const free = (x, z) => land.dist[land.near(land.cell(x, z))] >= 0;
  assert.equal(BUILDINGS.filter(({ type }) => type === 'Yacht').length, 1);
  assert.equal(BUILDINGS.filter(({ type }) => type === 'Prison').length, 3);
  assert.equal(FARMS.length, 5); assert.equal(BUILDINGS.filter(({ type }) => type === 'Barn').length, FARMS.length);
  for (const { field, house, barn } of FARMS) for (const { x, z } of [field, { x: house.x, z: house.z + 8 }, { x: barn.x, z: barn.z + 11 }]) assert.ok(free(x, z), `${x}, ${z}`);
  for (const [x, z] of [...PASS.points, [PASS.clearing.x, PASS.clearing.z]]) assert.ok(depth(x, z) <= 0 && free(x, z), `pass ${x}, ${z}`);
  for (const { id, x, z } of HARVEST) { assert.deepEqual(push({ x, z }, .38, terrain), { x, z }, id); assert.ok(free(x, z), id); }
  for (const [x, z] of DISTRICT_SPAWNS) assert.ok(free(x, z), `spawn ${x}, ${z}`);
  const edge = VALLEY_HALF - 1;
  for (let v = -edge; v <= edge; v += 6) for (const [x, z] of [[v, -edge], [-edge, v], [edge, v]]) assert.ok(rise(x, z) > .5, `gap in the mountains at ${x}, ${z}`);
  assert.ok(free(0, BEACH.zSand + 12), 'the southern beach is reachable');
  for (const x of [-100, 100]) assert.notEqual(push({ x, z: BEACH.zWater + .2 }, .38, terrain).z, BEACH.zWater + .2);
  // the banks hold everywhere but at the ramps, and the prison has one way in
  assert.ok(bankAt(-50, LAKE.z - 30) + bankAt(LAKE.x - 30, LAKE.z + LAKE.rz + 1) > 1); assert.equal(bankAt(0, LAKE.z - LAKE.rz - 3), 0);
  const shut = new Field(Object.assign([...terrain, { x0: PRISON.x1 - .4, x1: PRISON.x1 + .4, z0: -PRISON.gate, z1: PRISON.gate, h: 6 }], { half: terrain.half })); shut.aim(3, 9); assert.ok(shut.dist[shut.cell(-160, 8)] < 0);
  assert.ok(YACHT.w + YACHT.bow + YACHT.stern > 80);
  const yacht = BUILDINGS.find(({ id }) => id === 'yacht'); assert.deepEqual(claimRequirements(yacht, { level: 0, living: 3, strength: 3, count: 0 }), [], 'the founders can claim it as their first base');
});
test('a faction is unidentified until you meet it, then allied, neutral or an enemy', async () => {
  const { firstImpression, IMPRESSIONS, relationOf } = await import('../public/js/rules.js');
  for (const trust of [-100, 0, 100]) assert.equal(relationOf({ met: false, trust }), 'Unidentified');
  assert.deepEqual([-100, -25, -24, 0, 30, 49, 50].map((trust) => relationOf({ met: true, trust })), ['Enemies', 'Enemies', 'Neutral', 'Neutral', 'Neutral', 'Neutral', 'Allied']);
  const seen = new Set();
  for (const id of FACTIONS.map((one) => one.id)) { assert.ok(Math.abs(IMPRESSIONS[id].reduce((sum, [, odds]) => sum + odds, 0) - 1) < 1e-9); for (let seed = 1; seed < 80; seed++) { const trust = firstImpression(id, seed); assert.equal(trust, firstImpression(id, seed)); seen.add(id + relationOf({ met: true, trust })); } }
  assert.equal(seen.size, 7, [...seen].join());
});
test('packs, trunks and lockers hold so many stacks and no more', async () => {
  const { BAGS, STORE, capacity, countIn, packSlots, put, roomFor, stackOf, take, takeKind } = await import('../public/js/storage.js');
  const pack = newMaterials(); assert.equal(packSlots(pack), 2); pack.wood = 21; assert.equal(packSlots(pack), 4); pack.wardrobe.push({ gear: 1 }); pack.bags.push(2); assert.equal(packSlots(pack), 6);
  assert.equal(roomFor(pack, 6, 'wood'), 19); assert.equal(roomFor(pack, 6, 'metal'), 0); assert.equal(roomFor(pack, 7, 'metal'), 20); assert.equal(roomFor(pack, 3, 'metal'), 0);
  assert.equal(capacity({ look: {} }, []), STORE.pack); assert.equal(capacity({ look: { bag: 3 } }, [{ look: { bag: 1 } }, {}]), STORE.pack + 2 * STORE.helper + BAGS[3].slots + BAGS[1].slots);
  const trunk = []; assert.equal(STORE.trunk, 6); assert.equal(STORE.locker, 100); assert.equal(put(trunk, 6, { id: 'wood', qty: 30 }), 30); assert.equal(trunk.length, 2); assert.equal(put(trunk, 6, { id: 'wood', qty: 10 }), 10); assert.equal(trunk.length, 2);
  for (const gun of ['rifle', 'hunting', 'carbine']) assert.equal(put(trunk, 6, { id: `gun:${gun}`, clip: 3, spare: 7 }), 1); assert.equal(put(trunk, 6, { id: 'rounds', qty: 500 }), stackOf('rounds')); assert.equal(trunk.length, 6); assert.equal(put(trunk, 6, { id: 'bag', kind: 1 }), 0);
  assert.equal(take(trunk, 0, 5).qty, 5); assert.equal(countIn(trunk, 'wood'), 35); assert.equal(takeKind(trunk, 'wood', 50), 35); assert.equal(countIn(trunk, 'wood'), 0); assert.equal(trunk.length, 4);
});
test('most cars are broken and dry, and a car drives, turns, stops and does not go through walls', async () => {
  const { CAR_TYPES, carBoxes, drive, findCar, fromCar, gapTo, runs, toCar } = await import('../public/js/cars.js'), { VEHICLES, lockerPosition } = await import('../public/js/plan.js');
  let ready = 0, wrecks = 0, dry = 0, all = 0; for (let seed = 1; seed < 200; seed++) VEHICLES.forEach((car, i) => { const found = findCar(car, i, seed); all++; ready += runs(found); wrecks += found.health <= 0; dry += found.fuel <= 0; assert.ok(found.health <= CAR_TYPES[car.type].tough); });
  assert.ok(ready / all > .05 && ready / all < .25 && wrecks / all > .55 && dry / all > .6, [ready, wrecks, dry, all].join());
  const open = Object.assign([], { half: 200 }), car = { type: 'sedan', x: 0, z: 0, yaw: 0, health: 100, fuel: 50, v: 0 };
  for (let i = 0; i < 360; i++) drive(car, { gas: 1, steer: 0 }, 1 / 60, open); assert.ok(car.z > 40 && Math.abs(car.x) < 1e-6 && car.v > 12 && car.fuel < 50); for (let i = 0; i < 60; i++) drive(car, { gas: 0, steer: 1 }, 1 / 60, open); assert.ok(car.x < -1, 'right of south is west');
  for (let i = 0; i < 120; i++) drive(car, { gas: -1, steer: 0 }, 1 / 60, open); assert.ok(car.v <= 0); const dead = { ...car, health: 0, v: 0 }, { x } = dead; for (let i = 0; i < 60; i++) drive(dead, { gas: 1, steer: 0 }, 1 / 60, open); assert.equal(dead.x, x);
  const wall = Object.assign([{ x0: -9, x1: 9, z0: 20, z1: 21, h: 3 }], { half: 200 }), fast = { type: 'van', x: 0, z: 0, yaw: 0, health: 100, fuel: 50, v: 12 }; let hit = 0; for (let i = 0; i < 300; i++) hit = Math.max(hit, drive(fast, { gas: 1, steer: 0 }, 1 / 60, wall)); assert.ok(hit > 8 && fast.z < 18.1, `${hit} ${fast.z}`);
  const p = toCar({ x: 3, z: 4, yaw: .7 }, { x: 1.5, z: -2 }), q = fromCar({ x: 3, z: 4, yaw: .7 }, p); assert.ok(Math.hypot(q.x - 1.5, q.z + 2) < 1e-9); assert.ok(gapTo({ x: 0, z: 0, yaw: 0 }, { x: 1.92, z: 0 }) - 1 < 1e-9);
  // every parked car stands free, and can be walked up to from behind
  const terrain = solids(true), field = new Field(terrain), fixed = Object.assign(terrain.filter((one) => one.car === undefined), { half: terrain.half }); field.aim(3, 9);
  VEHICLES.forEach((one, i) => { const back = toCar(one, { x: 0, z: -3 }), side = [1.5, -1.5].map((off) => toCar(one, { x: off, z: 0 })); assert.ok([back, toCar(one, { x: 0, z: 3 })].some((spot) => field.dist[field.near(field.cell(spot.x, spot.z))] >= 0), `car ${i}`); assert.ok(side.some((spot) => { const free = push({ ...spot }, .35, terrain); return Math.hypot(free.x - spot.x, free.z - spot.z) < .3; }), `car ${i} door`); for (const box of carBoxes(one)) assert.ok(!fixed.some((s) => s.x0 < box.x1 - .15 && s.x1 > box.x0 + .15 && s.z0 < box.z1 - .15 && s.z1 > box.z0 + .15), `car ${i} stands in something`); });
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) { const spot = lockerPosition(place); assert.ok(insideBuilding(place, spot) && Math.hypot(spot.x - worktablePosition(place).x, spot.z - worktablePosition(place).z) > 1.4, place.name); const front = push({ x: spot.x + Math.sin(spot.yaw) * .8, z: spot.z + Math.cos(spot.yaw) * .8 }, .38, terrain); assert.ok(Math.hypot(front.x - spot.x, front.z - spot.z) < 1.6, place.name); }
});

test('no two buildings have the same rooms, and none is one bare room', async () => {
  const { FLOORS } = await import('../public/js/floorplans.js'), plans = new Map();
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) {
    const { rooms, walls, pieces, locker, bench, spots } = layout(place), key = rooms.map(({ kind, side }) => kind + side).join(); assert.ok(FLOORS[place.id], place.id);
    assert.ok(!plans.has(key), `${place.name} is like ${plans.get(key)}`); plans.set(key, place.name);
    assert.ok(rooms.length >= (place.id === 'guns-south' ? 2 : 3) && walls.length >= 2, place.name); assert.ok(locker && bench && spots.length === 5, place.name);
    for (const room of rooms) { assert.ok(room.name && room.floor && room.wall, room.kind); if (room.side && room.kind !== 'armory') assert.ok(pieces.filter((piece) => piece.room === room.id).length >= 2, `${place.name} ${room.kind} is empty`); }
  }
  assert.ok(new Set([...SAFEHOUSES, ...BUILDINGS].flatMap((place) => layout(place).rooms.map(({ kind }) => kind))).size > 80);
});
test('no gun has endless ammunition, and a base holds more people the better it is', async () => {
  const { SHELTERS, GOODS } = await import('../public/js/rules.js');
  for (const [id, gun] of Object.entries(GUNS)) { assert.ok(Number.isFinite(gun.spare), id); if (!gun.melee) assert.ok(Object.values(GOODS).some(({ fits }) => fits?.includes(id)), `ammo for the ${id}`); }
  assert.deepEqual(SHELTERS.map(({ beds }) => beds), [5, 8, 12, 16, 20]);
});
test('looking only at what is near gives the same answers as looking at everything', () => {
  const terrain = solids(true), slow = (n) => Object.assign([...terrain].slice(0), { half: terrain.half }), all = slow(); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ray = (a, b, r) => { const l = Math.hypot(b.x - a.x, b.z - a.z), o = { x: a.x, y: .5, z: a.z }, d = { x: (b.x - a.x) / l, y: 0, z: (b.z - a.z) / l }; return !all.some((s) => rayBox(o, d, { x0: s.x0 - r, x1: s.x1 + r, z0: s.z0 - r, z1: s.z1 + r, h: 1 }) < l); };
  for (let i = 0; i < 1500; i++) { const a = { x: (rnd() - .5) * 220, z: (rnd() - .5) * 220 }, b = { x: a.x + (rnd() - .5) * 50, z: a.z + (rnd() - .5) * 50 }, r = [0, .1, .42][i % 3]; assert.equal(clear(a.x, a.z, b.x, b.z, terrain, r), ray(a, b, r)); }
});
test('hordes, sieges and the radio follow their rules', async () => {
  const { PACK, PACKS, RADIO_FIX, SIEGE, packOf, radioReady, radioStock, routeOf, siegeOf, wear } = await import('../public/js/hordes.js'), { DISTRICT_SPAWNS, lockerPosition, radioPosition } = await import('../public/js/plan.js');
  for (let i = 0; i < 40; i++) { const swarm = packOf('swarm', 1), herd = packOf('horde', 1); assert.ok(swarm.length >= 6 && swarm.length <= 9 && herd.length >= 18 && herd.length <= 28); assert.ok(packOf('horde', 1, true).length < 18); }
  assert.ok(siegeOf(0).length === 10 && siegeOf(3).length > siegeOf(1).length && siegeOf(50).length <= 34 && siegeOf(4, true).length < siegeOf(4).length); assert.ok(siegeOf(0).every((kind) => kind === 'walker'));
  const points = DISTRICT_SPAWNS.map(([x, z]) => ({ x, z })), d = (p) => Math.hypot(p.x - 3, p.z - 9); let routes = 0;
  for (let i = 0; i < 60; i++) { const route = routeOf(points, { x: 3, z: 9 }); if (!route) continue; routes++; assert.ok(d(route.start) > PACK.start[0] && d(route.start) < PACK.start[1] && d(route.points[0]) < PACK.pass + 1 && route.points.length === 2); } assert.equal(routes, 60);
  const eight = Array(8).fill('walker'); assert.ok(Math.abs(1 / wear(eight, 0) - SIEGE.door / 8) < 1e-9); assert.ok(wear(eight, 2) < wear(eight, 0) && wear(['brute'], 0) > wear(['walker'], 0)); assert.ok(SIEGE.warn > SIEGE.late && PACKS.horde.first[0] > PACKS.swarm.first[1]);
  assert.equal(radioReady(radioStock({ parts: 0, metal: 0 }, { phone: 1, radio: 1 })), true); assert.equal(radioReady(radioStock({ parts: 2, metal: 9 }, {})), false); assert.equal(radioReady(radioStock({ parts: RADIO_FIX.parts, metal: 0 }, { cans: 1 })), true);
  const terrain = solids(true), field = new Field(terrain); field.aim(3, 9);
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) { const spot = radioPosition(place); assert.ok(spot && insideBuilding(place, spot), place.name); const front = push({ x: spot.x + Math.sin(spot.yaw) * .9, z: spot.z + Math.cos(spot.yaw) * .9 }, .38, terrain); assert.ok(Math.hypot(front.x - spot.x, front.z - spot.z) < 1.7, place.name); for (const other of [worktablePosition(place), lockerPosition(place)]) assert.ok(Math.hypot(other.x - spot.x, other.z - spot.z) > 1.4, place.name); }
});

test('hundreds of names, and nobody in one campaign shares one', async () => {
  const { NAMES, nameFor } = await import('../public/js/names.js'), { newNpc } = await import('../public/js/npc.js');
  assert.equal(new Set(NAMES).size, NAMES.length); assert.ok(NAMES.length > 200);
  for (let seed = 1; seed < 6; seed++) { const used = new Set(); for (let i = 0; i < 260; i++) { const { name, look } = newNpc(seed, 'call-' + i, { taken: used }); assert.ok(name && !used.has(name), name); used.add(name); assert.ok([0, 1].includes(look.sex)); } }
  const first = new Set(); for (let seed = 1; seed < 200; seed++) first.add(newNpc(seed, 'loner').name); assert.ok(first.size > 75, `${first.size} different loners`);
  assert.equal(nameFor(0, NAMES, .5).endsWith(' 2'), true);
});
test('keys can be changed, trade places, and are remembered', async () => {
  const { ACTIONS, Bindings, RESERVED } = await import('../public/js/bindings.js'), kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  const usual = Object.values(ACTIONS).flatMap(([, keys]) => keys); assert.equal(new Set(usual).size, usual.length); assert.ok(usual.every((code) => !RESERVED[code]));
  const keys = new Bindings(store); assert.equal(keys.label('use'), 'E'); assert.equal(keys.label('run'), 'Shift'); assert.equal(keys.of('KeyF'), 'use');
  assert.deepEqual(keys.set('melee', 'KeyC'), { ok: true, other: 'community' }); assert.equal(keys.of('KeyC'), 'melee'); assert.equal(keys.of('KeyV'), 'community');
  assert.deepEqual(keys.set('melee', 'KeyF'), { ok: true, other: 'use' }); assert.equal(keys.label('use'), 'E'); for (const code of ['Escape', 'Enter', 'Digit1', 'Tab']) assert.equal(keys.set('use', code).ok, false);
  keys.set('crouch', 'ControlLeft'); keys.set('fire', 'KeyK'); const again = new Bindings(store); assert.deepEqual(again.keys, keys.keys); assert.equal(again.label('crouch'), 'Left Ctrl'); for (const id of Object.keys(ACTIONS)) assert.ok(again.keys[id].length, id);
  again.reset(); assert.equal(kept.size, 0); assert.deepEqual(new Bindings(store).keys.fire, ['Mouse0']); kept.set('deadwick.keys', '{"use":5,"nope":"KeyA","map":"Escape"}'); assert.equal(new Bindings(store).label('map'), 'M');
});
