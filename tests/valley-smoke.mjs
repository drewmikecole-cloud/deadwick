// Out of town: the yacht cleared and made a base, a field harvested, stone from the pass, the prison and the valley map.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8022), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(30000); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  const load = async (...names) => { await p.goto('http://127.0.0.1:8022/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  const shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => { document.getElementById('say').style.display = 'none'; DW.draw(); }); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  const at = (x, z, yaw = 0, press = null, frames = 1) => p.evaluate(([x, z, yaw, key, n]) => { for (let i = 0; i < n; i++) { Object.assign(DW.me, { x, z, yaw, pitch: 0, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); if (key && !i) DW.input.pressed.add(key); DW.step(1 / 60); } return document.getElementById('ask').textContent; }, [x, z, yaw, press, frames]);
  await load('Community', 'New Save 1'); await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click();
  // 1. the dead are aboard; once they are gone it can be your first base
  await p.evaluate(() => DW.horde.clear()); assert.doesNotMatch(await at(6, 139.6, Math.PI, null, 2), /Claim The Meridian Star/);
  assert.match(await at(5.5, 150.5), /The Meridian Star.*Clear the infected.*Community Table/);
  const rooms = await p.evaluate(() => DW.horde.list.filter(({ siteId }) => siteId === 'yacht').map(({ roomId }) => roomId));
  assert.ok(rooms.length > 4); assert.equal(new Set(rooms).size, rooms.length);
  await p.evaluate(() => { DW.horde.clear(); }); assert.match(await at(5.5, 150.5, 0, null, 2), /Claim The Meridian Star.*Community Table/); await at(5.5, 150.5, 0, 'use');
  assert.match(await p.locator('#destination').textContent(), /Fix the radio/);
  const kept = await p.evaluate(() => { const z = DW.spawnAt('walker', 0, 125, 9999); let inside = false; for (let i = 0; i < 60 * 25; i++) { Object.assign(DW.me, { x: 6, z: 152, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); DW.step(1 / 60); inside ||= z.health > 0 && Math.abs(z.x - 6) < 31 && Math.abs(z.z - 150) < 8; } const near = Math.hypot(z.x - 6, z.z - 141); DW.horde.clear(); return { inside, near }; });
  assert.ok(!kept.inside, 'the doors keep the dead out'); await at(-2, 156, -.9); await shot('saloon');
  // 2. open the boarding door by hand, then walk in from the ramp
  assert.match(await at(6, 140, Math.PI), /Open door/);
  await at(6, 140, Math.PI, 'use');
  assert.match(await at(6, 140, Math.PI), /Close door/);
  const walked = await p.evaluate(async () => { const { Field } = await import('./js/rules.js'), field = new Field(DW.solids), way = { x: 0, z: 0 }; field.aim(6, 150); Object.assign(DW.me, { x: 0, z: 98, yaw: Math.PI }); let i = 0; for (; i < 60 * 40 && Math.hypot(DW.me.x - 6, DW.me.z - 150) > 2; i++) { field.way(DW.me.x, DW.me.z, way); DW.horde.clear(); Object.assign(DW.me, { yaw: Math.atan2(-way.x, -way.z), health: DW.me.most, infectedUntil: null }); DW.input.keys?.add?.('KeyW'); const old = DW.input.read; DW.input.read = function (...a) { const w = old.apply(this, a); w.x = 0; w.y = -1; return w; }; DW.step(1 / 60); DW.input.read = old; } return { seconds: i / 60, x: DW.me.x, z: DW.me.z }; });
  assert.ok(Math.hypot(walked.x - 6, walked.z - 150) <= 2, JSON.stringify(walked));
  // a hut in the saloon, and all of it still there after a reload
  await p.evaluate(() => { Object.assign(DW.materials(), { wood: 60, metal: 20, map: true }); Object.assign(DW.me, { x: -1, z: 154, yaw: 0, pitch: 0 }); }); await p.evaluate(() => { for (const key of ['build', 'gun9']) { DW.input.pressed.add(key); DW.step(1 / 60); } for (let i = 0; i < 20; i++) DW.step(1 / 60); DW.input.fire = true; DW.step(1 / 60); DW.input.fire = false; DW.step(1 / 60); }); assert.equal(await p.evaluate(() => DW.builds().length), 12, 'a hut aboard'); await p.evaluate(() => { DW.input.pressed.add('build'); DW.step(1 / 60); });
  // 3. a harvest and stone
  const { corn, stone } = await p.evaluate(async () => { const { HARVEST } = await import('./js/plan.js'); return { corn: HARVEST[0], stone: HARVEST.find(({ material }) => material) }; });
  const food = await p.evaluate(() => DW.materials().goods.food); assert.match(await at(corn.x, corn.z + .8), /Harvest ripe corn/); await shot('corn'); await at(corn.x, corn.z + .8, 0, 'use'); assert.ok(await p.evaluate(() => DW.materials().goods.food) >= food + 2); assert.doesNotMatch(await at(corn.x, corn.z + .8), /Harvest/);
  assert.match(await at(stone.x, stone.z + .8), /Collect loose stone/); await at(stone.x, stone.z + .8, 0, 'use'); assert.ok(await p.evaluate(() => DW.materials().stone) >= 2);
  // 4. the prison is full of them
  await p.evaluate(() => DW.horde.clear()); await at(-160, -2, 0, null, 3);
  assert.ok(await p.evaluate(() => new Set(DW.horde.list.filter(({ siteId }) => siteId === 'prison').map(({ roomId }) => roomId)).size >= 8)); await shot('prison');
  // 5. the map: the whole valley, then closer
  await p.evaluate(() => { DW.horde.clear(); DW.input.pressed.add('community'); DW.step(1 / 60); }); await p.getByRole('button', { name: 'Map', exact: true }).click(); const wide = await p.evaluate(() => document.getElementById('town-map').toDataURL().length); await p.getByRole('button', { name: 'Look closer' }).click(); assert.notEqual(await p.evaluate(() => document.getElementById('town-map').toDataURL().length), wide); await shot('map'); await p.getByRole('button', { name: 'Show the whole valley' }).click(); await p.locator('#resume').click();
  await at(-160, 8); await p.evaluate(() => { DW.checkpoint?.(); }); await load('Community', 'Continue Save 1'); assert.ok(await p.evaluate(() => DW.builds().length) === 12); assert.doesNotMatch(await at(6, 139.6, Math.PI), /Manage Community/); assert.match(await at(5.5, 150.5, Math.PI / 2), /Manage Community.*The Meridian Star/); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('lost-hope.campaigns.v1')).slots[0].base), 'yacht'); // not the marker: that may point to somebody calling for help
  await p.setViewportSize({ width: 844, height: 390 }); await at(-24, 122, -2.5); await shot('small');
  assert.deepEqual(bad, []); console.log('Valley test passed', JSON.stringify(walked));
} finally { await b.close(); s.closeAllConnections(); s.close(); }
