// Lost Hope: combat, exploration and the community's run.
import * as T from '../vendor/three.module.js';
import { GUNS, KINDS, wave, push, rayBox, rayBall, rayPost, Field, CAMPAIGN, COMMUNITY, SHELTERS, newSurvivor, worldClock, INFECTION_SECONDS, infectionTime, DIPLOMACY, factionStanding, HUMANS, CLAIM_LIMITS, claimRequirements, SCRAP_ITEMS, CRAFT_RECIPES, GATHER, canCraft, newMaterials } from './rules.js';
import { solids as townSolids, SHOPS, SPAWNS, BASES, CACHES, BUILDINGS, DISTRICT_SPAWNS, insideBuilding, ARRIVAL_SALVAGE, STICK_PILES, GATHER_TREES, worktablePosition } from './plan.js';
import { buildTown } from './town.js';
import { Zombies } from './zombies.js';
import { Arms } from './arms.js';
import { Input } from './input.js';
import { wake, play, mute, isMuted, rest } from './sound.js';
import { distanceTo, drawCommunity, siteMarkers } from './community.js';
import { buildFactions } from './factions.js';
import { escapeText, profile, legacyProfile, readCampaigns, writeCampaigns } from './campaign.js';
import { campaignMenu } from './campaign-menu.js';
import { trainIntro, TRAIN_END } from './train.js';
import { character } from './characters.js';
import { portraits } from './portraits.js';
import { districts } from './districts.js';

const $ = (id) => document.getElementById(id), body = document.body, touch = matchMedia('(pointer: coarse)').matches, EYE = 1.66, MAX = touch ? 16 : 24;
const R = new T.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = !touch; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; let ratio = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75);
const renderPortraits = portraits(R);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 1, .08, 280);
cam.rotation.order = 'YXZ';
const town = buildTown(scene, { low: touch }), roundSolids = townSolids(), roundField = new Field(roundSolids);
let solids = roundSolids, field = roundField, campaignTerrain = null;
const horde = new Zombies(scene, MAX + 14, touch), arms = new Arms(), input = new Input($('view'));
const torch = new T.SpotLight('#fff0cf', 22, 42, .56, .75, .85); scene.add(torch, torch.target); const burst = new T.PointLight('#ffb35a', 0, 15, 1.6); scene.add(burst);
const save = { get best() { try { return JSON.parse(localStorage.getItem('deadwick.best')) || null; } catch { return null; } }, set best(v) { try { localStorage.setItem('deadwick.best', JSON.stringify(v)); } catch { /* no storage */ } } };
const updateMarkers = siteMarkers(scene);
const factions = buildFactions(scene, solids);

