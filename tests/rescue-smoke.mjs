// People in trouble: met in the street, heard over a radio, with and without a map, recruited or sent on their way.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { serve } from '../scripts/serve.mjs';
const s = await serve(8020), b = await chromium.launch({ channel: process.env.DW_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), bad = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  const load = async (...names) => { await p.goto('http://127.0.0.1:8020/'); await p.waitForFunction(() => window.DW); await p.evaluate(() => { const meet = DW.encounter; DW.encounter = (how) => { for (let i = 0; i < 30; i++) { const npc = meet(how); if (npc) return npc; } return null; }; }); /* now and then it finds no free spot */ await p.evaluate(() => DW.manual(true)); for (const name of names) await p.getByRole('button', { name, exact: true }).click(); };
  const shot = async (name) => { if (process.env.DW_SHOTS) { await p.evaluate(() => { document.getElementById('say').style.display = 'none'; DW.draw(); }); await p.screenshot({ path: `${process.env.DW_SHOTS}-${name}.tmp.png` }); } };
  const near = (id, d = 1.5) => p.evaluate(([who, far]) => { const { x, z } = DW.inTrouble().find((npc) => npc.id === who); Object.assign(DW.me, { x, z: z + far, yaw: 0, pitch: 0, vx: 0, vz: 0, health: DW.me.most, infectedUntil: null }); DW.step(1 / 60); return document.getElementById('ask').textContent; }, [id, d]);
  const use = () => p.evaluate(() => { DW.input.pressed.add('use'); DW.step(1 / 60); }), idle = () => p.waitForFunction(() => !DW.talk.busy);
  await load('Community', 'NPC Talk Test');
  // 1. somebody hungry in the street: heard, fed, and they join
  const hungry = await p.evaluate(() => { Object.assign(DW.me, { x: 3, z: 9 }); const npc = DW.encounter({ kind: 'hungry' }); DW.step(1 / 60); return npc.id; });
  await p.evaluate((id) => { const { x, z } = DW.inTrouble().find((npc) => npc.id === id); Object.assign(DW.me, { x: x + 1, z: z + 8, yaw: .1 }); for (let i = 0; i < 5; i++) DW.step(1 / 60); }, hungry); assert.ok(await p.evaluate((id) => DW.inTrouble().find((npc) => npc.id === id).call.heard, hungry)); await shot('street');
  assert.equal(await p.evaluate(() => DW.tracked()?.id?.startsWith('call-') ?? false), false, 'no map, no marker');
  assert.match(await near(hungry), /Help .*Take care of them/); const food = await p.evaluate(() => DW.materials().goods.food); await use(); assert.equal(await p.evaluate(() => DW.materials().goods.food), food, 'it costs nothing');
  const squad = await p.evaluate(() => DW.squad().length); assert.match(await near(hungry), new RegExp(`Recruit .*${squad + 1}/5 members.*X Talk`)); await p.evaluate(() => { DW.input.pressed.add('retire'); DW.step(1 / 60); }); await idle(); assert.match(await p.locator('#talk-log').textContent(), /You came|I owe you/); await shot('talk'); await p.keyboard.press('Escape'); await p.evaluate(() => DW.step(1 / 60));
  await near(hungry); await use(); assert.equal(await p.evaluate(() => DW.squad().length), squad + 1); assert.match(await p.locator('#say').innerText(), /joined you/i);
  // a full group takes nobody in until the base is better
  const full = await p.evaluate(() => { const one = DW.encounter({ kind: 'wounded' }), two = DW.encounter({ kind: 'wounded' }); return [one.id, two.id]; }); for (const id of full) { await near(id); await use(); await near(id); await use(); } assert.equal(await p.evaluate(() => DW.squad().length), 4); assert.match(await near(full[1]), /No room for .*5\/5 members/); assert.match(await p.locator('#say').innerText(), /group is full/i); await p.evaluate((id) => { DW.inTrouble().find((npc) => npc.id === id).call.until = 0; Object.assign(DW.me, { x: 90, z: -98 }); DW.step(1 / 60); }, full[1]);
  // 2. surrounded: the dead go for them until you step in; thanked and sent off
  const caught = await p.evaluate(() => { Object.assign(DW.me, { x: 3, z: 9 }); DW.horde.clear(); const npc = DW.encounter({ kind: 'siege' }); Object.assign(DW.me, { x: npc.x + 12, z: npc.z }); for (let i = 0; i < 240; i++) { Object.assign(DW.me, { x: npc.x + 12, z: npc.z, vx: 0, vz: 0 }); for (const m of DW.mates()) Object.assign(m, { x: npc.x + 40, z: npc.z }); DW.step(1 / 60); } return { id: npc.id, dead: DW.horde.list.length, health: npc.health, helped: npc.call.helped }; });
  assert.ok(caught.dead >= 3 && caught.health < 90 && !caught.helped, JSON.stringify(caught)); assert.match(await near(caught.id), /Kill the dead around them/); await shot('siege');
  await p.evaluate(() => { for (const z of DW.horde.list) z.health = 0; for (let i = 0; i < 3; i++) DW.step(1 / 60); }); assert.ok(await p.evaluate((id) => DW.inTrouble().find((npc) => npc.id === id).call.helped, caught.id));
  await near(caught.id); await p.evaluate(() => { DW.input.pressed.add('retire'); DW.step(1 / 60); }); await idle(); await p.getByRole('button', { name: 'Send them on their way' }).click(); assert.match(await p.locator('#talk-log').textContent(), /thanked you with .* and left/); await p.locator('#talk-leave').click(); assert.equal(await p.evaluate((id) => DW.inTrouble().some((npc) => npc.id === id), caught.id), false);
  // 3. a radio at base: heard with nothing but directions, then marked once there is a map
  const radio = await p.evaluate(() => {
    DW.horde.clear();
    Object.assign(DW.me, { x: -12, z: -11, yaw: 0 });
    DW.input.pressed.add('use'); DW.step(1 / 60);
    Object.assign(DW.materials(), { parts: 4, metal: 2, map: false });
    const { x, z, yaw } = DW.radio().spot;
    Object.assign(DW.me, { x: x + Math.sin(yaw) * 1.1, z: z + Math.cos(yaw) * 1.1, yaw, pitch: 0, vx: 0, vz: 0 });
    const quiet = DW.encounter({ over: true, kind: 'trapped' });
    DW.step(1 / 60);
    const before = quiet.call.heard;
    DW.input.pressed.add('use'); DW.step(1 / 60);
    for (let i = 0; i < 20; i++) DW.step(1 / 60);
    return { id: quiet.id, before, after: quiet.call.heard, fixed: DW.radio().fixed, clue: quiet.call.clue, name: quiet.name };
  });
  assert.deepEqual([radio.before, radio.after, radio.fixed], [false, true, true], JSON.stringify(radio)); assert.ok((await p.locator('#radio-note').textContent()).includes(radio.clue)); assert.match(await p.locator('#radio-note').textContent(), /You have no map/); await shot('radio');
  const mapPage = async () => { await p.evaluate(() => { DW.input.pressed.add('community'); DW.step(1 / 60); }); await p.getByRole('button', { name: 'Map', exact: true }).click(); };
  await mapPage(); assert.ok(await p.locator('#town-map').isHidden()); assert.ok((await p.locator('#calls').textContent()).includes(radio.clue)); assert.equal(await p.locator('#calls [data-track]').count(), 0); await p.locator('#resume').click();
  await p.evaluate(() => { DW.materials().map = true; }); await mapPage(); assert.ok(await p.locator('#town-map').isVisible()); await p.getByRole('button', { name: `Track ${radio.name}` }).click(); await shot('map'); await p.locator('#resume').click(); assert.equal(await p.evaluate(() => DW.tracked().id), radio.id);
  // and it is all still so after a reload
  await load('Community', 'Continue Talk Test'); assert.deepEqual(await p.evaluate(() => [DW.tracked().id, DW.inTrouble().length, DW.materials().map]), [radio.id, 1, true]);
  await p.evaluate(() => { DW.materials().hatchet = true; }); assert.match(await near(radio.id, .9), /Pry them free/); await shot('trapped'); await use(); assert.ok(await p.evaluate((id) => DW.inTrouble().find((npc) => npc.id === id).call.helped, radio.id)); assert.notEqual(await p.evaluate(() => DW.tracked()?.id), radio.id);
  // 4. nobody waits forever, and in a real campaign they turn up by themselves
  await p.evaluate(() => { const npc = DW.encounter({ over: true, kind: 'wounded' }); npc.call.until = 0; Object.assign(DW.me, { x: npc.x > 0 ? -90 : 90, z: npc.z > 0 ? -98 : 98 }); DW.step(1 / 60); }); assert.equal(await p.evaluate(() => DW.inTrouble().filter(({ call }) => !call.helped).length), 0);
  await load('Community', 'New Save 1'); await p.getByRole('button', { name: 'Start Campaign' }).click(); await p.getByRole('button', { name: 'Skip Cutscene' }).click();
  const arrivals = await p.evaluate(async () => {
    const { RESCUE } = await import('./js/encounters.js');
    const jump = (seconds) => {
      Object.assign(DW.me, { x: 3, z: 9, health: DW.me.most, infectedUntil: null });
      DW.horde.clear();
      DW.advanceWorld(seconds);
      DW.step(1 / 60);
      return DW.inTrouble().length;
    };
    return [jump(RESCUE.first - 1), jump(2)];
  });
  assert.deepEqual(arrivals, [0, 1], 'no early call, then one survivor encounter');
  assert.deepEqual(bad, []); console.log('Rescue test passed');
} finally { await b.close(); s.closeAllConnections(); s.close(); }
