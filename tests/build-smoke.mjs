// Loots a house, breaks things down, changes clothes, then builds: a wall, a hut, a ring, and lets the dead at it.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8019), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  const load = async (...names) => { await p.goto('http://127.0.0.1:8019/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  await load('Community', 'NPC Talk Test'); // a campaign without roaming dead
  const press = (...names) => p.evaluate((list) => { for (const name of list) { DW.input.pressed.add(name); DW.step(1 / 60); } }, names), shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => { document.getElementById('say').style.display = 'none'; DW.draw(); }); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  // 1. empty every container of three buildings
  const loot = await p.evaluate(async () => {
    const { CONTAINERS, LITTER } = await import('./js/plan.js'), out = { searched: 0, prompts: new Set() }, count = () => Object.values(DW.materials().items).concat(Object.values(DW.materials().goods)).reduce((a, n) => a + n, 0), before = count();
    for (const box of CONTAINERS.filter(({ site }) => ['old-home-0', 'grocery', 'clothing'].includes(site))) for (let a = 0; a < 6.28; a += .3) { const x = box.x + Math.cos(a) * .8, z = box.z + Math.sin(a) * .8; Object.assign(DW.me, { x, z, vx: 0, vz: 0, yaw: Math.atan2(x - box.x, z - box.z) }); DW.step(1 / 60); const ask = document.getElementById('ask').textContent; if (!/Search/.test(ask)) continue; const had = DW.arsenal().found.length; out.prompts.add(ask); DW.input.pressed.add('use'); DW.step(1 / 60); if (DW.arsenal().found.length > had) out.searched++; if (DW.arsenal().found.includes(box.id)) break; }
    const can = LITTER[0]; Object.assign(DW.me, { x: can.x, z: can.z + .6, yaw: 0 }); DW.step(1 / 60); out.litter = document.getElementById('ask').textContent; DW.input.pressed.add('use'); DW.step(1 / 60); out.cans = DW.materials().items.cans;
    return { ...out, prompts: [...out.prompts], gained: count() - before, wardrobe: DW.materials().wardrobe.length };
  });
  assert.ok(loot.searched > 20 && loot.gained > 20 && loot.wardrobe > 0 && loot.prompts.length > 5, JSON.stringify(loot)); assert.match(loot.litter, /Collect metal can/); assert.ok(loot.cans >= 2);
  // 2. claim, break it all down, and change clothes
  await p.evaluate(() => { DW.materials().wardrobe.unshift({ garment: ((DW.me.look.garment ?? 2) + 1) % 3, outfit: 1 }); Object.assign(DW.me, { x: -12, z: -11, yaw: 0 }); DW.input.pressed.add('use'); DW.step(1 / 60); Object.assign(DW.me, { x: -14.8, z: -14.6 }); DW.input.pressed.add('use'); DW.step(1 / 60); });
  await p.getByRole('button', { name: 'Break down everything' }).click();
  const after = await p.evaluate(() => ({ ...DW.materials() })); assert.ok(Object.values(after.items).every((n) => n === 0) && after.metal > 6 && after.parts > 0 && after.cloth > 0, JSON.stringify(after));
  await shot('craft');
  const look = await p.evaluate(() => JSON.stringify(DW.me.look)); await p.locator('[data-wear]').first().click(); assert.notEqual(await p.evaluate(() => JSON.stringify(DW.me.look)), look); assert.equal(await p.evaluate(() => DW.materials().wardrobe.length), after.wardrobe.length);
  await p.locator('#resume').click();
  // 3. building: nothing without materials, then a wall, a hut and a ring
  await p.evaluate(() => { Object.assign(DW.me, { x: -11.5, z: 2.2, yaw: 0, pitch: 0 }); Object.assign(DW.materials(), { wood: 0, metal: 0, sticks: 0, cloth: 0 }); }); await p.keyboard.press('b'); await press('none');
  assert.match(await p.locator('#build-bar').textContent(), /Not enough materials.*Wood wall.*Hut.*Wall around base/s); await p.evaluate(() => { DW.input.fire = true; DW.step(1 / 60); DW.input.fire = false; DW.step(1 / 60); }); assert.equal(await p.evaluate(() => DW.builds().length), 0);
  await p.evaluate(() => Object.assign(DW.materials(), { wood: 23, metal: 9, sticks: 6, cloth: 4 }));
  const click = () => p.evaluate(() => { for (let i = 0; i < 20; i++) DW.step(1 / 60); DW.input.fire = true; DW.step(1 / 60); DW.input.fire = false; DW.step(1 / 60); return DW.builds().length; });
  await press('gun9'); await shot('ghost'); assert.equal(await click(), 12, await p.locator('#build-bar .tip').textContent()); assert.equal(await p.evaluate(() => DW.materials().wood), 3); await shot('hut');
  // the hut keeps the dead out until they have broken in
  const siege = await p.evaluate(() => { const c = { x: -11.5, z: DW.builds().find(({ type }) => type === 'roof').z }, hold = () => Object.assign(DW.me, { x: -11.5, z: c.z - 1 + .5, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); DW.input.pressed.add('build'); hold(); DW.step(1 / 60); for (const m of DW.mates()) Object.assign(m, { x: -12, z: -12 }); DW.horde.clear(); DW.spawnAt('walker', -11.5, 6, 99999); DW.spawnAt('walker', -8, 5, 99999); let safe = 0, i = 0; const start = DW.builds().length; for (; i < 9000 && DW.builds().length === start; i++) { hold(); DW.step(1 / 60); if (DW.me.infectedUntil === null) safe++; } return { i, safe, left: DW.builds().length, start }; });
  assert.ok(siege.left < siege.start && siege.i > 300 && siege.safe === siege.i, JSON.stringify(siege));
  await p.evaluate(() => { DW.horde.clear(); Object.assign(DW.materials(), { wood: 200, metal: 30, sticks: 30 }); Object.assign(DW.me, { x: -4, z: 1.5, yaw: .9, pitch: -.1, infectedUntil: null, health: DW.me.most }); });
  await press('build', 'gun10'); const ring = await click(); assert.ok(ring > 35, String(ring)); await shot('ring');
  // you walk out through the door, spikes hurt, a bed makes room, and it is all there after a reload
  await p.evaluate(() => Object.assign(DW.me, { x: -11.5, z: -9.5, yaw: 0, pitch: -.9 })); await press('gun7'); await click(); assert.ok(await p.evaluate(() => DW.builds().some(({ type }) => type === 'bed')), 'a bed indoors');
  const count = await p.evaluate(() => DW.builds().length); await load('Community', 'Continue Talk Test'); assert.equal(await p.evaluate(() => DW.builds().length), count);
  await p.evaluate(() => { DW.input.pressed.add('community'); DW.step(1 / 60); }); await p.getByRole('button', { name: 'Camp', exact: true }).click(); assert.match(await p.locator('#community-summary').textContent(), /3\/6 members/);
  assert.deepEqual(bad, []); console.log('Build test passed', JSON.stringify(siege));
} finally { await b.close(); s.closeAllConnections(); s.close(); }