// ---- what flies about: blood, sparks, stains on the ground, tracks of bullets and things to pick up
const BITS = 420, bits = Array.from({ length: BITS }, () => ({ t: 0, p: new T.Vector3(0, -9, 0), v: new T.Vector3() })), bitGeo = new T.BufferGeometry(), bitPos = new Float32Array(BITS * 3).fill(-9), bitCol = new Float32Array(BITS * 3); bitGeo.setAttribute('position', new T.BufferAttribute(bitPos, 3)); bitGeo.setAttribute('color', new T.BufferAttribute(bitCol, 3)); const cloud = new T.Points(bitGeo, new T.PointsMaterial({ size: .075, vertexColors: true })); cloud.frustumCulled = false; scene.add(cloud); let bit = 0; const tint = new T.Color();
function splash(p, n, color, force, dir) { tint.set(color); for (let i = 0; i < n; i++) { const b = bits[bit]; b.t = .5 + Math.random() * .5; b.p.copy(p); b.v.set(Math.random() - .5, Math.random() * .9, Math.random() - .5).multiplyScalar(force); if (dir) b.v.addScaledVector(dir, force * .55 * Math.random()); tint.toArray(bitCol, bit * 3); bit = (bit + 1) % BITS; } bitGeo.attributes.color.needsUpdate = true; }
const STAINS = 70, stains = new T.InstancedMesh(new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#4a0d0a', transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), STAINS), sm = new T.Matrix4(); stains.frustumCulled = false; stains.count = 0; let stain = 0; scene.add(stains);
function spill(x, z, r) { sm.compose(V.set(x + (Math.random() - .5) * .4, .012 + stain * .0002, z + (Math.random() - .5) * .4), new T.Quaternion().setFromAxisAngle(UP, Math.random() * 6), new T.Vector3(r * (.7 + Math.random() * .6), 1, r * (.6 + Math.random() * .5))); stains.setMatrixAt(stain, sm); stain = (stain + 1) % STAINS; stains.count = Math.max(stains.count, stain || STAINS); stains.instanceMatrix.needsUpdate = true; }
const trails = Array.from({ length: 12 }, () => { const m = new T.Mesh(new T.BoxGeometry(.006, .006, 1), new T.MeshBasicMaterial({ color: '#ffd890', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 0 }; }); let trail = 0;
const V = new T.Vector3(), W = new T.Vector3(), D = new T.Vector3(), UP = new T.Vector3(0, 1, 0), drops = [];
function drop(x, z) { const kind = Math.random() < .5 ? 'ammo' : 'health', g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(.42, .3, .3), new T.MeshBasicMaterial({ color: kind === 'ammo' ? '#3b86a8' : '#4d9a55' })), l = new T.MeshBasicMaterial({ color: '#f3efe2' }); g.add(m); if (kind === 'health') g.add(new T.Mesh(new T.BoxGeometry(.2, .06, .32), l), new T.Mesh(new T.BoxGeometry(.06, .2, .32), l)); else for (const x of [-.1, 0, .1]) { const b = new T.Mesh(new T.BoxGeometry(.05, .18, .32), l); b.position.x = x; g.add(b); } g.position.set(x, .8, z); scene.add(g); drops.push({ g, kind, t: 22 }); }

// ---- you
const me = { x: 3, z: 9, y: 0, vy: 0, yaw: 0, pitch: 0, health: 100, most: 100, calm: 9, gun: 'pistol', own: {}, points: 0, cool: 0, reload: 0, walk: 0, speed: 0, shake: 0, kills: 0, heads: 0, bloom: 0 };
let state = 'menu', n = 0, queue = [], health = 0, pace = 1, gap = 1, next = 0, pause = 0, time = 0, aimed = 0, last = 0, beat = 0, stepAt = 0, shown = {}, gained = 0, gainT = 0;
let roster = [], active = 0, supplies = 0, base = null, level = 0, looted = new Set(), tracked = null, regroup = 0;
let elapsed = 0, clock = worldClock(0), leader = null;
let campaignSlot = null, intro = null, introTime = 0, encounter = 0, autosave = 0, retirement = null;
let claims = new Set(), infestations = new Set(), activated = new Set();
let materials = newMaterials(), gathered = {}, felled = new Set();
const companions = new Map();
const set = (id, text) => { if (shown[id] !== text) { shown[id] = text; $(id).innerHTML = text; } }, say = (big, small = '') => { const e = $('say'); e.innerHTML = escapeText(big) + (small ? `<small>${escapeText(small)}</small>` : ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const enter = (s) => { state = s; body.className = (s === 'play' ? '' : s) + (input.mode === 'touch' ? ' touching' : ''); input.on = s === 'play'; $('community-panel').hidden = s !== 'manage'; $('campaign-screen').hidden = s !== 'campaign'; $('intro').hidden = s !== 'intro'; $('community').setAttribute('aria-expanded', s === 'manage'); if (s !== 'play') { input.release(); document.exitPointerLock?.(); } }, own = () => me.own[me.gun];

const atBase = () => !!base && (distanceTo(me, base) <= COMMUNITY.homeRange || base.type && insideBuilding(base, me));
const livingCount = () => roster.filter((member, index) => (index === active ? me.health : member.health) > 0).length;
const availableCaches = () => CACHES.filter((cache) => !looted.has(cache.id));
const nearest = (places) => places.reduce((best, place) => !best || distanceTo(me, place) < distanceTo(me, best) ? place : best, null);
const buildings = () => campaignSlot === null ? [] : BUILDINGS;
const table = () => worktablePosition(base);
const atTable = () => campaignSlot !== null && distanceTo(me, table()) <= GATHER.benchRange;
const ammoNeeded = () => Object.entries(me.own).some(([gun, ammo]) => gun !== 'pistol' && (ammo.clip < GUNS[gun].clip || ammo.spare < GUNS[gun].spare));
const readyGathering = () => [ARRIVAL_SALVAGE, ...STICK_PILES].filter(({ id }) => (gathered[id] ?? 0) < clock.day);
function gatheringLocations() {
  if (campaignSlot === null) return [];
  const nodes = [table(), ...readyGathering().map((spot) => ({ ...spot, kind: spot.scrap ? 'Salvage item' : 'Collect by hand' }))];
  if (materials.hatchet) nodes.push(...GATHER_TREES.filter((site) => !felled.has(site.id)).map((site) => ({ ...site, kind: 'Chop for wood' })));
  return nodes.map((node) => ({ kind: 'Workbench', ...node }));
}
const locations = () => [...BASES, ...(campaignSlot === null ? CACHES : gatheringLocations()), ...buildings(), ...factions.groups.map(({ site }) => site)];
const occupying = (site) => factions.groups.find((group) => group.post === site && group.people.some((person) => person.health > 0));
const siteStatus = (site) => claims.has(site.id) ? 'Claimed' : occupying(site) ? 'Occupied' : infestations.has(site.id) ? 'Infested' : 'Unclaimed';
const strength = () => livingCount() + level + (leader === null ? 0 : 1) + roster.filter((member, index) => {
  const survivor = index === active ? me : member;
  return survivor.health > 0 && (survivor.own.rifle || survivor.own.shotgun);
}).length;
const requirements = (site) => claimRequirements(site, { level, living: livingCount(), strength: strength(), count: claims.size });
const refreshCommunity = () => {
  drawCommunity({ roster, active, supplies, base, level, looted, tracked, position: me, home: atBase(), groups: factions.groups, day: clock.day, elapsed, leader, campaign: campaignSlot !== null, retirement, buildings: buildings(), claims, siteStatus, requirements, strength: strength(), gathering: gatheringLocations(), materials, atTable: atTable(), ammoNeeded: ammoNeeded() });
  renderPortraits($('roster'));
};

function setTerrain(expanded) {
  if (expanded && !campaignTerrain) {
    const terrain = townSolids(true);
    campaignTerrain = { solids: terrain, field: new Field(terrain), visuals: districts(scene) };
  }
  solids = expanded ? campaignTerrain.solids : roundSolids;
  field = expanded ? campaignTerrain.field : roundField;
  factions.setTerrain(solids);
}

function snapshot() {
  const { x, z, yaw, pitch, points, kills, heads } = me;
  return {
    roster: roster.map((member, i) => i === active ? { ...member, health: me.health, most: me.most, calm: me.calm, infectedUntil: me.infectedUntil, gun: me.gun, own: me.own } : member),
    active, supplies, base: base?.id, baseName: base?.name, level, looted: [...looted], tracked: tracked?.id,
    claims: [...claims], infestations: [...infestations], activated: [...activated],
    materials, gathered, felled: [...felled],
    elapsed, leader, encounter, player: { x, z, yaw, pitch, points, kills, heads }, ended: state === 'over',
    zombies: horde.list.filter((zombie) => zombie.health > 0).map(({ kind, x, z, health, yaw, size, rise, look, siteId }) => ({ kind, x, z, health, yaw, size, rise, look, siteId })),
    factions: factions.groups.map(({ trust, lastAid, people, post }) => ({ trust, lastAid, post: post?.id, people: people.map(({ x, z, health }) => ({ x, z, health })) })),
  };
}
function checkpoint(data = readCampaigns()) {
  if (campaignSlot === null) return true;
  data.slots[campaignSlot] = snapshot();
  const saved = writeCampaigns(data);
  autosave = elapsed + CAMPAIGN.autosaveGap;
  $('campaign-exit-label').textContent = saved ? 'Save and Exit' : 'Retry Save and Exit';
  return saved;
}
function attachTurned(zombie, look) {
  const model = character(look);
  model.infect(true);
  scene.add(model.root);
  zombie.look = look;
  zombie.custom = model;
}
function restore(data) {
  ({ active, supplies, level, elapsed, leader, encounter } = data);
  clock = worldClock(elapsed);
  looted = new Set(data.looted);
  base = [...BASES, ...BUILDINGS].find((site) => site.id === data.base) ?? null;
  claims = new Set(data.claims ?? (base ? [base.id] : []));
  infestations = new Set(data.infestations ?? infestations);
  activated = new Set(data.activated ?? []);
  const fresh = newMaterials();
  materials = { ...fresh, ...data.materials, items: { ...fresh.items, ...data.materials?.items } };
  gathered = data.gathered ?? {};
  felled = new Set(data.felled ?? []);
  tracked = locations().find((site) => site.id === data.tracked) ?? base ?? nearest(BASES);
  for (const member of roster) {
    for (const [gun, ammo] of Object.entries(member.own)) if (ammo.spare === null && GUNS[gun].spare === Infinity) ammo.spare = Infinity;
  }
  Object.assign(me, roster[active], data.player);
  arms.show(me.gun);
  for (const zombie of data.zombies) {
    const entity = horde.add(zombie.kind, zombie.x, zombie.z, zombie.health / KINDS[zombie.kind].health, 1);
    if (!entity) continue;
    Object.assign(entity, zombie);
    if (zombie.look) attachTurned(entity, zombie.look);
  }
  factions.groups.forEach((group, i) => {
    const stored = data.factions[i];
    group.trust = stored.trust; group.lastAid = stored.lastAid;
    if (data.claims) {
      factions.station(group, BUILDINGS.find((site) => site.id === stored.post) ?? null, false);
      group.people.forEach((person, j) => Object.assign(person, stored.people[j]));
    } else {
      group.people.forEach((person, j) => { person.health = stored.people[j].health; });
    }
  });
  autosave = elapsed + CAMPAIGN.autosaveGap;
}
function finishIntro(lock = false) {
  if (state !== 'intro') return;
  intro.dispose(); intro = null;
  enter('play');
  say('Find a shelter', 'Follow the marker to a claimable base');
  if (lock && input.mode === 'mouse') input.lock();
}
$('skip-intro').onclick = () => finishIntro(true);
const openCampaigns = campaignMenu({
  renderPortraits,
  open() { enter('campaign'); },
  close() { enter('menu'); menuText(); },
  start(slot, data, crew) {
    if (data?.ended || (!data && !crew)) return false;
    campaignSlot = slot;
    begin(data?.roster ?? crew);
    if (data) restore(data);
    else if (!checkpoint()) { campaignSlot = null; enter('campaign'); return false; }
    wake(); rest(false);
    if (data) {
      if (input.mode === 'mouse') input.lock();
    } else {
      introTime = 0;
      intro = trainIntro(roster);
      enter('intro');
      $('skip-intro').focus();
    }
    return true;
  },
});
$('campaign-open').onclick = openCampaigns;
$('campaign-exit').onclick = () => {
  if (checkpoint()) {
    campaignSlot = null;
    openCampaigns();
  }
};
addEventListener('pagehide', () => checkpoint());

function selectSurvivor(index) {
  const member = roster[index];
  if (!member || member.health <= 0 || index === active) return;
  Object.assign(roster[active], { health: me.health, most: me.most, calm: me.calm, gun: me.gun, infectedUntil: me.infectedUntil });
  active = index;
  Object.assign(me, member, { cool: 0, reload: 0, shake: 0, bloom: 0, held: false });
  arms.show(me.gun);
}

function toggleCommunity(tab) {
  if (state === 'manage') {
    enter('play');
    rest(false);
    if (input.mode === 'mouse') input.lock();
  } else if (state === 'play') {
    enter('manage');
    rest(true);
    retirement = null;
    checkpoint();
    $('community-status').textContent = '';
    if (typeof tab === 'string') communityTab(tab);
    refreshCommunity();
    $('resume').focus();
  }
}

$('community').onclick = $('resume').onclick = toggleCommunity;
function communityTab(selected) {
  for (const name of ['camp', 'faction', 'crafting']) {
    $(`${name}-view`).hidden = name !== selected;
    $(`${name}-tab`).setAttribute('aria-pressed', name === selected);
  }
}
$('camp-tab').onclick = () => communityTab('camp');
$('faction-tab').onclick = () => communityTab('faction');
$('crafting-tab').onclick = () => communityTab('crafting');
function focusCommunity(direction) {
  const buttons = [...$('community-panel').querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[hidden]'));
  const focused = buttons.indexOf(document.activeElement);
  buttons[(focused + direction + buttons.length) % buttons.length].focus();
}
$('community-panel').addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    focusCommunity(event.shiftKey ? -1 : 1);
  }
});
$('community-panel').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (state !== 'manage' || !button || button.disabled) return;
  const { survivor, manage, track, aid, retire, release, scrap, craft, leader: appointment } = button.dataset;
  if (scrap || craft) {
    if (!atTable()) return;
    const item = SCRAP_ITEMS[scrap], recipe = CRAFT_RECIPES[craft];
    let message;
    if (item && materials.items[scrap] > 0) {
      materials.items[scrap]--;
      materials.metal += item.metal;
      message = `Recovered ${item.metal} metal.`;
    } else if (recipe && canCraft(recipe, materials) && (craft !== 'hatchet' || !materials.hatchet) && (craft !== 'ammo' || ammoNeeded())) {
      for (const [key, count] of Object.entries(recipe.cost)) materials[key] -= count;
      if (craft === 'hatchet') { materials.hatchet = true; message = 'Hatchet crafted. You can now cut timber trees.'; }
      else if (craft === 'ammo') { fill(); message = 'Ammo crafted and restocked.'; }
      else { supplies += recipe.output; message = `Crafted ${recipe.output} supplies.`; }
    }
    if (message) {
      $('community-status').textContent = message;
      play('buy');
      checkpoint();
      refreshCommunity();
    }
    return;
  }
  if (retire !== undefined) {
    const index = Number(retire), member = roster[index];
    if (campaignSlot === null || index === active || !member || member.health <= 0 || member.infectedUntil !== null) return;
    if (retirement !== index) {
      retirement = index;
      $('community-status').textContent = `Retire ${member.name} from this campaign and add them to Legacy?`;
    } else {
      const data = readCampaigns(), hp = member.health, previousLeader = leader;
      data.legacy.push(legacyProfile(member));
      member.health = 0; member.retired = true;
      if (leader === index) leader = null;
      if (checkpoint(data)) $('community-status').textContent = `${member.name} joined the Legacy Pool.`;
      else {
        member.health = hp; member.retired = false; leader = previousLeader;
        $('community-status').textContent = 'Could not save the retirement.';
      }
      retirement = null;
    }
    refreshCommunity();
    return;
  }
  if (survivor !== undefined) {
    selectSurvivor(Number(survivor));
    $('community-status').textContent = `Now controlling ${me.name}.`;
  } else if (track) {
    tracked = locations().find((place) => place.id === track);
  } else if (release && base?.id !== release) {
    claims.delete(release);
  } else if (appointment) {
    leader = active;
    $('community-status').textContent = `${me.name} appointed camp leader.`;
  } else if (aid) {
    const group = factions.groups.find(({ site }) => site.id === aid);
    if (group && group.lastAid !== clock.day && supplies >= DIPLOMACY.aidCost && group.people.some((person) => person.health > 0)) {
      supplies -= DIPLOMACY.aidCost;
      group.trust = Math.min(100, group.trust + DIPLOMACY.aidTrust);
      group.lastAid = clock.day;
      $('community-status').textContent = `${group.site.name} received your aid. ${factionStanding(group.trust)}.`;
    }
  } else if (manage && atBase()) {
    const upgrade = SHELTERS[level + 1];
    if (manage === 'upgrade' && upgrade && supplies >= upgrade.cost) {
      supplies -= upgrade.cost;
      level++;
      $('community-status').textContent = `${upgrade.name} built.`;
      play('buy');
    } else if (manage === 'recruit' && livingCount() < SHELTERS[level].beds && supplies >= COMMUNITY.recruitCost) {
      supplies -= COMMUNITY.recruitCost;
      const member = campaignSlot === null ? newSurvivor(roster) : profile(roster);
      roster.push(member);
      $('community-status').textContent = `${member.name} joined the community.`;
      play('buy');
    }
  }
  if (survivor !== undefined || manage || track || aid || appointment || release) {
    retirement = null;
    checkpoint();
    refreshCommunity();
  }
});

