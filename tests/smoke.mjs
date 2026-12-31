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
  await community.getByRole('button', { name: 'Settings', exact: true }).click();
  assert.ok(await community.getByRole('heading', { name: 'Controls' }).isVisible());
  await community.getByRole('button', { name: 'Sound: on', exact: true }).click();
  assert.equal(await community.evaluate(() => localStorage.getItem('deadwick.muted')), '1');
  await community.keyboard.press('Escape');
  assert.ok(await community.getByRole('button', { name: 'Settings', exact: true }).isVisible());
  await community.getByRole('button', { name: 'Waves Mode', exact: true }).click();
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
  assert.match(await community.locator('#community-summary').textContent(), /3\/5 members/); assert.ok(await community.locator('[data-manage="recruit"]').isEnabled(), 'a level 1 base has room for five');
  await community.locator('[data-manage="upgrade"]').click();
  await community.locator('[data-manage="recruit"]').click();
  assert.equal(await community.locator('.survivor').count(), 4);
  assert.match(await community.locator('#community-summary').textContent(), new RegExp(`4 survivors · ${supplies - 7} suppl(?:y|ies) · 4/8 members`));
  await community.locator('[data-survivor="3"]').click();
  assert.equal(await community.locator('.survivor.active button').getAttribute('data-survivor'), '3');
  await community.close();

  const world = await open({ viewport: { width: 1024, height: 576 } });
  await world.getByRole('button', { name: 'Waves Mode', exact: true }).click();
  await world.evaluate(() => { DW.hold(); DW.input.pressed.add('community'); DW.step(1 / 60); });
  await world.getByRole('button', { name: 'Appoint active survivor' }).click();
  assert.equal(await world.evaluate(() => DW.world().leader), 0);
  await world.getByRole('button', { name: 'Factions', exact: true }).click();
  assert.match(await world.locator('#factions').textContent(), /Neutral.*Neutral.*Enemies/s);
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

  const campaign = await open({ viewport: { width: 1024, height: 576 } });
  await campaign.getByRole('button', { name: 'Community', exact: true }).click();
  assert.equal(await campaign.locator('.save-card').count(), 3);
  await campaign.getByRole('button', { name: 'New Save 1', exact: true }).click();
  const founder = campaign.locator('[data-founder="0"]');
  assert.equal(await campaign.locator('select[data-look="garment"] option:checked').count(), 3);
  assert.equal(new Set(await campaign.locator('select[data-look="garment"]').evaluateAll((selects) => selects.map((select) => select.value))).size, 3);
  const originalPortrait = await founder.locator('.survivor-portrait img').getAttribute('src');
  assert.ok(originalPortrait.startsWith('data:image/png'));
  const garment = founder.getByLabel('Garment', { exact: true });
  await garment.selectOption((Number(await garment.inputValue()) + 1) % 3 + '');
  assert.notEqual(await founder.locator('.survivor-portrait img').getAttribute('src'), originalPortrait);
  await founder.getByRole('textbox', { name: 'Name' }).fill('Rook <Signal>');
  await founder.getByLabel('Outfit', { exact: true }).selectOption('1');
  // everyone grown up and steady, so that the rest of this test can count on them
  for (const i of [0, 1, 2]) { const card = campaign.locator(`[data-founder="${i}"]`); await card.getByLabel('Age', { exact: true }).selectOption('0'); await card.getByLabel('Courage', { exact: true }).selectOption('steady'); }
  await campaign.getByRole('button', { name: 'Start Campaign' }).click();
  assert.equal(await campaign.evaluate(() => DW.state()), 'intro');
  await campaign.getByRole('button', { name: 'Skip Cutscene' }).click();
  assert.equal(await campaign.evaluate(() => DW.state()), 'play');
  const party = await campaign.evaluate(() => {
    const frames = (count, hold) => { for (let i = 0; i < count; i++) { if (hold) { Object.assign(DW.me, hold, { vx: 0, vz: 0 }); DW.horde.clear(); } DW.step(1 / 60); } }, far = () => DW.squad().map((p) => Math.hypot(p.x - DW.me.x, p.z - DW.me.z));
    const out = { spawn: far(), orders: DW.squad().map((p) => p.order) };
    frames(500, { x: 3, z: 30 }); out.trailing = far(); DW.horde.clear();
    Object.assign(DW.me, { infectedUntil: null, health: DW.me.most });
    return out;
  });
  assert.deepEqual(party.orders, ['follow', 'follow']);
  assert.ok(party.spawn.every((d) => d < 4) && party.trailing.every((d) => d < 4), JSON.stringify(party));
  // melee first; guns are found, and a safe needs its code
  const guns = await campaign.evaluate(async () => {
    const { SAFES, CORPSES, GLOVE_BOXES } = await import('./js/plan.js'), { noteOf, safeCode, gunAt, GUNS } = await import('./js/rules.js');
    const back = { x: DW.me.x, z: DW.me.z, yaw: DW.me.yaw }, out = { start: Object.keys(DW.me.own) }, ask = () => document.getElementById('ask').textContent;
    const at = (spot, dx = 0, dz = 1.1) => { Object.assign(DW.me, { x: spot.x + dx, z: spot.z + dz, yaw: Math.atan2(dx, dz), pitch: 0, vx: 0, vz: 0, health: DW.me.most }); DW.horde.clear(); DW.step(1 / 60); };
    const use = () => { DW.input.pressed.add('use'); DW.step(1 / 60); };
    out.melee = GUNS[DW.me.gun].melee;
    Object.assign(DW.me, { x: 3, z: 14, yaw: 0, pitch: 0 }); const z = DW.spawnAt('walker', 3, 12.3, 65); let frames = 0;
    DW.input.fire = true; while (z.health > 0 && frames++ < 300) DW.step(1 / 60); DW.input.fire = false;
    Object.assign(out, { killed: z.health <= 0, frames, unhurt: DW.me.infectedUntil === null });
    const far = DW.spawnAt('walker', 3, 5, 65); DW.input.fire = true; DW.step(1 / 60); DW.input.fire = false; out.far = far.health;
    at(CORPSES[0]); out.body = ask(); use(); out.pistol = [DW.me.gun, DW.me.own.pistol.clip];
    at(GLOVE_BOXES[0], 1.4, 0); out.glove = ask();
    const safe = SAFES[0], { seed } = DW.arsenal(), note = noteOf(safe, seed), code = safeCode(seed, safe.id), away = safe.door;
    at(safe, 0, away * 1.1); out.locked = ask(); use(); out.still = DW.arsenal().found.length;
    at(note, note.wall ? 0 : Math.sign(safe.x + 2.3 - note.x), note.wall ? -away : 0); out.note = ask(); use(); out.code = code;
    at(safe, 0, away * 1.1); out.known = ask(); use(); DW.step(1 / 60); out.open = ask(); use(); out.long = DW.me.gun; out.expected = gunAt(safe, seed);
    DW.horde.clear(); Object.assign(DW.me, back, { infectedUntil: null, health: DW.me.most });
    for (let i = 0; i < 1200; i++) { Object.assign(DW.me, back, { vx: 0, vz: 0, health: DW.me.most }); DW.step(1 / 60); DW.horde.clear(); }
    return out;
  });
  assert.equal(guns.start.length, 1); assert.ok(guns.melee && guns.killed && guns.unhurt, JSON.stringify(guns)); assert.equal(guns.far, 65);
  assert.match(guns.body, /Take Pistol from body/); assert.deepEqual(guns.pistol, ['pistol', 12]); assert.match(guns.glove, /Search glove compartment/);
  assert.match(guns.locked, /Find the code in this house/); assert.equal(guns.still, 1); assert.match(guns.note, /Read the note/);
  assert.ok(guns.known.includes(guns.code), JSON.stringify(guns)); assert.match(guns.open, /from the safe|Search gun safe/); assert.equal(guns.long, guns.expected ?? 'pistol');
  const access = await campaign.evaluate(async () => {
    const { BUILDINGS, carKeyPlace, entryWindow, houseKeyPlace, insideBuilding } = await import('./js/plan.js');
    const { toCar } = await import('./js/cars.js');
    const saved = { x: DW.me.x, z: DW.me.z, yaw: DW.me.yaw };
    const at = (point, target = point) => {
      Object.assign(DW.me, { x: point.x, z: point.z, yaw: Math.atan2(point.x - target.x, point.z - target.z), vx: 0, vz: 0 });
      DW.horde.clear(); DW.step(1 / 60);
      return document.getElementById('ask').textContent;
    };
    const use = () => { DW.input.pressed.add('use'); DW.step(1 / 60); };
    const home = BUILDINGS.find((site) => site.id === 'old-home-0'), rug = houseKeyPlace(home, 'rug');
    const blockedHouse = DW.solids.some((wall) => wall.house?.id === home.id);
    const rugPrompt = at(rug); use();
    const housePrompt = at(rug); use();
    const openedHouse = !DW.solids.some((wall) => wall.house?.id === home.id);
    const next = BUILDINGS.find((site) => site.id === 'old-home-1'), window = entryWindow(next);
    const windowPrompt = at(window.outside, window); use();
    const climbPrompt = at(window.outside, window); use();
    const inside = insideBuilding(next, DW.me);
    const car = DW.cars()[1], driver = toCar(car, { x: 1.5, z: 0 });
    const lockedCar = at(driver, car);
    const spot = carKeyPlace(1), keyPrompt = at(spot); use();
    const carPrompt = at(driver, car); use();
    const openedCar = DW.arsenal().found.includes('unlocked:car:1');
    at(saved);
    return { blockedHouse, rugPrompt, housePrompt, openedHouse, windowPrompt, climbPrompt, inside, lockedCar, keyPrompt, carPrompt, openedCar };
  });
  assert.ok(access.blockedHouse && access.openedHouse && access.inside && access.openedCar, JSON.stringify(access));
  assert.match(access.rugPrompt, /Search the doormat/);
  assert.match(access.housePrompt, /Unlock Alder Cottage/);
  assert.match(access.windowPrompt, /Break window/);
  assert.match(access.climbPrompt, /Climb through window/);
  assert.match(access.lockedCar, /locked.*Search a body/);
  assert.match(access.keyPrompt, /Search body for a car key/);
  assert.match(access.carPrompt, /Unlock/);
  // the quick menu switches without orders until there is a base
  await campaign.keyboard.press('t'); await campaign.evaluate(() => DW.step(1 / 60));
  assert.equal(await campaign.locator('#squad-list .pick').count(), 3);
  assert.ok(await campaign.locator('#squad-order').isHidden() && await campaign.locator('#squad-control').isHidden());
  assert.match(await campaign.locator('#squad-card').textContent(), /Rook <Signal>.*You are playing as them.*Health.*Infection.*None.*Speed.*Zombie kills1Headshots/s);
  await campaign.evaluate(() => DW.draw());
  await campaign.locator('#squad-list .pick').nth(2).click(); // the figure itself, not only the name
  assert.match(await campaign.locator('#squad-card .card-status').textContent(), /Following you/);
  await campaign.keyboard.press('ArrowLeft'); await campaign.evaluate(() => DW.step(1 / 60));
  assert.equal(await campaign.locator('#squad-list .pick').nth(1).getAttribute('aria-pressed'), 'true');
  await campaign.keyboard.press('e'); await campaign.evaluate(() => { DW.step(1 / 60); DW.draw(); });
  assert.match(await campaign.locator('#obituary-view').textContent(), /Nobody has died/);
  await campaign.keyboard.press('q'); await campaign.evaluate(() => { DW.step(1 / 60); DW.draw(); });
  const second = await campaign.locator('#squad-list .pick:nth-child(2) strong').textContent(), there = await campaign.evaluate(() => DW.squad()[0]);
  await campaign.keyboard.press('1'); await campaign.evaluate(() => DW.step(1 / 60));
  assert.deepEqual(await campaign.evaluate(() => [DW.state(), DW.me.name]), ['play', second]);
  assert.ok(await campaign.evaluate((p) => Math.hypot(DW.me.x - p.x, DW.me.z - p.z) < .5, there), 'you take over where they stood');
  await campaign.evaluate(() => { DW.input.pressed.add('squad'); DW.step(1 / 60); });
  await campaign.evaluate(() => DW.draw());
  await campaign.locator('#squad-list .pick', { hasText: 'Rook <Signal>' }).click();
  await campaign.getByRole('button', { name: /Take Control/ }).click();
  assert.equal(await campaign.evaluate(() => DW.me.name), 'Rook <Signal>');
  await campaign.evaluate(() => {
    const frames = (count) => { for (let i = 0; i < count; i++) DW.step(1 / 60); };
    // the crafting table is indoors before anything is claimed
    Object.assign(DW.me, { x: -14.8, z: -14.6 }); frames(1);
    window.siege = { table: document.getElementById('ask').textContent };
    Object.assign(DW.me, { x: -12, z: -11, health: DW.me.most });
    const intruder = DW.spawnAt('walker', -15, -14, 100); frames(1);
    siege.blocked = document.getElementById('ask').textContent;
    DW.horde.clear(); intruder.health = 0;
    DW.mates().forEach((mate, i) => Object.assign(mate, { x: -13 + i * 2, z: -13 })); // nobody left outside to fight them
    DW.spawnAt('runner', -12, 0, 9999); DW.spawnAt('walker', -10, -5, 9999); DW.spawnAt('brute', -19, -12, 9999);
    DW.input.pressed.add('use'); frames(1);
    let entered = 0;
    for (let i = 0; i < 1500; i++) {
      // stand well inside, then right behind the door
      Object.assign(DW.me, { x: -12, z: i < 700 ? -11 : -8.4, vx: 0, vz: 0 }); frames(1);
      entered += DW.horde.list.filter((z) => z.x > -17.3 && z.x < -6.7 && z.z > -16.3 && z.z < -7.7).length;
    }
    Object.assign(siege, { squad: DW.squad(), entered, near: DW.horde.list.filter((z) => Math.hypot(z.x + 12, z.z + 6.6) < 4).length, hurt: DW.me.most - DW.me.health, infected: DW.me.infectedUntil, status: document.getElementById('building-status').textContent });
    // one that is locked in with you can still bite
    DW.mates().forEach((mate) => { mate.courage = 'helpless'; }); // or they would keep it off you
    Object.assign(DW.me, { x: -12, z: -12 }); Object.assign(DW.spawnAt('walker', -12, -13, 9999), { prey: null, mull: 1e9 }); frames(150);
    siege.bitten = DW.me.infectedUntil !== null; DW.mates().forEach((mate) => { mate.courage = 'steady'; });
    Object.assign(DW.me, { infectedUntil: null, health: DW.me.most }); DW.horde.clear(); frames(1);
    // the door is no obstacle to you
    Object.assign(DW.me, { x: -12, z: -9, yaw: Math.PI, vx: 0, vz: 0 }); DW.input.keys.add('KeyW'); frames(60); DW.input.keys.clear();
    siege.out = DW.me.z;
    DW.horde.clear(); Object.assign(DW.me, { z: -11, yaw: 0, infectedUntil: null, health: DW.me.most });
    DW.input.pressed.add('community'); DW.step(1 / 60);
  });
  assert.equal(await campaign.evaluate(() => DW.state()), 'squad', 'C opens on the survivors');
  await campaign.getByRole('button', { name: 'Camp', exact: true }).click();
  const siege = await campaign.evaluate(() => window.siege);
  assert.match(siege.table, /Use Crafting Table/);
  assert.match(siege.blocked, /Clear the infected.*rooms cleared/);
  assert.deepEqual([siege.entered, siege.hurt, siege.infected], [0, 0, null], JSON.stringify(siege));
  assert.ok(siege.near >= 2, 'the dead gather at the door ' + JSON.stringify(siege));
  assert.match(siege.status, /Doors secured/);
  assert.deepEqual(siege.squad.map((p) => [p.order, p.inBase]), [['base', true], ['base', true]], JSON.stringify(siege.squad));
  assert.ok(siege.bitten && siege.out > -7, JSON.stringify(siege));
  await campaign.locator('#resume').click();
  const orders = await campaign.evaluate(() => {
    const frames = (count, hold) => { for (let i = 0; i < count; i++) { if (hold) { Object.assign(DW.me, hold, { vx: 0, vz: 0 }); DW.horde.clear(); } DW.step(1 / 60); } }, out = {};
    const [mate] = DW.squad(), ask = () => document.getElementById('ask').textContent;
    const face = () => { const p = DW.squad()[0]; Object.assign(DW.me, { x: p.x, z: p.z + 1.5, yaw: 0, vx: 0, vz: 0 }); };
    face(); frames(1); out.ask = ask(); DW.input.pressed.add('use'); frames(1);
    const order = document.getElementById('talk-order');
    out.follow = order.textContent;
    order.click(); DW.talk.close(); out.after = DW.squad().map((p) => p.order);
    frames(500, { x: 3, z: 9 }); out.out = DW.squad().map((p) => [p.inBase, Math.hypot(p.x - 3, p.z - 9) < 4]);
    face(); frames(1); out.send = ask(); DW.input.pressed.add('use'); frames(1);
    out.back = order.textContent;
    order.click(); DW.talk.close();
    frames(700, { x: 3, z: 9 }); out.home = DW.squad().map((p) => p.inBase); out.name = mate.name;
    DW.horde.clear(); Object.assign(DW.me, { infectedUntil: null, health: DW.me.most });
    DW.input.pressed.add('squad'); DW.step(1 / 60);
    return out;
  });
  assert.match(orders.ask, /Talk to .+Community member/); assert.match(orders.send, /Talk to .+Community member/);
  assert.deepEqual([orders.follow, orders.back], ['Follow me', 'Go back to base']);
  assert.deepEqual([orders.after, orders.out, orders.home], [['follow', 'base'], [[false, true], [true, false]], [true, true]], JSON.stringify(orders));
  await campaign.getByRole('button', { name: 'Everyone follow me' }).click();
  assert.deepEqual(await campaign.evaluate(() => DW.squad().map((p) => p.order)), ['follow', 'follow']);
  await campaign.getByRole('button', { name: 'Everyone back to base' }).click();
  await campaign.locator('#squad-close').click();
  await campaign.evaluate(() => { Object.assign(DW.me, { x: -12, z: -11, yaw: 0 }); DW.input.pressed.add('community'); DW.step(1 / 60); });
  await campaign.getByRole('button', { name: 'Camp', exact: true }).click();
  assert.match(await campaign.locator('#base').textContent(), /Crossroads Camp/);
  assert.match(await campaign.locator('#community-summary').textContent(), /1\/1 claims/);
  assert.match(await campaign.locator('#locations').textContent(), /Northgate Hospital/);
  assert.match(await campaign.locator('#factions').textContent(), /Unidentified faction/); assert.doesNotMatch(await campaign.locator('#factions').textContent(), /Westbank Freight Warehouse|Ash Collectors/);
  await campaign.locator('#resume').click();
  await campaign.evaluate(async () => {
    const { BUILDINGS, ARRIVAL_SALVAGE, STICK_PILES } = await import('./js/plan.js');
    const use = ({ x, z }) => { Object.assign(DW.me, { x, z }); DW.input.pressed.add('use'); DW.step(1 / 60); };
    const loot = BUILDINGS.find((site) => site.id === 'old-diner').loot;
    for (const position of [loot, ARRIVAL_SALVAGE, STICK_PILES[0], STICK_PILES[1]]) use(position);
    use({ x: -14.8, z: -14.6 });
  });
  assert.match(await campaign.locator('#community-summary').textContent(), /0 supplies/);
  await campaign.getByRole('button', { name: 'Scrap Broken hardware' }).click();
  await campaign.getByRole('button', { name: 'Scrap Bent cookware' }).click();
  await campaign.getByRole('button', { name: 'Scrap Bent cookware' }).click();
  await campaign.getByRole('button', { name: 'Craft Hatchet' }).click();
  await campaign.getByRole('button', { name: 'Craft Supplies', exact: true }).click();
  assert.match(await campaign.locator('#community-status').textContent(), /Crafted 2 supplies/);
  await campaign.locator('#resume').click();
  await campaign.evaluate(async () => {
    const { GATHER_TREES } = await import('./js/plan.js');
    const tree = GATHER_TREES[0];
    Object.assign(DW.me, { x: tree.x + .8, z: tree.z });
    DW.input.pressed.add('use'); DW.step(1 / 60);
    DW.input.pressed.add('use'); DW.step(1 / 60);
    Object.assign(DW.me, { x: -14.8, z: -14.6 });
    DW.input.pressed.add('use'); DW.step(1 / 60);
  });
  assert.match(await campaign.locator('#materials').textContent(), /5 Wood/);
  await campaign.getByRole('button', { name: 'Craft Supplies with Wood' }).click();
  await campaign.getByRole('button', { name: 'Camp', exact: true }).click();
  await campaign.getByRole('button', { name: /Upgrade to Infirmary/ }).click();
  await campaign.locator('#resume').click();
  await campaign.evaluate(async () => {
    const { BUILDINGS } = await import('./js/plan.js');
    const cottage = BUILDINGS.find((site) => site.id === 'old-home-0');
    Object.assign(DW.me, { x: cottage.x, z: cottage.z });
    DW.input.pressed.add('use'); DW.step(1 / 60);
    DW.input.pressed.add('community'); DW.step(1 / 60);
  });
  await campaign.getByRole('button', { name: 'Camp', exact: true }).click();
  assert.match(await campaign.locator('#community-summary').textContent(), /2\/3 claims/);
  await campaign.locator('[data-retire="1"]').click();
  await campaign.getByRole('button', { name: 'Confirm Retirement' }).click();
  assert.match(await campaign.locator('#community-status').textContent(), /Legacy Pool/);
  const retired = await campaign.locator('#roster .survivor:nth-child(2) h4').textContent();
  await campaign.reload();
  await campaign.waitForFunction(() => window.DW);
  await campaign.evaluate(() => DW.manual(true));
  await campaign.getByRole('button', { name: 'Community', exact: true }).click();
  await campaign.getByRole('button', { name: 'New Save 2', exact: true }).click();
  await campaign.locator('[data-founder="1"] [data-legacy]').selectOption('0');
  assert.equal(await campaign.locator('[data-founder="1"] input').inputValue(), retired);
  await campaign.getByRole('button', { name: 'Back', exact: true }).click();
  await campaign.getByRole('button', { name: 'Continue Save 1', exact: true }).click();
  assert.deepEqual(await campaign.evaluate(() => DW.squad().map((p) => [p.order, p.inBase])), [['base', true]]);
  const reopened = await campaign.evaluate(() => [DW.state(), DW.me.name, DW.me.look.outfit, DW.me.own.pistol.spare > 0 && DW.me.own.pistol.spare <= 60]);
  assert.deepEqual(reopened, ['play', 'Rook <Signal>', 1, true]);
  const searchFlags = await campaign.evaluate(() => DW.arsenal().found);
  for (const id of ['key:house:old-home-0', 'unlocked:house:old-home-0', 'broken:house:old-home-1', 'key:car:1', 'unlocked:car:1']) assert.ok(searchFlags.includes(id), id);
  await campaign.evaluate(() => { DW.input.pressed.add('community'); DW.step(1 / 60); });
  await campaign.getByRole('button', { name: 'Camp', exact: true }).click();
  assert.match(await campaign.locator('#community-summary').textContent(), /2\/3 claims/);
  assert.match(await campaign.locator('#locations').textContent(), /Crossroads Diner.*Looted/s);
  await campaign.getByRole('button', { name: 'Crafting', exact: true }).click();
  assert.match(await campaign.locator('#materials').textContent(), /4 Wood/);
  assert.match(await campaign.locator('#crafting-actions').textContent(), /Hatchet ready/);
  assert.ok(await campaign.getByRole('button', { name: 'Craft Supplies with Wood' }).isDisabled());
  await campaign.locator('#resume').click();
  await campaign.evaluate(() => {
    for (let i = 0; i < 250; i++) DW.step(1 / 60);
    DW.me.infectedUntil = DW.world().elapsed;
    DW.step(1 / 60);
  });
  assert.equal(await campaign.evaluate(() => DW.wave()), 0);
  assert.equal(await campaign.evaluate(() => DW.horde.list.find((z) => z.custom)?.look.outfit), 1);
  // the obituary: how Rook died, then who put them to rest, and both survive a reload
  const obituary = await campaign.evaluate(() => {
    const [entry] = DW.obituaries(), risen = DW.horde.list.find((z) => z.custom), before = { ...entry };
    risen.health = 1; Object.assign(DW.me, { x: risen.x, z: risen.z + 1.4, yaw: 0, pitch: 0, cool: 0, gun: Object.keys(DW.me.own).find((id) => ['bat', 'machete', 'crowbar'].includes(id)) });
    DW.input.fire = true; for (let i = 0; i < 90 && risen.health > 0; i++) DW.step(1 / 60); DW.input.fire = false;
    DW.input.pressed.add('squad'); DW.step(1 / 60);
    return { before, count: DW.obituaries().length, by: DW.me.name };
  });
  assert.deepEqual([obituary.count, obituary.before.name, obituary.before.cause, obituary.before.turned, obituary.before.kills], [1, 'Rook <Signal>', 'Died of a zombie bite', true, 1], JSON.stringify(obituary));
  await campaign.getByRole('button', { name: 'Obituary', exact: true }).click();
  assert.match(await campaign.locator('.grave').textContent(), new RegExp(`Rook <Signal>.*Died of a zombie bite.*1 zombie kill .*Laid to rest by ${obituary.by} on day`, 's'));
  await campaign.locator('#squad-close').click();
  await campaign.reload(); await campaign.waitForFunction(() => window.DW); await campaign.evaluate(() => DW.manual(true));
  await campaign.getByRole('button', { name: 'Community', exact: true }).click();
  await campaign.getByRole('button', { name: 'Continue Save 1', exact: true }).click();
  assert.equal(await campaign.evaluate(() => DW.obituaries()[0].rest.by), obituary.by);
  // with the last survivor gone, the obituary is still there to read
  await campaign.evaluate(() => { DW.me.infectedUntil = DW.world().elapsed; DW.step(1 / 60); });
  assert.equal(await campaign.evaluate(() => DW.state()), 'over');
  await campaign.getByRole('button', { name: /^Obituary/ }).click();
  assert.equal(await campaign.locator('.grave').count(), 2);
  await campaign.locator('#squad-close').click();
  assert.equal(await campaign.evaluate(() => DW.state()), 'over');
  await campaign.close();

  const p = await open({ viewport: { width: 800, height: 450 } });
  const r = await p.evaluate(() => {
    const out = {}, run = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); DW.step(1 / 60); } }, me = DW.me, put = (x, z, yaw) => Object.assign(me, { x, z, yaw, pitch: 0, vx: 0, vz: 0 }); DW.go(); out.started = DW.state(); DW.draw();
    run(200); out.wave = DW.wave(); DW.hold(); DW.horde.clear(); put(3, 12, 0); const z = DW.spawnAt('walker', 3, 6, 100); run(2); const h = z.head; me.yaw = Math.atan2(-(h.x - me.x), -(h.z - me.z)); me.pitch = Math.atan2(h.y - 1.66, Math.hypot(h.x - me.x, h.z - me.z)); DW.input.aim = true; for (let k = 0; k < 6 && z.health > 0; k++) { me.yaw = Math.atan2(-(h.x - me.x), -(h.z - me.z)); me.pitch = Math.atan2(h.y - DW.cam.position.y, Math.hypot(h.x - me.x, h.z - me.z)); DW.input.fire = true; run(1); DW.input.fire = false; run(16); } DW.input.aim = false; out.killed = z.health <= 0; out.kills = me.kills; out.points = me.points;
    me.points = 5000; for (const k of ['shotgun', 'rifle', 'ammo', 'health']) DW.buy(k); out.own = Object.keys(me.own); out.most = me.most; out.left = me.points; run(30);
    put(3, 12, 0); DW.input.keys.add('KeyW'); run(60); DW.input.keys.clear(); out.walked = 12 - me.z; me.own.rifle.clip = 3; DW.input.pressed.add('reload'); run(130); out.clip = me.own.rifle.clip;
    DW.horde.clear(); me.health = me.most; put(3, 12, 0); DW.spawnAt('walker', 3, 5, 9999); let t = 0; while (me.health === me.most && t++ < 1500) DW.step(1 / 60); out.bitten = t; for (let i = 0; i < 6; i++) DW.spawnAt('brute', i, 9, 9999); t = 0; while (DW.state() === 'play' && t++ < 3000) DW.step(1 / 60); out.over = DW.state(); DW.draw(); out.best = JSON.parse(localStorage.getItem('deadwick.best')); run(30); DW.go(); out.again = [DW.state(), me.health, me.points, me.gun]; return out;
  });
  assert.equal(r.started, 'play'); assert.equal(r.wave, 1); assert.ok(r.killed && r.kills === 1 && r.points > 0, JSON.stringify(r)); assert.deepEqual(r.own.sort(), ['bat', 'pistol', 'rifle', 'shotgun']); assert.ok([125, 150].includes(r.most)); assert.equal(r.left, 5000 - 750 - 1500 - 400 - 1000); assert.ok(r.walked > 2.5, 'walks'); assert.equal(r.clip, 30); assert.ok(r.bitten < 1500, 'a zombie reaches you'); assert.equal(r.over, 'over'); assert.ok(r.best.wave >= 1); assert.deepEqual(r.again, ['play', r.again[1] === 125 ? 125 : 100, 0, 'pistol']);
  await p.close(); const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), q = await c.newPage(); q.on('pageerror', (e) => bad.push(e.stack)); await q.goto('http://127.0.0.1:8012/deadwick/'); await q.waitForFunction(() => window.DW); await q.tap('#play'); assert.equal(await q.evaluate(() => DW.state()), 'play'); assert.ok(await q.isVisible('[data-do=fire]')); await q.tap('[data-do=pause]'); await q.waitForFunction(() => DW.state() === 'paused', null, { timeout: 20000 }); await q.tap('#play'); assert.equal(await q.evaluate(() => DW.state()), 'play');
  assert.deepEqual(bad, []); console.log('Smoke test passed', JSON.stringify(r));
} finally { await b.close(); s.close(); }
