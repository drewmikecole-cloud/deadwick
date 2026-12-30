// One zombie, four kinds of companion: who fights, who hides, who needs you, and what happens to a child.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8018), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  await p.goto('http://127.0.0.1:8018/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true));
  await p.getByRole('button', { name: 'Community', exact: true }).click(); await p.getByRole('button', { name: 'New Save 1', exact: true }).click();
  const card = (i) => p.locator(`[data-founder="${i}"]`), choose = (i, label, value) => card(i).getByLabel(label, { exact: true }).selectOption(value);
  await choose(0, 'Age', '0'); await choose(1, 'Age', '0'); await choose(1, 'Courage', 'brave'); await choose(1, 'Personality', 'joker'); await choose(2, 'Age', '3'); await choose(2, 'Personality', 'curious');
  assert.match(await card(2).textContent(), /cannot be the one you play/); assert.equal(await card(2).getByLabel('Courage').count(), 0);
  await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click();
  const shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => { document.getElementById('say').style.display = 'none'; DW.draw(); }); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  const scene = (setup, frames) => p.evaluate(([how, count]) => { // you stand still and do nothing
    const [brave, child] = DW.mates(); DW.horde.clear(); Object.assign(DW.me, { x: 0, z: 22, yaw: 0, pitch: 0, health: DW.me.most, infectedUntil: null });
    Object.assign(brave, { x: 1.6, z: 22, courage: how.courage ?? 'brave', health: 100 }); Object.assign(child, { x: -1, z: 20.5, health: 100 });
    const z = DW.spawnAt('walker', how.x ?? -1, how.z ?? 13, how.health ?? 65), seen = new Set(), kid = new Set();
    for (let i = 0; i < count && z.health > 0; i++) { Object.assign(DW.me, { x: 0, z: 22, vx: 0, vz: 0 }); DW.step(1 / 60); seen.add(brave.act); kid.add(child.act); }
    return { dead: z.health <= 0, kills: brave.record.kills, seen: [...seen], kid: [...kid], childFar: Math.hypot(child.x, child.z - 22), hurt: DW.me.infectedUntil !== null, away: child.awayUntil ?? 0, childHealth: child.health, mates: DW.mates().length };
  }, [setup, frames]);
  await scene({ health: 9999 }, 200); await shot('fight');
  const fight = await scene({}, 900); assert.ok(fight.dead && fight.kills === 1 && fight.seen.includes('fight') && !fight.hurt, JSON.stringify(fight)); assert.ok(!fight.kid.includes('fight') && fight.childFar < 5, JSON.stringify(fight));
  const hide = await scene({ courage: 'scared', health: 9999, z: 15 }, 170); assert.ok(hide.seen.some((act) => ['hide', 'shelter', 'cower'].includes(act)) && !hide.dead, JSON.stringify(hide)); await shot('hide');
  // a child that nobody protects gets hurt and is gone for a day, but never dies
  const caught = await p.evaluate(() => { const child = DW.mates()[1]; let i = 0; for (; i < 6000 && !(child.awayUntil > DW.world().elapsed); i++) { Object.assign(DW.me, { x: 0, z: 22, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); if (!DW.horde.alive) DW.spawnAt('runner', child.x + 1, child.z, 9999); for (const z of DW.horde.list) Object.assign(z, { x: child.x + .9, z: child.z, prey: child, mull: 1e9 }); DW.step(1 / 60); } DW.horde.clear(); return { i, left: DW.mates().length, health: child.health, graves: DW.obituaries().length }; });
  assert.deepEqual([caught.left, caught.graves], [1, 0], JSON.stringify(caught)); assert.ok(caught.health > 0);
  await p.keyboard.press('c'); await p.evaluate(() => { DW.step(1 / 60); DW.draw(); });
  assert.equal(await p.evaluate(() => DW.state()), 'squad'); assert.match(await p.locator('#squad-list').textContent(), /Child/);
  await p.locator('.pick').nth(2).click(); assert.match(await p.locator('#squad-card').textContent(), /Hurt and hiding.*Defenseless.*Curious.*They are a child/s); assert.ok(await p.locator('#squad-control').isHidden()); await shot('menu');
  await p.keyboard.press('2'); await p.evaluate(() => DW.step(1 / 60)); assert.match(await p.locator('#squad-status').textContent(), /is a child/);
  await p.keyboard.press('c'); await p.evaluate(() => { DW.step(1 / 60); DW.advanceWorld(90); DW.horde.clear(); DW.step(1 / 60); }); assert.equal(await p.evaluate(() => DW.mates().length), 2, 'back the next day');
  await p.reload(); await p.waitForFunction(() => window.DW); await p.evaluate(() => DW.manual(true)); await p.getByRole('button', { name: 'Community', exact: true }).click(); await p.getByRole('button', { name: 'Continue Save 1', exact: true }).click();
  assert.deepEqual(await p.evaluate(() => DW.mates().map(({ courage, persona, gun }) => [courage, persona, gun === null])), [['scared', 'joker', false], ['helpless', 'curious', true]]);
  assert.deepEqual(bad, []); console.log('Nature test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