function menuText() {
  const best = save.best; $('sound').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; $('play-label').textContent = state === 'paused' ? 'Go on' : state === 'over' ? 'Try again' : 'Waves Mode';
  $('waves-description').hidden = state !== 'menu';
  $('campaign-open').hidden = state !== 'menu';
  $('campaign-exit').hidden = campaignSlot === null || !['over', 'paused'].includes(state);
  $('play').hidden = state === 'over' && campaignSlot !== null;
  $('menu').querySelector('h1').textContent = state === 'over' ? 'Community lost' : state === 'paused' ? 'Paused' : 'Lost Hope';
  $('lead').hidden = state === 'menu';
  $('lead').textContent = state === 'over' ? `Your last survivor fell on ${campaignSlot === null ? `wave ${n}` : `day ${clock.day}`}. The squad took down ${me.kills} zombies.` : state === 'paused' ? `${livingCount()} survivors · ${base?.name ?? 'No base claimed'}` : '';
  $('score').textContent = best ? `Best: wave ${best.wave}, ${best.kills} zombies` : '';
  $('how').innerHTML = input.mode === 'touch' ? 'Left thumb walks, right thumb looks. Push the stick up to run. Open <b>Community</b> to switch survivors and manage your base.' : input.mode === 'pad' ? 'Sticks walk and look. <b>RT</b> fire, <b>LT</b> aim, <b>X</b> reload, <b>Y</b> swap guns, <b>B</b> interact, <b>LB</b> run, <b>View / Select</b> community. In Community, use the <b>D-pad</b> and <b>A</b>.' : '<b>W A S D</b> walk, <b>Shift</b> run, <b>mouse</b> look and fire, <b>right button</b> aim, <b>R</b> reload, <b>Q</b> swap guns, <b>E</b> interact, <b>C</b> community, <b>Esc</b> pause.';
}
function begin(crew) {
  horde.clear();
  setTerrain(campaignSlot !== null);
  for (const model of companions.values()) model.dispose();
  companions.clear();
  for (const d of drops.splice(0)) scene.remove(d.g);
  stains.count = stain = 0;
  roster = crew ?? [];
  while (roster.length < COMMUNITY.starters) roster.push(newSurvivor(roster));
  active = 0;
  supplies = campaignSlot === null ? COMMUNITY.startingSupplies : 0;
  materials = newMaterials();
  gathered = {};
  felled = new Set();
  base = null;
  level = regroup = 0;
  elapsed = 0;
  clock = worldClock(0);
  leader = null;
  retirement = null;
  encounter = CAMPAIGN.firstEncounter;
  autosave = CAMPAIGN.autosaveGap;
  factions.reset();
  claims = new Set();
  activated = new Set();
  infestations = new Set(buildings().filter((site, i) => i % 3 !== 0).map((site) => site.id));
  if (campaignSlot !== null) for (const [i, id] of ['north-chapel', 'courier', 'loading'].entries()) {
    const post = BUILDINGS.find((site) => site.id === id);
    factions.station(factions.groups[i], post);
    infestations.delete(id);
  }
  $('crafting-tab').hidden = campaignSlot === null;
  communityTab('camp');
  looted = new Set();
  Object.assign(me, roster[active], { x: 3, z: 9, y: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, points: 0, cool: 0, reload: 0, kills: 0, heads: 0, shake: 0, bloom: 0, walk: 0, speed: 0, held: false });
  aimed = gained = gainT = beat = stepAt = 0;
  tracked = nearest(BASES);
  n = 0;
  queue = [];
  pause = COMMUNITY.firstWaveDelay;
  field.at = -1;
  arms.show(me.gun);
  enter('play');
  say('Find a shelter', 'Follow the marker to a claimable base');
}
function go() { if (state === 'over' && campaignSlot !== null) return; wake(); rest(false); if (state === 'paused') enter('play'); else begin(); if (input.mode === 'mouse') input.lock(); }
function stop() { if (state !== 'play') return; checkpoint(); enter('paused'); menuText(); rest(true); }
$('play').onclick = go; $('sound').onclick = () => { wake(); mute(!isMuted()); menuText(); };
function showSettings(open) {
  $('settings-panel').hidden = !open;
  $('settings-open').setAttribute('aria-expanded', open);
  $('menu').querySelector('.menu-actions').hidden = open;
  (open ? $('sound') : $('settings-open')).focus();
}
$('settings-open').onclick = () => showSettings(true);
$('settings-back').onclick = () => showSettings(false);
$('menu').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !$('settings-panel').hidden) {
    event.stopPropagation();
    showSettings(false);
  }
});
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && input.mode === 'mouse') stop(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

const earn = (p) => { me.points += p; gained += p; gainT = 1.2; }, panTo = (x, z) => { const a = Math.atan2(-(x - me.x), -(z - me.z)) - me.yaw; return -Math.sin(a) * .8; };
function nextWave() { n++; const w = wave(n); queue = w.list; health = w.health; pace = w.pace; gap = w.gap; next = .4; say(`Wave ${n}`, n === 3 ? 'Some of them can run' : n === 5 ? 'Something big is with them' : `${queue.length} of them`); play('wave'); }
function spawn(kind) {
  const spawns = campaignSlot === null ? SPAWNS : DISTRICT_SPAWNS;
  const far = spawns.map((s) => [s, Math.hypot(s[0] - me.x, s[1] - me.z)]).filter(([, d]) => d > 11).sort((a, b) => a[1] - b[1]).slice(0, 7);
  const [s] = far[Math.floor(Math.random() * far.length)];
  const position = { x: s[0] + (Math.random() - .5) * 2.4, z: s[1] + (Math.random() - .5) * 2.4 };
  if (campaignSlot !== null) push(position, .42, solids);
  return horde.add(kind, position.x, position.z, health, pace);
}

function hurt(z, damage = z.damage, bite = true) {
  if (state !== 'play' || regroup > 0 || bite && distanceTo(me, z) > 2.6) return;
  if (bite && me.infectedUntil === null) {
    me.infectedUntil = elapsed + INFECTION_SECONDS;
    say('Infected', `${me.name} has two days left`);
  }
  me.health = Math.max(0, me.health - damage * (level === 2 && atBase() ? COMMUNITY.defendedDamage : 1));
  me.calm = 0; me.shake = 1; play('hurt'); $('from').style.transform = `rotate(${(me.yaw - Math.atan2(-(z.x - me.x), -(z.z - me.z))) * 180 / Math.PI}deg)`; $('from').style.opacity = 1; navigator.vibrate?.(60);
  if (me.health <= 0) {
    if (me.infectedUntil !== null) turn(me);
    loseActive('was lost');
  }
}
function loseActive(cause) {
  me.health = 0;
  if (leader === active) leader = null;
  const next = roster.findIndex((member, index) => index !== active && member.health > 0);
  if (next >= 0) {
    const lost = me.name;
    selectSurvivor(next);
    regroup = COMMUNITY.regroupTime;
    say(`${lost} ${cause}`, `Now controlling ${me.name}`);
    return;
  }
  roster[active].health = 0;
  const b = save.best;
  if (campaignSlot === null && (!b || n > b.wave || n === b.wave && me.kills > b.kills)) save.best = { wave: n, kills: me.kills };
  play('over'); enter('over'); checkpoint(); menuText();
}
function turn(member) {
  if (campaignSlot === null || !member.look) return;
  const position = push({ x: me.x + 1.5, z: me.z + 1.4 }, .36, solids);
  const zombie = horde.add('walker', position.x, position.z, 86, 1);
  if (zombie) attachTurned(zombie, member.look);
}
function advanceWorld(dt) {
  const previousDay = clock.day;
  elapsed += dt;
  clock = worldClock(elapsed);
  if (clock.day !== previousDay) {
    const deliveries = factions.groups.filter((group) => factionStanding(group.trust) === 'Allied' && group.people.some((person) => person.health > 0)).length;
    const delivered = deliveries * DIPLOMACY.dailySupplies * (clock.day - previousDay);
    if (campaignSlot === null) {
      supplies += delivered;
      if (delivered) say('', `Allied deliveries · +${delivered} supplies`);
    }
    if (campaignSlot !== null) {
      materials.items.hardware += delivered + Math.max(0, claims.size - 1) * (clock.day - previousDay);
      if (delivered) say('', `Allied deliveries · +${delivered} broken hardware`);
      if (base && leader !== null) materials.sticks += CAMPAIGN.leaderSupplies * (clock.day - previousDay);
      for (const group of factions.groups) {
        if (!group.people.some((person) => person.health > 0) || (group.post && (clock.day % 3 !== 0 || distanceTo(me, group.post) < 25))) continue;
        const candidates = BUILDINGS.filter((site) => siteStatus(site) === 'Unclaimed' && distanceTo(me, site) > 24);
        if (candidates.length) factions.station(group, candidates[(clock.day + factions.groups.indexOf(group) * 7) % candidates.length]);
      }
      const vacant = BUILDINGS.filter((site) => siteStatus(site) === 'Unclaimed' && distanceTo(me, site) > 25);
      if (vacant.length) infestations.add(vacant[clock.day % vacant.length].id);
    }
  }
  for (const [index, member] of roster.entries()) {
    if (index === active || member.health <= 0 || member.infectedUntil === null || elapsed < member.infectedUntil) continue;
    turn(member);
    member.health = 0;
    if (leader === index) leader = null;
    say(`${member.name} died`, 'The infection ran its course');
  }
  if (me.infectedUntil !== null && elapsed >= me.infectedUntil) {
    turn(me);
    loseActive('turned');
  }
}
/** One bullet: the first wall or target on its way. */
function bullet(o, d, g) {
  let wall = d.y < 0 ? -o.y / d.y : Infinity; const ground = wall; for (const s of solids) wall = Math.min(wall, rayBox(o, d, s)); let best = Math.min(wall, g.range), who = null, head = false;
  for (const z of horde.list) { if (z.health <= 0 || z.rise < .35) continue; const a = rayBall(o, d, z.head.x, z.head.y, z.head.z, .155 * z.size), b = rayPost(o, d, z.x, z.z, .27 * z.size * z.wide, .05, 1.42 * z.size * Math.min(1, z.rise)); if (a < best) { best = a; who = z; head = true; } if (b < best - (head && who === z ? .25 : 0)) { best = b; who = z; head = false; } }
  for (const person of factions.people) {
    if (person.health <= 0) continue;
    const skull = rayBall(o, d, person.x, 1.665 * person.actor.height, person.z, .13);
    const torso = rayPost(o, d, person.x, person.z, HUMANS.radius, .05, 1.48 * person.actor.height);
    const hit = Math.min(skull, torso);
    if (hit < best) { best = hit; who = person; head = skull <= torso; }
  }
  return { t: best, who, head, wall: !who && wall <= g.range, ground: ground === wall };
}
function shoot(want) {
  const g = GUNS[me.gun], a = own(); if (me.cool > 0 || me.reload > 0) return; if (!a.clip) { if (a.spare) reload(); else { play('empty'); me.cool = .3; } return; }
  a.clip--; me.cool = g.every; arms.fire(); play(me.gun); burst.intensity = 40; me.bloom = Math.min(1, me.bloom + .35);
  cam.updateMatrixWorld(); const o = cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  if (input.mode !== 'mouse' && !bullet(o, f, g).who) { let best = input.mode === 'touch' ? .075 : .05, to = null; for (const z of horde.list) { if (z.health <= 0 || z.rise < .6) continue; for (const y of [z.head.y, 1.1 * z.size]) { V.set(y === z.head.y ? z.head.x : z.x, y, y === z.head.y ? z.head.z : z.z).sub(o); const l = V.length(); V.divideScalar(l); const q = V.angleTo(f); if (q < best && l < g.range && bullet(o, V, g).who === z) { best = q; to = V.clone(); } } } if (to) f.copy(to); } // thumbs get a little help
  const hits = new Map(), wide = g.spread * (me.trait.spread ?? 1) * (want.aim ? me.gun === 'shotgun' ? .75 : .15 : 1 + me.bloom * .9 + me.speed * .12);
  for (let i = 0; i < g.pellets; i++) { const q = Math.random() * 6.283, r = Math.sqrt(Math.random()) * wide; D.copy(f).addScaledVector(right, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r).normalize(); const h = bullet(o, D, g); V.copy(o).addScaledVector(D, h.t); if (h.who) { const w = hits.get(h.who) || { damage: 0, head: false, at: V.clone() }; w.damage += g.damage * (h.head ? 2.6 : 1) * (me.gun === 'shotgun' ? Math.max(.35, 1 - h.t / 32) : 1); w.head ||= h.head; hits.set(h.who, w); splash(V, g.pellets > 1 ? 4 : 9, h.head ? '#a3150f' : '#7a1510', 2.6, D); } else if (h.wall) splash(V, 4, h.ground ? '#4a4a40' : '#c9b07a', 1.6);
    if (i < 3) { const l = trails[trail]; trail = (trail + 1) % trails.length; W.copy(o).addScaledVector(right, want.aim ? 0 : .13).addScaledVector(up, -.12).addScaledVector(f, .7); l.m.position.copy(W).add(V).multiplyScalar(.5); l.m.scale.z = W.distanceTo(V); l.m.lookAt(V); l.t = .05; l.m.visible = true; } }
  for (const [z, h] of hits) {
    z.health -= h.damage;
    const marker = $('mark'); marker.className = h.head ? 'head' : ''; marker.style.opacity = 1;
    play(h.head ? 'head' : 'hit', panTo(z.x, z.z));
    if (z.group) {
      const previous = factionStanding(z.group.trust);
      z.group.trust = Math.max(-100, Math.min(DIPLOMACY.hostileTrust, z.group.trust - DIPLOMACY.attackPenalty));
      if (previous !== 'Hostile') say('', `${z.group.site.name} turned hostile`);
      continue;
    }
    z.hit = Math.min(1, z.hit + h.damage / 60 / z.size);
    if (z.health > 0) { earn(10); continue; }
    z.dead = .001; z.away = h.at.y > .9 ? 1 : -1; me.kills++; if (h.head) me.heads++;
    earn((h.head ? 40 : 0) + ({ walker: 60, runner: 80, brute: 250 })[z.kind]);
    spill(z.x, z.z, .55 * z.size); splash(h.at, 16, '#7a1510', 3.4, D);
    if (campaignSlot === null && Math.random() < (z.kind === 'brute' ? 1 : .07)) drop(z.x, z.z);
  }
  me.pitch += g.kick * (want.aim ? .6 : 1); me.yaw += (Math.random() - .5) * g.kick * .5;
}
function reload() { const g = GUNS[me.gun], a = own(); if (me.reload > 0 || a.clip === g.clip || !a.spare) return; me.reload = g.reload * (me.trait.reload ?? 1); play('reload'); }
function swap(id) { const list = Object.keys(GUNS).filter((k) => me.own[k]); id ??= list[(list.indexOf(me.gun) + 1) % list.length]; if (!me.own[id] || id === me.gun) return; me.gun = id; me.reload = 0; me.cool = .25; arms.show(id); }
function buy(s) {
  const has = me.own[s.kind], g = GUNS[s.kind], cost = has ? Math.round(s.cost / 2) : s.cost; if (me.points < cost || s.kind === 'health' && me.most >= 200) return play('no'); if (has && has.spare >= g.spare && has.clip === g.clip) return play('no');
  me.points -= cost; play('buy'); if (g) { me.own[s.kind] = { clip: g.clip, spare: g.spare }; swap(s.kind); } else if (s.kind === 'ammo') fill(); else { me.most += 25; me.health = me.most; }
}
const fill = () => { for (const [k, a] of Object.entries(me.own)) { a.spare = GUNS[k].spare; a.clip = GUNS[k].clip; } };

function infestBuildings() {
  for (const site of BUILDINGS) {
    if (!infestations.has(site.id)) continue;
    if (activated.has(site.id)) {
      if (!horde.list.some((zombie) => zombie.health > 0 && zombie.siteId === site.id)) {
        infestations.delete(site.id);
        activated.delete(site.id);
      }
      continue;
    }
    if (distanceTo(me, site) > 17 || horde.alive >= MAX - 2) continue;
    const count = site.tier;
    for (let i = 0; i < count; i++) {
      const position = push({ x: site.cx + (i - 1) * 1.7, z: site.cz - site.door * site.d * .28 }, .42, solids);
      const zombie = horde.add(i === 2 ? 'runner' : 'walker', position.x, position.z, 65, .93);
      if (zombie) Object.assign(zombie, { siteId: site.id, rise: 1 });
    }
    activated.add(site.id);
  }
}
function claimBuilding(building) {
  const occupant = occupying(building);
  if (occupant) factions.station(occupant, null);
  claims.add(building.id);
  const first = !base;
  if (first) base = building;
  tracked = building;
  say(first ? 'Base claimed' : 'Outpost claimed', building.name);
  play('buy');
  checkpoint();
}

function interact(use) {
  const campaign = campaignSlot !== null;
  const cache = !campaign && availableCaches().find((place) => distanceTo(me, place) < COMMUNITY.cacheRange);
  const site = !base && BASES.find((place) => distanceTo(me, place) < COMMUNITY.claimRange);
  const interior = buildings().find((building) => insideBuilding(building, me));
  const home = base && (base === interior || distanceTo(me, base) < COMMUNITY.claimRange);
  const shop = SHOPS.find((place) => distanceTo(me, place) < 2.3);
  const building = buildings().find((place) => distanceTo(me, place) < COMMUNITY.claimRange);
  const pickup = campaign && readyGathering().find((place) => distanceTo(me, place) < GATHER.range);
  const tree = campaign && GATHER_TREES.find((place) => !felled.has(place.id) && distanceTo(me, place) < GATHER.chopRange);
  const workbench = atTable();
  const key = input.mode === 'touch' ? '' : input.mode === 'pad' ? 'B · ' : 'E · ';
  let prompt = '', action = 'Use', blocked = false;
  if (interior && !looted.has(interior.id) && distanceTo(me, interior.loot) < COMMUNITY.cacheRange) {
    const found = Math.ceil(interior.stock / 2) + (me.trait.scavenging ?? 0);
    const item = SCRAP_ITEMS[interior.scrap];
    prompt = `Loot ${interior.name} <b>+${found} ${item.name.toLowerCase()}</b>`;
    action = 'Loot';
    if (use) {
      looted.add(interior.id);
      materials.items[interior.scrap] += found;
      earn(interior.stock * 55);
      say('', `Recovered ${found} ${item.name.toLowerCase()} · Scrap at the crafting table`);
      play('take');
      checkpoint();
    }
  } else if (pickup) {
    const item = pickup.scrap && SCRAP_ITEMS[pickup.scrap];
    const found = item ? GATHER.starterItems + (me.trait.scavenging ?? 0) : GATHER.sticks;
    prompt = item ? `Collect ${item.name.toLowerCase()}` : 'Collect sticks';
    action = 'Collect';
    if (use) {
      gathered[pickup.id] = clock.day;
      if (item) materials.items[pickup.scrap] += found;
      else materials.sticks += found;
      if (tracked?.id === pickup.id) tracked = table();
      say('', `Collected ${found} ${item ? item.name.toLowerCase() : 'sticks'}`);
      play('take');
      checkpoint();
    }
  } else if (cache) {
    const found = cache.supplies + (me.trait.scavenging ?? 0);
    prompt = `Scavenge ${cache.name} <b>+${found} supplies</b>`;
    action = 'Scavenge';
    if (use) {
      looted.add(cache.id);
      supplies += found;
      if (tracked === cache) tracked = base ?? nearest(BASES);
      say('', `Recovered ${found} supplies`);
      play('take');
    }
  } else if (site) {
    blocked = horde.list.some((z) => z.health > 0 && distanceTo(site, z) < COMMUNITY.claimThreatRange) ||
      factions.people.some((person) => person.health > 0 && factionStanding(person.group.trust) === 'Hostile' && distanceTo(site, person) < COMMUNITY.claimThreatRange);
    prompt = blocked ? 'Clear nearby threats to claim this shelter' : `Claim ${site.name} as base`;
    action = 'Claim';
    if (use && !blocked) {
      base = site;
      if (campaignSlot !== null) claims.add(site.id);
      tracked = campaign ? base : nearest(availableCaches()) ?? base;
      say('Base claimed', `${base.name} · Open Community to manage it`);
      play('buy');
      checkpoint();
    }
  } else if (building && !claims.has(building.id)) {
    const occupant = occupying(building);
    const needs = requirements(building);
    if (infestations.has(building.id) || horde.list.some((zombie) => zombie.health > 0 && insideBuilding(building, zombie))) needs.unshift('clear the infected');
    if (occupant && factionStanding(occupant.trust) !== 'Allied') needs.unshift(`${occupant.site.name} occupies it`);
    blocked = needs.length > 0;
    prompt = blocked ? `${building.name} · ${needs.join(' · ')}` : `Claim ${building.name}`;
    action = 'Claim';
    if (use && !blocked) claimBuilding(building);
  } else if (workbench) {
    prompt = 'Use Crafting Table';
    action = 'Craft';
    if (use) toggleCommunity('crafting');
  } else if (tree) {
    blocked = !materials.hatchet;
    prompt = blocked ? 'Craft a hatchet to cut this tree' : 'Cut tree for wood';
    action = 'Cut';
    if (use && !blocked) {
      felled.add(tree.id);
      materials.wood += GATHER.wood;
      if (tracked?.id === tree.id) tracked = table();
      say('', `Cut timber · +${GATHER.wood} wood`);
      play('step');
      checkpoint();
    }
  } else if (home) {
    prompt = `Manage ${base.name}`;
    action = 'Manage';
    if (use) toggleCommunity();
  } else if (shop) {
    const owned = me.own[shop.kind], cost = owned ? Math.round(shop.cost / 2) : shop.cost;
    prompt = shop.kind === 'health' && me.most >= 200 ? 'At maximum health' : `${owned ? shop.text + ' ammo' : shop.text} <b>${cost}</b>`;
    blocked = me.points < cost;
    action = 'Buy';
    if (use) buy(shop);
  }
  set('ask', prompt ? key + prompt : '');
  $('ask').className = prompt ? 'on' + (blocked ? ' poor' : '') : '';
  const button = document.querySelector('[data-do=use]');
  button.hidden = !prompt || blocked;
  if (button.textContent !== action) button.textContent = action;
}

function player(dt, w) {
  regroup = Math.max(0, regroup - dt);
  const slow = 1 - .55 * aimed; me.yaw -= w.look.x * slow; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - w.look.y * slow)); const s = Math.sin(me.yaw), c = Math.cos(me.yaw), top = (w.aim ? 2.4 : w.run && w.y < -.4 && !w.fire ? 6.3 : 4.1) * (me.trait.speed ?? 1), vx = (w.x * c + w.y * s) * top, vz = (-w.x * s + w.y * c) * top, k = Math.min(1, dt * 11); me.vx = (me.vx || 0) + (vx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (vz - (me.vz || 0)) * k;
  const bx = me.x, bz = me.z; me.x += me.vx * dt; me.z += me.vz * dt; for (const z of horde.list) if (z.health > 0 && z.rise >= 1) { const dx = me.x - z.x, dz = me.z - z.z, d = Math.hypot(dx, dz), r = .38 + .3 * z.size; if (d < r && d > .001) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); } } push(me, .38, solids); me.speed = Math.hypot(me.x - bx, me.z - bz) / dt; me.walk += me.speed * dt * 1.75;
  if (w.did.has('jump') && me.y === 0) me.vy = 4.6; me.y += me.vy * dt; me.vy -= 14 * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } if (me.y === 0 && me.walk - stepAt > Math.PI) { stepAt = me.walk; play('step'); }
  me.cool -= dt; me.bloom = Math.max(0, me.bloom - dt * 2.4); if (me.reload > 0) { me.reload -= dt; if (me.reload <= 0) { const g = GUNS[me.gun], a = own(), take = Math.min(g.clip - a.clip, a.spare); a.clip += take; a.spare -= take; me.reload = 0; } }
  if (w.fire && (GUNS[me.gun].auto || !me.held || input.mode === 'touch')) shoot(w); me.held = w.fire; if (w.did.has('reload') || !own().clip && me.cool <= -.1) reload(); if (w.did.has('swap')) swap(); [['gun1', 'pistol'], ['gun2', 'shotgun'], ['gun3', 'rifle']].forEach(([a, g]) => w.did.has(a) && swap(g));
  const infirmary = level >= 1 && atBase();
  me.calm += dt;
  if (me.calm > 4.5 && me.health < me.most) me.health = Math.min(me.most, me.health + (infirmary ? COMMUNITY.infirmaryRecovery : 14) * (me.trait.recovery ?? 1) * dt);
  if (infirmary) roster.forEach((member, index) => {
    if (index !== active && member.health > 0) member.health = Math.min(member.most, member.health + COMMUNITY.infirmaryRecovery * (member.trait.recovery ?? 1) * dt);
  });
  interact(w.did.has('use'));
  if (state !== 'play') return;
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t -= dt; d.g.rotation.y += dt * 2; d.g.position.y = .8 + Math.sin(time * 3) * .08; d.g.visible = d.t > 5 || Math.sin(d.t * 14) > 0; const got = Math.hypot(d.g.position.x - me.x, d.g.position.z - me.z) < 1.1; if (got) { play('take'); if (d.kind === 'ammo') { fill(); say('', 'Ammo filled'); } else { me.health = me.most; say('', 'Patched up'); } } if (got || d.t < 0) { scene.remove(d.g); drops.splice(i, 1); } }
}
function waves(dt) { if (pause > 0) { pause -= dt; if (pause <= 0) nextWave(); return; } next -= dt; if (queue.length && next <= 0 && horde.alive < MAX) { if (spawn(queue[0])) queue.shift(); next = gap; } if (!queue.length && !horde.alive) { pause = 7; if (n) { const recovered = COMMUNITY.waveSupplies + (leader === null ? 0 : 1); earn(100 + n * 20); supplies += recovered; say('Wave cleared', `+${recovered} supplies recovered`); } } }

