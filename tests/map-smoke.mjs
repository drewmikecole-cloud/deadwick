// The city map: locked until found, then who holds what; factions are unidentified until you meet them.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8023), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(30000); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  const load = async (...names) => { await p.goto('http://127.0.0.1:8023/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  const shot = async (name) => { if (process.env.DW_SHOTS) await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); };
  const key = async () => { await p.keyboard.press('m'); await p.evaluate(() => DW.step(1 / 60)); }, holders = () => p.locator('#map-factions').innerText();
  // stands in front of one of a faction's people, out in the open or in the hall of the place they hold
  const visit = (i) => p.evaluate((n) => { const group = DW.groups()[n], [person] = group.people; DW.horde.clear(); for (let k = 0; k < 30; k++) { Object.assign(DW.me, { x: person.x, z: person.z + 2.5, yaw: 0, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); DW.step(1 / 60); } return { met: group.met, note: document.getElementById('radio-note').textContent }; }, i);
  await load('Community', 'New Save 1'); await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click();
  // 1. locked
  await key(); assert.equal(await p.evaluate(() => DW.state()), 'manage'); assert.match(await p.locator('#map-view').innerText(), /Map locked/); assert.ok(await p.locator('#town-map').isHidden()); assert.ok(await p.locator('#map-factions').isHidden()); await shot('locked');
  await p.getByRole('button', { name: 'Factions', exact: true }).click(); assert.doesNotMatch(await p.locator('#factions').innerText(), /Lanterns|Milepost|Collectors|Occupies/); await p.locator('#resume').click();
  // 2. found by searching, for real
  const found = await p.evaluate(async () => {
    const { CONTAINERS, BUILDINGS } = await import('./js/plan.js'), { contents } = await import('./js/interiors.js'), seed = DW.arsenal().seed, held = DW.groups().map(({ post }) => post.id);
    for (const box of CONTAINERS.filter((one) => !held.includes(one.site) && contents(one, seed).some(({ item }) => item === 'map'))) for (let a = 0; a < 6.28; a += .3) {
      const x = box.x + Math.cos(a) * .8, z = box.z + Math.sin(a) * .8; DW.horde.clear(); Object.assign(DW.me, { x, z, vx: 0, vz: 0, yaw: Math.atan2(x - box.x, z - box.z), health: DW.me.most, infectedUntil: null }); DW.input.pressed.add('use'); DW.step(1 / 60);
      if (DW.materials().map) return document.getElementById('say').innerText;
      if (DW.state() !== 'play') document.getElementById('resume').click();
    }
  });
  assert.match(found ?? '', /City map unlocked/i);
  // 3. three patches of ground, nobody known
  await p.evaluate(() => { DW.groups().forEach((group, i) => { group.met = false; group.trust = [55, 0, -50][i]; }); Object.assign(DW.me, { x: 3, z: 9 }); }); await key(); assert.ok(await p.locator('#town-map').isVisible());
  assert.equal((await holders()).match(/Unidentified faction/g).length, 3); assert.match(await holders(), /Our Lady of the Pines[^]*Eastline Dispatch[^]*Westbank Freight Warehouse/); assert.doesNotMatch(await holders(), /Lanterns|Milepost|Collectors/);
  const before = await p.evaluate(() => document.getElementById('town-map').toDataURL().length); await shot('unknown'); await key(); assert.equal(await p.evaluate(() => DW.state()), 'play', 'M closes it again');
  // 4. meeting them
  const met = [await visit(0), await visit(1), await visit(2)]; assert.ok(met.every((one) => one.met), JSON.stringify(met)); assert.match(met[0].note, /Lanterns.*allies/); assert.match(met[1].note, /Milepost.*neutral/); assert.match(met[2].note, /Collectors.*enemies/);
  await p.evaluate(() => { DW.horde.clear(); Object.assign(DW.me, { x: 3, z: 9, health: DW.me.most }); DW.step(1 / 60); }); await key(); assert.match(await holders(), /Lanterns · Allied[^]*Exchange · Neutral[^]*Collectors · Enemies/); assert.notEqual(await p.evaluate(() => document.getElementById('town-map').toDataURL().length), before); await shot('known');
  await p.getByRole('button', { name: 'Look closer' }).click(); await shot('close'); await p.getByRole('button', { name: 'Show the whole valley' }).click();
  await p.getByRole('button', { name: 'Factions', exact: true }).click(); assert.match(await p.locator('#factions').innerText(), /Allied · Trust 55[^]*Enemies · Trust/); await shot('factions'); await p.locator('#resume').click();
  // 5. kept, and what you do changes it
  await load('Community', 'Continue Save 1'); await p.evaluate(() => { DW.groups()[1].trust = -60; }); await key(); assert.match(await holders(), /Lanterns · Allied[^]*Exchange · Enemies/);
  await p.setViewportSize({ width: 844, height: 390 }); await p.locator('#town-map').scrollIntoViewIfNeeded(); await shot('small');
  // hearing nothing from afar: a new campaign knows nobody
  await load('Community', 'New Save 2'); await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click(); assert.deepEqual(await p.evaluate(() => { for (let i = 0; i < 60; i++) { DW.horde.clear(); DW.step(1 / 60); } return DW.groups().map(({ met: known }) => known); }), [false, false, false]);
  assert.deepEqual(bad, []); console.log('Map test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
