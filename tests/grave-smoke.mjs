// The fallen: a body, a double tap, a grave, a headstone, and what happens when nobody makes sure.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8021), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  p.setDefaultTimeout(30000);
  const load = async (...names) => { await p.goto('http://127.0.0.1:8021/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  const shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => DW.draw()); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  // steps the game with nobody else about; the free plot is found with the game's own rule
  const run = (seconds, press) => p.evaluate(([time, key]) => { if (key) DW.input.pressed.add(key); for (let i = 0; i < Math.max(1, time * 60); i++) { DW.horde.list.splice(0, DW.horde.list.length, ...DW.horde.list.filter((z) => z.was)); Object.assign(DW.me, { health: DW.me.most, infectedUntil: null, vx: 0, vz: 0 }); DW.step(1 / 60); } return document.getElementById('ask').textContent; }, [seconds, press]);
  const fallen = (i) => p.evaluate((n) => { const { look, ...rest } = DW.remains()[n]; return rest; }, i);
  const plots = await (async () => { await load('Community', 'NPC Talk Test'); return p.evaluate(async () => { const { gravePlot } = await import('./js/graves.js'), { BUILDINGS, SAFEHOUSES } = await import('./js/plan.js'), out = []; for (let x = -34; x <= 34; x += 4) for (let z = -34; z <= 34; z += 4) { const ground = { solids: DW.solids, buildings: [...BUILDINGS, ...SAFEHOUSES], remains: [] }; if ([0, 1, 2, 3].every((d) => !gravePlot({ x, z: z + d }, ground).why) && !gravePlot({ x: x + 3, z }, ground).why) out.push({ x, z }); } return out; }); })();
  assert.ok(plots.length >= 2, 'room for graves');
  const [spot] = plots, stand = (x, z, pitch = 0) => p.evaluate(([a, c, d]) => Object.assign(DW.me, { x: a, z: c, yaw: 0, pitch: d, vx: 0, vz: 0 }), [x, z, pitch]);
  const kill = (at, bitten) => p.evaluate(([where, sick]) => { const [mate] = DW.mates(); if (mate.look.age === 3) mate.look.age = 0; Object.assign(mate, where, { health: 1, infectedUntil: sick ? 1e9 : null }); DW.harm(mate, { kind: 'walker', damage: 500, x: where.x, z: where.z }); return mate.name; }, [at, bitten]);
  // 1. a companion falls; without a shovel there is no grave
  await p.evaluate(() => {
    const [mate] = DW.mates();
    mate.look.bag = 3;
    mate.own = { rifle: { clip: 7, spare: 12 } };
  });
  const name = await kill(spot, true); let one = await fallen(0); assert.deepEqual([one.name, one.state, one.tapped], [name, 'body', false]);
  await stand(spot.x, spot.z + 1.3, -.8); assert.match(await run(0), new RegExp(`Carry ${name}.*make sure.*Loot gear`)); await shot('body');
  await run(0, 'retire');
  assert.deepEqual(await p.evaluate(() => DW.me.own.rifle), { clip: 7, spare: 12 });
  assert.equal(await p.evaluate(() => DW.materials().bags.filter((kind) => kind === 3).length), 1);
  assert.deepEqual((await fallen(0)).loot, []);
  assert.doesNotMatch(await run(0, 'retire'), /Loot gear/);
  // 2. double tap, carry, dig
  await p.evaluate(() => { DW.input.pressed.add('fire'); }); await p.evaluate(() => { const old = DW.input.read; DW.input.read = function (...a) { const w = old.apply(this, a); w.fire = true; return w; }; DW.me.held = false; DW.step(1 / 60); DW.input.read = old; });
  assert.equal((await fallen(0)).tapped, true, 'made sure');
  await run(1); assert.equal((await run(0, 'use'), await fallen(0)).state, 'carried'); assert.match(await run(0), /need a shovel/); await shot('carry');
  await run(0, 'retire'); assert.equal((await fallen(0)).state, 'body', 'put down'); await stand((await fallen(0)).x, (await fallen(0)).z + 1.2); await run(0, 'use');
  await p.evaluate(() => { DW.materials().shovel = true; DW.materials().stone = 0; }); await stand(spot.x, spot.z + 1.5); assert.match(await run(0), new RegExp(`Bury ${name}`)); await run(0, 'use'); assert.match(await run(1), /Digging/); await run(4);
  one = await fallen(0); assert.equal(one.state, 'buried'); assert.equal(await p.evaluate(() => DW.materials().stone), 2);
  await stand(spot.x, spot.z + 3, -.35); await run(200 / 60); assert.equal((await fallen(0)).state, 'buried', 'stays down'); await shot('grave');
  // 3. nobody makes sure of the next one: out of the ground they come
  const second = { x: spot.x + 3, z: spot.z }, other = await kill(second, true); await stand(second.x, second.z + 1.3); await run(0, 'use'); await stand(second.x, second.z + 1.5); await run(0, 'use'); await run(5); assert.equal((await fallen(1)).state, 'buried');
  await stand(second.x - .5, second.z + 5, -.15);
  for (let i = 0; i < 50 && (await fallen(1)).state === 'buried'; i++) await run(1);
  assert.equal((await fallen(1)).state, 'up'); assert.match(await p.locator('#say').textContent(), new RegExp(`${other} is back.*climbed out of the grave`)); await run(.9); await shot('rising');
  assert.equal(await p.evaluate(() => DW.horde.list.filter((z) => z.was).length), 1);
  // put down for good, and back into the open grave
  await p.evaluate(([x, z]) => { const dead = DW.horde.list.find((one) => one.was); Object.assign(dead, { x, z, health: 1, rise: 1 }); Object.assign(DW.me, { x, z: z + 1.4, yaw: 0, pitch: 0, cool: 0, held: false }); const old = DW.input.read; DW.input.read = function (...a) { const w = old.apply(this, a); w.fire = true; return w; }; for (let i = 0; i < 90 && dead.health > 0; i++) { Object.assign(dead, { x, z }); Object.assign(DW.me, { held: false, health: DW.me.most, x, z: z + 1.4 }); DW.step(1 / 60); } DW.input.read = old; }, [second.x, second.z]);
  one = await fallen(1); assert.deepEqual([one.state, one.tapped], ['body', true]); assert.ok(await p.evaluate(() => DW.obituaries()[1].turned && DW.obituaries()[1].rest)); await run(6.5);
  await stand(one.x, one.z + 1.3, -.8); assert.doesNotMatch(await run(0), /make sure/); await run(0, 'use'); await stand(second.x, second.z + 1.5); assert.match(await run(0), /in the open grave/); await run(0, 'use'); await run(3); assert.equal((await fallen(1)).state, 'buried'); assert.equal(await p.evaluate(() => DW.materials().stone), 4);
  // 4. a stone, made at the crafting table and kept after a reload
  await p.evaluate(() => { DW.horde.clear(); Object.assign(DW.me, { x: -12, z: -11, yaw: 0 }); DW.input.pressed.add('use'); DW.step(1 / 60); Object.assign(DW.materials(), { stone: 2, metal: 1 }); });
  await p.evaluate(async () => { const { worktablePosition, SAFEHOUSES } = await import('./js/plan.js'), { x, z } = worktablePosition(SAFEHOUSES[0]); Object.assign(DW.me, { x: x + .8, z: z + .8 }); DW.input.pressed.add('community'); DW.step(1 / 60); }); await p.getByRole('button', { name: 'Crafting', exact: true }).click();
  const make = p.getByRole('button', { name: `Make Headstone for ${name}` });
  await p.getByLabel(`Words for ${name}'s headstone`).click(); await p.keyboard.type('Came back for me'); assert.equal(await p.evaluate(() => DW.state()), 'manage', 'typing is not a shortcut'); await shot('craft'); await make.click();
  assert.equal((await fallen(0)).words, 'Came back for me'); assert.deepEqual(await p.evaluate(() => [DW.materials().stone, DW.materials().metal]), [0, 0]);
  await p.locator('#resume').click(); await load('Community', 'Continue Talk Test'); assert.equal((await fallen(0)).words, 'Came back for me');
  await stand(spot.x, spot.z + 1.6, -.25); assert.match(await run(0), new RegExp(`Pay respects to ${name}`)); await shot('stone'); await run(0, 'use'); assert.doesNotMatch(await run(0), /Pay respects/);
  await p.setViewportSize({ width: 844, height: 390 }); await stand(spot.x + 1.5, spot.z + 4, -.2); await run(0); await shot('small');
  assert.deepEqual(bad, []); console.log('Grave test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
