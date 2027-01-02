import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const server = await serve(8028);
const browser = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const click = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 45000 });
  const frame = (key) => page.evaluate((name) => {
    if (name) DW.input.pressed.add(name);
    DW.step(1 / 60);
  }, key);
  const shot = async (name) => {
    if (!process.env.DW_SHOTS) return;
    await page.evaluate(() => { document.getElementById('say').style.visibility = 'hidden'; DW.draw(); });
    await page.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` });
  };
  await page.goto('http://127.0.0.1:8028/');
  await page.waitForFunction(() => window.DW);
  await page.evaluate(() => DW.manual(true));
  await click('Community');
  await click('NPC Talk Test');
  await page.evaluate(() => {
    DW.mates().forEach((mate) => { mate.x = -17; mate.z = 19; mate.courage = 'helpless'; });
    // Keep the route to the listener clear of the fountain and parked car.
    Object.assign(DW.me, { x: -4, z: 8, yaw: 0, pitch: 0 });
    DW.me.own.pistol = { clip: 12, spare: 12 };
  });
  await frame('gun1');
  await frame('crouch');
  const drawn = await page.evaluate(() => {
    for (let i = 0; i < 40; i++) DW.step(1 / 60);
    window.listener = DW.spawnAt('walker', -4, -6);
    window.listener.yaw = Math.PI;
    const start = DW.cam.position.y;
    for (let i = 0; i < 45; i++) DW.step(1 / 60);
    return { eye: start, z: window.listener.z, heard: window.listener.heard };
  });
  assert.ok(drawn.eye < 1.25 && drawn.z === -6 && !drawn.heard);
  assert.match(await page.locator('#stealth-status').textContent(), /Crouched · Quiet/);
  await shot('fog');
  const reaction = await page.evaluate(() => {
    DW.input.fire = true; DW.step(1 / 60); DW.input.fire = false;
    for (let i = 0; i < 150; i++) DW.step(1 / 60); // walkers differ in speed
    return { z: window.listener.z, heard: window.listener.heard?.kind, ammo: DW.me.own.pistol.clip };
  });
  assert.equal(reaction.heard, 'gunshot');
  assert.ok(reaction.z > -5 && reaction.ammo === 11, JSON.stringify(reaction));
  await page.evaluate(() => {
    DW.horde.clear();
    DW.me.cool = 0;
    window.near = DW.spawnAt('walker', DW.me.x, DW.me.z - 1.65, 95);
    window.near.yaw = Math.PI;
  });
  await frame();
  assert.match(await page.locator('#stealth-status').textContent(), /Stealth takedown/);
  await shot('takedown');
  await frame('melee');
  assert.ok(await page.evaluate(() => window.near.health <= 0 && DW.me.gun === 'pistol' && DW.me.own.pistol.clip === 11));
  assert.match(await page.locator('#say').textContent(), /Stealth takedown/);
  await page.setViewportSize({ width: 844, height: 390 });
  await shot('small');
  await frame('crouch');
  const runner = await page.evaluate(() => {
    DW.horde.clear();
    Object.assign(DW.me, { x: 3.4, z: 20, yaw: 0, vx: 0, vz: 0 });
    const zombie = DW.spawnAt('walker', 3.4, 9);
    DW.input.keys.add('KeyW'); DW.input.keys.add('ShiftLeft');
    for (let i = 0; i < 60; i++) DW.step(1 / 60);
    DW.input.keys.clear();
    return zombie.heard?.kind;
  });
  assert.equal(runner, 'run');
  const doorNoise = await page.evaluate(async () => {
    const { BUILDINGS, doorways } = await import('./js/plan.js');
    const { accessId } = await import('./js/access.js');
    const house = BUILDINGS.find(({ id }) => id === 'old-home-0');
    const door = doorways(house).find(({ edge }) => edge === house.door);
    const { x, z, edge } = door;
    Object.assign(DW.me, { x, z: z + edge * 1.35, yaw: edge > 0 ? 0 : Math.PI, vx: 0, vz: 0, cool: 0 });
    DW.horde.clear();
    const witness = DW.spawnAt('walker', x + 6, z + edge * 4);
    for (let hit = 0; hit < 3; hit++) { DW.me.cool = 0; DW.input.pressed.add('melee'); DW.step(1 / 60); }
    return { heard: witness.heard?.kind, open: DW.arsenal().found.includes('unlocked:' + accessId('house', house.id)) };
  });
  assert.deepEqual(doorNoise, { heard: 'door', open: true });
  assert.deepEqual(errors, []);
  console.log('Stealth test passed');
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
