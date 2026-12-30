import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 } from '../public/vendor/three.module.js';
import { character } from '../public/js/characters.js';
import { wave, push, rayBox, rayBall, rayPost, clear, Field, HALF, COMMUNITY, newSurvivor, worldClock, DAY_SECONDS, INFECTION_SECONDS, claimRequirements } from '../public/js/rules.js'; import { solids, SHOPS, SPAWNS, BASES, CACHES, FACTIONS, BUILDINGS, DISTRICT_HALF } from '../public/js/plan.js';
const town = solids(), field = new Field(town);
test('infection keeps the same skinned mesh and walking keeps a sole near the floor', () => {
  const model = character({ body: 1, garment: 2, skin: 1, hair: 1, outfit: 1, gear: 0 });
  const geometry = model.body.geometry, bones = model.body.skeleton.bones;
  const vertex = new Vector3(), positions = geometry.attributes.position;
  const clean = [...geometry.attributes.color.array];
  for (const infected of [false, true]) {
    model.infect(infected);
    assert.equal(model.body.geometry, geometry);
    assert.equal(model.body.skeleton.bones, bones);
    if (infected) assert.notDeepEqual([...geometry.attributes.color.array], clean);
    for (const t of [0, .12, .28, .44, .59]) {
      model.pose(t, 'walk');
      model.root.updateMatrixWorld(true);
      model.body.skeleton.update();
      let floor = Infinity;
      for (let i = 0; i < positions.count; i++) if (positions.getY(i) < .12) {
        model.body.getVertexPosition(i, vertex);
        model.body.localToWorld(vertex);
        floor = Math.min(floor, vertex.y);
      }
      assert.ok(Math.abs(floor) < .025, `planted sole was ${floor.toFixed(3)} m from the floor`);
    }
  }
  model.dispose();
});
test('Community interiors and their loot are reachable from the original town', () => {
  const terrain = solids(true), expanded = new Field(terrain);
  expanded.aim(3, 9);
  assert.equal(expanded.n, DISTRICT_HALF * 2);
  assert.ok(push({ x: 72, z: 0 }, .38, terrain).x > HALF);
  assert.ok(push({ x: 72, z: 0 }, .38, town).x < HALF);
  for (const { name, x, z, loot } of BUILDINGS) {
    assert.ok(expanded.dist[expanded.cell(x, z)] >= 0, `${name} entrance`);
    assert.ok(expanded.dist[expanded.cell(loot.x, loot.z)] >= 0, `${name} loot`);
    assert.deepEqual(push({ ...loot }, .38, terrain), loot, name);
  }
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
