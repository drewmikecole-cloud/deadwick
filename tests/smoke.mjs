// Plays the real game in a browser, from a subfolder as on GitHub Pages. No request may leave the site.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8012, '/deadwick/'), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
const open = async (o) => { const p = await b.newPage(o); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text())); p.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1:8012\/deadwick\/|data:|blob:)/.test(r.url())) bad.push('Outside request: ' + r.url()); }); await p.goto('http://127.0.0.1:8012/deadwick/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); return p; };
try {
  const community = await open({ viewport: { width: 1024, height: 576 } });
  assert.equal(await community.title(), 'Lost Hope');
  const step = (frames = 1) => community.evaluate((count) => {
    for (let i = 0; i < count; i++) DW.step(1 / 60);
  }, frames);
  const press = async (key) => { await community.keyboard.press(key); await step(); };
  const walk = async (frames) => {
    await community.keyboard.down('w'); await step(frames);
    await community.keyboard.up('w'); await step(10);
  };
  await community.getByRole('button', { name: 'Play', exact: true }).click();
  await press('c');
  assert.equal(await community.locator('.survivor').count(), 3);
  assert.equal(await community.locator('#community-summary').textContent(), '3 survivors · 2 supplies');
  await community.evaluate(() => { DW.me.health -= 20; DW.me.own.pistol.clip = 7; });
  await community.locator('[data-survivor="1"]').click();
  assert.equal(await community.evaluate(() => DW.me.own.pistol.clip), 12);
  await community.locator('[data-survivor="0"]').click();
  assert.deepEqual(await community.evaluate(() => [DW.me.most - DW.me.health, DW.me.own.pistol.clip]), [20, 7]);
  await community.locator('#resume').click();
  await walk(85);
  assert.match(await community.locator('#ask').textContent(), /Scavenge Crossroads Cache/);
  await press('e');
  const supplies = await community.evaluate(() => DW.me.trait.scavenging ? 8 : 7);
  assert.match(await community.locator('#community').textContent(), new RegExp(`${supplies} supplies`));
  await press('e');
  assert.match(await community.locator('#community').textContent(), new RegExp(`${supplies} supplies`));
  await walk(90);
  assert.match(await community.locator('#ask').textContent(), /Claim Crossroads Camp/);
  await press('e');
  await press('c');
  assert.match(await community.locator('#base').textContent(), /Crossroads Camp Level 1/);
  assert.ok(await community.locator('[data-manage="recruit"]').isDisabled());
  await community.locator('[data-manage="upgrade"]').click();
  await community.locator('[data-manage="recruit"]').click();
  assert.equal(await community.locator('.survivor').count(), 4);
  assert.match(await community.locator('#community-summary').textContent(), new RegExp(`4 survivors · ${supplies - 7} suppl(?:y|ies) · 4/4 beds filled`));
  await community.locator('[data-survivor="3"]').click();
  assert.equal(await community.locator('.survivor.active button').getAttribute('data-survivor'), '3');
  await community.close();

  const world = await open({ viewport: { width: 1024, height: 576 } });
  await world.getByRole('button', { name: 'Play', exact: true }).click();
  await world.evaluate(() => { DW.hold(); DW.input.pressed.add('community'); DW.step(1 / 60); });
  await world.getByRole('button', { name: 'Appoint active survivor' }).click();
  assert.equal(await world.evaluate(() => DW.world().leader), 0);
  await world.getByRole('button', { name: 'Factions', exact: true }).click();
  assert.match(await world.locator('#factions').textContent(), /Friendly.*Neutral.*Hostile/s);
  await world.getByRole('button', { name: 'Send aid to The Lanterns' }).click();
  assert.match(await world.locator('#community-status').textContent(), /Allied/);
  await world.getByRole('button', { name: 'Track The Lanterns' }).click();
  await world.locator('#resume').click();
  const incident = await world.evaluate(() => {
    const run = (frames) => { for (let i = 0; i < frames; i++) DW.step(1 / 60); };
    Object.assign(DW.me, { x: 24, z: -3.8, vx: 0, vz: 0 });
    run(100);
    const shot = DW.me.health < DW.me.most && DW.me.infectedUntil === null;
    Object.assign(DW.me, { x: 3, z: 9, vx: 0, vz: 0 });
    DW.spawnAt('walker', 3, 7.3, 100);
    run(95);
    return { shot, remaining: DW.me.infectedUntil - DW.world().elapsed };
  });
  assert.ok(incident.shot, 'hostile humans shoot without infecting the player');
  assert.ok(incident.remaining > 178 && incident.remaining <= 180, JSON.stringify(incident));
  await world.evaluate(() => { DW.horde.clear(); DW.input.pressed.add('community'); DW.step(1 / 60); });
  await world.getByRole('button', { name: 'Camp', exact: true }).click();
  assert.match(await world.locator('.survivor.active').textContent(), /Infected/);
  await world.locator('[data-survivor="1"]').click();
  await world.locator('#resume').click();
  await world.evaluate(() => { DW.advanceWorld(180); DW.step(1 / 60); });
  assert.equal(await world.evaluate(() => DW.world().leader), null);
  assert.equal(await world.evaluate(() => DW.me.infectedUntil), null);
  assert.match(await world.locator('#community').textContent(), /2 alive · 4 supplies/);
  await world.close();

  const p = await open({ viewport: { width: 800, height: 450 } });
  const r = await p.evaluate(() => {
    const out = {}, run = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); DW.step(1 / 60); } }, me = DW.me, put = (x, z, yaw) => Object.assign(me, { x, z, yaw, pitch: 0, vx: 0, vz: 0 }); DW.go(); out.started = DW.state(); DW.draw();
    run(200); out.wave = DW.wave(); DW.hold(); DW.horde.clear(); put(3, 12, 0); const z = DW.spawnAt('walker', 3, 6, 100); run(2); const h = z.head; me.yaw = Math.atan2(-(h.x - me.x), -(h.z - me.z)); me.pitch = Math.atan2(h.y - 1.66, Math.hypot(h.x - me.x, h.z - me.z)); DW.input.aim = true; for (let k = 0; k < 6 && z.health > 0; k++) { me.yaw = Math.atan2(-(h.x - me.x), -(h.z - me.z)); me.pitch = Math.atan2(h.y - DW.cam.position.y, Math.hypot(h.x - me.x, h.z - me.z)); DW.input.fire = true; run(1); DW.input.fire = false; run(16); } DW.input.aim = false; out.killed = z.health <= 0; out.kills = me.kills; out.points = me.points;
    me.points = 5000; for (const k of ['shotgun', 'rifle', 'ammo', 'health']) DW.buy(k); out.own = Object.keys(me.own); out.most = me.most; out.left = me.points; run(30);
    put(3, 12, 0); DW.input.keys.add('KeyW'); run(60); DW.input.keys.clear(); out.walked = 12 - me.z; me.own.rifle.clip = 3; DW.input.pressed.add('reload'); run(130); out.clip = me.own.rifle.clip;
    DW.horde.clear(); me.health = me.most; put(3, 12, 0); DW.spawnAt('walker', 3, 5, 9999); let t = 0; while (me.health === me.most && t++ < 1500) DW.step(1 / 60); out.bitten = t; for (let i = 0; i < 6; i++) DW.spawnAt('brute', i, 9, 9999); t = 0; while (DW.state() === 'play' && t++ < 3000) DW.step(1 / 60); out.over = DW.state(); DW.draw(); out.best = JSON.parse(localStorage.getItem('deadwick.best')); run(30); DW.go(); out.again = [DW.state(), me.health, me.points, me.gun]; return out;
  });
  assert.equal(r.started, 'play'); assert.equal(r.wave, 1); assert.ok(r.killed && r.kills === 1 && r.points > 0, JSON.stringify(r)); assert.deepEqual(r.own, ['pistol', 'shotgun', 'rifle']); assert.ok([125, 150].includes(r.most)); assert.equal(r.left, 5000 - 750 - 1500 - 400 - 1000); assert.ok(r.walked > 2.5, 'walks'); assert.equal(r.clip, 30); assert.ok(r.bitten < 1500, 'a zombie reaches you'); assert.equal(r.over, 'over'); assert.ok(r.best.wave >= 1); assert.deepEqual(r.again, ['play', r.again[1] === 125 ? 125 : 100, 0, 'pistol']);
  await p.close(); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), q = await c.newPage(); q.on('pageerror', (e) => bad.push(e.stack)); await q.goto('http://127.0.0.1:8012/deadwick/'); await q.waitForFunction(() => window.DW); await q.tap('#play'); assert.equal(await q.evaluate(() => DW.state()), 'play'); assert.ok(await q.isVisible('[data-do=fire]')); await q.tap('[data-do=pause]'); await q.waitForFunction(() => DW.state() === 'paused', null, { timeout: 20000 }); await q.tap('#play'); assert.equal(await q.evaluate(() => DW.state()), 'play');
  assert.deepEqual(bad, []); console.log('Smoke test passed', JSON.stringify(r));
} finally { await b.close(); s.close(); }