function hud(dt) {
  set('destination', tracked ? tracked.name : 'Explore the town');
  set('distance', tracked ? `${Math.round(distanceTo(me, tracked))} m · ${tracked === base ? 'Home' : tracked.type ? siteStatus(tracked) : tracked.kind ?? (tracked.supplies ? 'Supply cache' : tracked.color ? 'Faction outpost' : 'Claimable shelter')}` : '');
  const interior = buildings().find((building) => insideBuilding(building, me));
  set('building-status', interior ? `${interior.name} · ${looted.has(interior.id) ? 'Looted' : 'Salvage inside'}` : '');
  const target = tracked === interior && tracked?.loot && !looted.has(tracked.id) ? tracked.loot : tracked;
  const heading = target ? Math.atan2(target.x - me.x, me.z - target.z) + me.yaw : 0;
  $('bearing').style.transform = `rotate(${heading}rad)`;
  set('clock', `Day ${clock.day} · ${clock.clock} · ${clock.phase}`);
  set('community', `<span>${escapeText(me.name)} · ${livingCount()} alive · ${supplies} supplies</span>${me.infectedUntil === null ? '' : `<span class="infection">Infected · ${infectionTime(me.infectedUntil - elapsed)} left</span>`}Community <kbd>C</kbd>`);
  const a = own(); if (!a) return; set('wave', n ? `Wave ${n}` : ''); set('left', n && pause <= 0 ? `${queue.length + horde.alive} left` : ''); gainT -= dt; if (gainT < 0) gained = 0; set('points', `<b>${me.points}</b><span>${gained ? '+' + gained : ''}</span>`); set('ammo', `<small>${GUNS[me.gun].name}</small><b>${me.reload > 0 ? '··' : a.clip}</b><span>${a.spare === Infinity ? '∞' : a.spare}</span>`); $('ammo').className = a.clip <= GUNS[me.gun].clip * .25 ? 'low' : '';
  const h = Math.ceil(me.health), key = h + '/' + me.most; if (shown.life !== key) { shown.life = key; const i = $('life').querySelector('i'); i.style.width = `${h / me.most * 100}%`; i.style.background = h / me.most > .5 ? '#7ed36b' : h / me.most > .25 ? '#f0b23c' : '#e2321c'; $('life').querySelector('span').textContent = h; }
  $('cross').style.setProperty('--gap', `${5 + (me.bloom * 9 + me.speed * 1.2) * (1 - aimed) + (me.gun === 'shotgun' ? 9 : 0)}px`); $('cross').style.opacity = aimed > .6 && me.gun !== 'shotgun' ? 0 : 1; for (const id of ['mark', 'from']) { const e = $(id), o = +e.style.opacity; if (o > 0) e.style.opacity = Math.max(0, o - dt * (id === 'mark' ? 5 : .9)); } $('touch').querySelector('[data-do=aim]').classList.toggle('held', input.aim); if (body.classList.contains('touching') !== (input.mode === 'touch')) body.classList.toggle('touching', input.mode === 'touch');
}

