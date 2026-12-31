import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../scripts/serve.mjs';

const server = await serve(8029);
const browser = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const click = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
  const frame = (key) => page.evaluate((name) => { if (name) DW.input.pressed.add(name); DW.step(1 / 60); }, key);
  const open = async (slot) => {
    await page.goto('http://127.0.0.1:8029/');
    await page.waitForFunction(() => window.DW);
    await page.evaluate(() => DW.manual(true));
    await click('Community');
    await click(slot);
  };
  const shot = async (name) => {
    if (!process.env.DW_SHOTS) return;
    await page.evaluate(() => DW.draw());
    await page.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` });
  };
  const meet = () => page.evaluate(() => {
    const { x, z } = DW.tribute().demand;
    Object.assign(DW.me, { x, z: z + 1.4, yaw: 0, vx: 0, vz: 0 });
    DW.input.pressed.add('use'); DW.step(1 / 60);
  });
  await open('NPC Talk Test');
  await page.evaluate(() => {
    Object.assign(DW.me, { x: -12, z: -11, yaw: 0 });
    DW.wallet.add('supplies', 50);
    DW.groups().find(({ site }) => site.id === 'collectors').trust = -70;
  });
  await frame('use');
  assert.ok(await page.evaluate(() => !DW.startDemand()));
  await frame('community');
  await click('Camp');
  await click(/Upgrade to Infirmary/);
  assert.equal(await page.evaluate(() => DW.tribute().beds), 8);
  assert.ok(await page.evaluate(() => !DW.startDemand()));
  await click(/Upgrade to Watchtower/);
  assert.equal(await page.evaluate(() => DW.tribute().beds), 12);
  await page.locator('#resume').click();
  assert.ok(await page.evaluate(() => DW.startDemand()));
  await meet();
  assert.match(await page.locator('#say').textContent(), /They want your leader/);
  await page.evaluate(() => Object.assign(DW.me, { x: -12, z: -11, yaw: 0, vx: 0, vz: 0 }));
  await frame('community');
  await click('Camp');
  await click('Appoint active survivor');
  await click(/Upgrade to Compound/);
  assert.equal(await page.evaluate(() => DW.tribute().beds), 16);
  await click(/Upgrade to Citadel/);
  assert.equal(await page.evaluate(() => DW.tribute().beds), 20);
  await page.locator('#resume').click();

  await meet();
  assert.ok(await page.locator('#tribute-dialog').isVisible());
  await shot('leader');
  const before = await page.evaluate(() => [DW.wallet.count('supplies'), DW.tribute().demand.cost]);
  await click(/Pay \d+ supplies/);
  assert.equal(await page.evaluate(() => DW.wallet.count('supplies')), before[0] - before[1]);
  assert.equal(await page.evaluate(() => DW.tribute().prisoners.length), 0);

  await page.evaluate(() => {
    DW.groups().find(({ site }) => site.id === 'collectors').truceUntil = 0;
    DW.wallet.add('supplies', -DW.wallet.count('supplies'));
    DW.mates().forEach((member, index) => Object.assign(member, { x: -12 + index * 1.4, z: -11, order: 'base' }));
    DW.startDemand();
  });
  await open('Continue Talk Test');
  assert.ok(await page.evaluate(() => DW.tribute().demand));
  await meet();
  assert.ok(await page.locator('#tribute-pay').isDisabled());
  await page.setViewportSize({ width: 844, height: 390 });
  await shot('cannot-pay');
  await click('Cannot pay');
  assert.equal(await page.evaluate(() => DW.tribute().prisoners.length), 1);
  await open('Continue Talk Test');
  const captive = await page.evaluate(() => DW.tribute().prisoners[0]);
  assert.ok(captive?.name);
  await frame('community');
  await click('Camp');
  assert.match(await page.locator('#roster').textContent(), /Taken prisoner/);
  await click('Track prisoner');
  await page.locator('#resume').click();
  assert.equal(await page.evaluate(() => DW.tracked().id), captive.id);
  await page.evaluate(({ x, z }) => {
    DW.groups().find(({ site }) => site.id === 'collectors').people.forEach((guard) => { guard.health = 0; });
    Object.assign(DW.me, { x, z: z + 1.5, yaw: 0, vx: 0, vz: 0 });
  }, captive);
  await frame();
  assert.match(await page.locator('#ask').textContent(), /Free /);
  await shot('rescue');
  await frame('use');
  assert.equal(await page.evaluate(() => DW.tribute().prisoners.length), 0);
  assert.equal(await page.evaluate((name) => DW.mates().some((member) => member.name === name), captive.name), true);
  await page.evaluate(() => {
    const group = DW.groups().find(({ site }) => site.id === 'collectors');
    group.people[0].health = 90;
    for (const [index, member] of DW.mates().entries()) Object.assign(member, { x: -13 + index * 2, z: -11, order: 'base' });
    DW.startDemand();
    DW.tribute().demand.until = DW.world().elapsed;
  });
  await frame();
  assert.equal(await page.evaluate(() => DW.tribute().prisoners.length), 1, 'an unanswered demand can take a prisoner');
  await page.evaluate(() => {
    DW.stop();
    const key = 'lost-hope.campaigns.v1', saves = JSON.parse(localStorage.getItem(key));
    saves.slots[1] = { ...saves.test, nextTribute: 0, siege: null };
    localStorage.setItem(key, JSON.stringify(saves));
  });
  await open('Continue Save 2');
  await frame();
  assert.ok(await page.evaluate(() => DW.tribute().demand), 'Level 3 and above can trigger a timed hostile visit in Community Mode');
  assert.deepEqual(errors, []);
  console.log('Tribute test passed');
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
