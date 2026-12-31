import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const server = await serve(8030);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  const click = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 45000 });
  const start = async (slot) => {
    await page.goto('http://127.0.0.1:8030/');
    await page.waitForFunction(() => window.DW);
    await page.evaluate(() => DW.manual(true));
    await click('Community');
    await click(slot);
  };
  const frames = (key, count = 1) => page.evaluate(([key, count]) => {
    if (key) DW.input.pressed.add(key);
    for (let i = 0; i < count; i++) DW.step(1 / 60);
  }, [key, count]);
  const shot = async (name) => {
    if (!process.env.DW_SHOTS) return;
    await page.evaluate(() => { document.getElementById('say').style.visibility = 'hidden'; DW.draw(); });
    await page.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` });
  };
  await start('NPC Talk Test');
  const flight = await page.evaluate(async () => {
    const { BUILDINGS, doorways } = await import('./js/plan.js');
    const { upperStorey } = await import('./js/storeys.js');
    const site = BUILDINGS.find(({ id }) => id === 'old-home-0');
    const { x, z } = doorways(site).find(({ edge }) => edge === 1);
    Object.assign(DW.me, { x, z: z + 1.4, yaw: 0 });
    for (let i = 0; i < 3; i++) { DW.me.cool = 0; DW.input.pressed.add('melee'); DW.step(1 / 60); }
    const { lower, landing } = upperStorey(site);
    Object.assign(DW.me, lower, { yaw: 0, pitch: -.08, vx: 0, vz: 0 });
    return { lower, landing };
  });
  await frames(null);
  assert.match(await page.locator('#ask').textContent(), /Go upstairs/);
  assert.match(await page.locator('#room-status').textContent(), /Floor 1/);
  await shot('stairs');
  await frames('use', 65);
  assert.ok(await page.evaluate(() => DW.me.upper === 'old-home-0' && DW.cam.position.y > 4));
  assert.match(await page.locator('#building-status').textContent(), /Alder Cottage.*Floor 2/);
  await start('Continue Talk Test');
  await frames(null);
  assert.equal(await page.evaluate(() => DW.me.upper), 'old-home-0');

  const picked = await page.evaluate(async () => {
    const { UPPER_LOOT } = await import('./js/field-loot.js');
    const { BUILDINGS } = await import('./js/plan.js');
    const { upperStorey } = await import('./js/storeys.js');
    const { push, clear } = await import('./js/rules.js');
    const story = upperStorey(BUILDINGS.find(({ id }) => id === 'old-home-0'));
    for (const item of UPPER_LOOT.get('old-home-0')) for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10, x = item.reach.x + Math.cos(a) * .7, z = item.reach.z + Math.sin(a) * .7;
      const p = push({ x, z }, .38, story.solids);
      if (p.x !== x || p.z !== z || !clear(x, z, item.reach.x, item.reach.z, story.solids, 0)) continue;
      Object.assign(DW.me, { x, z, yaw: Math.atan2(x - item.x, z - item.z), pitch: -.22, vx: 0, vz: 0 });
      DW.step(1 / 60);
      if (document.getElementById('ask').textContent.includes(`Take ${item.name}`)) return item;
    }
    return null;
  });
  assert.ok(picked, 'the upper floor has reachable loose loot');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => document.getElementById('view').clientWidth === 844);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await frames(null);
  await shot('room');
  await frames('use');
  assert.ok(await page.evaluate((id) => DW.arsenal().found.includes(id), picked.id));
  await page.evaluate(({ landing }) => Object.assign(DW.me, landing, { yaw: Math.PI, vx: 0, vz: 0 }), flight);
  await frames(null);
  assert.match(await page.locator('#ask').textContent(), /Go downstairs/);
  await frames('use', 65);
  assert.equal(await page.evaluate(() => DW.me.upper), null);
  assert.deepEqual(errors, []);
  console.log('Storeys test passed');
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