let wander = 0;
function step(dt) {
  const w = input.read(dt);
  if (['menu', 'paused', 'over'].includes(state)) {
    const settingsOpen = !$('settings-panel').hidden;
    if (settingsOpen && w.did.has('pause')) { showSettings(false); return; }
    if (w.did.has('previous') || w.did.has('following') || w.did.has('activate')) {
      const buttons = [...$('menu').querySelectorAll('button')].filter((button) => !button.closest('[hidden]'));
      const current = buttons.indexOf(document.activeElement);
      if (w.did.has('activate')) (buttons[current] ?? buttons[0])?.click();
      else {
        const direction = w.did.has('previous') ? -1 : 1;
        buttons[current < 0 ? 0 : (current + direction + buttons.length) % buttons.length]?.focus();
      }
      return;
    }
    if (settingsOpen) w.did.delete('start');
  }
  if (state === 'campaign') return;
  if (state === 'intro') {
    introTime += dt;
    if (w.did.has('pause') || introTime >= TRAIN_END) finishIntro();
    return;
  }
  if (state === 'manage') {
    if (w.did.has('community') || w.did.has('pause')) toggleCommunity();
    else if (w.did.has('previous')) focusCommunity(-1);
    else if (w.did.has('following')) focusCommunity(1);
    else if (w.did.has('activate')) document.activeElement?.click();
    return;
  }
  if (state === 'play' && w.did.has('community')) { toggleCommunity(); return; }
  if (w.did.has('pause')) { if (state === 'play') stop(); else if (state === 'paused' && input.mode === 'pad') go(); } else if (state !== 'play' && w.did.has('start') && document.activeElement?.id !== 'sound') go();
  if (state === 'paused') return;
  time += dt;
  aimed += ((state === 'play' && w.aim && me.reload <= 0 ? 1 : 0) - aimed) * Math.min(1, dt * 13);
  if (state === 'play') {
    advanceWorld(dt);
    if (state === 'play') player(dt, w);
    if (state === 'play') {
      if (campaignSlot === null) waves(dt);
      else {
        infestBuildings();
        if (elapsed >= encounter) {
          health = 65 + (clock.day - 1) * 4;
          pace = clock.light < .25 ? 1.12 : .9;
          if (horde.alive < CAMPAIGN.maxRoamers) spawn(clock.day >= 3 && Math.random() < .25 ? 'runner' : 'walker');
          encounter = elapsed + (clock.light < .25 ? CAMPAIGN.darkGap : CAMPAIGN.roamingGap);
        }
        if (elapsed >= autosave) checkpoint();
      }
    }
  }
  if (state === 'manage') return;
  if (state === 'menu') { wander += dt * .16; const g = { x: Math.cos(wander) * 8, z: Math.sin(wander) * 8 }; field.aim(g.x, g.z); if (horde.list.length < 9) { health = 60; pace = 1; const s = SPAWNS[Math.floor(Math.random() * SPAWNS.length)]; const z = horde.add(horde.list.length === 4 ? 'brute' : 'walker', s[0] * .55, s[1] * .55, 60, 1); if (z) push(z, .5, solids); } horde.step(dt, g, field, solids, {}); const a = time * .05 + .9; cam.position.set(Math.cos(a) * 15, 4.6 + Math.sin(time * .1), Math.sin(a) * 15); cam.lookAt(Math.cos(a + 1.9) * 7, 2.2, Math.sin(a + 1.9) * 7); push(V.copy(cam.position), .6, solids); cam.position.x = V.x; cam.position.z = V.z; }
  else { field.aim(me.x, me.z); horde.step(dt, me, field, solids, { bite: state === 'play' ? hurt : null, moan: (z) => { const d = Math.hypot(z.x - me.x, z.z - me.z); if (d < 30) play('moan', panTo(z.x, z.z), Math.min(1, 3.5 / (d + 1.5)), z.kind === 'brute'); } });
    me.shake = Math.max(0, me.shake - dt * 3); const low = state === 'over' ? Math.min(1.25, (me.fallen = (me.fallen || 0) + dt * 2.4)) : (me.fallen = 0), b = Math.min(1, me.speed / 4) * (1 - aimed * .8); cam.position.set(me.x, EYE + me.y + Math.abs(Math.sin(me.walk)) * -.045 * b - low, me.z); cam.rotation.set(me.pitch + Math.sin(time * 41) * .02 * me.shake, me.yaw + Math.sin(time * 37) * .02 * me.shake, Math.cos(me.walk) * .004 * b + low * .5 + me.shake * .03); }
  if (state === 'play') factions.step(dt, me, field, elapsed, clock.light, (person) => {
    if (state !== 'play') return;
    play('pistol', panTo(person.x, person.z), .5);
    hurt(person, HUMANS.damage, false);
  });
  const fov = 74 - aimed * (me.gun === 'rifle' ? 34 : 22) + (me.speed > 5 && state === 'play' ? 4 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); }
  arms.step(dt, { walk: me.walk, speed: me.speed, look: w.look, aiming: w.aim, reload: me.reload > 0 ? 1 - me.reload / (GUNS[me.gun].reload * (me.trait.reload ?? 1)) : 0, down: state === 'over' ? 1 : 0 });
  torch.intensity = state === 'menu' ? 0 : 22; D.set(0, 0, -1).applyQuaternion(cam.quaternion); torch.position.copy(cam.position).addScaledVector(V.set(1, 0, 0).applyQuaternion(cam.quaternion), .25); torch.position.y -= .2; torch.target.position.copy(cam.position).addScaledVector(D, 12); burst.position.copy(cam.position).addScaledVector(D, .9); burst.intensity = Math.max(0, burst.intensity - dt * 700);
  for (let i = 0; i < BITS; i++) { const q = bits[i]; if (q.t > 0) { q.t -= dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .02) { q.p.y = .02; q.v.set(0, 0, 0); } if (q.t <= 0) q.p.y = -9; } q.p.toArray(bitPos, i * 3); } bitGeo.attributes.position.needsUpdate = true; for (const l of trails) if (l.m.visible) { l.t -= dt; l.m.visible = l.t > 0; }
  const weak = state === 'play' ? 1 - me.health / me.most : state === 'over' ? 1 : 0; $('hurt').style.opacity = Math.max(weak > .45 ? (weak - .45) * 1.5 + .12 * Math.sin(time * 7) * weak : 0, me.shake * .7); if (state === 'play' && weak > .65 && (beat -= dt) < 0) { beat = .85; play('heart'); }
  if (state === 'play') hud(dt);
}
function size() { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = arms.cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); arms.cam.updateProjectionMatrix(); } addEventListener('resize', size);
function drawCompanions() {
  const visible = campaignSlot !== null && state === 'play';
  for (const model of companions.values()) model.root.visible = false;
  if (!visible) return;
  let order = 0;
  roster.forEach((member, index) => {
    if (index === active || member.health <= 0) return;
    const side = order % 2 ? -1 : 1, row = Math.floor(order++ / 2);
    const back = 1.8 + row * 1.1, spread = side * 1.55;
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw);
    const target = push({ x: me.x + sin * back + cos * spread, z: me.z + cos * back - sin * spread }, .32, solids);
    if (!companions.has(member.id)) {
      const model = character(member.look);
      model.root.position.set(target.x, 0, target.z);
      companions.set(member.id, model);
      scene.add(model.root);
    }
    const model = companions.get(member.id), position = model.root.position;
    if (distanceTo(position, me) > 12) position.set(target.x, 0, target.z);
    position.x += (target.x - position.x) * .09;
    position.z += (target.z - position.z) * .09;
    push(position, .32, solids);
    model.root.visible = distanceTo(position, me) > .75;
    model.root.rotation.y = me.yaw + Math.PI;
    model.pose(elapsed + index * .24, me.speed > 5 ? 'run' : me.speed > .4 ? 'walk' : 'idle');
  });
}
function draw() {
  if (state === 'intro') { intro.frame(R, introTime, cam.aspect); return; }
  const fieldVisible = state !== 'menu' && state !== 'campaign';
  const expanded = campaignSlot !== null && fieldVisible;
  town.roundOnly.visible = !expanded;
  campaignTerrain?.visuals.show(expanded, looted, siteStatus, { table: table(), gathered, felled, day: clock.day });
  drawCompanions();
  updateMarkers({ visible: fieldVisible, base, looted, time, campaign: expanded });
  factions.draw(fieldVisible);
  town.step(time, cam.position, fieldVisible ? clock.light : 0);
  R.clear(); R.render(scene, cam);
  if (state === 'play' || state === 'over') { R.clearDepth(); R.render(arms.scene, arms.cam); }
}
// ---- the clock. When a machine can't keep up, the picture gets a little coarser instead of slower
let slowFor = 0, manual = false; function tick(t) { requestAnimationFrame(tick); if (manual) return; const real = Math.min(.25, (t - last) / 1000 || .016); last = t; if (state === 'paused' || state === 'manage') { step(.016); return; } slowFor = real > .024 ? slowFor + real : Math.max(0, slowFor - real * .5); if (slowFor > 2.5 && ratio > .75) { ratio = Math.max(.75, ratio * .85); slowFor = 0; size(); } step(Math.min(.05, real)); if (state !== 'manage') draw(); }
size(); arms.show('pistol'); enter('menu'); menuText(); addEventListener('pointerdown', () => { if (state !== 'play') setTimeout(menuText); }); requestAnimationFrame(tick);
/** For the tests: look at the game, or run it by hand. */
const testWorld = () => ({ elapsed, clock, leader, groups: factions.groups.map(({ site, trust }) => ({ id: site.id, trust })) });
window.DW = { me, horde, get field() { return field; }, get solids() { return solids; }, input, cam, R, wave: () => n, state: () => state, go, stop, draw, bare: () => { town.step(time, cam.position); R.clear(); R.render(scene, cam); }, manual: (on) => (manual = on), step, spawnAt: (k, x, z, h = 80) => { const o = horde.add(k, x, z, h, 1); if (o) o.rise = 1; return o; }, skip: (to) => { horde.clear(); queue = []; n = to - 1; pause = .01; }, buy: (k) => buy(SHOPS.find((s) => s.kind === k)), hold: () => { pause = 1e9; queue = []; }, drop };
Object.assign(window.DW, { world: testWorld, advanceWorld });
