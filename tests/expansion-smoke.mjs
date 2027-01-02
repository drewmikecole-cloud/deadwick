import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const server = await serve(8027);
const browser = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  const open = async () => {
    await page.goto('http://127.0.0.1:8027/');
    await page.waitForFunction(() => window.DW);
    await page.evaluate(() => DW.manual(true));
    await click('Community');
  };
  const shot = async (name) => {
    if (!process.env.DW_SHOTS) return;
    await page.evaluate(() => { document.getElementById('say').style.display = 'none'; DW.draw(); });
    await page.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` });
  };
  const step = (key) => page.evaluate((name) => {
    if (name) DW.input.pressed.add(name);
    DW.step(1 / 60);
    return document.getElementById('ask').textContent;
  }, key);
  await open();
  await click('New Save 1');
  await click('Start Campaign');
  await click('Skip Cutscene');
  await step();
  assert.match(await page.locator('#distance').textContent(), /0\/6 rooms cleared/);
  const ambush = await page.evaluate(async () => {
    const { BUILDINGS, SAFEHOUSES, TRADER_POSTS, insideBuilding } = await import('./js/plan.js');
    const camp = SAFEHOUSES[0];
    Object.assign(DW.me, { x: -12, z: -3, vx: 0, vz: 0 });
    DW.step(1 / 60);
    const guards = DW.horde.list.filter(({ siteId }) => siteId === camp.id);
    const before = guards.map(({ x, z }) => ({ x, z }));
    DW.input.fire = true;
    for (let i = 0; i < 90; i++) DW.step(1 / 60);
    DW.input.fire = false;
    const still = guards.every((z, i) => !z.roomAwake && Math.hypot(z.x - before[i].x, z.z - before[i].z) < .1);
    const traders = DW.bodies().filter(({ id }) => id in TRADER_POSTS);
    const indoors = traders.length === 3 && traders.every((one) => insideBuilding(BUILDINGS.find(({ id }) => id === TRADER_POSTS[one.id]), one));
    const guard = guards.find((one) => one.roomId.includes('l'));
    Object.assign(DW.me, { x: guard.x, z: guard.z, vx: 0, vz: 0 });
    DW.step(1 / 60);
    return { count: guards.length, still, indoors, awake: guard.roomAwake };
  });
  assert.deepEqual(ambush, { count: 6, still: true, indoors: true, awake: true });
  await page.evaluate(() => Object.assign(DW.me, { x: -12, z: -11, vx: 0, vz: 0 }));
  await step();
  assert.match(await step('use'), /0\/6 rooms cleared.*Community Table/);
  assert.equal(await page.evaluate(() => {
    const guard = DW.horde.list.find(({ siteId }) => siteId === 'camp');
    guard.health = 0;
    DW.step(1 / 60);
    return DW.horde.list.filter(({ siteId, health }) => siteId === 'camp' && health > 0).length;
  }), 5);
  await shot('clearance');
  await page.evaluate(() => Object.assign(DW.me, { x: 3, z: 65 }));
  await step();
  assert.equal(await page.evaluate(() => DW.horde.list.some(({ siteId }) => siteId === 'camp')), false);
  await page.evaluate(() => Object.assign(DW.me, { x: -12, z: -11 }));
  assert.match(await step(), /1\/6 rooms cleared/);
  await step('pause');
  await open();
  await click('Continue Save 1');
  assert.match(await step('use'), /1\/6 rooms cleared/);
  await page.evaluate(() => {
    for (const zombie of DW.horde.list) if (zombie.siteId === 'camp') zombie.health = 0;
  });
  await step();
  assert.match(await step(), /Claim Crossroads Camp as base/);
  await step('use');
  assert.equal(await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('lost-hope.campaigns.v1')).slots[0].base;
  }), 'camp');
  assert.doesNotMatch(await step(), /Manage Community/);
  await page.evaluate(() => Object.assign(DW.me, { x: -12, z: -8.55, yaw: Math.PI, vx: 0, vz: 0 }));
  assert.match(await step(), /Open door/);
  await step('use');
  assert.match(await step(), /Close door/);
  await step('use');
  assert.match(await step(), /Open door/);
  await page.evaluate(() => Object.assign(DW.me, { x: -12.4, z: -9.6, yaw: .88, pitch: -.35 }));
  await step();
  await shot('community-table');
  await step('use');
  assert.ok(await page.locator('#community-panel').isVisible());
  await click('Resume');
  assert.ok(await page.evaluate(() => {
    DW.horde.clear();
    const crew = DW.mates();
    crew.forEach((member, i) => Object.assign(member, { x: -12.5 + i, z: -15.5 }));
    const start = crew.map(({ x, z }) => ({ x, z }));
    return Array.from({ length: 300 }, () => {
      DW.step(1 / 60);
      return crew.some((member, i) => Math.hypot(member.x - start[i].x, member.z - start[i].z) > 1.4 && member.moving);
    }).some(Boolean);
  }), 'survivors walk between spots inside the claimed base');

  const item = await page.evaluate(async () => {
    const { SITE_LOOT } = await import('./js/field-loot.js');
    const { clear, push } = await import('./js/rules.js');
    for (const spot of SITE_LOOT.get('reed-office')) for (let n = 0; n < 16; n++) {
      const a = n / 16 * Math.PI * 2, x = spot.reach.x + Math.cos(a) * .75, z = spot.reach.z + Math.sin(a) * .75;
      if (Math.hypot(x - spot.x, z - spot.z) > 1.5 || !clear(x, z, spot.reach.x, spot.reach.z, DW.solids, 0)) continue;
      const position = push({ x, z }, .38, DW.solids);
      if (position.x !== x || position.z !== z) continue;
      Object.assign(DW.me, { x, z, yaw: Math.atan2(x - spot.x, z - spot.z), pitch: -.48, vx: 0, vz: 0 });
      DW.step(1 / 60);
      if (document.getElementById('ask').textContent.includes(`Take ${spot.name}`)) return spot;
    }
    return null;
  });
  assert.ok(item, 'A furnished room in the new district has a reachable loose item');
  await shot('loose-item');
  await step('use');
  assert.ok(await page.evaluate((id) => DW.arsenal().found.includes(id), item.id));
  await open();
  await click('Continue Save 1');
  assert.ok(await page.evaluate((id) => DW.arsenal().found.includes(id), item.id));

  await page.evaluate(() => {
    DW.materials().map = true;
    DW.input.pressed.add('community');
    DW.step(1 / 60);
  });
  await click('Camp');
  const locations = await page.locator('#locations').textContent();
  for (const name of ['Mill Creek County Jail', 'Cedar Athletic Club', 'Reedwater Galleria', 'Founders Memorial Stadium']) assert.ok(locations.includes(name));
  await click('Map');
  if (process.env.DW_SHOTS) await page.locator('#town-map').screenshot({ path: `${process.env.DW_SHOTS}-full-map.tmp.png` });
  await page.setViewportSize({ width: 844, height: 390 });
  await shot('valley-map');
  await page.locator('#resume').click();
  await page.evaluate(() => Object.assign(DW.me, { x: 220, z: 103, yaw: .2, pitch: -.08, vx: 0, vz: 0 }));
  await step();
  await shot('reedwater-pond');
  assert.deepEqual(errors, []);
  console.log('Expansion test passed');
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
