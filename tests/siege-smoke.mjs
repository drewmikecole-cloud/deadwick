// The first task in a new base, the dead that wander in numbers, and a siege: held, broken through, repaired and saved.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8027), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(30000); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  const load = async (...names) => { await p.goto('http://127.0.0.1:8027/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  const shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => DW.draw()); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  // stands still somewhere for a while, unhurt; key is pressed at the start
  const stay = (x, z, seconds, { key = null, yaw = 0, crouched = false } = {}) => p.evaluate(([x, z, time, key, yaw, crouched]) => { if (key) DW.input.pressed.add(key); for (let i = 0; i < Math.max(1, time * 30); i++) { Object.assign(DW.me, { x, z, yaw, vx: 0, vz: 0, crouched, health: DW.me.most, infectedUntil: null }); DW.step(1 / 30); } return { ask: document.getElementById('ask').textContent, say: document.getElementById('say').innerText, top: document.getElementById('wave').textContent + ' ' + document.getElementById('left').textContent, goal: document.getElementById('objective').textContent }; }, [x, z, seconds, key, yaw, crouched]);
  await load('Community', 'New Save 1'); await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click();
  // 1. the first base: its radio is the first task
  await stay(-12, -11, .1); await p.evaluate(() => { DW.horde.clear(); }); await stay(-12, -11, .1); assert.match((await stay(-12, -11, .1)).ask, /Claim Crossroads Camp/); let at = await stay(-12, -11, .1, { key: 'use' }); assert.match(at.say, /First task: fix the radio/); assert.match(await p.locator('#radio-note').textContent(), /First task.*radio in this place is broken/);
  at = await stay(-12, -11, .6); assert.match(at.goal, /Fix the radio.*0\/3 parts · 0\/1 metal/); assert.ok(await p.evaluate(() => DW.nextSiege() > DW.world().elapsed + 250));
  const radio = await p.evaluate(() => DW.radio()); assert.equal(radio.fixed, false); const front = [radio.spot.x + Math.sin(radio.spot.yaw) * 1.1, radio.spot.z + Math.cos(radio.spot.yaw) * 1.1], face = radio.spot.yaw; assert.match((await stay(...front, .1, { yaw: face })).ask, /Broken radio · Needs 3 parts and 1 metal 0\/3 · 0\/1/); await shot('broken');
  // the marker leads to things that will do; no crafting table needed
  for (let i = 0; i < 6 && !(await p.evaluate(() => DW.tracked().kind)).includes('what it takes'); i++) { const { x, z } = await p.evaluate(() => { DW.horde.clear(); const { x, z } = DW.tracked(); return { x, z }; }); await stay(x, z + .5, .1, { key: 'use' }); await stay(x, z + .5, .5); }
  assert.match(await p.evaluate(() => DW.tracked().kind), /You have what it takes/); await p.evaluate(() => DW.horde.clear()); assert.match((await stay(...front, .1, { yaw: face })).ask, /Fix the radio/); at = await stay(...front, .1, { yaw: face, key: 'use' }); assert.match(at.say, /The radio works/); assert.ok(await p.evaluate(() => DW.radio().fixed && DW.nextSiege() < DW.world().elapsed + 240)); assert.match((await stay(...front, .1, { yaw: face })).ask, /Listen to the radio/); await shot('fixed');
  // 2. a horde walks through town: crouched you let it pass, seen it turns on you
  const herd = await p.evaluate(() => { Object.assign(DW.me, { x: 3, z: 30 }); DW.horde.clear(); const pack = DW.startPack('horde'); return { size: pack.size, there: DW.horde.list.filter((z) => z.pack === pack.id).length, far: Math.min(...DW.horde.list.filter((z) => z.pack).map((z) => Math.hypot(z.x - 3, z.z - 30))), x: pack.x, z: pack.z }; });
  assert.ok(herd.size >= 18 && herd.there >= 12 && herd.far > 24, JSON.stringify(herd)); const moved = await p.evaluate(() => { const at = () => { const list = DW.horde.list.filter((z) => z.pack && z.health > 0); return [list.reduce((n, z) => n + z.x, 0) / list.length, list.reduce((n, z) => n + z.z, 0) / list.length]; }, from = at(); let spread = 0; const t = performance.now(); for (let i = 0; i < 30 * 20; i++) { Object.assign(DW.me, { x: 160, z: 0, crouched: true, health: DW.me.most, vx: 0, vz: 0 }); DW.step(1 / 30); } const to = at(); return { went: Math.hypot(to[0] - from[0], to[1] - from[1]), ms: (performance.now() - t) / 600 }; });
  assert.ok(moved.went > 9, JSON.stringify(moved)); console.log('horde step', moved.ms.toFixed(1), 'ms');
  const livingPack = await p.evaluate(() => ({ id: DW.packs()[0].id, n: DW.horde.list.filter((z) => z.pack && z.health > 0).length }));
  await p.evaluate(() => { DW.input.pressed.add('pause'); DW.step(1 / 30); });
  await load('Community', 'Continue Save 1');
  assert.deepEqual(await p.evaluate(() => ({ id: DW.packs()[0]?.id, n: DW.horde.list.filter((z) => z.pack && z.health > 0).length })), livingPack);
  const seen = await p.evaluate(async () => {
    const { clear, push } = await import('./js/rules.js');
    const list = DW.horde.list.filter((z) => z.pack && z.health > 0);
    // The saved pack can be beside any building. Approach from a spot it can see.
    let approach = null, sightlines = 0;
    for (const zombie of list) for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const x = zombie.x + Math.cos(angle) * 4, z = zombie.z + Math.sin(angle) * 4;
      const point = push({ x, z }, .4, DW.solids);
      if (Math.hypot(point.x - x, point.z - z) > .05) continue;
      const visible = list.filter((one) => Math.hypot(one.x - x, one.z - z) < 22 &&
        clear(one.x, one.z, x, z, DW.solids, 0)).length;
      if (visible > sightlines) { approach = point; sightlines = visible; }
    }
    if (!approach) return { say: false, after: 0, sightlines };
    Object.assign(DW.me, approach, { crouched: false, vx: 0, vz: 0 });
    for (let i = 0; i < 45; i++) {
      Object.assign(DW.me, { health: DW.me.most, infectedUntil: null, vx: 0, vz: 0 });
      DW.step(1 / 30);
    }
    const closest = list.sort((a, b) => Math.hypot(a.x - DW.me.x, a.z - DW.me.z) - Math.hypot(b.x - DW.me.x, b.z - DW.me.z))[0];
    DW.cam.rotation.set(0, Math.atan2(DW.me.x - closest.x, DW.me.z - closest.z), 0);
    return { say: DW.packs()[0]?.told, after: list.filter((z) => z.heard || z.lastSeen).length, sightlines };
  }); assert.equal(seen.say, true, 'you are told'); assert.ok(seen.after >= 5, JSON.stringify(seen)); await shot('horde');
  // 3. a siege: warned over the radio while away, they come for the doors
  await p.evaluate(() => { DW.packs().length = 0; DW.horde.clear(); Object.assign(DW.me, { x: 3, z: 60, crouched: false }); DW.warnSiege(); }); at = await stay(3, 60, .5); assert.match(at.top, /Siege in \d:\d\d Get back to Crossroads Camp/); assert.match(at.goal, /Crossroads Camp/); assert.match(await p.locator('#radio-note').textContent(), /Radio.*Come back!/); await shot('warning');
  await p.evaluate(() => { DW.siege().until = 0; }); at = await stay(3, 60, 8); assert.match(at.top, /Siege.*of the dead · Door/); const crowd = await p.evaluate(() => ({ n: DW.horde.list.filter((z) => z.siege).length, size: DW.siege().size })); assert.ok(crowd.n >= 8 && crowd.size >= 10, JSON.stringify(crowd));
  await p.evaluate(() => { for (const z of DW.horde.list.filter((one) => one.siege)) Object.assign(z, { x: -12 + (Math.random() - .5) * 5, z: -4 + Math.random() * 3 }); }); at = await stay(3, 60, 10); const gate = await p.evaluate(() => DW.gates()[0]); assert.ok(gate < .95 && gate > .2, `door ${gate}`); assert.ok(await p.evaluate(() => DW.mates().every((mate) => mate.health === mate.most)), 'the door still holds');
  // and it is all still going on after a reload
  await load('Community', 'Continue Save 1'); assert.ok(await p.evaluate(() => DW.siege()?.phase === 'attack' && DW.gates()[0] < .95 && DW.horde.list.filter((z) => z.siege).length >= 8));
  // you are home: mend it from the inside, then put them down
  await p.evaluate(() => { Object.assign(DW.materials(), { wood: 6 }); DW.gates()[0] = .4; }); assert.match((await stay(-12, -9.2, .1, { yaw: Math.PI })).ask, /Repair the door 4\d%? ?· 2 wood|Repair the door \d+% · 2 wood/); await shot('siege'); await stay(-12, -9.2, .1, { yaw: Math.PI, key: 'use' }); assert.ok(await p.evaluate(() => DW.gates()[0] > .8 && DW.materials().wood === 4));
  await p.evaluate(() => { DW.siege().left.length = 0; for (const z of DW.horde.list) if (z.siege) z.health = 0; }); at = await stay(-12, -11, .2); assert.match(at.say, /Siege broken/); assert.ok(await p.evaluate(() => !DW.siege() && DW.nextSiege() > DW.world().elapsed + 200));
  // 4. nobody comes: the door gives way, and they wreck the place
  await p.evaluate(() => { DW.horde.clear(); DW.gates()[0] = .01; for (let i = 0; i < 20; i++) DW.locker().push({ id: 'wood', qty: 20 }); for (const mate of DW.mates()) Object.assign(mate, { x: 3, z: 61, order: 'follow' }); DW.warnSiege(1); }); await stay(3, 60, 6); await p.evaluate(() => { for (const z of DW.horde.list.filter((one) => one.siege)) Object.assign(z, { x: -12 + (Math.random() - .5) * 3, z: -5.8 + Math.random() }); });
  await stay(3, 60, 2); assert.equal(await p.evaluate(() => DW.gates()[0]), 0); at = await stay(3, 60, 45); assert.equal(await p.evaluate(() => DW.siege()), null); assert.ok(await p.evaluate(() => DW.locker().length) < 20, 'they wreck the locker'); assert.ok(await p.evaluate(() => DW.horde.list.some((z) => z.health > 0 && Math.abs(z.x + 12) < 5.5 && Math.abs(z.z + 15) < 7.5)), 'and are still inside');
  await p.evaluate(() => { DW.horde.clear(); Object.assign(DW.materials(), { wood: 8 }); }); assert.match((await stay(-12, -9.2, .1, { yaw: Math.PI })).ask, /Rebuild the door 0% · 2 wood/); await stay(-12, -9.2, .1, { yaw: Math.PI, key: 'use' }); await stay(-12, -9.2, .1, { yaw: Math.PI, key: 'use' }); assert.equal(await p.evaluate(() => DW.gates()[0]), 1);
  // 5. all of it comes by itself
  const natural = await p.evaluate(() => { DW.horde.clear(); let pack = 0, siege = 0; for (let i = 0; i < 400 && !(pack && siege); i++) { DW.advanceWorld(3); DW.horde.clear(); Object.assign(DW.me, { x: 3, z: 9, health: DW.me.most, infectedUntil: null, vx: 0, vz: 0 }); DW.step(1 / 30); pack ||= DW.packs().length; siege ||= +!!DW.siege(); } return { pack, siege }; }); assert.ok(natural.pack && natural.siege, JSON.stringify(natural));
  await p.setViewportSize({ width: 844, height: 390 }); await shot('small');
  assert.deepEqual(bad, []); console.log('Siege test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
