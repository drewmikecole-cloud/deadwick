// Lost Hope: combat, exploration and the community's run.
import * as T from '../vendor/three.module.js';
import { GUNS, KINDS, clear, wave, push, rayBox, rayBall, rayPost, Field, CAMPAIGN, COMMUNITY, SHELTERS, newSurvivor, worldClock, INFECTION_SECONDS, infectionTime, DIPLOMACY, factionStanding, relationOf, RELATIONS, firstImpression, MEET, HUMANS, CLAIM_LIMITS, claimRequirements, SCRAP_ITEMS, MATERIALS, RIFLES, CRAFT_RECIPES, GATHER, canCraft, newMaterials, SQUAD, MELEE, LONG_ARMS, GOODS, DAY_SECONDS, armorOf, givesText, roll, gunAt, noteOf, safeCode } from './rules.js';
import { solids as townSolids, SHOPS, SPAWNS, BASES, SAFEHOUSES, doorways, CACHES, BUILDINGS, DISTRICT_SPAWNS, coastalSite, insideBuilding, ARRIVAL_SALVAGE, STICK_PILES, GATHER_TREES, worktablePosition, campSpots, FOUNDER_SPOTS, GUN_SPOTS, SAFES, STRANGERS, TRADER_POSTS, CONTAINERS, LITTER, HARVEST, VEHICLES, lockerPosition, radioPosition } from './plan.js';
import { buildTown } from './town.js';
import { Zombies } from './zombies.js';
import { Arms } from './arms.js';
import { ACTIONS, keyName } from './bindings.js';
import { Input } from './input.js';
import { wake, play, engine, mute, isMuted, rest, score } from './sound.js';
import { distanceTo, drawCommunity, siteMarkers, wearName } from './community.js';
import { buildFactions } from './factions.js';
import { escapeText, profile, newCrew, legacyProfile, readCampaigns, writeCampaigns } from './campaign.js';
import { campaignMenu } from './campaign-menu.js';
import { trainIntro, TRAIN_END } from './train.js';
import { cruiseIntro, CRUISE_END } from './cruise.js';
import { character } from './characters.js';
import { portraits } from './portraits.js';
import { districts, townPainting } from './districts.js';
import { walk, spread, lookAt, drawNames, placeNames, drawCard, drawObituaries } from './squad.js';
import { lineup, inHand, wield } from './lineup.js';
import { contents, garmentIn, layout, roomFloor } from './interiors.js';
import { SHORE_LOOT, SITE_LOOT, UPPER_LOOT } from './field-loot.js';
import { STOREY_HEIGHT, upperStorey } from './storeys.js';
import { PACK, PACKS, RADIO_FIX, SIEGE, hasParts, packOf, radioReady, radioStock, routeOf, siegeOf, wear as wearOf } from './hordes.js';
import { BUILD, PIECES, affords, boxesOf, buildRadius, obstacle, payable, plan, snap, totalCost, touching } from './builds.js';
import { buildView, radioView } from './build-view.js';
import { RESCUE, TROUBLE, between, directions, indoorSpot, pickTrouble, remedy, streetSpot, wayFrom } from './encounters.js';
import { drawMap } from './town-map.js';
import { GRAVE, HEADSTONE, epitaph, gravePlot, newRemains, stirs } from './graves.js';
import { graveView } from './grave-view.js';
import { BAGS, STORE, bagFrom, capacity, countIn, nameOf, packRows, packSlots, put, roomFor, shelfOf, slotsFor, stackOf, take, takeKind } from './storage.js';
import { CAR_TYPES, DRIVE, carBoxes, drive, findCar, fromCar, gapTo, runs, toCar } from './cars.js';
import { carView, lockerView } from './car-view.js';
import { drawStorage } from './storage-page.js?v=inventory';
import { itemPictures } from './item-pictures.js';
import { ALLY, COURAGE, PERSONAS, decide, isChild, line, preyOf, settleNature } from './natures.js';
import { TALK, isWeapon, newNpc, wake as wakeNpc, witnessHurt, remember, packList, listing, count as npcHas } from './npc.js';
import { conversation } from './talk.js';
import { bond, relationship } from './relationships.js';
import { TRIBUTE, defenseScale } from './rules.js';
import { BASH, NOISE, canTakedown, hears, sees } from './stealth.js';
import { ACCESS, residential } from './rules.js';
import { carKeyPlace, entryWindow, houseKeyPlace, outerSite } from './plan.js';
import { accessId, carLocked, hasKey, houseKeyKind, opened, openedWindow } from './access.js';

const $ = (id) => document.getElementById(id), body = document.body, touch = matchMedia('(pointer: coarse)').matches, EYE = 1.66, MAX = touch ? 16 : 24;
const R = new T.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' }); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = !touch; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; let ratio = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75);
const renderPortraits = portraits(R);
const renderItem = itemPictures(R);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 1, .08, 900);
cam.rotation.order = 'YXZ';
const town = buildTown(scene, { low: touch }), roundSolids = townSolids(), roundField = new Field(roundSolids);
let solids = roundSolids, field = roundField, campaignTerrain = null;
let homeField = null; // the way to your base, for people sent back to it
let barred = solids, doors = [];
const horde = new Zombies(scene, touch ? 46 : 76, touch), arms = new Arms(), input = new Input($('view')), keyOf = (id) => input.bindings.label(id);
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
let stairTravel = null;
const upperRoom = () => me.upper && upperStorey(BUILDINGS.find(({ id }) => id === me.upper));
const floorHeight = () => {
  if (!stairTravel) return me.upper ? STOREY_HEIGHT : 0;
  const { start, end } = stairTravel.flight;
  return STOREY_HEIGHT * Math.max(0, Math.min(1, (me.z - start) / (end - start)));
};
const roomAt = (site, point) => layout(site).rooms.find(({ x0, x1, z0, z1 }) => point.x > x0 && point.x < x1 && point.z > z0 && point.z < z1);
const roomSites = new Map([...SAFEHOUSES, ...BUILDINGS].map((site) => [site.id, site]));
let state = 'menu', n = 0, queue = [], health = 0, pace = 1, gap = 1, next = 0, pause = 0, time = 0, aimed = 0, last = 0, beat = 0, stepAt = 0, shown = {}, gained = 0, gainT = 0;
let roster = [], active = 0, supplies = 0, base = null, level = 0, looted = new Set(), tracked = null, regroup = 0;
let relationships = {}, travelTime = 0;
const sharedFights = new WeakMap();
let usedNames = new Set();
/** Every name somebody in this campaign has had, also of those who left or died. */
const names_ = () => { for (const { name } of [...npcs, ...roster, ...obituaries]) usedNames.add(name); return usedNames; };
const relationTo = (person) => relationship(relationships, roster[active], person);
function fought(zombie, member) {
  if (campaignSlot === null) return;
  if (!sharedFights.has(zombie)) sharedFights.set(zombie, new Set());
  const fighters = sharedFights.get(zombie);
  if (fighters.has(member)) return;
  const fighting = member === roster[active] ? me : member;
  for (const ally of fighters) {
    const other = ally === roster[active] ? me : ally;
    if (other.health > 0 && distanceTo(fighting, other) < 16) bond(relationships, member, ally, 'fight');
  }
  fighters.add(member);
}
function travelTogether(dt, people) {
  if (people.length < 2) { travelTime = 0; return; }
  travelTime += dt;
  if (travelTime < 1) return;
  for (const [i, a] of people.entries()) for (const b of people.slice(i + 1)) {
    if (driving || distanceTo(a, b) < 9) bond(relationships, a === me ? roster[active] : a, b, 'travel', { seconds: travelTime });
  }
  travelTime = 0;
}
let elapsed = 0, clock = worldClock(0), leader = null;
let campaignSlot = null, intro = null, introTime = 0, encounter = 0, autosave = 0, retirement = null;
let relocation = null;
let claims = new Set(), infestations = new Set(), activated = new Set(), swept = new Set();
let roomReserves = new Map();
let materials = newMaterials(), gathered = {}, felled = new Set();
let builds = [], building = null, built = 0, planned = null, buildBoxes = [], rawField = null, poundAt = 0; // what the community has put up; what is being placed right now
const works = buildView(scene, townPainting);
let remains = [], digging = null; // the bodies and graves of those you lost
const cemetery = graveView(scene, townPainting), drawCars = carView(scene, townPainting), drawLocker = lockerView(scene, townPainting), drawRadio = radioView(scene, townPainting);
let packs = [], packCount = 0, nextPack = { swarm: Infinity, horde: Infinity }; // the dead that wander in numbers
let doorPositions = {};
let siege = null, nextSiege = Infinity, sieges = 0, gates = [], radioFixed = false, siegeGround = null; // gates: how whole each door of your base is, from 1 down to 0
let demand = null, nextTribute = null;
let cars = [], driving = null, riders = [], orbit = 0, tilt = 0, gnaw = 0, locker = [], leftovers = {}, storeAt = null; // leftovers: what did not fit in your pack, by where it lies
let nextMeeting = 0, nextCall = 0, callCount = 0, noteUntil = 0; // people in trouble
let npcs = [], strangers = [], traders = []; // everyone who can be talked to; strangers: the bodies of those who belong to no outpost
let obituaries = [], picked = 0, page = 'squad'; // who has died and how; who is picked in the menu; which of its pages is open
const stage = lineup(!touch);
let seed = 1, found = new Set(); // seed decides what is hidden where; found: places emptied, 'code:' notes read, 'open:' safes opened
const companions = new Map();
const set = (id, text) => { if (shown[id] !== text) { shown[id] = text; $(id).innerHTML = text; } }, say = (big, small = '') => { const e = $('say'); e.innerHTML = escapeText(big) + (small ? `<small>${escapeText(small)}</small>` : ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const enter = (s) => { state = s; body.className = (s === 'play' ? '' : s) + (input.mode === 'touch' ? ' touching' : '') + (building && s === 'play' ? ' building' : '') + (driving && s === 'play' ? ' driving' : ''); input.on = s === 'play'; $('community-panel').hidden = s !== 'manage'; $('squad-panel').hidden = s !== 'squad'; $('game-tabs').hidden = s !== 'squad' && s !== 'manage'; $('talk').hidden = s !== 'talk'; $('campaign-screen').hidden = s !== 'campaign'; $('intro').hidden = s !== 'intro'; $('community').setAttribute('aria-expanded', s === 'manage'); if (s !== 'play') { input.release(); document.exitPointerLock?.(); } }, own = () => me.own[me.gun];

const atBase = () => !!base && (distanceTo(me, base) <= COMMUNITY.homeRange || inBase(me));
const inBase = (point) => campaignSlot !== null && !!base && insideBuilding(base, point);
const bases = () => campaignSlot === null ? BASES : SAFEHOUSES;
const firstShelter = () => campaignSlot === null ? nearest(BASES) : SAFEHOUSES[0];
const livingCount = () => roster.filter((member, index) => (index === active ? me.health : member.health) > 0).length;
const availableCaches = () => CACHES.filter((cache) => !looted.has(cache.id));
const nearest = (places) => places.reduce((best, place) => !best || distanceTo(me, place) < distanceTo(me, best) ? place : best, null);
const buildings = () => campaignSlot === null ? [] : BUILDINGS;
const table = () => worktablePosition(base);
let lockerAt = null;
const lockerSpot = () => { if (lockerAt?.base !== base) lockerAt = { base, spot: lockerPosition(base) }; return lockerAt.spot; };
const atTable = () => campaignSlot !== null && distanceTo(me, table()) <= GATHER.benchRange;
const ammoNeeded = () => Object.entries(me.own).some(([gun, ammo]) => !GUNS[gun].melee && (ammo.clip < GUNS[gun].clip || ammo.spare < GUNS[gun].spare));
const atCurrentBase = (piece) => base && Math.hypot(piece.x - base.cx, piece.z - base.cz) <= buildRadius(base);
const beds = () => SHELTERS[level].beds + Math.min(BUILD.moreBeds, builds.filter((piece) => piece.type === 'bed' && atCurrentBase(piece)).length);
const lying = () => [...LITTER, ...HARVEST].filter(({ id }) => (gathered[id] ?? 0) < clock.day);
const readyGathering = () => [ARRIVAL_SALVAGE, ...STICK_PILES].filter(({ id }) => (gathered[id] ?? 0) < clock.day);
function gatheringLocations() {
  if (campaignSlot === null) return [];
  const nodes = [...callPlaces(), ...captivePlaces(), ...(demand ? [demandPlace()] : []), table(), ...readyGathering().map((spot) => ({ ...spot, kind: spot.scrap ? 'Salvage item' : 'Collect by hand' }))];
  if (materials.hatchet) nodes.push(...GATHER_TREES.filter((site) => !felled.has(site.id)).map((site) => ({ ...site, kind: 'Chop for wood' })));
  return nodes.map((node) => ({ kind: 'Workbench', ...node }));
}
const locations = () => [...bases(), ...(campaignSlot === null ? CACHES : gatheringLocations()), ...buildings(), ...factions.groups.map(({ site }) => site)];
const occupying = (site) => factions.groups.find((group) => group.post === site && group.people.some((person) => person.health > 0));
const siteStatus = (site) => claims.has(site.id) ? 'Claimed' : occupying(site) ? 'Occupied' : infestations.has(site.id) ? 'Infested' : 'Unclaimed';
const salvageStatus = (site) => outerSite(site) ? `${SITE_LOOT.get(site.id).filter(({ id }) => !found.has(id)).length} loose finds left` :
  looted.has(site.id) ? 'Looted' : 'Salvage available';
const strength = () => livingCount() - roster.filter((member) => member.captured && member.health > 0).length + level + (leader === null ? 0 : 1) + roster.filter((member, index) => {
  const survivor = index === active ? me : member;
  return survivor.health > 0 && !member.captured && LONG_ARMS.some((id) => survivor.own[id]);
}).length;
const requirements = (site) => claimRequirements(site, { level, living: livingCount(), strength: strength(), count: claims.size });
const others = () => campaignSlot === null ? [] : roster.filter((member, index) => index !== active && member.health > 0 && !member.captured);
/** Children who were hurt run off and lie low for a day. */
const absent = (member) => !!member.captured || (member.awayUntil ?? 0) > elapsed || riders.includes(member);
const present = () => others().filter((member) => !absent(member));
const whereabouts = (member) => absent(member) ? 'Hurt and hiding. Back tomorrow' : member.act === 'fight' ? 'Fighting' : ['hide', 'cower', 'shelter'].includes(member.act) ? 'Hiding from the dead' : member.order === 'follow' ? distanceTo(member, me) > 12 ? 'Catching up with you' : 'Following you' : inBase(member) ? 'At base' : 'Walking back to base';
const refreshCommunity = () => {
  drawCommunity({ roster, active, supplies, base, level, looted, tracked, position: me, home: atBase(), groups: factions.groups, day: clock.day, elapsed, leader, campaign: campaignSlot !== null, retirement, buildings: buildings(), beds: beds(), claims, siteStatus, salvageStatus, requirements, strength: strength(), gathering: gatheringLocations(), materials, stock: stock(), loads, remains, atTable: atTable(), ammoNeeded: ammoNeeded(), whereabouts, radioObjective: campaignSlot !== null ? radioTask() : null, demand });
  renderPortraits($('roster'));
  refreshMap(); refreshStorage();
};

function setTerrain(expanded) {
  if (expanded && !campaignTerrain) {
    const all = townSolids(true), fixed = Object.assign(all.filter(({ car }) => car === undefined), { half: all.half });
    campaignTerrain = { fixed, solids: fixed, field: new Field(fixed), visuals: districts(scene) };
  }
  if (expanded) layCars();
  solids = expanded ? campaignTerrain.solids : roundSolids;
  secureBase();
}
/** Parked cars are part of the ground everybody walks on. The one you drive is not. */
function layCars() {
  campaignTerrain.solids = Object.assign([...campaignTerrain.fixed, ...cars.filter((car) => car !== driving).flatMap(carBoxes)], { half: campaignTerrain.fixed.half });
  campaignTerrain.open = campaignTerrain.field = new Field(campaignTerrain.solids);
}
/** Hangs the doors of your base. Call it whenever the base changes. */
const doorId = (place, door) => place.id + ':' + door.edge;
const intactDoor = (place, i) => place !== base || (gates[i] ?? 1) > 0;
const doorGoal = (door) => !door.locked && door.manual === true;
const baseExposed = () => gates.includes(0) || doors.some((door) => door.held && !door.built && doorGoal(door));
function animateDoors(dt) {
  for (const door of doors) door.open += (Number(doorGoal(door)) - door.open) * Math.min(1, dt * 9);
}
function secureBase() {
  const expanded = campaignSlot !== null;
  const previous = new Map(doors.filter(({ id }) => id).map(({ id, open }) => [id, open]));
  const entrances = expanded ? [...SAFEHOUSES, ...BUILDINGS].flatMap((place) => {
    const locked = place !== base && houseLocked(place);
    return doorways(place).flatMap((door, i) => {
      if (!intactDoor(place, i)) return [];
      const id = doorId(place, door), manual = doorPositions[id], held = place === base;
      return [{ ...door, id, locked, house: place, manual, held, open: locked ? 0 : previous.get(id) ?? Number(manual === true) }];
    });
  }) : [];
  const raw = expanded ? campaignTerrain.solids : roundSolids, own = expanded ? builds : [];
  const builtGates = own.filter(({ type }) => type === 'gate').map((piece) => {
    const id = 'gate:' + piece.id, manual = doorPositions[id];
    return { ...boxesOf(piece)[0], id, manual, x: piece.x, z: piece.z, held: true, built: piece.id,
      open: previous.get(id) ?? Number(manual === true) };
  });
  const closed = entrances.filter((door) => !doorGoal(door));
  buildBoxes = [...closed, ...own.filter(({ type }) => type !== 'gate').flatMap(boxesOf), ...builtGates.filter((door) => !doorGoal(door))];
  if (expanded) {
    const terrain = buildBoxes.length ? Object.assign([...raw, ...buildBoxes], { half: raw.half }) : raw;
    solids = terrain;
    campaignTerrain.field = buildBoxes.length ? new Field(terrain) : campaignTerrain.open;
  }
  siegeGround = null; siege?.paths.clear();
  secureBase.ground = Object.assign([...raw, ...closed], { half: raw.half }); // without player-built defenses
  rawField = own.length ? new Field(secureBase.ground) : null;
  field = expanded ? campaignTerrain.field : roundField;
  barred = solids;
  homeField = null;
  if (expanded && base) {
    homeField = field.fork();
    const spot = campSpots(base)[0];
    homeField.aim(spot.x, spot.z);
  }
  doors = [...entrances, ...builtGates];
  factions.setTerrain(barred);
}
const spotFor = (member) => { const spots = campSpots(base); return spots[roster.indexOf(member) % spots.length]; };
function order(member, command) {
  member.order = command;
  member.stuck = 0;
  const mind = witsOf(member);
  mind.rounds = null;
  mind.restUntil = 0;
}
/** Everyone but you makes themselves at home. */
function settleIn() { for (const member of others()) order(member, 'base'); }
function homeActivity(member, people) {
  const mind = witsOf(member), anchor = spotFor(member);
  if (!inBase(member)) { mind.rounds = null; return anchor; }
  if (mind.rounds && (distanceTo(member, mind.rounds) < .48 || member.stuck > 1.5)) {
    mind.rounds = null;
    mind.restUntil = elapsed + 4 + roster.indexOf(member) % 5;
  }
  if (mind.rounds) return mind.rounds;
  if (elapsed < (mind.restUntil ?? 0)) return member;
  const nearby = campSpots(base).filter((spot) => distanceTo(member, spot) > 1.6 &&
    people.every((other) => other === member || distanceTo(other, spot) > .85 && witsOf(other).rounds !== spot) &&
    clear(member.x, member.z, spot.x, spot.z, solids, SQUAD.radius));
  if (nearby.length) return (mind.rounds = nearby[Math.floor(Math.random() * nearby.length)]);
  mind.restUntil = elapsed + 3;
  return member;
}
function moveSquad(dt) {
  const people = present(), followers = people.filter((member) => member.order === 'follow');
  if (!people.length) { if (!driving) travelTime = 0; return; }
  const lead = (stairTravel?.flight ?? upperRoom())?.lower ?? me;
  campaignTerrain.field.aim(lead.x, lead.z);
  for (const member of people) {
    if (mindDanger(member, people, dt)) continue;
    const following = member.order === 'follow', goal = following ? lead : homeActivity(member, people);
    walk(member, goal, dt, following
      ? { solids, field: campaignTerrain.field, stop: SQUAD.stop + followers.indexOf(member) * .45, fast: me.crouched ? 1.45 : 0 }
      : { solids, field: homeField, stop: .25, hurry: !inBase(member) });
    const route = following ? campaignTerrain.field : homeField;
    if (member.stuck > SQUAD.stuckTime && (following || !inBase(member)) && route?.dist[route.near(route.cell(member.x, member.z))] >= 0) {
      // wedged somewhere: catch up out of sight
      Object.assign(member, following ? push({ x: me.x + Math.sin(me.yaw) * 3, z: me.z + Math.cos(me.yaw) * 3 }, SQUAD.radius, solids) : goal, { stuck: 0 });
    }
    if (!member.moving && distanceTo(member, me) < 5) lookAt(member, me.x, me.z, dt);
  }
  spread(people, me, solids);
  if (!driving) travelTogether(dt, me.upper || stairTravel || me.speed < 1 ? [] : [me, ...followers.filter((member) => member.pace > .65 && distanceTo(member, me) < 9)]);
}
// ---- what your people do about the dead
const wits = new WeakMap(); // what they are thinking about; not saved
const witsOf = (member) => { if (!wits.has(member)) wits.set(member, { think: 0, plan: { act: 'none' }, cool: 0, blow: 0, reload: 0, quiet: 0, chat: 15 + Math.random() * 25 }); return wits.get(member); };
const closeTo = (member, people, persona, reach) => people.some((other) => other !== member && other.persona === persona && distanceTo(other, member) < reach);
const barks = []; let hush = 0;
/** Says something out loud, unless they or somebody else just did. */
function bark(member, kind, urgent = false) {
  const mind = witsOf(member), text = distanceTo(member, me) < 24 && line(member, kind);
  if (!text || mind.quiet > elapsed || !urgent && hush > elapsed) return;
  mind.quiet = elapsed + (urgent ? 5 : 11); hush = elapsed + 2.5;
  speak(member, text, kind);
}
/** Puts words over somebody's head: one of yours, or the body of a stranger. */
function speak(member, text, kind) {
  const old = barks.findIndex((one) => one.member === member); if (old >= 0) barks.splice(old, 1)[0].label.remove();
  const label = document.createElement('span'); label.className = kind; label.textContent = text; $('barks').append(label);
  barks.push({ member, label, until: elapsed + 2.2 + text.length * .035 });
}
function drawBarks() {
  if (barks.length) cam.updateMatrixWorld();
  for (let i = barks.length - 1; i >= 0; i--) {
    const { member, label, until } = barks[i];
    if (until < elapsed || member.health <= 0 || (member.npc ? !around(member) || !strangers.includes(member) : absent(member) || !roster.includes(member) || roster[active] === member)) { label.remove(); barks.splice(i, 1); continue; }
    V.set(member.x, isChild(member.npc ?? member) ? 1.5 : 1.95, member.z).project(cam);
    label.hidden = V.z > 1 || Math.abs(V.x) > 1.1;
    label.style.transform = `translate(${((V.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
  }
}
/** Lets one companion fight, hide or shelter. True when that is all they do this moment. */
function mindDanger(member, people, dt) {
  const mind = witsOf(member), nature = COURAGE[member.courage], side = inBase(member);
  mind.cool -= dt; mind.blow = Math.max(0, mind.blow - dt / .5); mind.reload -= dt; mind.think -= dt; mind.chat -= dt;
  member.calm = (member.calm ?? 9) + dt;
  if (member.calm > ALLY.calmAfter && member.health < member.most) member.health = Math.min(member.most, member.health + (ALLY.heal + (warmed(member) ? BUILD.warmth : 0) + (closeTo(member, people, 'caretaker', 6) ? ALLY.tend : 0)) * (member.trait.recovery ?? 1) * dt);
  if (mind.think <= 0 || mind.plan.foe?.health <= 0) {
    mind.think = .22;
    const reach = member.order === 'follow' && me.crouched ? 3 : 20;
    const foes = horde.list.filter((z) => z.health > 0 && z.rise >= 1 && (inBase(z) === side || z.siege && side && ['brave', 'steady'].includes(member.courage) && Math.hypot(me.x - base.cx, me.z - base.cz) < SIEGE.help) && distanceTo(member, z) < reach && (distanceTo(member, z) < 2 || clear(member.x, member.z, z.x, z.z, solids, .1))), before = mind.plan.act;
    mind.plan = member.order === 'follow' && distanceTo(member, me) > ALLY.giveUp ? { act: 'none' } : decide(member, foes, me, solids, { calm: closeTo(member, people, 'joker', 8) });
    // whoever is hiding stays put until the danger has really gone
    if (mind.plan.act === 'none' && ['hide', 'cower'].includes(before) && member.courage !== 'steady' && horde.list.some((z) => z.health > 0 && distanceTo(member, z) < ALLY.safe) && distanceTo(member, me) < ALLY.giveUp) mind.plan = { act: 'cower', foe: null };
    const { act, foe } = mind.plan;
    member.act = act; member.hide = ['hide', 'cower'].includes(act) && nature.force ? mind.plan.goal ?? member.hide : null;
    if (act !== 'none' && before === 'none') bark(member, act === 'fight' ? 'fight' : 'fear');
    else if (act === 'none' && before !== 'none' && !foe) bark(member, 'safe');
    if (member.persona === 'watchful' && foe && mind.plan.act !== 'cower') { const danger = foes.find((z) => distanceTo(me, z) < 9 && (-Math.sin(me.yaw) * (z.x - me.x) - Math.cos(me.yaw) * (z.z - me.z)) < 0); if (danger) bark(member, 'warn', true); }
  }
  if (mind.chat <= 0) { mind.chat = 28 + Math.random() * 30; if (member.act === 'none' && member.order === 'follow') bark(member, 'idle'); }
  const { act, foe, goal } = mind.plan;
  if (act === 'none') return false;
  const go = (to, stop) => walk(member, to, dt, { solids, field: campaignTerrain.field, stop, slack: .15, fast: nature.speed * (member.trait.speed ?? 1) });
  if (act !== 'fight') {
    if (act === 'cower') { member.moving = false; member.pace = member.stuck = 0; if (foe) lookAt(member, foe.x, foe.z, dt); } else go(goal, .4);
    return true;
  }
  // ---- fighting
  const d = distanceTo(member, foe), held = member.gun && GUNS[member.gun], ammo = held && member.own[member.gun], shoots = held && !held.melee && (ammo.clip > 0 || ammo.spare > 0);
  const zeal = nature.force * (member.persona === 'dreamer' ? 1 + Math.min(.4, member.record.kills * .02) : 1) * (closeTo(member, people, 'bold', 9) && member.courage !== 'scared' ? 1.15 : 1), pace = nature.pace * (member.persona === 'hothead' ? .75 : 1);
  if (shoots && d < ALLY.shotRange && clear(member.x, member.z, foe.x, foe.z, solids, .05)) {
    member.moving = false; member.pace = 0; mind.aims = elapsed + .3; lookAt(member, foe.x, foe.z, dt);
    if (mind.reload > 0) return true;
    if (!ammo.clip) { const take = Math.min(held.clip, ammo.spare); mind.reload = held.reload * 1.2; ammo.clip = take; ammo.spare -= take; return true; }
    if (mind.cool <= 0) {
      mind.cool = Math.max(.5, held.every * 2.2) * pace; ammo.clip--; play(member.gun);
      noise(held.quiet ? 'crossbow' : 'gunshot', member);
      if (Math.random() < .8 / (1 + d * .02) / (member.trait.spread ?? 1)) wound(foe, member, held.damage * Math.min(5, held.pellets) * .6 * zeal, Math.random() < .15);
    }
    return true;
  }
  if (d > ALLY.reach * .8) go(foe, ALLY.reach * .75); else { member.moving = false; member.pace = member.stuck = 0; lookAt(member, foe.x, foe.z, dt); }
  if (d < ALLY.reach && mind.cool <= 0) {
    const blade = GUNS[held?.melee ? member.gun : Object.keys(member.own).find((id) => GUNS[id].melee)];
    mind.cool = (blade?.every ?? .7) * 1.45 * pace; mind.blow = 1; play('swing');
    wound(foe, member, (blade?.damage ?? 16) * .8 * zeal, Math.random() < .12, .35);
  }
  return true;
}
/** A companion's hit. */
function wound(z, by, damage, head, shove = 0) {
  fought(z, by);
  z.health -= damage * (head ? 1.6 : 1); z.hit = Math.min(1, z.hit + damage / 60 / z.size);
  D.set(z.x - by.x, .1, z.z - by.z).normalize();
  W.set(z.x, head ? z.head.y : 1.15 * z.size, z.z); splash(W, 7, head ? '#a3150f' : '#7a1510', 2.4, D);
  if (shove) { z.x += D.x * shove / z.size; z.z += D.z * shove / z.size; push(z, .34, barred); if (z.kind !== 'brute') { z.swing = 0; z.cool = Math.max(z.cool, .3); } }
  if (distanceTo(me, z) < 25) play(head ? 'head' : 'hit', panTo(z.x, z.z));
  if (z.health <= 0) fell(z, by, head, W.clone());
}
/** One of the dead goes down for good: remember who did it. */
function fell(z, by, head, at) {
  z.dead = .001; z.away = at.y > .9 ? 1 : -1;
  const fallen = z.was && obituaries.find((entry) => entry.id === z.was && !entry.rest);
  by.record.kills++; if (head) by.record.heads++;
  if (fallen) { fallen.lying = true; fallen.rest = { by: by.name, day: clock.day }; say('Put down for good', `${fallen.name} can be buried now`); }
  if (z.was) { // the body stays, and this time it stays down
    let one = remains.find(({ id }) => id === z.was);
    if (!one) remains.push(one = newRemains({ id: z.was, name: fallen?.name ?? 'Somebody', look: z.look }, z, elapsed, { tapped: true }));
    Object.assign(one, { x: z.x, z: z.z, yaw: z.yaw, state: 'body', tapped: true, rises: null, sick: true, from: elapsed + GRAVE.fade });
  }
  spill(z.x, z.z, .55 * z.size); splash(at, 16, '#7a1510', 3.4, D);
}
/** One of the dead gets hold of a companion. */
function harm(member, z) {
  if (state !== 'play' || member.health <= 0 || absent(member) || distanceTo(member, z) > 2.6 || !clear(member.x, member.z, z.x, z.z, barred, .02)) return;
  const child = isChild(member);
  member.health -= z.damage * ALLY.harm * armorOf(member.look) * (member.persona === 'grump' ? .8 : 1) * (inBase(member) ? defenseScale(level) : 1);
  member.calm = 0;
  if (distanceTo(member, me) < 25) play('hit', panTo(member.x, member.z));
  bark(member, 'hurt', true);
  if (child) { // children are never killed or turned: they get away, but you are without them for a day
    if (member.health > 0) return;
    Object.assign(member, { health: Math.ceil(member.most * .4), awayUntil: elapsed + ALLY.away, act: 'none', moving: false });
    const spot = base ? spotFor(member) : me; member.x = spot.x; member.z = spot.z; if (base) member.order = 'base';
    say(`${member.name} got hurt and ran`, 'They will hide until tomorrow. Keep them closer');
    return;
  }
  if (member.infectedUntil === null && Math.random() < ALLY.bite) { member.infectedUntil = elapsed + INFECTION_SECONDS; say(`${member.name} was bitten`, 'They have two days left'); }
  if (member.health > 0) return;
  member.health = 0;
  bury(member, `Killed by ${{ walker: 'a walker', runner: 'a runner', brute: 'a brute' }[z.kind]}`);
  leaveBody(member, member, member.infectedUntil !== null);
  if (leader === roster.indexOf(member)) leader = null;
  say(`${member.name} was killed`, COURAGE[member.courage].force ? 'They went down fighting' : 'They needed you');
  checkpoint();
}
/** The way to you, or straight at the wall in between if there is no way around it. */
const hunting = { way(x, z, out) { field.way(x, z, out); if (!out.x && !out.z) rawField.way(x, z, out); return out; } };
let lastNoise = null, engineAt = 0, forcedDoors = {};
let soundTerrain = null;
const soundPaths = new Map(), idleTarget = { x: 0, z: 0, attack: false };
function noise(kind, source = me) {
  const radius = NOISE[kind], pulse = { x: source.x, z: source.z, attack: false, until: time + Math.max(5, radius / 2), kind, radius };
  if (source === me || source === driving) {
    if (!lastNoise || lastNoise.until <= time || lastNoise.radius <= radius) lastNoise = { ...pulse, until: time + 2.1 };
  }
  for (const zombie of horde.list) {
    if (zombie.health <= 0 || zombie.roomId && !zombie.roomAwake || !hears(zombie, pulse, radius, barred)) continue;
    const old = zombie.heard;
    if (!old || old.until <= time || radius >= old.radius || old.until - time < 3) zombie.heard = pulse;
  }
}
function soundRoute(target) {
  if (target.path) return target.path;
  if (target.attack !== false) return null;
  if (soundTerrain !== field) { soundPaths.clear(); soundTerrain = field; }
  const cell = field.cell(target.x, target.z);
  if (!soundPaths.has(cell)) {
    if (soundPaths.size >= 4) soundPaths.delete(soundPaths.keys().next().value);
    const path = field.fork();
    path.aim(target.x, target.z);
    soundPaths.set(cell, path);
  }
  return soundPaths.get(cell);
}
const investigate = (z, point) => distanceTo(z, point) > .95 ? point : Object.assign(idleTarget, { x: z.x, z: z.z });
/** Who a zombie is after: you, or whoever of yours is easier to reach. */
function seekPrey(z, goal) {
  const side = inBase(z);
  z.trader = null;
  if (z.roomId && !z.roomAwake) {
    const site = roomSites.get(z.siteId);
    const inRoom = (person) => distanceTo(z, person) < 18 &&
      roomAt(site, person)?.id === z.roomId && clear(z.x, z.z, person.x, person.z, barred, .08);
    if (site && !z.hit && !(!me.upper && !stairTravel && inRoom(me)) && !present().some(inRoom)) {
      z.prey = null;
      return Object.assign(idleTarget, { x: z.x, z: z.z });
    }
    z.roomAwake = true;
  }
  if (!z.call && campaignSlot !== null) {
    if (z.quick) z.speed = z.quick;
    let closest = 7;
    for (const trader of traders) {
      const distance = distanceTo(z, trader);
      if (trader.health <= 0 || distance >= closest || !clear(z.x, z.z, trader.x, trader.z, barred, .08)) continue;
      closest = distance;
      z.trader = trader;
    }
    if (z.trader) { z.alertUntil = time + 3; return z.trader; }
  }
  if (z.quick) z.speed = z.quick;
  if (campaignSlot !== null && !(z.mull > time)) { z.mull = time + .35; z.prey = preyOf(z, me, present().filter((member) => baseExposed() || inBase(member) === side), barred); }
  if (z.prey && z.prey.health > 0 && !absent(z.prey) && roster[active] !== z.prey) { z.alertUntil = time + 3; return z.prey; }
  z.prey = null;
  const caught = z.call && distanceTo(z, me) > 6 && strangers.find((body) => body.npc.id === z.call && around(body)); // still busy with whoever they had cornered
  z.busy = !!caught;
  if (caught) return caught;
  const spotted = !me.upper && !stairTravel && (sees(z, me, me.crouched, barred) ||
    !me.crouched && (inBase(me) && distanceTo(z, me) < 24 || distanceTo(z, me) < 13 && walled(z, me)));
  if (spotted) {
    z.alertUntil = time + 3;
    z.lastSeen = { x: me.x, z: me.z, until: time + 7, attack: false };
    if (z.pack && !(z.called > time)) callPack(z);
    return side ? me : goal;
  }
  if (z.heard?.until > time) return investigate(z, z.heard);
  if (z.lastSeen?.until > time) return investigate(z, z.lastSeen);
  const bound = siegeGoal(z) ?? packGoal(z);
  if (bound) return bound;
  if (campaignSlot === null && !me.crouched) return goal;
  return Object.assign(idleTarget, { x: z.x, z: z.z });
}
/** With you behind its doors, the dead gather outside the nearest one. */
function besieged() {
  if (!inBase(me) || baseExposed()) return me;
  const door = nearest(doors.filter((door) => door.held && !door.built && door.manual !== true));
  if (!door) return me; // no door left to stand behind
  return { x: door.x, z: door.z + door.edge * .9 };
}

// ---- swarms and hordes
const freeRoom = () => horde.max - PACK.keep - horde.list.length; // some places are kept for the dead inside buildings
function vanish(gone) { for (let i = horde.list.length - 1; i >= 0; i--) if (gone(horde.list[i])) { horde.free(horde.list[i]); horde.list.splice(i, 1); } }
/** One of them has seen you, and those around it notice. */
function callPack(z) {
  z.called = time + 3;
  for (const other of horde.list) if (other !== z && other.pack === z.pack && other.health > 0 && distanceTo(z, other) < PACK.call) other.heard = { x: me.x, z: me.z, attack: false, until: time + 8, kind: 'groan', radius: PACK.call };
}
function packGoal(z) {
  const pack = z.pack && packs.find(({ id }) => id === z.pack); if (!pack) return null;
  z.speed = Math.min(z.quick, PACK.slow); // they keep to the pace of the slowest
  return pack.points[pack.at];
}
/** Puts one of them somewhere around a place, if there is room and a way from there. */
function arrive(kind, place, spread, ground, playerGap = 24) {
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread, p = push({ x: place.x + Math.cos(a) * r, z: place.z + Math.sin(a) * r }, .45, barred);
    if (ground.dist[ground.cell(p.x, p.z)] < 0 || inBase(p) || distanceTo(p, me) < playerGap) continue;
    const z = horde.add(kind, p.x, p.z, 65 + (clock.day - 1) * 4, clock.light < .25 ? 1.12 : 1); if (!z) return null;
    return Object.assign(z, { rise: 1, quick: z.speed });
  }
  return null;
}
/** A swarm or a horde comes in out of the fog and walks through, whether it finds you or not. */
function startPack(kind) {
  const ground = campaignTerrain.field; ground.aim(me.x, me.z);
  const points = DISTRICT_SPAWNS.map(([x, z]) => ({ x, z })).filter((p) => ground.dist[ground.cell(p.x, p.z)] >= 0 && !inBase(p)), route = routeOf(points, me); if (!route) return null;
  const pack = { id: ++packCount, kind, start: route.start, points: route.points.map((p) => ({ ...p, attack: false })), at: 0, left: packOf(kind, clock.day, touch), until: elapsed + PACK.lasts, told: false, moan: 0, x: route.start.x, z: route.start.z };
  pack.size = pack.left.length; packs.push(pack); fillPack(pack);
  return pack;
}
function fillPack(pack) {
  while (pack.left.length && freeRoom() > 0) { const z = arrive(pack.left[0], pack.start, PACK.spread, campaignTerrain.field); if (!z) return; z.pack = pack.id; z.quick *= PACKS[pack.kind].pace; pack.left.shift(); }
}
function packStep(dt) {
  if (!testing() && !siege) for (const kind of ['horde', 'swarm']) if (elapsed >= nextPack[kind]) {
    const room = packs.length < 2 && !packs.some((pack) => pack.kind === kind);
    nextPack[kind] = elapsed + (room && startPack(kind) ? between(PACKS[kind].gap) : PACK.retry);
  }
  for (const pack of [...packs]) {
    const them = horde.list.filter((z) => z.pack === pack.id && z.health > 0), close = them.length ? Math.min(...them.map((z) => distanceTo(z, me))) : 999;
    if (them.length) { pack.x = them.reduce((sum, z) => sum + z.x, 0) / them.length; pack.z = them.reduce((sum, z) => sum + z.z, 0) / them.length; }
    if (pack.left.length && (pack.fill = (pack.fill ?? 0) - dt) <= 0) { pack.fill = 1; fillPack(pack); }
    if (them.filter((z) => distanceTo(z, pack.points[pack.at]) < PACK.arrive).length > them.length * .35) pack.at++;
    if (close < 60 && (pack.moan -= dt) <= 0) { pack.moan = 5 + Math.random() * 4; play('herd', panTo(pack.x, pack.z)); }
    if (!pack.told && close < PACK.warn) { pack.told = true; say(pack.kind === 'horde' ? 'A horde is coming' : 'A swarm is coming', `${them.length + pack.left.length} of them from the ${compass(pack)}. ${input.mode === 'mouse' ? `Crouch with ${keyOf('crouch')}` : 'Crouch'}, stay quiet and let them pass`); play('herd', panTo(pack.x, pack.z)); }
    if (pack.at < pack.points.length && elapsed < pack.until && (them.length || pack.left.length)) continue;
    // gone into the fog again; whoever is still after you stays
    vanish((z) => z.pack === pack.id && z.health > 0 && distanceTo(z, me) > 55 && !(z.alertUntil > time)); for (const z of horde.list) if (z.pack === pack.id) z.pack = null;
    packs.splice(packs.indexOf(pack), 1);
  }
}

// ---- your base under siege
const homeCrowd = () => present().filter(inBase);
/** The spot outside a door, with the way there: over whatever you have built, which they beat down. */
function siegeGoal(z) {
  if (!z.siege || siege?.phase !== 'attack') return null;
  z.speed = z.quick;
  const all = doorways(base);
  let at = baseExposed() ? 'in' : 0; if (at !== 'in') all.forEach((door, i) => { if (distanceTo(z, door) < distanceTo(z, all[at]) - 4) at = i; });
  if (!siege.paths.has(at)) {
    const spot = at === 'in' ? campSpots(base)[0] : { x: all[at].x, z: all[at].z + all[at].edge * .9 };
    siegeGround ??= new Field(secureBase.ground); const path = siegeGround.fork(); path.aim(spot.x, spot.z);
    siege.paths.set(at, { x: spot.x, z: spot.z, attack: false, path });
  }
  const goal = siege.paths.get(at); return z.goal = distanceTo(z, goal) > .95 ? goal : Object.assign(idleTarget, { x: z.x, z: z.z });
}
/** They are on their way. You have a little time, more of it with somebody at a working radio. */
function warnSiege(seconds = hasRadio() ? SIEGE.warn : SIEGE.late) {
  if (!base || siege) return;
  siege = { phase: 'warn', until: elapsed + seconds, left: siegeOf(sieges, touch), size: 0, inside: 0, paths: new Map(), before: tracked === base ? null : tracked?.id ?? null }; siege.size = siege.left.length;
  tracked = base; play('alarm');
  const guard = homeCrowd()[0], away = !atBase();
  say('Your base is in danger', `The dead reach ${base.name} in ${Math.round(seconds)} seconds${away ? '. Get back!' : ''}`);
  if (hasRadio()) note(`Radio · ${guard?.name ?? 'Lookout'}`, away ? `"A whole crowd of them is heading for ${base.name}! We cannot hold it alone. Come back!"` : `"A whole crowd of them is heading this way. Bar the doors!"`, `${siege.size} of the dead`);
  checkpoint();
}
function siegeStep(dt) {
  if (!siege) { if (base && !testing() && elapsed >= nextSiege) warnSiege(); return; }
  if (!base) { siege = null; return; }
  const left = siege.until - elapsed;
  if (siege.phase === 'warn') {
    if (left > 0) return;
    siege.phase = 'attack'; siege.until = elapsed + SIEGE.lasts; siege.fill = 0;
    for (const pack of packs) pack.until = 0; // make room: wanderers move on
    say('Siege', `${siege.size} of the dead are at ${base.name}`); play('wave');
  }
  // they keep coming until all of them are there
  if (siege.left.length && (siege.fill -= dt) <= 0) {
    siege.fill = 1.1;
    if (!siege.from) { siegeGround ??= new Field(secureBase.ground); const ground = siegeGround.fork(), door = doorways(base)[0]; ground.aim(door.x, door.z + door.edge * .9); siege.ground = ground; const [near, far] = SIEGE.at, reach = DISTRICT_SPAWNS.map(([x, z]) => ({ x, z })).filter((p) => ground.dist[ground.cell(p.x, p.z)] >= 0 && Math.hypot(p.x - base.cx, p.z - base.cz) > near); siege.from = reach.sort((a, b) => Math.hypot(a.x - base.cx, a.z - base.cz) - Math.hypot(b.x - base.cx, b.z - base.cz)).filter((p, i) => i < 3 || Math.hypot(p.x - base.cx, p.z - base.cz) < far).slice(0, 7); }
    const available = siege.from.filter((from) => distanceTo(me, from) > 16);
    for (let i = 0; i < 4 && siege.left.length && freeRoom() > 0; i++) {
      const from = available[Math.floor(Math.random() * available.length)];
      const z = from && arrive(siege.left[0], from, 4, siege.ground, 12);
      if (z) { z.siege = true; siege.left.shift(); }
    }
  }
  const them = horde.list.filter((z) => z.siege && z.health > 0);
  // hands on the doors
  let down = null;
  doorways(base).forEach((door, i) => {
    if (!intactDoor(base, i) || doorPositions[doorId(base, door)] === true) return;
    const at = them.filter((z) => !inBase(z) && Math.hypot(z.x - door.x, z.z - door.z - door.edge * .6) < SIEGE.reach); if (!at.length) return;
    gates[i] = Math.max(0, (gates[i] ?? 1) - wearOf(at.map(({ kind }) => kind), level) * dt);
    for (const z of at) if (!z.swing && Math.random() < dt * 1.4) { z.swing = 1; if (distanceTo(z, me) < 34) play('thud', panTo(z.x, z.z)); }
    if (!gates[i]) down = door;
  });
  if (down) { secureBase(); W.set(down.x, 1.2, down.z); splash(W, 34, '#7a5c3d', 3.6); noise('door', down); play('break'); say('A door is down', atBase() ? 'They are coming in!' : `They are getting into ${base.name}`); checkpoint(); }
  const within = them.filter(inBase);
  siege.inside = within.length && !inBase(me) ? siege.inside + dt : 0;
  if (siege.inside > SIEGE.overrun) { overrun(); return; }
  if (!them.length && !siege.left.length) endSiege(true); else if (elapsed >= siege.until) endSiege(false);
}
/** Nobody came back in time: they wreck what they find. */
function overrun() {
  let lost = 0; for (let i = locker.length - 1; i >= 0; i--) if (Math.random() < .4) { locker.splice(i, 1); lost++; }
  const gone = Math.ceil(supplies / 2); supplies -= gone;
  closeSiege(); say('Your base was overrun', `Lost ${lost} ${lost === 1 ? 'stack' : 'stacks'} from the locker${gone ? ` and ${gone} supplies` : ''}. Clear them out and repair the door`); play('over'); checkpoint();
}
function closeSiege() {
  if (tracked === base && siege.before) tracked = (siege.before === 'radio-task' ? radioTask() :
    locations().find(({ id }) => id === siege.before)) ?? base;
  for (const z of horde.list) z.siege = false; siege = null; nextSiege = elapsed + between(SIEGE.gap); nextPack.swarm = Math.max(nextPack.swarm, elapsed + 40); nextPack.horde = Math.max(nextPack.horde, elapsed + 90);
}
function endSiege(won) {
  const size = siege.size; closeSiege();
  if (!won) { say('The dead moved on', 'Check your doors before they come back'); checkpoint(); return; }
  sieges++; supplies += 3; earn(300 + size * 10); say('Siege broken', `${base.name} still stands · +3 supplies`); play('buy'); checkpoint();
}
/** A damaged door you stand at: its number, or -1. */
const doorToMend = () => base ? doorways(base).findIndex((door, i) => (gates[i] ?? 1) < .995 && distanceTo(me, door) < 2.5) : -1;
function mendDoor(i) {
  const have = stock(), cost = [SIEGE.repair, { metal: 2 }, { sticks: 4 }].find((one) => affords(one, have)); if (!cost) return false;
  const was = gates[i] ?? 1, door = doorways(base)[i]; if (!was && horde.list.some((z) => z.health > 0 && Math.hypot(z.x - door.x, z.z - door.z) < 1.3)) { say('', 'One of them is in the doorway'); return false; }
  spend(cost); gates[i] = Math.min(1, was + .5); if (!was) secureBase(); play('build'); noise('melee'); checkpoint(); return true;
}

// ---- the first task in a new base: its radio
const looseItems = () => { const all = { ...materials.items }; for (const { id, qty } of locker) if (id in all) all[id] += qty; return all; };
const radioHave = () => { const all = { ...materials }; for (const id of ['parts', 'metal']) all[id] += countIn(locker, id); return radioStock(all, looseItems()); };
/** Where the task sends you: to the nearest thing with parts in it, and then to the radio. */
function radioTask() {
  if (!base || hasRadio()) return null;
  const have = radioHave(), told = `${Math.min(have.parts, RADIO_FIX.parts)}/${RADIO_FIX.parts} parts · ${Math.min(have.metal, RADIO_FIX.metal)}/${RADIO_FIX.metal} metal`, it = { id: 'radio-task', name: 'Fix the radio' };
  if (radioReady(have)) return { ...it, kind: 'You have what it takes', ...radioPosition(base) };
  const useful = (id) => have.parts < RADIO_FIX.parts ? hasParts(id) : !!SCRAP_ITEMS[id]?.gives.metal;
  const lies = lying().filter(({ scrap }) => scrap && useful(scrap));
  const next = nearest(lies.length ? lies : [...SITE_LOOT.values()].flat().filter((spot) => !found.has(spot.id) && useful(spot.item)));
  return { ...it, kind: `${told} · ${next ? `${(SCRAP_ITEMS[next.scrap ?? next.item]?.name ?? 'Salvage')} ahead` : 'Search for electronics'}`, x: next?.x ?? base.cx, z: next?.z ?? base.cz };
}
function fixRadio() {
  if (!radioReady(radioHave())) return false;
  // takes apart as many phones and the like as it needs
  const order = Object.keys(SCRAP_ITEMS).sort((a, b) => (SCRAP_ITEMS[a].gives.parts ?? 9) - (SCRAP_ITEMS[b].gives.parts ?? 9)), total = (id) => materials[id] + countIn(locker, id);
  for (const what of ['parts', 'metal']) for (const id of order) while (total(what) < RADIO_FIX[what] && SCRAP_ITEMS[id].gives[what] && (materials.items[id] > 0 || countIn(locker, id) > 0)) { if (materials.items[id] > 0) materials.items[id]--; else takeKind(locker, id, 1); for (const [got, n] of Object.entries(SCRAP_ITEMS[id].gives)) materials[got] += n; }
  for (const [id, n] of Object.entries(RADIO_FIX)) { const own_ = Math.min(n, materials[id]); materials[id] -= own_; if (n > own_) takeKind(locker, id, n - own_); }
  radioFixed = true; if (tracked?.id === 'radio-task') tracked = base; nextCall = Math.max(nextCall, elapsed + RESCUE.callFirst); nextSiege = elapsed + between(SIEGE.first);
  play('radio'); earn(200); say('The radio works', 'People in trouble can reach you now, and your people can warn you'); note('Radio · A stranger', '"...anybody there? Listen. They walk in hordes now. When a crowd of them turns towards your place, get home and hold the doors."', 'Your base will be attacked from time to time'); checkpoint();
  return true;
}
function startRadioTask() { tracked = radioTask() ?? base; if (tracked !== base) note('First task', 'The radio in this place is broken. Fix it to hear who is out there and what is coming.', `Needs ${RADIO_FIX.parts} parts and ${RADIO_FIX.metal} metal. Phones and radios will do`); if (!testing()) nextSiege = elapsed + SIEGE.noRadio; }

// ---- hostile factions demanding supplies
const factionById = (id) => factions.groups.find(({ site }) => site.id === id);
const envoy = () => demand && factions.people.find(({ id }) => id === demand.envoy);
const demandPlace = () => ({ id: 'tribute-demand', name: 'Tribute demand', kind: 'Raiders at your base', x: demand.x, z: demand.z });
function cageAt(group) {
  const origin = group.post ? { x: group.post.x + 4.5, z: group.post.z + group.post.door * 2.8 } :
    { x: group.site.x + 2.9, z: group.site.z - 1.6 };
  return push(origin, 1.3, solids);
}
function captivePlaces() {
  return roster.filter((member) => member.health > 0 && member.captured).map((member) => {
    const group = factionById(member.captured);
    return { id: `captive-${member.id}`, name: `Rescue ${member.name}`, kind: group.site.name, member, group, ...cageAt(group) };
  });
}
const eligibleRaiders = () => factions.groups.filter((group) => factionStanding(group.trust) === 'Hostile' &&
  group.truceUntil <= elapsed && group.people.some(({ health }) => health > 0));
function startDemand(group = eligibleRaiders()[0]) {
  if (!base || level < 2 || demand || !group || !eligibleRaiders().includes(group)) return false;
  const door = doorways(base)[0], by = group.people.find(({ health }) => health > 0);
  const at = push({ x: door.x + 1.25, z: door.z + door.edge * 3.5 }, .45, solids);
  const [min, max] = TRIBUTE.supplies;
  demand = { faction: group.site.id, envoy: by.id, x: at.x, z: at.z, until: elapsed + TRIBUTE.wait,
    cost: min + Math.floor(Math.random() * (max - min + 1)), previous: tracked?.id };
  by.parley = true; Object.assign(by, at); identify(group, false);
  tracked = demandPlace();
  note(group.site.name, 'Send out your leader. Your camp is paying tribute from now on.', `${demand.cost} supplies demanded`);
  checkpoint();
  return true;
}
function finishDemand(result) {
  if (!demand) return;
  const group = factionById(demand.faction), by = envoy(), previous = demand.previous;
  if (result === 'pay' && supplies < demand.cost) return;
  let prisoner = null;
  if (result === 'pay') {
    supplies -= demand.cost;
    group.truceUntil = Math.max(group.truceUntil, elapsed + 60);
    say('Tribute paid', `Lost ${demand.cost} supplies. They’ll be back.`);
  } else if (result === 'refuse') {
    prisoner = present().filter((member) => inBase(member) || distanceTo(member, demand) < 9)
      .sort((a, b) => Number(isChild(a)) - Number(isChild(b)) || distanceTo(a, demand) - distanceTo(b, demand))[0];
    if (prisoner) {
      prisoner.captured = group.site.id;
      if (roster[leader] === prisoner) leader = null;
      say('Survivor taken prisoner', `${prisoner.name} is being held by ${group.site.name}`);
    } else {
      const seized = Math.min(supplies, demand.cost);
      supplies -= seized;
      say('Raiders searched your camp', seized ? `They seized ${seized} supplies` : 'They left empty-handed');
    }
  } else say('Raiders driven off', 'The tribute demand is over');
  const foughtBack = result === 'resist';
  by.parley = false;
  if (!foughtBack && by.health > 0) {
    const home = group.home ?? group.site;
    Object.assign(by, push({ x: home.x + by.side * 1.25, z: home.z + 1.4 }, HUMANS.radius, solids), { aim: .8, alert: 0 });
  }
  demand = null;
  if (prisoner) tracked = captivePlaces().find(({ member }) => member === prisoner);
  else if (tracked?.id === 'tribute-demand') tracked = (previous === 'radio-task' ? radioTask() : locations().find(({ id }) => id === previous)) ?? base;
  nextTribute = elapsed + between(TRIBUTE.gap);
  closeTribute();
  checkpoint();
}
function tributeStep() {
  if (!base || level < 2) return;
  if (demand) {
    if (!envoy() || envoy().health <= 0) finishDemand('resist');
    else if (elapsed >= demand.until) finishDemand('refuse');
  } else if (!testing() && !siege) {
    nextTribute ??= elapsed + between(TRIBUTE.first);
    if (elapsed >= nextTribute && !startDemand()) nextTribute = elapsed + between(TRIBUTE.gap);
  }
}
function openTribute() {
  if (!demand) return;
  if (leader !== active) {
    say('They want your leader', leader === null ? 'Appoint a camp leader in Camp first' : `Switch to ${roster[leader].name} to negotiate`);
    return;
  }
  $('tribute-title').textContent = factionById(demand.faction).site.name;
  $('tribute-details').textContent = `“Your camp pays us from now on. Hand over ${demand.cost} supplies or we take somebody.” You have ${supplies} supplies.`;
  $('tribute-pay').textContent = `Pay ${demand.cost} supplies`;
  $('tribute-pay').disabled = supplies < demand.cost;
  $('tribute-refuse').textContent = supplies < demand.cost ? 'Cannot pay' : 'Refuse tribute';
  const by = envoy(), yaw = Math.atan2(me.x - by.x, me.z - by.z);
  cam.position.set(me.x, EYE, me.z);
  cam.rotation.set(-.09, yaw - .28, 0);
  enter('tribute');
  $('tribute-dialog').hidden = false;
  $('tribute-leave').focus();
}
function closeTribute() {
  if (state !== 'tribute') return;
  $('tribute-dialog').hidden = true;
  enter('play');
  if (input.mode === 'mouse') input.lock();
}
$('tribute-pay').onclick = () => finishDemand('pay');
$('tribute-refuse').onclick = () => finishDemand('refuse');
$('tribute-leave').onclick = closeTribute;
function freeCaptive(spot) {
  const { member } = spot;
  delete member.captured;
  Object.assign(member, push({ x: me.x + .8, z: me.z + .6 }, SQUAD.radius, solids), { order: 'follow', awayUntil: 0 });
  if (tracked?.id === spot.id) tracked = base;
  say('Prisoner rescued', `${member.name} is back with your community`);
  checkpoint();
}

const testing = () => campaignSlot === 'test';
const placeFounders = () => others().forEach((member, i) => Object.assign(member, { x: FOUNDER_SPOTS[i][0], z: FOUNDER_SPOTS[i][1], yaw: Math.PI, order: 'follow' }));

// ---- people to talk to
function populate() {
  npcs = []; traders = [];
  if (campaignSlot === null) return;
  const add = (id, given) => { npcs.push(newNpc(seed, id, { taken: names_(), ...given })); names_(); }
  for (const { id, role, faction = null, x, z } of STRANGERS) add(id, { role, faction, x, z });
  for (const person of factions.people) add(person.id, { role: person.id === 'exchange-1' ? 'trader' : 'guard', faction: person.group.site.id, stationed: true, look: person.look });
}
/** Gives a body to everyone who has none at an outpost. */
function meet() {
  for (const { actor } of strangers) actor.dispose();
  strangers = npcs.filter(({ stationed, gone }) => !stationed && !gone).map(embody);
  for (const body of strangers) if (body.npc.role === 'trader') keepTraderInside(body, body.npc);
}
function keepTraderInside(body, npc) {
  const post = body.group?.post ?? roomSites.get(TRADER_POSTS[npc.id]);
  if (!post) return;
  if (body.group) body.holdPost = true;
  if (insideBuilding(post, body)) return;
  const spot = campSpots(post).at(-1);
  Object.assign(body, spot);
  if (!body.group) Object.assign(npc, spot);
}
function embody(npc) {
  const actor = character(npc.look);
  scene.add(actor.root);
  return { npc, actor, x: npc.x, z: npc.z, health: npc.health ?? HUMANS.health, yaw: 0 };
}
const around = (body) => body.health > 0 && !body.npc?.gone && !((body.npc?.awayUntil ?? 0) > elapsed);
const mindOf = (body) => body.npc ?? npcs.find(({ id }) => id === body.id);
const bodies = () => campaignSlot === null ? [] : [...strangers, ...factions.people].filter((body) => around(body) && mindOf(body));
const bodyOf = (npc) => bodies().find((body) => mindOf(body) === npc);
/** What you own, as something to trade from. Weapons are your own; the rest belongs to the community. */
const wallet = {
  count: (id) => isWeapon(id) ? me.own[id] ? 1 : 0 : id === 'supplies' ? supplies : materials.goods[id] ?? materials.items[id] ?? materials[id] ?? 0,
  last: (id) => Object.keys(me.own).length < 2 && !!me.own[id],
  add(id, n) {
    if (isWeapon(id)) {
      const g = GUNS[id];
      if (n > 0) me.own[id] = { clip: g.clip, spare: g.spare === Infinity ? Infinity : Math.ceil(g.spare / 4) };
      else { delete me.own[id]; if (me.gun === id) swap(Object.keys(me.own)[0]); }
    } else if (id === 'supplies') supplies += n;
    else { const shelf = id in materials.goods ? materials.goods : id in materials.items ? materials.items : materials; shelf[id] += n; }
  },
};
function compass(point) {
  const names = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  return names[Math.round(Math.atan2(point.x - me.x, me.z - point.z) / (Math.PI / 4) + 8) % 8];
}
/** The live game, as far as one conversation is concerned. */
function worldFor(npc) {
  const group = factions.groups.find(({ site }) => site.id === npc.faction), body = bodyOf(npc) ?? me, g = GUNS[me.gun];
  const near = bodies().filter((other) => other !== body && distanceTo(other, body) < TALK.earshot).map(mindOf);
  return {
    day: clock.day, clock: `${clock.clock}, ${clock.phase.toLowerCase()}`, player: me.name, weapon: g.name, firepower: g.melee ? .6 : LONG_ARMS.includes(me.gun) ? 2.2 : 1.4,
    squad: others().filter((member) => distanceTo(member, body) < 12).length, allies: near.filter(({ faction }) => faction && faction === npc.faction).length, witnesses: near, nearby: near.map(({ name }) => name),
    trust: group?.trust ?? 0, standing: factionStanding(group?.trust ?? 0), relation: relationOf({ met: true, trust: group?.trust ?? 0 }), factionName: group?.site.name ?? 'nobody', truce: !!group && group.truceUntil > elapsed,
    room: livingCount() < beds(), wallet, rapport: relationTo(npc),
    facts: factions.groups.map(({ site, post, trust, people }) => { const place = post ?? site; return { name: site.name, about: site.detail, where: people.every(({ health }) => health <= 0) ? 'wiped out' : `${Math.round(distanceTo(me, place))} meters ${compass(place)}${post ? `, at ${post.name}` : ''}`, standing: factionStanding(trust), trust }; }),
    addTrust(by) { if (group) group.trust = Math.max(-100, Math.min(100, group.trust + by)); },
    passage() { if (group) group.truceUntil = elapsed + DAY_SECONDS; },
    breakTruce() { if (group) group.truceUntil = 0; },
    away() { npc.awayUntil = elapsed + DAY_SECONDS; },
  };
}
/** A stranger becomes one of yours, with their own face, weapons and whatever they carried. */
function takeIn(npc) {
  const body = bodyOf(npc) ?? me, carried = packList((id) => npcHas(npc, id)), arms = carried.filter(({ item }) => isWeapon(item)).map(({ item }) => item);
  const child = isChild(npc);
  if (!child && !arms.some((id) => GUNS[id].melee)) arms.push('bat');
  const spareFor = (id) => GUNS[id].spare === Infinity ? Infinity : Math.ceil(GUNS[id].spare / 4);
  const member = { ...newSurvivor(roster), id: npc.id + '-' + seed, socialId: npc.id, name: npc.name, look: npc.look, courage: npc.courage, persona: npc.persona, gun: arms[0] ?? null, own: Object.fromEntries(arms.map((id) => [id, { clip: GUNS[id].clip, spare: spareFor(id) }])), record: { kills: 0, heads: 0, since: clock.day }, x: body.x, z: body.z, yaw: Math.atan2(body.x - me.x, body.z - me.z), order: 'follow' };
  for (const { item, qty } of carried) if (!isWeapon(item)) wallet.add(item, qty);
  npc.items = {}; npc.gone = true; npc.joined = member.id; if (npc.call) forgetCall(npc);
  strapOn(member); roster.push(settleNature(member));
}
const talk = conversation({
  worldFor, joins: takeIn, sendOff, renderPortraits, changed: () => checkpoint(),
  bondWith(person, kind, topic) { return bond(relationships, roster[active], person, kind, { day: clock.day, topic }); },
  orderMate(member) { order(member, member.order === 'follow' ? 'base' : 'follow'); },
  canOrderMate: () => !!base,
  closed() { meet(); checkpoint(); enter('play'); rest(false); if (input.mode === 'mouse') input.lock(); },
});
function talkTo(body, member = false) {
  if (!body) return;
  me.yaw = Math.atan2(me.x - body.x, me.z - body.z); me.pitch = 0;
  body.yaw = me.yaw + (member ? Math.PI : 0);
  if (member) Object.assign(body, { moving: false, pace: 0, act: 'none' });
  if (body.model) body.model.rotation.y = body.yaw;
  Object.assign(me, { vx: 0, vz: 0, speed: 0 });
  cam.position.set(me.x, EYE, me.z); cam.rotation.set(distanceTo(me, body) < 4 ? -.09 : 0, me.yaw - (innerWidth > 580 ? .38 : 0), 0); // leaves the right of the picture to the conversation
  if (!member) identify(factions.groups.find(({ site }) => site.id === mindOf(body).faction), false);
  enter('talk');
  return talk.open(member ? body : mindOf(body), member);
}
function hurtStranger(body) {
  witnessHurt(body.npc, clock.day);
  body.npc.health = body.health;
  for (const other of worldFor(body.npc).witnesses) { other.rep = Math.max(-100, other.rep - 15); remember(other, 'saw', `You saw the player attack ${body.npc.name}`, clock.day); }
  if (body.npc.faction) worldFor(body.npc).addTrust(-DIPLOMACY.attackPenalty);
  if (body.health <= 0) { body.npc.gone = true; say('', `${body.npc.name} is dead`); } else { body.npc.awayUntil = elapsed + DAY_SECONDS; say('', `${body.npc.name} ran for it`); }
}
function fightTraders() {
  traders = [...strangers, ...factions.people].filter((body) => around(body) && !body.parley && mindOf(body)?.role === 'trader');
  for (const trader of traders) {
    keepTraderInside(trader, mindOf(trader));
    trader.defending = null;
    if (distanceTo(trader, me) >= 85) continue;
    const reach = trader.group ? 10 : 1.85;
    let target = null, best = reach;
    for (const z of horde.list) {
      if (z.health <= 0 || z.rise < .6) continue;
      const d = distanceTo(z, trader);
      if (d >= best || !clear(trader.x, trader.z, z.x, z.z, barred, .08)) continue;
      target = z;
      best = d;
    }
    trader.defending = target;
    if (!target) continue;
    trader.yaw = Math.atan2(target.x - trader.x, target.z - trader.z);
    if ((trader.defendAt ?? 0) > time) continue;
    trader.defendAt = time + (trader.group ? 1.8 : 1.25);
    const damage = trader.group ? 28 : 25;
    target.health -= damage;
    target.hit = Math.min(1, target.hit + .35);
    play(trader.group ? 'pistol' : 'hit', panTo(trader.x, trader.z), .5);
    if (trader.group) noise('gunshot', trader);
  }
}
function biteTrader(trader, zombie) {
  trader.health = Math.max(0, trader.health - zombie.damage);
  if (trader.npc) {
    trader.npc.health = trader.health;
    if (!trader.health) trader.npc.gone = true;
  }
  if (!trader.health) checkpoint();
}
function drawStrangers(visible) {
  for (const body of strangers) {
    const { actor, npc } = body, d = distanceTo(body, me);
    actor.root.visible = visible && around(body) && d < 70;
    if (!actor.root.visible) continue;
    if (!body.defending && d < 7) body.yaw = Math.atan2(me.x - body.x, me.z - body.z);
    actor.root.position.set(body.x, 0, body.z);
    actor.root.rotation.y = body.yaw;
    const swing = body.defending && 1 - ((body.defendAt ?? 0) - time) / 1.25;
    if (body.defending && swing >= 0 && swing < .55) { actor.pose(time, 'strike', swing / .55); continue; }
    actor.pose(performance.now() / 1000 + npc.name.length, npc.call && !npc.call.helped && npc.call.kind !== 'hungry' ? 'cower' : 'idle');
  }
}

// ---- people in trouble: met in the street, or heard over the radio in your base
const inTrouble = () => npcs.filter(({ call, gone }) => call && !gone);
const hasRadio = () => !!base && (radioFixed || builds.some((piece) => piece.type === 'radio' && atCurrentBase(piece)));
/** Whoever you have heard from, as places to go to. Only a map can tell you where that is. */
const callPlaces = () => materials.map ? inTrouble().filter(({ call }) => call.heard && !call.helped).map(({ id, name, x, z }) => ({ id, name: `${name} needs help`, kind: 'Call for help', x, z })) : [];
const forgetCall = (npc) => { if (tracked?.id === npc.id) tracked = base ?? firstShelter(); for (const z of horde.list) if (z.call === npc.id) z.call = null; };
function removeStranger(npc) {
  const i = strangers.findIndex((body) => body.npc === npc);
  if (i >= 0) strangers.splice(i, 1)[0].actor.dispose();
  npc.gone = true; forgetCall(npc); npcs = npcs.filter((one) => one !== npc);
}
/** A card that stays for a while, for messages too long to shout. */
function note(title, text, detail = '') { $('radio-note').innerHTML = `<b>${escapeText(title)}</b>${escapeText(text)}${detail ? `<small>${escapeText(detail)}</small>` : ''}`; $('radio-note').hidden = false; noteUntil = elapsed + 16; }
/** Puts somebody in trouble somewhere in town. over: they have a radio. Returns them, or null if there is no good place. */
function encounter_({ over = false, kind = null } = {}) {
  campaignTerrain.field.aim(me.x, me.z);
  const id = `call-${++callCount}`, vacant = BUILDINGS.filter((site) => !['Claimed', 'Occupied'].includes(siteStatus(site)) && distanceTo(me, { x: site.cx, z: site.cz }) > 35 && !inTrouble().some(({ call }) => call.site === site.id));
  const place = over ? vacant[Math.floor(Math.random() * vacant.length)] : null;
  const child = Math.random() < RESCUE.childOdds && kind !== 'siege', trouble = kind ?? pickTrouble(child, over), spot = over ? place && indoorSpot(place, trouble) : streetSpot(me, { solids, field: campaignTerrain.field, buildings: [...BUILDINGS, ...SAFEHOUSES], avoid: [...bodies(), ...(base ? [{ x: base.cx, z: base.cz }] : [])] });
  if (!spot) return null;
  const gift = [['food', 2], ['bandage', 2], ['ammo', 1], ['parts', 3], ['cloth', 3], ['snack', 3]][Math.floor(Math.random() * 6)], needs = { wounded: [{ item: 'medicine', qty: 1, why: 'is bleeding' }], hungry: [{ item: 'food', qty: 2, why: 'has not eaten in days' }] }[trouble] ?? [];
  const npc = newNpc(seed, id, { taken: names_(), day: clock.day, childOdds: child ? 1 : 0, x: spot.x, z: spot.z, needs });
  npc.items[gift[0]] = (npc.items[gift[0]] ?? 0) + gift[1];
  npc.call = { kind: trouble, over, site: place?.id ?? null, heard: false, awake: false, helped: false, until: elapsed + (over ? RESCUE.wait : RESCUE.stay), clue: over ? directions(place, spot.room, BUILDINGS) : '' };
  npcs.push(npc); names_(); strangers.push(embody(npc));
  return npc;
}
function heard(npc) {
  const { call, name } = npc; call.heard = true;
  if (call.over) { note(`Radio · ${name}`, `"${TROUBLE[call.kind].plea} ${call.clue}"`, materials.map ? 'Marked on your map' : 'You have no map. Remember what they said, or read it again on the Map page'); play('radio'); }
  else say('', `Somebody is calling for help, ${wayFrom(me, npc)}`);
  if (materials.map && !inTrouble().some(({ id }) => id !== npc.id && id === tracked?.id)) tracked = callPlaces().find(({ id }) => id === npc.id) ?? tracked;
  checkpoint();
}
/** They are out of danger, thanks to you. */
function rescued(npc) {
  const { call } = npc; if (call.helped) return;
  call.helped = true; call.heard = true; call.until = elapsed + RESCUE.stay; npc.needs = [];
  npc.rep = Math.min(100, Math.max(0, npc.rep) + RESCUE.rep);
  remember(npc, 'favor', { siege: 'The player fought off the dead that had you surrounded', trapped: 'The player freed you when you were pinned down' }[call.kind] ?? 'The player helped you when you were in trouble', clock.day);
  forgetCall(npc); earn(150);
  const lanterns = factions.groups.find(({ site }) => site.id === 'lanterns'); if (lanterns) lanterns.trust = Math.min(100, lanterns.trust + RESCUE.trust);
  const body = strangers.find((one) => one.npc === npc); if (body) { body.health = npc.health = HUMANS.health; speak(body, 'Thank you! Thank you!', 'safe'); }
  say(`${npc.name} is safe`, livingCount() < beds() ? 'They want to join you' : `Your group is full (${livingCount()}/${beds()}). Upgrade your base to take in more`); play('buy'); checkpoint();
}
/** They leave, and give you something for your trouble. */
function sendOff(npc) {
  const gifts = packList((id) => npcHas(npc, id)).filter(({ item }) => !isWeapon(item));
  for (const { item, qty } of gifts) { wallet.add(item, qty); delete npc.items[item]; }
  removeStranger(npc);
  return gifts.length ? `${npc.name} thanked you with ${listing(gifts)} and left` : `${npc.name} thanked you and left`;
}
const freeing = () => materials.hatchet || !!me.own.crowbar || materials.items.tools > 0;
/** Whoever you saved joins at once, for nothing, as long as there is room. */
function recruitSaved(npc) {
  if (livingCount() >= beds()) { say('Your group is full', `${livingCount()} of ${beds()} members. Upgrade your base to take in more`); play('no'); return; }
  takeIn(npc); meet(); say(`${npc.name} joined you`, `${livingCount()} of ${beds()} members`); play('buy'); checkpoint();
}
function rescueStep(dt) {
  if (noteUntil && noteUntil < elapsed) { noteUntil = 0; $('radio-note').hidden = true; }
  if (!testing() && (elapsed >= nextMeeting || hasRadio() && elapsed >= nextCall)) {
    const pending = inTrouble().some(({ call }) => !call.helped);
    if (hasRadio() && elapsed >= nextCall) {
      nextCall = elapsed + between(RESCUE.callGap);
      if (!pending && encounter_({ over: true })) nextMeeting = Math.max(nextMeeting, elapsed + RESCUE.quiet);
    } else if (elapsed >= nextMeeting) {
      nextMeeting = elapsed + between(RESCUE.gap);
      if (!pending && !inBase(me) && encounter_()) nextCall = Math.max(nextCall, elapsed + RESCUE.quiet);
    }
  }
  const listening = hasRadio() && (atBase() || present().some(inBase)); // somebody has to be there to hear it
  for (const npc of inTrouble()) {
    const { call } = npc, body = strangers.find((one) => one.npc === npc); if (!body) continue;
    const d = distanceTo(me, body);
    if (!call.heard && (call.over ? listening || d < 12 : d < RESCUE.hear)) heard(npc);
    if (call.helped) { if (elapsed > call.until && d > 25) removeStranger(npc); continue; }
    if (d < RESCUE.hear && !((call.shout ?? 0) > elapsed)) { call.shout = elapsed + 6 + Math.random() * 4; speak(body, TROUBLE[call.kind].shouts[Math.floor(Math.random() * 3)], 'fear'); }
    if (call.kind === 'siege') {
      if (!call.awake && d < RESCUE.wake) {
        call.awake = true;
        const [low, high] = TROUBLE.siege.dead, many = low + Math.floor(Math.random() * (high - low + 1));
        for (let i = 0; i < many; i++) { const a = i / many * Math.PI * 2, p = push({ x: body.x + Math.cos(a) * 2.6, z: body.z + Math.sin(a) * 2.6 }, .42, barred), z = horde.add(i && i % 4 === 0 ? 'runner' : 'walker', p.x, p.z, 65, .9); if (z) Object.assign(z, { call: npc.id, rise: 1 }); }
      }
      const around_ = horde.list.filter((z) => z.call === npc.id && z.health > 0);
      if (call.awake && !around_.length) { rescued(npc); continue; }
      if (d < RESCUE.drain) { body.health -= RESCUE.bite * around_.filter((z) => z.busy && distanceTo(z, body) < 2.4).length * dt; npc.health = body.health; }
      if (body.health <= 0) { say(`${npc.name} did not make it`, 'The dead got to them first'); removeStranger(npc); continue; }
    } else if (['wounded', 'hungry'].includes(call.kind) && !npc.needs.length) { rescued(npc); continue; } // given in conversation
    if (elapsed > call.until && d > 30) { if (call.heard) say('', call.over ? `${npc.name} has stopped calling` : `The shouting has stopped`); removeStranger(npc); }
  }
}
/** You find out who a faction is, and what you are to each other. */
function identify(group, tell = true) {
  if (!group || group.met) return;
  group.met = true;
  const relation = relationOf(group);
  if (tell) { note(`You met ${group.site.name}`, { Allied: 'They are your allies.', Neutral: 'They are neutral towards you.', Enemies: 'They are your enemies!' }[relation], group.site.detail + (materials.map ? ' Marked on your map.' : '')); play(relation === 'Enemies' ? 'no' : 'take'); }
  checkpoint();
}
/** Close enough to see their faces, and nothing in between. */
function lookAround() {
  for (const group of factions.groups) if (!group.met && group.people.some((person) => person.health > 0 && distanceTo(me, person) < MEET && clear(me.x, me.z, person.x, person.z, solids, .1))) identify(group);
}
/** Every faction still standing, and the ground it holds. */
const heldGround = () => factions.groups.filter(({ people }) => people.some(({ health }) => health > 0)).map((group) => ({ relation: relationOf(group), name: group.site.name, post: group.post, spot: group.post ? { x: group.post.cx, z: group.post.cz } : group.site, reach: group.post ? Math.hypot(group.post.w, group.post.d) / 2 + 9 : 11 }));
function unlockMap() { say('City map unlocked', input.mode === 'mouse' ? `Press ${keyOf('map')} to see the city and who holds it` : 'See the city and who holds it in the Community menu'); }
let lookAt_ = 0, mapWhole = true;
$('map-zoom').onclick = () => { mapWhole = !mapWhole; refreshMap(); };
function refreshMap() {
  if (campaignSlot === null || page !== 'map') return;
  const calls = inTrouble().filter(({ call }) => call.heard && !call.helped), places = callPlaces();
  $('map-locked').hidden = materials.map; $('map-help').hidden = $('map-factions').hidden = !materials.map;
  $('town-map').hidden = $('map-zoom').hidden = !materials.map;
  $('map-zoom').textContent = mapWhole ? 'Look closer' : 'Show the whole valley';
  $('map-help').textContent = materials.map ? 'Colored ground is held by a faction. Meet them to find out who they are. Calls for help are ringed in red, and the dashed line leads to what you are tracking.' : '';
  const held = heldGround();
  $('map-factions').innerHTML = materials.map ? `<h3>Who holds the city</h3>${held.map(({ relation, name, post }) => `<div class="holder"><i style="background:${RELATIONS[relation]}"></i><strong>${relation === 'Unidentified' ? 'Unidentified faction' : `${name} · ${relation}`}</strong><small>${post ? post.name : 'Camped in the street'}</small></div>`).join('') || '<p><small>No faction is left.</small></p>'}
    <div class="map-key">${Object.entries(RELATIONS).map(([name, color]) => `<span><i style="background:${color}"></i>${name}</span>`).join('')}</div>` : '';
  if (materials.map) drawMap($('town-map'), { me, base, tracked: trackPoint(tracked), calls, held, siteStatus, whole: mapWhole, packs: hasRadio() ? packs : packs.filter(({ told }) => told), siege: !!siege, cars: cars.filter(({ known }) => known) });
  $('calls').innerHTML = (calls.map(({ id, name, call }) => `<div class="call"><strong>${escapeText(name)}</strong><p>${escapeText(call.over ? `"${TROUBLE[call.kind].plea} ${call.clue}"` : `Heard shouting in the street. ${TROUBLE[call.kind].plea}`)}</p><small>Needs: ${TROUBLE[call.kind].need} · Holds out for ${infectionTime(call.until - elapsed)}</small>${places.length ? `<button data-track="${id}" aria-pressed="${tracked?.id === id}">${tracked?.id === id ? 'Tracking' : `Track ${escapeText(name)}`}</button>` : ''}</div>`).join('') || '<p>Nobody is calling right now.</p>')
    + (hasRadio() ? '<p><small>Your radio is on. Somebody has to be at the base to hear it.</small></p>' : '<p><small>Fix the radio in your base, and people can call you.</small></p>');
}

// ---- the fallen
function leaveBody(member, { x, z, yaw = 0 }, bitten) {
  if (campaignSlot === null || !member.look || isChild(member)) return;
  const spot = push({ x, z }, .45, solids);
  const body = newRemains(member, { ...spot, yaw }, elapsed, { bitten });
  body.loot = fallenGear(member === roster[active] ? me : member);
  remains.push(body);
  const entry = obituaryOf(member); if (entry) entry.lying = true;
  while (remains.length > GRAVE.most) remains.splice(Math.max(0, remains.findIndex(({ state }) => state === 'body')), 1);
  return body;
}
function fallenGear(member) {
  const weapons = Object.entries(member.own ?? {}).map(([id, { clip, spare }]) =>
    ({ id: 'gun:' + id, qty: 1, clip, spare: Number.isFinite(spare) ? spare : null }));
  const bag = member.look?.bag;
  return bag ? [...weapons, { id: 'bag', kind: bag, qty: 1 }] : weapons;
}
function gearOn(body) {
  return body.loot ?? (body.loot = fallenGear({
    own: roster.find(({ id }) => id === body.id)?.own, look: body.look,
  }));
}
function lootFallen(body) {
  const loot = gearOn(body);
  const recovered = [];
  for (let i = loot.length - 1; i >= 0; i--) {
    const row = loot[i], before = row.qty + (row.clip ?? 0) + (row.spare ?? 0);
    const message = takeStoredItem(loot, i);
    if (loot[i] === row && before === row.qty + (row.clip ?? 0) + (row.spare ?? 0)) continue;
    recovered.push(message);
  }
  if (!loot.some(({ id }) => id === 'bag') && body.look?.bag) {
    body.look = { ...body.look };
    delete body.look.bag;
  }
  say(`Gear from ${body.name}`, recovered.join(' ') || 'No gear fits or can be used.');
  play(recovered.length ? 'take' : 'no');
  checkpoint();
}
const carried = () => remains.find(({ state }) => state === 'carried');
const obituaryOf = ({ id }) => obituaries.find((entry) => entry.id === id);
const graveDays = (one) => { const entry = obituaryOf(one); return !entry?.days ? '' : entry.days === 1 ? `Day ${entry.day}` : `Day ${entry.day - entry.days + 1} – Day ${entry.day}`; };
/** The body or grave you are standing over and looking at. */
function fallenNear(facing) {
  const at = (one) => one.state === 'buried' ? one.grave : one;
  return remains.filter((one) => {
    const point = at(one), distance = distanceTo(me, point);
    return ['body', 'buried'].includes(one.state) && elapsed >= one.from && distance < GRAVE.reach &&
      (facing(point) > .35 || distance < .7) && clear(me.x, me.z, point.x, point.z, solids, 0);
  }).sort((a, b) => (a.state === 'buried') - (b.state === 'buried') || distanceTo(me, at(a)) - distanceTo(me, at(b)))[0];
}
/** One more, to be sure. */
function doubleTap() {
  const one = !carried() && remains.filter(({ state, tapped, from }) => state === 'body' && !tapped && elapsed >= from).find((body) => distanceTo(me, body) < 2.6 && (-Math.sin(me.yaw) * (body.x - me.x) - Math.cos(me.yaw) * (body.z - me.z)) > distanceTo(me, body) * .6);
  if (!one || me.pitch > -.12) return;
  one.tapped = true; one.rises = null; play('head'); say('', `You made sure. ${one.name} will stay down`); checkpoint();
}
function putDown() {
  const one = carried(); if (!one) return;
  const spot = push({ x: me.x - Math.sin(me.yaw) * 1.1, z: me.z - Math.cos(me.yaw) * 1.1 }, .45, solids);
  Object.assign(one, spot, { state: 'body', yaw: me.yaw + Math.PI / 2 }); if (one.rises !== null) one.rises = Math.max(one.rises, elapsed + 5); digging = null; play('step');
}
const plotAhead = () => gravePlot({ x: me.x - Math.sin(me.yaw) * 1.5, z: me.z - Math.cos(me.yaw) * 1.5 }, { solids, buildings: [...BUILDINGS, ...SAFEHOUSES], remains });
function finishGrave() {
  const { one, plot } = digging; digging = null;
  const old = remains.find((other) => other !== one && other.grave && other.state !== 'buried' && other.grave.x === plot.x && other.grave.z === plot.z);
  if (old) { old.grave = null; old.words = null; }
  if (one.look?.bag) { materials.bags.push(one.look.bag); one.loot = gearOn(one).filter(({ id }) => id !== 'bag'); one.look = { ...one.look }; delete one.look.bag; } // nobody buries a good backpack
  Object.assign(one, { state: 'buried', x: plot.x, z: plot.z, grave: { x: plot.x, z: plot.z } });
  if (!one.tapped && one.rises !== null) one.rises = Math.max(one.rises, elapsed + 12); // earth slows them down a little
  if (!plot.open) materials.stone += GRAVE.stone;
  const entry = obituaryOf(one); if (entry) entry.buried = clock.day;
  say(`${one.name} is buried`, one.tapped ? plot.open ? 'May they rest' : 'The digging turned up 2 stone, enough for a headstone' : 'You never made sure they would stay down'); play('build'); checkpoint();
}
function makeStone(id, words) {
  const one = remains.find((body) => body.id === id && body.state === 'buried' && !body.words);
  if (!one || !atTable() || !affords(HEADSTONE, stock())) return null;
  spend(HEADSTONE);
  one.words = epitaph(words); const entry = obituaryOf(one); if (entry) entry.words = one.words;
  return `${one.name}'s headstone stands at their grave.`;
}
function graveStep(dt, w) {
  if (digging) {
    if (Math.hypot(w.x, w.y) > .3 || !carried()) { digging = null; say('', 'You stopped digging'); }
    else { const before = Math.floor(digging.left * 1.4); digging.left -= dt; if (Math.floor(digging.left * 1.4) !== before) play('dig'); if (digging.left <= 0) finishGrave(); }
  }
  for (const one of remains) {
    if (one.state === 'up' && !horde.list.some(({ was }) => was === one.id)) Object.assign(one, { state: one.grave ? 'buried' : 'body', rises: elapsed + 30 }); // wandered off and lost: back where they were
    if (!stirs(one, elapsed)) continue;
    const at = one.state === 'buried' ? one.grave : one, z = horde.add('walker', at.x, at.z, 86, 1);
    if (!z) { one.rises = elapsed + 5; continue; }
    attachTurned(z, one.look); z.was = one.id; z.grave = one.state === 'buried'; z.yaw = one.yaw;
    const near = distanceTo(me, at) < 45, entry = obituaryOf(one);
    if (z.grave) { W.set(at.x, .3, at.z); splash(W, 34, '#4a3524', 3.2); if (near) play('break'); } else z.rise = .5;
    if (entry) { entry.turned = true; for (const key of ['rest', 'buried', 'lying']) delete entry[key]; }
    one.state = 'up'; one.rises = null;
    if (near) say(z.grave ? `${one.name} is back` : `${one.name} got up`, z.grave ? 'They climbed out of the grave. Nobody made sure' : 'Nobody made sure they would stay down'); else if (z.grave) say('', 'Something is digging its way out of the ground');
    checkpoint();
  }
}

// ---- building
const startBuilding = () => { if (!base) { say('', 'Claim a base first, then build around it'); play('no'); return; } building = { type: 'wall', turn: 0 }; planned = null; body.classList.add('building'); };
function stopBuilding() { building = null; planned = null; body.classList.remove('building'); $('build-bar').hidden = true; }
/** The piece in front of you, to mend or take down. */
const pieceAhead = () => builds.map((piece) => ({ piece, d: Math.hypot(piece.x - me.x, piece.z - me.z), at: (-Math.sin(me.yaw) * (piece.x - me.x) - Math.cos(me.yaw) * (piece.z - me.z)) })).filter(({ d, at }) => d < BUILD.remove && at > d * .55).sort((a, b) => a.d - b.d)[0]?.piece;
/** What you can build and craft with: your pack, and at home the locker too. */
const stock = () => { const all = { ...materials }; if (base && (atBase() || atTable() || building)) for (const id of Object.keys(MATERIALS)) all[id] += countIn(locker, id); return all; };
function spend(cost) { for (const [id, n] of Object.entries(cost)) { const own_ = Math.min(n, materials[id]); materials[id] -= own_; if (n > own_) takeKind(locker, id, n - own_); } }
function placeBuild() {
  if (!planned) return;
  const list = planned.why ? [] : planned.payable;
  if (!list.length || building.type === 'hut' && list.length < planned.pieces.length) { play('no'); return; }
  spend(totalCost(list));
  for (const { type, x, z, turn } of list) builds.push({ id: ++built, type, x, z, turn, health: PIECES[type].health });
  if (list.length > 1) say('', building.type === 'ring' ? list.length < planned.pieces.length ? `Built ${list.length} of ${planned.pieces.length} walls. Bring more wood` : 'The wall around your base is finished' : 'The hut is up');
  play('build'); secureBase(); checkpoint(); planned = null;
}
function takeDown(piece, broken = false) {
  builds = builds.filter((one) => one !== piece);
  if (!broken) for (const [id, n] of Object.entries(PIECES[piece.type].cost)) materials[id] += Math.floor(n * BUILD.back);
  secureBase();
}
function mend(piece) {
  const have = stock(), id = piece.type === 'metal' ? 'metal' : have.wood ? 'wood' : 'sticks';
  if (have[id] < 1) { play('no'); say('', 'Mending takes 1 wood, sticks or metal'); return; }
  spend({ [id]: 1 }); piece.health = PIECES[piece.type].health; play('build'); checkpoint();
}
/** Everything the buttons do while you are building. Leaves nothing for the weapons to react to. */
function buildStep(dt, w) {
  const kinds = Object.keys(PIECES).filter((type) => type !== 'radio'), did = (name) => w.did.has(name);
  kinds.forEach((type, i) => { if (did(`gun${i + 1}`)) building.type = type; });
  if (did('swap')) building.type = kinds[(kinds.indexOf(building.type) + 1) % kinds.length];
  if (did('reload')) building.turn++;
  const ahead = pieceAhead(), far = building.type === 'hut' ? 5.6 : BUILD.reach, d = me.pitch < -.05 ? Math.min(far, Math.max(1.5, 1.66 / Math.tan(-me.pitch))) : far;
  const spot = snap({ x: me.x - Math.sin(me.yaw) * d, z: me.z - Math.cos(me.yaw) * d }), turn = ((4 - Math.round(me.yaw / (Math.PI / 2))) % 4 + 4 + building.turn) % 4, sign = [building.type, spot.x, spot.z, turn, builds.length].join();
  if (!planned || planned.sign !== sign || planned.until < time) {
    planned = { sign, until: time + .25, ...plan(building.type, spot, turn, { base, terrain: campaignTerrain.solids, builds, bodies: [me, ...present()] }) };
    planned.payable = payable(planned.pieces, stock());
    planned.pieces = planned.pieces.map((piece) => ({ ...piece, short: !planned.payable.includes(piece) }));
    planned.payable = planned.pieces.filter(({ short }) => !short);
  }
  if (w.fire && !me.held) placeBuild();
  if (did('retire') && ahead) { takeDown(ahead); play('build'); checkpoint(); planned = null; }
  if (did('use') && ahead && ahead.health < PIECES[ahead.type].health) mend(ahead);
  const state_ = planned?.why ? 'bad' : planned && planned.payable.length < planned.pieces.length && (building.type !== 'ring' || !planned.payable.length) ? 'short' : 'good';
  if (planned) planned.state = state_;
  const piece = PIECES[building.type], touchy = input.mode === 'touch', pad = input.mode === 'pad', keys = touchy ? '' : pad ? ' · RT build · X turn · RB next · D-pad down to stop' : ` · ${keyOf('fire') === 'Left click' ? 'Click' : keyOf('fire')} build · ${keyOf('reload')} turn · ${keyOf('retire')} take down · ${keyOf('build')} stop`;
  const tip = planned?.why ?? (state_ === 'short' ? 'Not enough materials' : building.type === 'ring' ? `${planned?.payable.length ?? 0} of ${planned?.pieces.length ?? 0} walls can be paid for` : piece.detail ?? piece.name), cost = (type) => type === 'ring' ? '2 wood a wall' : Object.entries(type === 'hut' ? { wood: 20, metal: 1 } : PIECES[type].cost).map(([id, n]) => `${n} ${id}`).join(', ');
  $('build-bar').hidden = false;
  set('build-bar', `<div class="tip ${state_}">${tip}${ahead ? ` · ${PIECES[ahead.type].name} ${Math.ceil(ahead.health / PIECES[ahead.type].health * 100)}%${ahead.health < PIECES[ahead.type].health && !touchy ? ` · ${keyOf('use')} mend` : ''}` : ''}${keys}</div><div class="row">${kinds.map((type, i) => `<button type="button" data-piece="${type}" class="${type === building.type ? 'on' : ''} ${affords(type === 'ring' ? { wood: 2 } : type === 'hut' ? { wood: 20, metal: 1 } : PIECES[type].cost, materials) ? '' : 'poor'}"><kbd>${i === 10 ? '-' : (i + 1) % 10}</kbd>${PIECES[type].name}<small>${cost(type)}</small></button>`).join('')}</div><div class="have">${['wood', 'metal', 'sticks', 'cloth', 'parts'].map((id) => `${materials[id]} ${id}`).join(' · ')}</div>`);
}
$('build-bar').addEventListener('pointerdown', (event) => { const type = event.target.closest('[data-piece]')?.dataset.piece; if (type && building) { event.preventDefault(); building.type = type; } });
/** Is something that was built in between? */
const walled = (a, b) => buildBoxes.length > 0 && !clear(a.x, a.z, b.x, b.z, buildBoxes, .02);
/** The dead beat on whatever keeps them from you, and walk into spikes. */
function pound(dt) {
  if (!builds.length || (poundAt -= dt) > 0) return;
  poundAt = BUILD.every;
  let fallen = null;
  for (const z of [...horde.list]) {
    if (z.health <= 0 || z.rise < 1) continue;
    const spike = builds.find((piece) => piece.type === 'spikes' && Math.hypot(piece.x - z.x, piece.z - z.z) < .95);
    if (spike) { z.health -= BUILD.prick * BUILD.every; z.hit = .8; spike.health -= 4; W.set(z.x, .8, z.z); splash(W, 5, '#7a1510', 1.6); if (z.health <= 0) fell(z, roster[active], false, W.clone()); if (spike.health <= 0) fallen = spike; continue; }
    const bound = !z.prey && z.siege && siege?.phase === 'attack' && !(z.alertUntil > time) ? z.goal : null, piece = touching(builds, z, .85), prey = z.prey ?? bound ?? me;
    if (!piece || piece.type === 'gate' && doorPositions['gate:' + piece.id] || !walled(z, prey) || !bound && me.crouched && !z.prey && !(z.alertUntil > time || z.heard?.until > time)) continue;
    piece.health -= BUILD.pound * z.size * (z.kind === 'brute' ? 2.4 : 1);
    if (!z.swing) z.swing = 1;
    if (distanceTo(z, me) < 26) play('thud', panTo(z.x, z.z));
    if (piece.health <= 0) fallen = piece;
  }
  if (!fallen) return;
  takeDown(fallen, true); planned = null;
  W.set(fallen.x, 1.1, fallen.z); splash(W, 26, '#8a6a45', 3); noise('door', fallen); play('break'); say('', `${PIECES[fallen.type].name} broken`);
}
/** People next to a campfire mend faster. */
const warmed = (one) => builds.some((piece) => piece.type === 'fire' && Math.hypot(piece.x - one.x, piece.z - one.z) < BUILD.warm);

// ---- what you can carry
const helpers = () => campaignSlot === null ? [] : others().filter((member) => member.order === 'follow' && !((member.awayUntil ?? 0) > elapsed));
const packLimit = () => capacity(me, helpers());
/** How many of something still fit in your pack. */
const fits = (id) => ['map', 'shovel', 'supplies'].includes(id) ? Infinity : id === 'wear' || id === 'bag' ? Math.max(0, packLimit() - packSlots(materials)) : roomFor(materials, packLimit(), id);
function packFull() { say('Pack full', base ? 'Leave things in a trunk or in the locker at your base' : 'Leave things in the trunk of a car, or find a backpack'); play('no'); }
/** Takes as many as fit. Returns how many, and says so when there is no room at all. */
function grab(id, n) { const got = Math.min(n, fits(id)); if (!got) { packFull(); return 0; } shelfOf(materials, id)[id] += got; return got; }
/** The old backpack from when they were only for show becomes a real one. */
function strapOn(member) { if (member.look?.gear === 0) { member.look = { ...member.look }; delete member.look.gear; member.look.bag ??= 1; } }
/** A backpack goes straight on your back if you have none. */
function gainBag(kind) { if (me.look && !me.look.bag) dressUp(roster[active], { bag: kind }); else materials.bags.push(kind); }
function dressUp(member, change) {
  member.look = { ...member.look, ...change }; if (!member.look.bag) delete member.look.bag;
  if (roster[active] === member) me.look = member.look;
  companions.get(member.id)?.dispose(); companions.delete(member.id); stage.clear();
}
/** Swaps the backpack somebody wears for one from your pack, or takes it off. */
function wearBag(member, at = -1) {
  const old = member.look.bag, [kind] = at < 0 ? [] : materials.bags.splice(at, 1);
  if (old) materials.bags.push(old);
  dressUp(member, { bag: kind });
}
/** Where things can be left right now: the locker at home, and the trunk of a car you are at or in. */
const trunkNear = () => driving ?? cars.filter((car) => gapTo(car, me) < STORE.reach).sort((a, b) => gapTo(a, me) - gapTo(b, me))[0];
function stores() {
  if (campaignSlot === null) return [];
  const car = trunkNear();
  return [...(base && atBase() && !driving ? [{ key: 'locker', name: 'Locker', list: locker, limit: STORE.locker }] : []), ...(car ? [{ key: 'trunk', name: `${CAR_TYPES[car.type].name} trunk`, list: car.trunk, limit: STORE.trunk, car }] : [])];
}
const store = () => { const all = stores(); return all.find(({ key }) => key === storeAt) ?? all[0] ?? null; };
/** Moves something from your pack into the open trunk or locker. */
function stash(id, at, all) {
  const to = store(); if (!to) return '';
  if (id.startsWith('gun:')) {
    const gun = id.slice(4), ammo = me.own[gun]; if (!ammo || Object.keys(me.own).length < 2) return 'Keep one weapon on you.';
    if (!put(to.list, to.limit, { id, qty: 1, clip: ammo.clip, spare: ammo.spare === Infinity ? null : ammo.spare })) return `The ${to.key} is full.`;
    delete me.own[gun]; if (me.gun === gun) swap(Object.keys(me.own)[0]); return `${GUNS[gun].name} stored.`;
  }
  if (id === 'bag' || id === 'wear') {
    const from = id === 'bag' ? materials.bags : materials.wardrobe, one = from[at]; if (one === undefined) return '';
    if (!put(to.list, to.limit, id === 'bag' ? { id, kind: one, qty: 1 } : { id, look: one, qty: 1 })) return `The ${to.key} is full.`;
    from.splice(at, 1); return `${id === 'bag' ? BAGS[one].name : wearName(one)} stored.`;
  }
  const shelf = shelfOf(materials, id), n = put(to.list, to.limit, { id, qty: all ? shelf[id] : Math.min(shelf[id], stackOf(id)) }); shelf[id] -= n;
  return n ? `${n} ${nameOf({ id }).toLowerCase()} stored.` : `The ${to.key} is full.`;
}
function fetch_(at) {
  return takeStoredItem(store()?.list, at);
}
function takeStoredItem(list, at) {
  const row = list?.[at]; if (!row) return '';
  if (row.id.startsWith('gun:')) {
    const gun = row.id.slice(4), g = GUNS[gun], has = me.own[gun];
    if (has) { if (g.melee || g.spare === Infinity || has.spare >= g.spare) return `${me.name} already carries a ${g.name.toLowerCase()}.`; const n = Math.min(g.spare - has.spare, row.spare + row.clip), fromSpare = Math.min(n, row.spare); if (!n) return `${me.name} already carries a ${g.name.toLowerCase()}.`; has.spare += n; row.spare -= fromSpare; row.clip -= n - fromSpare; return `Took ${n} rounds from the ${g.name.toLowerCase()}.`; }
    take(list, at); me.own[gun] = { clip: row.clip, spare: row.spare ?? g.spare }; return `${me.name} took the ${g.name.toLowerCase()}.`;
  }
  const n = Math.min(row.qty, fits(row.id)); if (!n) return 'Your pack is full.';
  if (row.id === 'bag') { materials.bags.push(row.kind); take(list, at); return `Took the ${BAGS[row.kind].name.toLowerCase()}.`; }
  if (row.id === 'wear') { materials.wardrobe.push(row.look); take(list, at); return `Took the ${wearName(row.look).toLowerCase()}.`; }
  take(list, at, n); shelfOf(materials, row.id)[row.id] += n; return `Took ${n} ${nameOf(row).toLowerCase()}.`;
}
/** Things that arrive by themselves go in the locker while there is room. */
function deliver(id, n) { const left = n - (base ? put(locker, STORE.locker, { id, qty: n }) : 0); if (left > 0) shelfOf(materials, id)[id] += left; }
/** Can this box of ammo do anything for the weapons you carry? */
const loads = (id) => { const { fits: kinds_ } = GOODS[id]; return Object.keys(me.own).filter((gun) => kinds_.includes(gun) && me.own[gun].spare < GUNS[gun].spare); };
function loadAmmo(id, only = null) {
  let used = 0;
  for (const gun of loads(id)) if (!only || gun === only) { const n = Math.min(GUNS[gun].spare - me.own[gun].spare, materials.goods[id]); me.own[gun].spare += n; materials.goods[id] -= n; used += n; }
  return used;
}

// ---- cars
const carName = (car) => CAR_TYPES[car.type].name, tank = (car) => Math.round(car.fuel), sound_ = (car) => Math.round(car.health / CAR_TYPES[car.type].tough * 100);
/** A place next to a car to stand: by the driver's door if you can. */
function stepOut(car) {
  for (const spot of [{ x: 1.5, z: .2 }, { x: -1.5, z: .2 }, { x: 0, z: -2.9 }, { x: 0, z: 2.9 }]) { const p = toCar(car, spot), free = push({ ...p }, .4, solids); if (Math.hypot(free.x - p.x, free.z - p.z) < .3) return free; }
  return push(toCar(car, { x: 1.5, z: .2 }), .4, solids);
}
function enterCar(car) {
  driving = car; car.v = 0; car.wheel = 0; car.known = true; orbit = tilt = 0; stopBuilding();
  riders = helpers().filter((member) => distanceTo(member, me) < DRIVE.rides).sort((a, b) => distanceTo(a, me) - distanceTo(b, me)).slice(0, CAR_TYPES[car.type].seats - 1);
  layCars(); secureBase(); body.classList.add('driving'); play('start');
  me.crouched = false; noise('engine', car); engineAt = time + 1;
  say(carName(car), input.mode === 'touch' ? '' : `${keyOf('forward')} and ${keyOf('back')} to drive, ${keyOf('strafeLeft')} and ${keyOf('strafeRight')} to steer, ${keyOf('jump')} to brake, ${keyOf('use')} to get out`);
}
function leaveCar() {
  const car = driving; if (!car) return;
  Object.assign(car, { v: 0, wheel: 0 }); driving = null; engine(null); body.classList.remove('driving');
  layCars(); secureBase();
  Object.assign(me, stepOut(car), { yaw: car.yaw + Math.PI, pitch: 0, vx: 0, vz: 0, speed: 0, held: true });
  const out = riders; riders = [];
  out.forEach((member, i) => Object.assign(member, push(toCar(car, { x: i % 2 ? 1.6 : -1.6, z: -.8 - Math.floor(i / 2) * 1.2 }), SQUAD.radius, solids), { yaw: car.yaw, stuck: 0, moving: false }));
  checkpoint();
}
/** Something hits the car: a wall, a body, a bullet. */
function dent(car, harm_) {
  const alive = car.health > 0; car.health = Math.max(0, car.health - harm_); me.shake = Math.max(me.shake, Math.min(.6, harm_ / 25));
  if (alive && !car.health) { say(`The ${carName(car).toLowerCase()} broke down`, 'It takes a repair kit to get it going again'); play('break'); checkpoint(); }
}
function driveStep(dt, w) {
  const car = driving, near = barred.filter((s) => s.x0 < car.x + 6 && s.x1 > car.x - 6 && s.z0 < car.z + 6 && s.z1 > car.z - 6), had = car.fuel;
  const from = { x: car.x, z: car.z }, hit = drive(car, { gas: -w.y, steer: w.x, brake: input.holds('jump') || w.did.has('jump') }, dt, Object.assign(near, { half: barred.half }));
  car.rolled = (car.rolled ?? 0) + car.v * dt;
  if (hit > DRIVE.crash) { dent(car, (hit - DRIVE.crash) * 3.2 + 3); noise('crash', car); play('crash'); }
  if (runs(car) && time >= engineAt) { engineAt = time + .9; noise('engine', car); }
  if (had > 0 && !car.fuel) say('Out of gas', 'Fill it up from a gas can');
  // whoever is in the way
  const fast = Math.abs(car.v);
  travelTogether(dt, fast > 1 ? [me, ...riders] : []);
  for (const z of [...horde.list]) {
    if (z.health <= 0 || z.rise < .6) continue;
    const p = fromCar(car, z), wide = 1.02 + .24 * z.size, long = 2.2 + .24 * z.size;
    if (Math.abs(p.x) > wide || Math.abs(p.z) > long) continue;
    const ahead = p.z * car.v > 0;
    if (fast > DRIVE.run && ahead) {
      const big = z.kind === 'brute'; z.health -= fast * (big ? 16 : 24); z.hit = 1; W.set(z.x, .9, z.z); splash(W, 14, '#7a1510', 3.6);
      play('head', panTo(z.x, z.z)); car.v *= big ? .45 : .9; dent(car, big ? 9 : 1.2);
      if (z.health <= 0) { me.kills++; fell(z, roster[active], false, W.clone()); earn(({ walker: 60, runner: 80, brute: 250 })[z.kind]); continue; }
    }
    const side = wide - Math.abs(p.x) < long - Math.abs(p.z), to = toCar(car, side ? { x: Math.sign(p.x || 1) * wide, z: p.z } : { x: p.x, z: Math.sign(p.z || 1) * long }); z.x = to.x; z.z = to.z; push(z, .34, barred);
  }
  if ((gnaw -= dt) <= 0) { // the dead beat on the car
    gnaw = .8;
    for (const z of horde.list) if (z.health > 0 && z.rise >= 1 && gapTo(car, z) < 1.1 && car.health > 0) { z.swing = 1; dent(car, z.damage * DRIVE.bite); play('thud', panTo(z.x, z.z)); }
  }
  if (car.health > 0 && car.health < CAR_TYPES[car.type].tough * .3 && Math.random() < dt * 9) { const nose = toCar(car, { x: 0, z: 1.6 }); W.set(nose.x, 1.2, nose.z); splash(W, 1, '#6c6c6c', 1.1); }
  Object.assign(me, { x: car.x, z: car.z, y: 0, vx: 0, vz: 0, speed: 0, yaw: car.yaw + Math.PI, pitch: 0, bloom: 0, held: w.fire });
  for (const member of riders) Object.assign(member, { x: car.x, z: car.z, moving: false, stuck: 0 });
  me.calm += dt; if (me.calm > 4.5 && me.health < me.most) me.health = Math.min(me.most, me.health + 14 * (me.trait.recovery ?? 1) * dt);
  animateDoors(dt);
  graveStep(dt, { x: 0, y: 0 });
  engine(runs(car) ? car.v : null);
  const why = car.health <= 0 ? 'Broken down · ' : car.fuel <= 0 ? 'Out of gas · ' : '', key = input.mode === 'touch' ? '' : input.mode === 'pad' ? 'B · ' : `${escapeText(keyOf('use'))} · `;
  set('ask', fast < 3 || why ? `${key}${why}Get out of the ${carName(car).toLowerCase()}` : ''); $('ask').className = fast < 3 || why ? 'on' : '';
  const button = document.querySelector('[data-do=use]'); button.hidden = fast >= 3 && !why; if (button.textContent !== 'Get out') button.textContent = 'Get out';
  // looking around: the camera swings back behind the car once it moves
  orbit -= w.look.x; tilt = Math.max(-.25, Math.min(.7, tilt + w.look.y)); if (fast > 2 && !w.look.x) orbit *= Math.exp(-dt * 1.6);
  if (w.did.has('use') && fast < 6) leaveCar();
}
/** Behind and above the car, pulled in when something is in the way. */
function chaseCamera(dt) {
  const car = driving, a = car.yaw + orbit, fast = Math.abs(car.v), up = 2.5 + tilt * 4, back = 6.6 + fast * .09;
  V.set(-Math.sin(a) * back, up - 1.3, -Math.cos(a) * back); const long = V.length(), from = { x: car.x, y: 1.3, z: car.z }, d = V.clone().normalize();
  let free = long; for (const s of barred) if (s.h > 1.6) free = Math.min(free, rayBox(from, d, s)); free = Math.max(2.4, Math.min(long, free - .3));
  chaseCamera.free = Math.min(free, (chaseCamera.free ?? free) + dt * 6);
  cam.position.set(from.x + d.x * chaseCamera.free, Math.max(.7, from.y + d.y * chaseCamera.free), from.z + d.z * chaseCamera.free);
  cam.lookAt(car.x + Math.sin(a) * 2.4, 1.25, car.z + Math.cos(a) * 2.4); cam.rotation.z += Math.sin(time * 41) * .015 * me.shake;
}
/** Uses up a kit or can from your pack, or from the car's own trunk. */
const hasTool = (id, car) => materials.goods[id] > 0 || countIn(car.trunk, id) > 0;
function useTool(id, car) { if (materials.goods[id] > 0) materials.goods[id]--; else takeKind(car.trunk, id, 1); }
function repairCar(car) { if (!hasTool('kit', car)) return false; useTool('kit', car); car.health = CAR_TYPES[car.type].tough; car.known = true; say(`${carName(car)} repaired`, car.fuel > 0 ? 'It is ready to drive' : 'Now it needs gas'); play('build'); checkpoint(); return true; }
function refuelCar(car) { if (!hasTool('gas', car)) return false; useTool('gas', car); car.fuel = 100; car.known = true; say('Tank full', car.health > 0 ? 'It is ready to drive' : 'It still needs a repair kit'); play('gas'); checkpoint(); return true; }
/** What you can do with the car next to you. The back is the trunk; the rest depends on its state. */
function carJob(facing) {
  const car = cars.filter((one, index) => {
    const gap = gapTo(one, me);
    return gap < DRIVE.seat && (facing(one) > .25 || gap < (carLocked(seed, index, found) ? .75 : .35));
  }).sort((a, b) => gapTo(a, me) - gapTo(b, me))[0];
  if (!car) return null;
  const p = fromCar(car, me), name = carName(car), state_ = `<b>${car.health <= 0 ? 'Broken' : `${sound_(car)}%`} · Gas ${tank(car)}%</b>`;
  const index = cars.indexOf(car), id = accessId('car', index);
  if (carLocked(seed, index, found)) {
    const key = hasKey(found, id);
    return { car, prompt: key ? `Unlock the ${name.toLowerCase()}` : `${name} locked · ${carKeyPlace(index).clue}`, blocked: !key, action: 'Unlock', run() {
      found.add('unlocked:' + id);
      say(`${name} unlocked`); play('safe'); checkpoint();
    } };
  }
  if (p.z < -1.7) return { car, prompt: `Open trunk <b>${car.trunk.length}/${STORE.trunk}</b>`, action: 'Trunk', run() { storeAt = 'trunk'; openPage('storage'); } };
  if (car.health <= 0 || p.z > 1.7 && sound_(car) < 90) return { car, blocked: !hasTool('kit', car), prompt: hasTool('kit', car) ? `Repair the ${name.toLowerCase()} ${state_}` : `${name} ${car.health <= 0 ? 'is broken down' : 'is damaged'} · Needs a repair kit ${state_}`, action: 'Repair', run() { repairCar(car); } };
  if (car.fuel <= 0 || p.z > 1.7 && car.fuel < 90) return { car, blocked: !hasTool('gas', car), prompt: hasTool('gas', car) ? `Fill up the ${name.toLowerCase()} ${state_}` : `${name} ${car.fuel <= 0 ? 'has no gas' : 'could use gas'} · Needs a gas can ${state_}`, action: 'Fill up', run() { refuelCar(car); } };
  return { car, prompt: `Drive the ${name.toLowerCase()} ${state_}`, action: 'Drive', run() { enterCar(car); } };
}

function houseLocked(house) {
  return residential(house) && house !== base && !opened(found, accessId('house', house.id));
}

function accessJob(facing) {
  const nearby = (point, range = ACCESS.reach) => distanceTo(me, point) < range && (facing(point) > .25 || distanceTo(me, point) < .6);
  for (const [index, car] of cars.entries()) {
    const id = accessId('car', index), spot = carKeyPlace(index);
    if (!carLocked(seed, index, found) || hasKey(found, id) || !nearby(spot) || spot.site && !BUILDINGS.some((site) => site.id === spot.site && insideBuilding(site, me))) continue;
    return { prompt: spot.source === 'body' ? 'Search body for a car key' : 'Search counter for a car key', action: 'Search', run() {
      found.add('key:' + id);
      say('Found a car key', `It fits the ${carName(car).toLowerCase()} ${Math.round(distanceTo(car, me))} m away`);
      play('take');
    } };
  }
  for (const house of BUILDINGS) {
    if (!residential(house) || Math.abs(house.cx - me.x) > house.w / 2 + 3 || Math.abs(house.cz - me.z) > house.d / 2 + 3) continue;
    const id = accessId('house', house.id), locked = houseLocked(house);
    const window = entryWindow(house), broken = openedWindow(found, house.id);
    const cover = houseKeyKind(seed, house.id);
    if (locked && cover && !hasKey(found, id) && nearby(houseKeyPlace(house, cover), 1.2) && !insideBuilding(house, me)) {
      return { prompt: cover === 'rug' ? 'Search the doormat' : 'Check the loose rock', action: 'Search', run() {
        found.add('key:' + id); say('Found a house key', house.name); play('take');
      } };
    }
    if (nearby(window) && (broken || locked && !insideBuilding(house, me))) {
      if (!broken) return { prompt: 'Break window', action: 'Break', run() {
        found.add('broken:' + id); noise('window'); say('Window broken', 'Interact again to climb through'); play('glass');
      } };
      const destination = insideBuilding(house, me) ? window.outside : window.inside;
      const free = push({ ...destination }, .38, solids);
      if (distanceTo(destination, free) > .45) continue;
      return { prompt: 'Climb through window', action: 'Climb', run() {
        Object.assign(me, free, { y: 0, vx: 0, vz: 0, vy: 0 });
        play('step');
      } };
    }
    if (locked && doorways(house).some((door) => nearby(door))) {
      const canOpen = hasKey(found, id) || insideBuilding(house, me);
      return { prompt: canOpen ? `Unlock ${house.name}` : `${house.name} locked · ${cover ? cover === 'rug' ? 'Check the doormat or side window' : 'Check the loose rock or side window' : 'Try the side window'} · ${input.mode === 'mouse' ? `${keyOf('melee')} to force door` : 'Melee to force door'}`,
        action: 'Unlock', blocked: !canOpen, run() {
          found.add('unlocked:' + id); secureBase(); say('House unlocked', house.name); play('safe');
        } };
    }
  }
  return null;
}

// ---- what you find
/** Takes one kind of thing and says what it was. */
function pocket(item, qty) {
  if (item === 'map') { const first = !materials.map; materials.map = true; return first ? 'the city map' : 'another city map'; }
  if (item === 'shovel') { const first = !materials.shovel; materials.shovel = true; return first ? 'a shovel' : 'another shovel'; }
  if (item in materials.goods) { materials.goods[item] += qty; return `${qty} ${GOODS[item].name.toLowerCase()}`; }
  materials.items[item] = (materials.items[item] ?? 0) + qty; return `${qty} ${SCRAP_ITEMS[item].name.toLowerCase()}`;
}
function searchBox(box) {
  const had = materials.map, names = [], left = [];
  for (const { item, qty } of leftovers[box.id] ?? contents(box, seed).map(({ item, qty }) => ({ item, qty: qty + (me.trait.scavenging && item in materials.items ? 1 : 0) }))) {
    const n = Math.min(qty, fits(item)); if (n < qty) left.push({ item, qty: qty - n });
    if (!n) continue;
    if (item === 'bag') { const kind = bagFrom(roll(seed, box.id + 'bag')); names.push(`a ${BAGS[kind].name.toLowerCase()}`); gainBag(kind); continue; }
    if (item !== 'wear') { names.push(pocket(item, n)); continue; }
    const one = garmentIn(box, seed); if (one.gear === 0) { names.push('a small backpack'); gainBag(1); } else { materials.wardrobe.push(one); names.push(wearName(one).toLowerCase()); }
  }
  if (left.length) leftovers[box.id] = left; else { found.add(box.id); delete leftovers[box.id]; }
  if (!names.length && left.length) { packFull(); return; }
  say('', (names.length ? `Found ${names.join(', ')}` : `The ${box.name} ${/s$/.test(box.name) ? 'are' : 'is'} empty`) + (left.length ? ' · Your pack is full, the rest is still there' : '')); if (!had && materials.map) unlockMap();
  if (names.length) earn(15);
  play(names.length ? 'take' : 'step'); checkpoint();
}
function boxNearby(interior, facing) {
  const room = layout(interior).rooms.find((one) => me.x > one.x0 && me.x < one.x1 && me.z > one.z0 && me.z < one.z1)?.id;
  return CONTAINERS.filter((box) => box.site === interior.id && box.room === room && !found.has(box.id) && distanceTo(me, box) < GATHER.boxRange && (facing(box) > .3 || distanceTo(me, box) < .5)).sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0];
}
/** Changes into something from the wardrobe; what you had on goes back in. */
function wear(index) {
  const [one] = materials.wardrobe.splice(index, 1), look = { ...me.look };
  if (one.garment === undefined) { if (look.gear !== undefined) materials.wardrobe.push({ gear: look.gear }); look.gear = one.gear; } else { materials.wardrobe.push({ garment: look.garment ?? 2, outfit: look.outfit ?? 0 }); Object.assign(look, one); }
  me.look = roster[active].look = look;
  companions.get(roster[active].id)?.dispose(); companions.delete(roster[active].id); stage.clear();
}

function snapshot() {
  const { yaw, pitch, points, kills, heads } = me, { x, z } = driving ? stepOut(driving) : stairTravel?.from ?? me;
  return {
    roster: roster.map((member, i) => i === active ? { ...member, health: me.health, most: me.most, calm: me.calm, infectedUntil: me.infectedUntil, gun: me.gun, own: me.own, x, z, yaw: me.yaw } : member),
    cars: cars.map((car) => ({ x: car.x, z: car.z, yaw: car.yaw, fuel: car.fuel, health: car.health, trunk: car.trunk, known: car.known })), locker, leftovers,
    active, supplies, base: base?.id, baseName: base?.name, level, looted: [...looted], tracked: tracked?.id,
    claims: [...claims], infestations: [...infestations], activated: [...activated], swept: [...swept], roomReserves: [...roomReserves], expandedValley: true, coastalExpansion: true, usedNames: [...names_()], relationships, forcedDoors,
    materials, gathered, felled: [...felled], seed, found: [...found], obituaries, npcs, builds, built, nextMeeting, nextCall, callCount, sparseRescue: true, remains: remains.map((one) => one.state === 'carried' ? { ...one, state: 'body', x: me.x, z: me.z } : one),
    radioFixed, gates, doorPositions, sieges, packs, demand, nextTribute, nextSiege: Number.isFinite(nextSiege) ? nextSiege : null, nextPack: Object.fromEntries(Object.entries(nextPack).map(([kind, at]) => [kind, Number.isFinite(at) ? at : null])),
    siege: siege && { phase: siege.phase, until: siege.until, left: siege.left, size: siege.size, before: siege.before, inside: siege.inside },
    rooms: 1, elapsed, leader, encounter, player: { x, z, yaw, pitch, points, kills, heads, upper: me.upper || null }, ended: state === 'over',
    zombies: horde.list.filter((zombie) => zombie.health > 0).map(({ kind, x, z, health, yaw, size, rise, look, siteId, roomId, roomAwake, was, call, siege: after, quick, pack }) => ({ kind, x, z, health, yaw, size, rise, look, siteId, roomId, roomAwake, was, call, pack, ...(after ? { siege: true } : {}), ...(quick ? { quick } : {}) })),
    factions: factions.groups.map(({ trust, met, lastAid, truceUntil, people, post }) => ({ trust, met, lastAid, truceUntil, post: post?.id, people: people.map(({ x, z, health }) => ({ x, z, health })) })),
  };
}
function checkpoint(data = readCampaigns()) {
  if (campaignSlot === null) return true;
  if (testing()) data.test = snapshot();
  else data.slots[campaignSlot] = snapshot();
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
  demand = data.demand ?? null;
  nextTribute = data.nextTribute ?? null;
  relationships = data.relationships ?? {}; usedNames = new Set(data.usedNames ?? [...(data.npcs ?? []), ...(data.obituaries ?? [])].map(({ name }) => name));
  forcedDoors = data.forcedDoors ?? {};
  doorPositions = data.doorPositions ?? {};
  ({ active, supplies, level, elapsed, leader, encounter } = data);
  clock = worldClock(elapsed);
  looted = new Set(data.looted);
  base = [...SAFEHOUSES, ...BUILDINGS].find((site) => site.id === data.base) ?? null;
  builds = (data.builds ?? []).filter(({ type }) => PIECES[type]); built = data.built ?? 0;
  remains = data.remains ?? [];
  radioFixed = !!data.radioFixed; gates = data.gates ?? []; sieges = data.sieges ?? 0; packs = data.packs ?? [];
  packCount = Math.max(0, ...packs.map(({ id }) => id));
  nextSiege = data.nextSiege ?? (base ? elapsed + between(SIEGE.first) : Infinity); for (const kind of Object.keys(PACKS)) nextPack[kind] = data.nextPack?.[kind] ?? elapsed + between(PACKS[kind].first);
  siege = data.siege ? { ...data.siege, fill: 0, paths: new Map() } : null;
  ({ nextMeeting = elapsed + RESCUE.first, nextCall = elapsed + RESCUE.callFirst, callCount = 0 } = data);
  if (!data.sparseRescue) {
    nextMeeting = Math.max(nextMeeting, elapsed + RESCUE.first);
    nextCall = Math.max(nextCall, elapsed + RESCUE.callFirst);
  }
  secureBase();
  claims = new Set(data.claims ?? (base ? [base.id] : []));
  infestations = new Set([...(data.infestations ?? infestations), ...(!testing() ? BUILDINGS.filter((site) => !claims.has(site.id) && (!data.expandedValley && outerSite(site) || !data.coastalExpansion && coastalSite(site))).map(({ id }) => id) : [])]);
  activated = new Set(data.activated ?? []);
  swept = new Set(data.swept ?? []);
  roomReserves = new Map(data.roomReserves ?? []);
  const fresh = newMaterials();
  locker = data.locker ?? []; leftovers = data.leftovers ?? {}; storeAt = null;
  if (data.cars) cars.forEach((car, i) => Object.assign(car, data.cars[i]));
  else for (const [i, car] of cars.entries()) Object.assign(car, findCar(car, i, data.seed ?? seed));
  layCars();
  if (!data.rooms && base) { const kept = builds.filter((piece) => obstacle(piece, { base, terrain: campaignTerrain.solids, builds: [], bodies: [] }) !== 'Something is in the way'); for (const piece of builds) if (!kept.includes(piece)) for (const [id, n] of Object.entries(PIECES[piece.type].cost)) put(locker, STORE.locker, { id, qty: n }); builds = kept; } // what stood where a wall is now goes back to the locker
  secureBase();
  materials = { ...fresh, ...data.materials, items: { ...fresh.items, ...data.materials?.items }, goods: { ...fresh.goods, ...data.materials?.goods } };
  gathered = data.gathered ?? {};
  felled = new Set(data.felled ?? []);
  seed = data.seed ?? seed;
  found = new Set((data.found ?? []).filter((id) => data.rooms || !id.startsWith('box-'))); if (!data.rooms) leftovers = {};
  secureBase();
  obituaries = data.obituaries ?? [];
  if (!data.obituaries) for (const member of roster) if (member.health <= 0 && !member.retired) { // lost before anyone kept a record
    obituaries.push({ id: member.id, name: member.name, look: member.look, trait: member.trait.name, cause: 'Nobody wrote down how it happened', kills: 0, heads: 0 });
  }
  tracked = locations().find((site) => site.id === data.tracked) ?? base ?? firstShelter();
  materials.wardrobe = materials.wardrobe.filter((one) => one.gear !== 0 || !materials.bags.push(1)); // from when backpacks were only for show
  for (const [i, member] of roster.entries()) {
    if (!isChild(member) && !MELEE.some((id) => member.own[id])) member.own[MELEE[i % MELEE.length]] = { clip: 1, spare: 0 }; // saves from before melee weapons
    for (const [gun, ammo] of Object.entries(member.own)) if (ammo.spare === null) ammo.spare = GUNS[gun].spare; // from when the pistol never ran out
  }
  Object.assign(me, roster[active], data.player);
  if (me.upper) {
    const flight = upperRoom();
    if (!flight || !insideBuilding(flight.site, me)) me.upper = null;
    else {
      const safe = push({ x: me.x, z: me.z }, .38, flight.solids);
      if (distanceTo(me, safe) > .05) Object.assign(me, flight.landing);
    }
  }
  arms.show(me.gun);
  roster.forEach((member, i) => { // saves from before people had a place of their own
    if (member.order) return;
    member.order = base && i !== active ? 'base' : 'follow';
    Object.assign(member, base ? spotFor(member) : push({ x: me.x + (i % 2 ? 2 : -2), z: me.z + 1.5 }, SQUAD.radius, solids), { yaw: 0 });
  });
  for (const zombie of data.zombies) {
    const entity = horde.add(zombie.kind, zombie.x, zombie.z, zombie.health / KINDS[zombie.kind].health, 1);
    if (!entity) continue;
    Object.assign(entity, zombie);
    if (zombie.roomId && zombie.roomAwake === undefined) {
      const site = roomSites.get(zombie.siteId);
      const room = site && sweepRooms(site).find(({ id }) => id === zombie.roomId);
      if (room) {
        const { x, z } = roomStart(room);
        Object.assign(entity, { x, z, lx: x, lz: z, roomAwake: false });
      }
    }
    if (!data.rooms && !zombie.look && inBase(entity)) Object.assign(entity, base.entry ?? { x: base.x, z: base.z });
    if (zombie.look) attachTurned(entity, zombie.look);
  }
  factions.groups.forEach((group, i) => {
    const stored = data.factions[i];
    group.met = stored.met ?? (stored.lastAid > 0 || stored.trust !== group.site.trust); // saves from before factions had to be met
    group.trust = stored.trust; group.lastAid = stored.lastAid; group.truceUntil = stored.truceUntil ?? 0;
    if (data.claims) {
      factions.station(group, BUILDINGS.find((site) => site.id === stored.post) ?? null, false);
      group.people.forEach((person, j) => Object.assign(person, stored.people[j]));
    } else {
      group.people.forEach((person, j) => { person.health = stored.people[j].health; });
    }
  });
  if (data.npcs) npcs = data.npcs;
  npcs.forEach((npc) => settleNature(npc));
  if (envoy()) { envoy().parley = true; Object.assign(envoy(), { x: demand.x, z: demand.z }); }
  tracked = siege ? base : (data.tracked === 'radio-task' || data.radioFixed === undefined ? radioTask() : null) ??
    locations().find((site) => site.id === data.tracked) ?? tracked;
  meet();
  autosave = elapsed + CAMPAIGN.autosaveGap;
}
function finishIntro(lock = false) {
  if (state !== 'intro') return;
  intro.dispose(); intro = null;
  enter('play');
  say('Find a shelter', 'Follow the marker and clear the rooms');
  if (lock && input.mode === 'mouse') input.lock();
}
$('skip-intro').onclick = () => finishIntro(true);
/** The talk test: a trader, a loner and two Ash Collectors on watch, no zombies, and a pack worth trading from. */
function talkTest(fresh) {
  const saved = fresh ? null : readCampaigns().test;
  campaignSlot = 'test';
  begin(saved?.roster ?? newCrew());
  if (saved && !saved.ended) restore(saved);
  else {
    placeFounders();
    infestations.clear();
    Object.assign(materials.goods, { food: 6, medicine: 2, ammo: 1 });
    materials.metal = 6; supplies = 3;
    const collectors = factions.groups.find(({ site }) => site.id === 'collectors');
    factions.station(collectors, null);
    collectors.trust = -10; // rivals, but not shooting yet
    const cast = { 'road-trader': { needs: [{ item: 'food', qty: 3, why: 'has barely eaten in two days' }], items: { ammo: 4, hardware: 2, crossbow: 1 } }, loner: { needs: [{ item: 'medicine', qty: 1, why: 'has a wound that is going bad' }] }, 'collectors-0': { needs: [{ item: 'food', qty: 2, why: 'has been on watch since yesterday' }] } };
    npcs = npcs.filter(({ id }) => cast[id] || id.startsWith('collectors'));
    for (const npc of npcs) Object.assign(npc, cast[npc.id]);
    meet();
    checkpoint();
  }
  wake(); rest(false);
  say('Talk test', 'A trader, a loner, and Ash Collectors to the east');
  if (input.mode === 'mouse') input.lock();
}
const openCampaigns = campaignMenu({
  talkTest,
  renderPortraits,
  open() { enter('campaign'); },
  close() { enter('menu'); menuText(); },
  start(slot, data, crew) {
    if (data?.ended || (!data && !crew)) return false;
    campaignSlot = slot;
    begin(data?.roster ?? crew);
    if (data) restore(data);
    else placeFounders();
    if (!data && !checkpoint()) { campaignSlot = null; enter('campaign'); return false; }
    wake(); rest(false);
    if (data) {
      if (!base) say('Find a shelter', 'Follow the marker and clear the rooms');
      if (input.mode === 'mouse') input.lock();
    } else {
      introTime = 0;
      intro = roster.length === 1 ? cruiseIntro(roster[0]) : trainIntro(roster);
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
    horde.clear(); setTerrain(false); me.shake = 0; // back to the town of the menu
    openCampaigns();
  }
};
addEventListener('pagehide', () => checkpoint());

function selectSurvivor(index) {
  const member = roster[index];
  if (!member || member.health <= 0 || member.captured || index === active || isChild(member)) return;
  if (driving) leaveCar();
  if (me.upper) Object.assign(me, upperRoom().lower, { upper: null });
  stairTravel = null;
  putDown();
  Object.assign(roster[active], { health: me.health, most: me.most, calm: me.calm, gun: me.gun, infectedUntil: me.infectedUntil });
  if (campaignSlot !== null) {
    // you step into their shoes; the one you leave stays in the base, or tags along
    Object.assign(roster[active], { x: me.x, z: me.z, yaw: me.yaw, moving: false, stuck: 0, act: 'none', calm: 9, order: inBase(me) ? 'base' : 'follow' });
    Object.assign(me, { pitch: 0, y: 0, vx: 0, vy: 0, vz: 0 });
  }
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
    page = 'camp';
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

function toggleSquad() {
  if (campaignSlot === null) return;
  if (state === 'squad') {
    retirement = null;
    if (me.health <= 0) { enter('over'); menuText(); return; }
    enter('play');
    rest(false);
    if (input.mode === 'mouse') input.lock();
  } else if (state === 'play') openPage('squad');
}
const PAGES = ['squad', 'obituary', 'camp', 'storage', 'map', 'faction', 'crafting'];
/** Turns to a page of the in-game menu, opening it if need be. */
function openPage(name) {
  const stageUp = name === 'squad' || name === 'obituary';
  retirement = null;
  if (state === 'play') { rest(true); picked = active; checkpoint(); }
  page = name;
  if (stageUp) {
    if (state !== 'squad') { if (state !== 'over') enter('squad'); else { picked = active; enter('squad'); } }
    $('squad-status').textContent = '';
    markTab(name);
    refreshSquad();
    (name === 'squad' ? $('squad-list').querySelector('.selected') : $('squad-close'))?.focus({ preventScroll: true });
  } else {
    if (state !== 'manage') enter('manage');
    $('community-status').textContent = '';
    communityTab(name);
    refreshCommunity();
    $('resume').focus();
  }
}
function markTab(selected) { $('map-tab').classList.toggle('locked', !materials.map); for (const name of PAGES) $(`${name}-tab`).setAttribute('aria-pressed', name === selected); }
function turnPage(direction) {
  const open = PAGES.filter((name) => !$(`${name}-tab`).hidden && !$(`${name}-tab`).disabled);
  openPage(open[(open.indexOf(page) + direction + open.length) % open.length]);
}
for (const name of ['squad', 'obituary']) $(`${name}-tab`).onclick = () => openPage(name);
const crowd = () => roster.map((member, index) => ({ member, index })).filter(({ index, member }) => !member.captured && (index === active ? me : member).health > 0);
function refreshSquad() {
  const graves = page === 'obituary', people = crowd(), alone = me.health <= 0;
  for (const name of PAGES) if (name !== 'obituary') $(`${name}-tab`).disabled = alone;
  $('squad-view').hidden = graves; $('obituary-view').hidden = !graves;
  for (const id of ['squad-control', 'squad-chat', 'squad-order', 'squad-retire', 'all-follow', 'all-base']) $(id).hidden = graves;
  if (graves) { drawObituaries(obituaries); renderPortraits($('obituary-view')); return; }
  if (!people.some(({ index }) => index === picked)) picked = active;
  const member = roster[picked], you = picked === active, person = you ? me : member;
  drawNames({ people, selected: picked, active, leader });
  drawCard({ member, person, you, leads: leader === picked, day: clock.day, elapsed, status: whereabouts(member), rapport: you ? null : relationTo(member) });
  $('squad-name').textContent = base?.name ?? 'No base yet';
  $('squad-control').hidden = you || isChild(member);
  $('squad-chat').hidden = you || absent(member) || distanceTo(member, me) >= TALK.range ||
    !clear(me.x, me.z, member.x, member.z, solids, 0);
  $('squad-order').hidden = you || !base;
  $('squad-order').querySelector('span').textContent = member.order === 'follow' ? 'Go back to base' : 'Follow me';
  $('squad-retire').hidden = you || person.infectedUntil !== null;
  $('squad-retire').querySelector('span').textContent = retirement === picked ? 'Confirm: leaves for good' : 'Send to Legacy';
  $('all-follow').hidden = $('all-base').hidden = !base || people.length < 2;
}
function pick(index) {
  picked = index;
  retirement = null;
  $('squad-status').textContent = '';
  refreshSquad();
  $('squad-list').querySelector('.selected')?.focus({ preventScroll: true });
}
function pickNext(direction) {
  if (page !== 'squad') return;
  const people = crowd(), i = people.findIndex(({ index }) => index === picked);
  pick(people[(i + direction + people.length) % people.length].index);
}
function switchTo(member) {
  selectSurvivor(roster.indexOf(member));
  say(me.name, 'You are now playing as them');
  checkpoint();
  toggleSquad();
}
/** Takes two presses: the first asks. Returns what to tell the player. */
function retireMember(index) {
  const member = roster[index];
  if (campaignSlot === null || index === active || !member || member.captured || member.health <= 0 || member.infectedUntil !== null) return '';
  if (retirement !== index) { retirement = index; return `Retire ${member.name} from this campaign and add them to Legacy?`; }
  const data = readCampaigns(), hp = member.health, previousLeader = leader;
  retirement = null;
  data.legacy.push(legacyProfile(member));
  member.health = 0; member.retired = true;
  if (leader === index) leader = null;
  if (checkpoint(data)) return `${member.name} joined the Legacy Pool.`;
  member.health = hp; member.retired = false; leader = previousLeader;
  return 'Could not save the retirement.';
}
$('squad-open').onclick = $('squad-close').onclick = toggleSquad;
$('over-obituary').onclick = () => openPage('obituary');
const squadActions = {
  control() { if (page === 'squad' && picked !== active && isChild(roster[picked])) $('squad-status').textContent = `${roster[picked].name} is a child. You can't take control of them.`; else if (page === 'squad' && picked !== active) switchTo(roster[picked]); else toggleSquad(); },
  order() {
    if (page !== 'squad' || !base || picked === active) return;
    const member = roster[picked];
    order(member, member.order === 'follow' ? 'base' : 'follow');
    checkpoint(); refreshSquad();
  },
  retire() {
    if (page !== 'squad' || $('squad-retire').hidden) return;
    const message = retireMember(picked);
    refreshSquad();
    $('squad-status').textContent = message;
  },
};
$('squad-control').onclick = squadActions.control; $('squad-order').onclick = squadActions.order; $('squad-retire').onclick = squadActions.retire;
$('squad-chat').onclick = () => { if (state === 'squad' && !$('squad-chat').hidden) talkTo(roster[picked], true); };
$('squad-panel').addEventListener('click', (event) => {
  const { pick: chosen, everyone } = event.target.closest('button')?.dataset ?? {};
  if (state !== 'squad') return;
  if (chosen) pick(Number(chosen));
  else if (everyone && base) {
    for (const member of others()) order(member, everyone);
    checkpoint();
    refreshSquad();
  }
});
$('squad-list').addEventListener('dblclick', () => { if (state === 'squad' && picked !== active) squadActions.control(); });
/** In a campaign the community opens on everybody in it. */
function openCommunity() { if (campaignSlot !== null) openPage('squad'); else toggleCommunity(); }
$('community').onclick = openCommunity;
$('resume').onclick = toggleCommunity;
function communityTab(selected) {
  page = selected;
  for (const name of ['camp', 'storage', 'map', 'faction', 'crafting']) $(`${name}-view`).hidden = name !== selected;
  markTab(selected);
}
$('map-tab').onclick = () => openPage('map');
$('storage-tab').onclick = () => openPage('storage');
/** The page with your pack on one side and an open trunk or the locker on the other. */
function refreshStorage() {
  if (campaignSlot === null || page !== 'storage') return;
  const people = [roster[active], ...helpers(), ...(atBase() ? others().filter((member) => member.order === 'base') : [])], to = store();
  drawStorage({ rows: packRows(materials), slots: packSlots(materials), limit: packLimit(), guns: Object.entries(me.own).map(([id, ammo]) => ({ id, ...ammo })), me, people, bags: materials.bags, stores: stores(), to, base, wearName, picture: renderItem, ready: to?.car && { kit: hasTool('kit', to.car) && sound_(to.car) < 100, gas: hasTool('gas', to.car) && to.car.fuel < 99, body: sound_(to.car), fuel: tank(to.car) } });
}
$('storage-view').addEventListener('click', (event) => {
  const { stash: id, at, all, fetch: from, open, wearbag, member, fix } = event.target.closest('button:not(:disabled)')?.dataset ?? {}; let text = '';
  if (state !== 'manage') return;
  if (open) storeAt = open;
  else if (id) text = stash(id, Number(at), !!all);
  else if (from !== undefined) text = fetch_(Number(from));
  else if (fix) { const { car } = store() ?? {}; if (car && (fix === 'kit' ? repairCar(car) : refuelCar(car))) text = fix === 'kit' ? 'The car is repaired.' : 'The tank is full.'; }
  else if (member !== undefined) { const one = roster.find((person) => person.id === member); if (one) { wearBag(one, wearbag === undefined ? -1 : Number(wearbag)); text = one.look.bag ? `${one.name} put on the ${BAGS[one.look.bag].name.toLowerCase()}.` : `${one.name} took off the backpack.`; } }
  else return;
  $('community-status').textContent = text; play(/full|Keep|already/.test(text) ? 'no' : 'take'); checkpoint(); refreshCommunity();
});
$('camp-tab').onclick = () => openPage('camp');
$('faction-tab').onclick = () => openPage('faction');
$('crafting-tab').onclick = () => openPage('crafting');
function focusCommunity(direction) {
  const buttons = [...document.querySelectorAll(`#game-tabs button:not(:disabled), #${state === 'squad' ? 'squad' : 'community'}-panel button:not(:disabled)`)].filter((button) => !button.closest('[hidden]'));
  const focused = buttons.indexOf(document.activeElement);
  buttons[(focused + direction + buttons.length) % buttons.length].focus();
}
for (const id of ['game-tabs', 'community-panel', 'squad-panel']) $(id).addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    focusCommunity(event.shiftKey ? -1 : 1);
  }
});
$('community-panel').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (state !== 'manage' || !button || button.disabled) return;
  const { good: goodId } = button.dataset, good = GOODS[goodId];
  if (good?.fits) {
    const n = loadAmmo(goodId); if (!n) return;
    $('community-status').textContent = `Loaded ${n} ${good.name.toLowerCase()}.`; play('take'); checkpoint(); refreshCommunity();
    return;
  }
  if (good?.use && materials.goods[goodId] > 0) {
    if (good.heals ? me.health >= me.most : !ammoNeeded()) return;
    materials.goods[goodId]--;
    if (good.heals) me.health = Math.min(me.most, me.health + good.heals);
    else for (const [id, ammo] of Object.entries(me.own)) { const g = GUNS[id]; if (!g.melee && g.spare !== Infinity) ammo.spare = Math.min(g.spare, ammo.spare + Math.ceil(g.spare / 4)); }
    $('community-status').textContent = good.heals ? `${me.name} feels better.` : 'Ammo loaded.';
    play('take'); checkpoint(); refreshCommunity();
    return;
  }
  const { stone } = button.dataset;
  if (stone) {
    const done = makeStone(stone, $('crafting-actions').querySelector(`[data-words="${CSS.escape(stone)}"]`)?.value);
    if (done) { $('community-status').textContent = done; play('buy'); checkpoint(); refreshCommunity(); }
    return;
  }
  const { wear: put, rip } = button.dataset;
  if (campaignSlot !== null && (put ?? rip) !== undefined && materials.wardrobe[put ?? rip]) {
    if (rip !== undefined && !atTable()) return;
    const name = wearName(materials.wardrobe[put ?? rip]).toLowerCase();
    if (rip !== undefined) { materials.wardrobe.splice(rip, 1); materials.cloth += 2; } else wear(Number(put));
    $('community-status').textContent = rip !== undefined ? `Cut up the ${name} for 2 cloth.` : `${me.name} put on the ${name}.`;
    play('take'); checkpoint(); refreshCommunity();
    return;
  }
  const { survivor, manage, track, aid, retire, release, scrap, craft, leader: appointment } = button.dataset;
  if (scrap || craft) {
    if (!atTable()) return;
    const item = SCRAP_ITEMS[scrap], recipe = CRAFT_RECIPES[craft];
    let message;
    if (scrap === 'all') {
      const sum = {};
      for (const [id, n] of Object.entries(materials.items)) { for (const [what, each] of Object.entries(SCRAP_ITEMS[id]?.gives ?? {})) if (n) sum[what] = (sum[what] ?? 0) + each * n; materials.items[id] = 0; }
      for (const [what, n] of Object.entries(sum)) materials[what] += n;
      if (Object.keys(sum).length) message = `Recovered ${givesText(sum)}.`;
    } else if (item && materials.items[scrap] > 0) {
      materials.items[scrap]--;
      for (const [what, n] of Object.entries(item.gives)) materials[what] += n;
      message = `Recovered ${givesText(item.gives)}.`;
    } else if (recipe && canCraft(recipe, stock()) && !(['hatchet', 'shovel'].includes(craft) && materials[craft]) && (craft !== 'ammo' || ammoNeeded())) {
      spend(recipe.cost);
      if (craft === 'shovel') { materials.shovel = true; message = 'Shovel crafted. You can now dig graves.'; }
      else if (craft === 'hatchet') { materials.hatchet = true; message = 'Hatchet crafted. You can now cut timber trees.'; }
      else if (craft === 'ammo') { fill(); message = 'Ammo crafted and restocked.'; }
      else if (craft === 'bag') { gainBag(1); message = 'Small backpack made. Put it on somebody on the Storage page.'; }
      else if (recipe.good) { materials.goods[recipe.good] += recipe.output; message = `Crafted ${recipe.output} ${GOODS[recipe.good].name.toLowerCase()}.`; }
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
    const message = retireMember(Number(retire));
    if (message) $('community-status').textContent = message;
    refreshCommunity();
    return;
  }
  if (survivor !== undefined) {
    selectSurvivor(Number(survivor));
    $('community-status').textContent = `Now controlling ${me.name}.`;
  } else if (track) {
    tracked = (track === 'radio-task' ? radioTask() : locations().find((place) => place.id === track)) ?? tracked;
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
      $('community-status').textContent = `${group.site.name} received your aid. ${relationOf(group)}.`;
    }
  } else if (manage && atBase()) {
    const upgrade = SHELTERS[level + 1];
    if (manage === 'upgrade' && upgrade && supplies >= upgrade.cost) {
      supplies -= upgrade.cost;
      level++;
      $('community-status').textContent = `${upgrade.name} built.`;
      play('buy');
    } else if (manage === 'recruit' && livingCount() < beds() && supplies >= COMMUNITY.recruitCost) {
      supplies -= COMMUNITY.recruitCost;
      const member = campaignSlot === null ? newSurvivor(roster) : profile(roster, [...names_()]);
      member.record = { kills: 0, heads: 0, since: clock.day };
      strapOn(member); roster.push(member);
      if (campaignSlot !== null) Object.assign(member, spotFor(member), { yaw: 0, order: 'base' });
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
  const best = save.best; $('sound').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; $('play-label').textContent = state === 'paused' ? 'Resume' : state === 'over' ? 'Try again' : 'Waves Mode';
  $('waves-description').hidden = state !== 'menu';
  $('campaign-open').hidden = state !== 'menu';
  $('over-obituary').hidden = state !== 'over' || campaignSlot === null || !obituaries.length;
  $('campaign-exit').hidden = campaignSlot === null || !['over', 'paused'].includes(state);
  $('play').hidden = state === 'over' && campaignSlot !== null;
  $('menu').querySelector('h1').textContent = state === 'over' ? 'Community lost' : state === 'paused' ? 'Paused' : 'Lost Hope';
  $('lead').hidden = state === 'menu';
  $('lead').textContent = state === 'over' ? `Your last survivor fell on ${campaignSlot === null ? `wave ${n}` : `day ${clock.day}`}. The squad took down ${me.kills} zombies.` : state === 'paused' ? `${livingCount()} survivors · ${base?.name ?? 'No base claimed'}` : '';
  $('score').textContent = best ? `Best: wave ${best.wave}, ${best.kills} zombies` : '';
  $('how').innerHTML = input.mode === 'touch' ? 'Left thumb walks, right thumb looks. Push the stick up to run. Open <b>Squad</b> to switch survivors or give orders, and <b>Community</b> to manage your base.' : input.mode === 'pad' ? 'Sticks walk and look. <b>RT</b> fire, <b>LT</b> aim, <b>X</b> reload, <b>Y</b> swap guns, <b>B</b> interact, <b>Left-stick click</b> run, <b>LB</b> melee, <b>Right-stick click</b> crouch, <b>View / Select</b> camp, <b>D-pad left</b> survivors. In Community, use the <b>D-pad</b> and <b>A</b>.' : 'The <b>mouse</b> looks around. <b>1–5</b> or the <b>wheel</b> also change weapons, the <b>arrow keys</b> also walk, and <b>Esc</b> always pauses. Click a key below to change it.';
  $('bindings').hidden = input.mode === 'touch' || input.mode === 'pad';
}
function begin(crew) {
  me.upper = null; stairTravel = null;
  demand = null; nextTribute = null; $('tribute-dialog').hidden = true;
  relationships = {}; travelTime = 0; usedNames = new Set();
  forcedDoors = {}; lastNoise = null; me.crouched = false; me.crouchHeight = 0;
  horde.clear();
  if (driving) engine(null);
  driving = null; riders = []; locker = []; leftovers = {}; storeAt = null; body.classList.remove('driving');
  cars = VEHICLES.map((car) => ({ ...car, health: 0, fuel: 0, trunk: [], known: false }));
  doorPositions = {};
  packs = []; packCount = 0; siege = null; sieges = 0; gates = []; radioFixed = false; nextSiege = Infinity; for (const kind of Object.keys(PACKS)) nextPack[kind] = between(PACKS[kind].first);
  base = null; relocation = null; builds = []; built = 0; stopBuilding(); nextMeeting = RESCUE.first; nextCall = RESCUE.callFirst; callCount = 0; noteUntil = 0; remains = []; digging = null;
  found = new Set();
  setTerrain(campaignSlot !== null);
  for (const model of companions.values()) model.dispose();
  companions.clear();
  for (const d of drops.splice(0)) scene.remove(d.g);
  stains.count = stain = 0;
  roster = crew ?? [];
  if (!crew) while (roster.length < COMMUNITY.starters) roster.push(newSurvivor(roster));
  roster.forEach(strapOn);
  if (campaignSlot === null) for (const member of roster) member.own.bat ??= { clip: 1, spare: 0 }; // for when the bullets run out
  if (campaignSlot !== null) roster.forEach((member) => settleNature(member));
  for (const { label } of barks.splice(0)) label.remove();
  active = Math.max(0, roster.findIndex((member) => !isChild(member)));
  supplies = campaignSlot === null ? COMMUNITY.startingSupplies : 0;
  materials = newMaterials();
  gathered = {};
  felled = new Set();
  seed = Math.floor(Math.random() * 4294967296);
  cars.forEach((car, i) => Object.assign(car, findCar(car, i, seed)));
  found = new Set();
  obituaries = [];
  stage.clear();
  for (const member of roster) member.record ??= { kills: 0, heads: 0, since: 1 };
  level = regroup = 0;
  elapsed = 0;
  clock = worldClock(0);
  leader = null;
  retirement = null;
  encounter = CAMPAIGN.firstEncounter;
  autosave = CAMPAIGN.autosaveGap;
  factions.reset();
  for (const group of factions.groups) { group.met = campaignSlot === null; if (campaignSlot !== null && !testing()) group.trust = firstImpression(group.site.id, seed); }
  claims = new Set();
  activated = new Set();
  swept = new Set();
  roomReserves = new Map();
  infestations = new Set(buildings().filter((site, i) => outerSite(site) || i % 3 !== 0 || site.crowd > 3).map((site) => site.id));
  if (campaignSlot !== null) for (const [i, id] of ['north-chapel', 'courier', 'loading'].entries()) {
    const post = BUILDINGS.find((site) => site.id === id);
    factions.station(factions.groups[i], post);
    infestations.delete(id);
  }
  populate(); meet();
  $('crafting-tab').hidden = $('map-tab').hidden = $('storage-tab').hidden = $('squad-tab').hidden = $('obituary-tab').hidden = $('squad-open').hidden = campaignSlot === null;
  for (const name of PAGES) $(`${name}-tab`).disabled = false;
  communityTab('camp');
  looted = new Set();
  Object.assign(me, roster[active], { x: 3, z: 9, y: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, points: 0, cool: 0, reload: 0, kills: 0, heads: 0, shake: 0, bloom: 0, walk: 0, speed: 0, held: false });
  aimed = gained = gainT = beat = stepAt = 0;
  tracked = firstShelter();
  n = 0;
  queue = [];
  pause = COMMUNITY.firstWaveDelay;
  field.at = -1;
  arms.show(me.gun);
  enter('play');
  if (campaignSlot === null) say('Find a shelter', 'Follow the marker to a claimable base');
  else { $('say').classList.remove('on'); set('intro-caption', ''); }
}
function go() { if (state === 'over' && campaignSlot !== null) return; wake(); rest(false); if (state === 'paused') enter('play'); else begin(); if (input.mode === 'mouse') input.lock(); }
function stop() { if (state !== 'play') return; checkpoint(); enter('paused'); menuText(); rest(true); }
$('play').onclick = go; $('sound').onclick = () => { wake(); mute(!isMuted()); menuText(); };
function showSettings(open) {
  choosing = null; if (open) { menuText(); drawBindings(); }
  $('settings-panel').hidden = !open;
  $('settings-open').setAttribute('aria-expanded', open);
  $('menu').querySelector('.menu-actions').hidden = open;
  (open ? $('sound') : $('settings-open')).focus();
}
// ---- your own keys
let choosing = null; // the action waiting for a key
function drawBindings(note = '') {
  $('bind-list').innerHTML = Object.entries(ACTIONS).map(([id, [name]]) => `<div><span>${name}</span><button type="button" data-bind="${id}" aria-label="${name}: ${escapeText(keyOf(id))}" class="${choosing === id ? 'waiting' : ''}">${choosing === id ? 'Press a key…' : escapeText(keyOf(id))}</button></div>`).join('');
  $('bind-note').textContent = choosing ? 'Press a key or mouse button. Esc cancels.' : note;
  for (const key of document.querySelectorAll('kbd[data-key]')) key.textContent = keyOf(key.dataset.key);
}
function chooseKey(code) {
  const id = choosing; choosing = null; let note = '';
  if (code !== 'Escape') { const { ok, other } = input.bindings.set(id, code); note = !ok ? `${keyName(code)} cannot be changed.` : other ? `${ACTIONS[id][0]} is now ${keyOf(id)}. ${ACTIONS[other][0]} moved to ${keyOf(other)}.` : `${ACTIONS[id][0]} is now ${keyOf(id)}.`; }
  input.release(); input.pressed.clear(); drawBindings(note); $('bind-list').querySelector(`[data-bind="${id}"]`).focus();
}
$('bind-list').addEventListener('click', (event) => { const id = event.target.closest('[data-bind]')?.dataset.bind; if (!id || choosing) return; choosing = id; drawBindings(); $('bind-list').querySelector(`[data-bind="${id}"]`).focus({ preventScroll: true }); });
$('bind-reset').onclick = () => { choosing = null; input.bindings.reset(); drawBindings('All keys are back to normal.'); };
drawBindings(); // the keys named in the menus
// while a key is being chosen, nothing else hears it
addEventListener('keydown', (event) => { if (!choosing) return; event.preventDefault(); event.stopImmediatePropagation(); if (!event.repeat) chooseKey(event.code); }, true);
addEventListener('mousedown', (event) => { if (!choosing) return; event.preventDefault(); event.stopImmediatePropagation(); chooseKey('Mouse' + event.button);
  const swallow = (click) => { click.preventDefault(); click.stopImmediatePropagation(); }; addEventListener('click', swallow, true); addEventListener('mouseup', () => setTimeout(() => removeEventListener('click', swallow, true)), { once: true }); // this click chose a key, and does nothing else
}, true);
addEventListener('contextmenu', (event) => { if (!$('settings-panel').hidden) event.preventDefault(); });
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
  const far = spawns.map((s) => [s, Math.hypot(s[0] - me.x, s[1] - me.z)]).filter(([s, d]) => d > 11 && !inBase({ x: s[0], z: s[1] }) && !(builds.length && base && Math.hypot(s[0] - base.cx, s[1] - base.cz) < buildRadius(base))).sort((a, b) => a[1] - b[1]).slice(0, 7);
  const [s] = far[Math.floor(Math.random() * far.length)];
  const position = { x: s[0] + (Math.random() - .5) * 2.4, z: s[1] + (Math.random() - .5) * 2.4 };
  if (campaignSlot !== null) push(position, .42, barred);
  return horde.add(kind, position.x, position.z, health, pace);
}

function hurt(z, damage = z.damage, bite = true) {
  if (me.upper || stairTravel) return;
  if (driving) { if (!bite && state === 'play') { dent(driving, damage * .6); play('hit', panTo(z.x, z.z)); } return; }
  if (state !== 'play' || regroup > 0 || bite && (distanceTo(me, z) > 2.6 || campaignSlot !== null && !clear(me.x, me.z, z.x, z.z, barred, .02))) return;
  if (bite && me.infectedUntil === null) {
    me.infectedUntil = elapsed + INFECTION_SECONDS;
    say('Infected', `${me.name} has two days left`);
  }
  me.health = Math.max(0, me.health - damage * (campaignSlot !== null ? armorOf(me.look) : 1) * (atBase() ? defenseScale(level) : 1));
  me.calm = 0; me.shake = 1; play('hurt'); $('from').style.transform = `rotate(${(me.yaw - Math.atan2(-(z.x - me.x), -(z.z - me.z))) * 180 / Math.PI}deg)`; $('from').style.opacity = 1; navigator.vibrate?.(60);
  if (me.health <= 0) {
    const infected = me.infectedUntil !== null;
    bury(roster[active], bite ? `Killed by ${{ walker: 'a walker', runner: 'a runner', brute: 'a brute' }[z.kind]}` : `Shot by ${z.group.site.name}`, campaignSlot === null && infected);
    leaveBody(roster[active], me, infected);
    loseActive('was lost');
  }
}
/** Writes somebody's obituary. Call it while they still lead, so that it can say so. */
function bury(member, cause, turned = false) {
  if (campaignSlot === null) return;
  const { kills, heads, since } = member.record;
  obituaries.push({ id: member.id, name: member.name, look: member.look, trait: member.trait.name, was: member.courage && `${COURAGE[member.courage].name}, ${PERSONAS[member.persona].name.toLowerCase()}`, day: clock.day, clock: clock.clock, cause, kills, heads, days: clock.day - since + 1, leader: leader === roster.indexOf(member), turned });
}
function loseActive(cause) {
  if (driving) leaveCar();
  me.health = 0;
  if (leader === active) leader = null;
  // someone beside you takes over before someone back at base
  const near = others().filter((member) => !isChild(member)).sort((a, b) => absent(a) - absent(b) || (a.order !== 'follow') - (b.order !== 'follow') || distanceTo(me, a) - distanceTo(me, b))[0];
  const next = near ? roster.indexOf(near) : campaignSlot !== null ? -1 : roster.findIndex((member, index) => index !== active && member.health > 0);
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
  if (campaignSlot === null || !member.look || isChild(member)) return;
  const position = push(member === me ? { x: me.x + 1.5, z: me.z + 1.4 } : { x: member.x, z: member.z }, .36, solids);
  const zombie = horde.add('walker', position.x, position.z, 86, 1);
  const body = leaveBody(member, { ...position, yaw: member.yaw }, true);
  if (zombie) {
    attachTurned(zombie, member.look); zombie.was = member.id;
    if (body) Object.assign(body, { state: 'up', rises: null });
    const entry = obituaryOf(member); if (entry) delete entry.lying;
  }
}
function advanceWorld(dt) {
  const previousDay = clock.day;
  elapsed += dt;
  clock = worldClock(elapsed);
  if (clock.day !== previousDay) {
    const deliveries = factions.groups.filter((group) => group.met && factionStanding(group.trust) === 'Allied' && group.people.some((person) => person.health > 0)).length;
    const delivered = deliveries * DIPLOMACY.dailySupplies * (clock.day - previousDay);
    if (campaignSlot === null) {
      supplies += delivered;
      if (delivered) say('', `Allied deliveries · +${delivered} supplies`);
    }
    if (campaignSlot !== null) {
      if (Math.floor(clock.day / GATHER.regrow) > Math.floor(previousDay / GATHER.regrow)) felled.clear();
      for (const npc of npcs) if (!npc.gone) wakeNpc(npc, clock.day);
      { const n = delivered + Math.max(0, claims.size - 1) * (clock.day - previousDay); if (n) deliver('hardware', n); }
      if (delivered) say('', `Allied deliveries · +${delivered} broken hardware`);
      if (base && leader !== null) deliver('sticks', CAMPAIGN.leaderSupplies * (clock.day - previousDay));
      for (const group of factions.groups) {
        if (testing() || demand?.faction === group.site.id || roster.some((member) => member.captured === group.site.id) || !group.people.some((person) => person.health > 0) || (group.post && (clock.day % 3 !== 0 || distanceTo(me, group.post) < 25))) continue;
        const candidates = BUILDINGS.filter((site) => siteStatus(site) === 'Unclaimed' && distanceTo(me, site) > 24);
        if (candidates.length) factions.station(group, candidates[(clock.day + factions.groups.indexOf(group) * 7) % candidates.length]);
      }
      const vacant = BUILDINGS.filter((site) => siteStatus(site) === 'Unclaimed' && distanceTo(me, site) > 25);
      if (vacant.length && !testing()) infestations.add(vacant[clock.day % vacant.length].id);
    }
  }
  for (const [index, member] of roster.entries()) {
    if (index === active || member.health <= 0 || member.infectedUntil === null || elapsed < member.infectedUntil) continue;
    if (member.captured) {
      Object.assign(member, cageAt(factionById(member.captured)));
      if (tracked?.id === `captive-${member.id}`) tracked = base;
      delete member.captured;
    }
    bury(member, 'Died of a zombie bite', true);
    turn(member);
    member.health = 0;
    if (leader === index) leader = null;
    say(`${member.name} died`, 'The infection ran its course');
  }
  if (me.infectedUntil !== null && elapsed >= me.infectedUntil) {
    bury(roster[active], 'Died of a zombie bite', true);
    turn(me);
    loseActive('turned');
  }
}
/** One bullet: the first wall or target on its way. */
function bullet(o, d, g) {
  const flight = upperRoom();
  if (flight) {
    const ground = d.y < 0 ? (STOREY_HEIGHT - o.y) / d.y : Infinity, local = { x: o.x, y: o.y - STOREY_HEIGHT, z: o.z };
    const hit = flight.solids.reduce((best, box) => Math.min(best, rayBox(local, d, box)), ground);
    return { t: Math.min(hit, g.range), who: null, head: false, wall: hit <= g.range, ground: hit === ground };
  }
  let wall = d.y < 0 ? -o.y / d.y : Infinity; const ground = wall; for (const s of solids) wall = Math.min(wall, rayBox(o, d, s)); for (const s of doors) if (s.open < .5) wall = Math.min(wall, rayBox(o, d, s)); let best = Math.min(wall, g.range), who = null, head = false;
  for (const z of horde.list) { if (z.health <= 0 || z.rise < .35) continue; const a = rayBall(o, d, z.head.x, z.head.y, z.head.z, .155 * z.size), b = rayPost(o, d, z.x, z.z, .27 * z.size * z.wide, .05, 1.42 * z.size * Math.min(1, z.rise)); if (a < best) { best = a; who = z; head = true; } if (b < best - (head && who === z ? .25 : 0)) { best = b; who = z; head = false; } }
  for (const person of campaignSlot === null ? factions.people : [...factions.people, ...strangers.filter((one) => around(one) && !isChild(one.npc))]) {
    if (person.health <= 0) continue;
    const skull = rayBall(o, d, person.x, 1.665 * person.actor.height, person.z, .13);
    const torso = rayPost(o, d, person.x, person.z, HUMANS.radius, .05, 1.48 * person.actor.height);
    const hit = Math.min(skull, torso);
    if (hit < best) { best = hit; who = person; head = skull <= torso; }
  }
  return { t: best, who, head, wall: !who && wall <= g.range, ground: ground === wall };
}
const facingTarget = (point) => (-Math.sin(me.yaw) * (point.x - me.x) - Math.cos(me.yaw) * (point.z - me.z)) / (distanceTo(me, point) || 1);
const takedownTarget = () => me.crouched && !driving && !building && !carried() && !me.upper && !stairTravel &&
  horde.list.find((z) => facingTarget(z) > .8 && canTakedown(z, me, time, barred));
function forceDoor() {
  const door = doors.find((candidate) => candidate.locked && distanceTo(me, candidate) < 1.85 && facingTarget(candidate) > .7);
  if (!door) return false;
  const id = accessId('house', door.house.id), hits = (forcedDoors[id] ?? 0) + 1;
  noise('door'); play(hits >= 3 ? 'break' : 'thud'); arms.swing(); me.cool = BASH.every;
  if (hits >= 3) {
    delete forcedDoors[id]; found.add('unlocked:' + id); doorPositions[door.id] = true; secureBase();
    say('Door forced open', door.house.name);
  } else { forcedDoors[id] = hits; say('Door latch damaged', `${hits}/3 hits`); }
  checkpoint();
  return true;
}
/** A swing: whoever is in reach and roughly in front of you, nearest to the middle first. */
function strike(g) {
  if (me.cool > 0) return;
  if (me.upper) { me.cool = g.every; arms.swing(); play('swing'); return; }
  const silent = takedownTarget();
  if (silent) {
    me.cool = .85; arms.swing(); D.set(0, 0, 0);
    land(new Map([[silent, { damage: silent.health, head: false, at: new T.Vector3(silent.x, 1.3, silent.z) }]]));
    say('Stealth takedown', '');
    return;
  }
  if (campaignSlot !== null && forceDoor()) return;
  me.cool = g.every; arms.swing(); play('swing');
  if (!me.crouched) noise('melee');
  cam.updateMatrixWorld(); const o = cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), flat = Math.hypot(f.x, f.z) || 1;
  const targets = [];
  for (const z of [...horde.list, ...factions.people, ...strangers.filter((one) => around(one) && !isChild(one.npc))]) {
    if (z.health <= 0 || z.rise < .35) continue;
    const dx = z.x - me.x, dz = z.z - me.z, d = Math.hypot(dx, dz) || .001, turn = (dx * f.x + dz * f.z) / d / flat;
    if (d > g.reach + .25 * ((z.size ?? 1) - 1) || turn < .72) continue;
    const top = z.group || z.npc ? 1.665 * z.actor.height : z.head.y, y = Math.max(.7, Math.min(top, o.y + f.y / flat * d));
    W.set(dx, y - o.y, dz).normalize();
    const l = Math.hypot(dx, y - o.y, dz);
    if ([...solids, ...doors.filter((door) => door.open < .5)].some((s) => rayBox(o, W, s) < l)) continue;
    targets.push({ z, turn, head: y > top - .2 && turn > .93, at: new T.Vector3(z.x, y, z.z) });
  }
  const hits = new Map();
  for (const { z, head, at } of targets.sort((a, b) => b.turn - a.turn).slice(0, g.cleave)) {
    hits.set(z, { damage: g.damage * (head ? 1.5 : 1), head, at, shove: g.shove });
    splash(at, 8, head ? '#a3150f' : '#7a1510', 2.4, f);
  }
  D.copy(f);
  land(hits);
  me.pitch -= g.kick * .3;
}
function shoot(want) {
  const g = GUNS[me.gun], a = own(); if (g.melee) { strike(g); return; } if (me.cool > 0 || me.reload > 0) return; if (!a.clip) { if (a.spare) reload(); else { reload(); if (me.reload <= 0) { play('empty'); me.cool = .3; say('', `No ammo left for your ${g.name.toLowerCase()} · Switch weapons or find more`); } } return; }
  a.clip--; me.cool = g.every; arms.fire(); play(me.gun); if (!g.quiet) burst.intensity = 40; me.bloom = Math.min(1, me.bloom + .35);
  noise(g.quiet ? 'crossbow' : 'gunshot');
  cam.updateMatrixWorld(); const o = cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  if (input.mode !== 'mouse' && !bullet(o, f, g).who) { let best = input.mode === 'touch' ? .075 : .05, to = null; for (const z of horde.list) { if (z.health <= 0 || z.rise < .6) continue; for (const y of [z.head.y, 1.1 * z.size]) { V.set(y === z.head.y ? z.head.x : z.x, y, y === z.head.y ? z.head.z : z.z).sub(o); const l = V.length(); V.divideScalar(l); const q = V.angleTo(f); if (q < best && l < g.range && bullet(o, V, g).who === z) { best = q; to = V.clone(); } } } if (to) f.copy(to); } // thumbs get a little help
  const hits = new Map(), wide = g.spread * (me.trait.spread ?? 1) * (want.aim ? me.gun === 'shotgun' ? .75 : .15 : 1 + me.bloom * .9 + me.speed * .12);
  for (let i = 0; i < g.pellets; i++) { const q = Math.random() * 6.283, r = Math.sqrt(Math.random()) * wide; D.copy(f).addScaledVector(right, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r).normalize(); const h = bullet(o, D, g); V.copy(o).addScaledVector(D, h.t); if (h.who) { const w = hits.get(h.who) || { damage: 0, head: false, at: V.clone() }; w.damage += g.damage * (h.head ? 2.6 : 1) * (me.gun === 'shotgun' ? Math.max(.35, 1 - h.t / 32) : 1); w.head ||= h.head; hits.set(h.who, w); splash(V, g.pellets > 1 ? 4 : 9, h.head ? '#a3150f' : '#7a1510', 2.6, D); } else if (h.wall) splash(V, 4, h.ground ? '#4a4a40' : '#c9b07a', 1.6);
    if (i < 3) { const l = trails[trail]; trail = (trail + 1) % trails.length; W.copy(o).addScaledVector(right, want.aim ? 0 : .13).addScaledVector(up, -.12).addScaledVector(f, .7); l.m.position.copy(W).add(V).multiplyScalar(.5); l.m.scale.z = W.distanceTo(V); l.m.lookAt(V); l.t = .05; l.m.visible = true; } }
  land(hits);
  me.pitch += g.kick * (want.aim ? .6 : 1); me.yaw += (Math.random() - .5) * g.kick * .5;
}
/** Hands out the damage of one shot or swing. */
function land(hits) {
  for (const [z, h] of hits) {
    z.health -= h.damage;
    const marker = $('mark'); marker.className = h.head ? 'head' : ''; marker.style.opacity = 1;
    play(h.head ? 'head' : 'hit', panTo(z.x, z.z));
    if (z.npc) { hurtStranger(z); continue; }
    if (z.group) {
      if (z.parley) finishDemand('resist');
      if (campaignSlot !== null) for (const person of z.group.people) if (mindOf(person)) witnessHurt(mindOf(person), clock.day);
      identify(z.group, false);
      z.group.truceUntil = 0;
      const previous = factionStanding(z.group.trust);
      z.group.trust = Math.max(-100, Math.min(DIPLOMACY.hostileTrust, z.group.trust - DIPLOMACY.attackPenalty));
      if (previous !== 'Hostile') say('', `${z.group.site.name} are now your enemies`);
      continue;
    }
    fought(z, roster[active]);
    z.hit = Math.min(1, z.hit + h.damage / 60 / z.size);
    if (h.shove) { // a blow knocks them back and out of their stride
      const d = distanceTo(me, z) || 1;
      z.x += (z.x - me.x) / d * h.shove / z.size; z.z += (z.z - me.z) / d * h.shove / z.size;
      push(z, .34, barred);
      if (z.kind !== 'brute') { z.swing = 0; z.cool = Math.max(z.cool, .35); }
    }
    if (z.health > 0) { earn(10); continue; }
    me.kills++; if (h.head) me.heads++;
    fell(z, roster[active], h.head, h.at);
    earn((h.head ? 40 : 0) + ({ walker: 60, runner: 80, brute: 250 })[z.kind]);
    if (campaignSlot === null && Math.random() < (z.kind === 'brute' ? 1 : .07)) drop(z.x, z.z);
  }
}
function reload() { const g = GUNS[me.gun], a = own(); if (!a.spare && !g.melee && campaignSlot !== null) for (const id of ['nines', 'rounds', 'shells', 'bolts']) if (GOODS[id].fits.includes(me.gun) && materials.goods[id]) { const n = loadAmmo(id, me.gun); if (n) say('', `Loaded ${n} from your pack`); } if (me.reload > 0 || a.clip === g.clip || !a.spare) return; me.reload = g.reload * (me.trait.reload ?? 1); play('reload'); }
function swap(id) { const list = Object.keys(GUNS).filter((k) => me.own[k]); id ??= list[(list.indexOf(me.gun) + 1) % list.length]; if (!me.own[id] || id === me.gun) return; me.gun = id; me.reload = 0; me.cool = .25; arms.show(id); }
function buy(s) {
  const has = me.own[s.kind], g = GUNS[s.kind], cost = has ? Math.round(s.cost / 2) : s.cost; if (me.points < cost || s.kind === 'health' && me.most >= 200) return play('no'); if (has && has.spare >= g.spare && has.clip === g.clip) return play('no');
  me.points -= cost; play('buy'); if (g) { me.own[s.kind] = { clip: g.clip, spare: g.spare }; swap(s.kind); } else if (s.kind === 'ammo') fill(); else { me.most += 25; me.health = me.most; }
}
const fill = () => { for (const [k, a] of Object.entries(me.own)) { a.spare = GUNS[k].spare; a.clip = GUNS[k].clip; } };

const sweepRooms = (site) => roomFloor(site).filter(({ spots }) => spots.length);
const roomStart = ({ spots }) => spots.find((spot) => distanceTo(me, spot) > 1.3) ?? spots[0];
const coastalShelter = ({ id }) => id === 'pier' || id === 'clubhouse';
const needsSweep = (site) => !claims.has(site.id) && !occupying(site) &&
  !testing() && (!swept.has(site.id) || infestations.has(site.id));
const claimReady = (site) => site === base || !needsSweep(site) && !occupying(site) &&
  (!SAFEHOUSES.includes(site) || !base || coastalShelter(site));
function trackPoint(site) {
  if (campaignSlot === null || !site || !SAFEHOUSES.includes(site) && !BUILDINGS.includes(site)) return site;
  if (claimReady(site)) return layout(site).desk;
  return site.entry ?? site;
}
function infectedRooms(site) {
  if (!needsSweep(site)) return '';
  const rooms = sweepRooms(site).length;
  const garrison = horde.list.filter((zombie) => zombie.health > 0 && zombie.siteId === site.id);
  if (activated.has(site.id) && garrison.some((zombie) => !zombie.roomId)) return 'Clear the infected';
  const remaining = roomReserves.get(site.id) ?? (activated.has(site.id) ? garrison : null);
  const left = remaining ? new Set(remaining.map(({ roomId }) => roomId)).size : rooms;
  return left ? `Clear the infected · ${rooms - left}/${rooms} rooms cleared` : '';
}
function infestBuildings() {
  for (const site of roomSites.values()) {
    const distance = Math.hypot(Math.max(0, Math.abs(me.x - site.cx) - site.w / 2),
      Math.max(0, Math.abs(me.z - site.cz) - site.d / 2));
    const near = distance < 16;
    if (!near && !activated.has(site.id) || !needsSweep(site)) continue;
    if (activated.has(site.id)) {
      const guards = horde.list.filter((zombie) => zombie.health > 0 && zombie.siteId === site.id);
      if (!guards.length) {
        infestations.delete(site.id);
        activated.delete(site.id);
        swept.add(site.id);
      } else if (distance > 48 && guards.every((guard) => distanceTo(me, guard) > 48)) {
        roomReserves.set(site.id, guards.map(({ kind, x, z, health, yaw, size, roomId, roomAwake }) =>
          ({ kind, x, z, health, yaw, size, roomId, roomAwake })));
        vanish((zombie) => zombie.siteId === site.id);
        activated.delete(site.id);
      }
      continue;
    }
    const reserved = roomReserves.get(site.id);
    const rooms = reserved ?? sweepRooms(site);
    if (horde.list.length + rooms.length > horde.max) continue;
    if (reserved) for (const guard of reserved) {
      const z = horde.add(guard.kind, guard.x, guard.z, 65, .93);
      Object.assign(z, guard, { siteId: site.id, rise: 1 });
    }
    else for (const [index, room] of rooms.entries()) {
      const spot = roomStart(room);
      const zombie = horde.add(!site.entry && rooms.length > 6 && index === 2 ? 'runner' : 'walker', spot.x, spot.z, 65, .93);
      Object.assign(zombie, { siteId: site.id, roomId: room.id, roomAwake: false, rise: 1 });
    }
    roomReserves.delete(site.id);
    activated.add(site.id);
    infestations.add(site.id);
  }
}
function claimBuilding(building) {
  const occupant = occupying(building);
  if (occupant) factions.station(occupant, null);
  claims.add(building.id);
  const first = !base;
  if (first) { base = building; secureBase(); settleIn(); }
  tracked = building; if (first) startRadioTask();
  say(first ? 'Base claimed' : 'Outpost claimed', first ? `${building.name} · First task: fix the radio` : building.name);
  play('buy');
  checkpoint();
}

/** Something to search, take or open within reach and in front of you. */
function armsNearby(facing) {
  const near = (place, reach) => distanceTo(me, place) < reach && (facing(place) > .35 || distanceTo(me, place) < .6);
  const beside = ({ id, car }) => !found.has(id) && !carLocked(seed, car, found) && gapTo(cars[car], me) < DRIVE.seat && facing(cars[car]) > .25 && fromCar(cars[car], me).z > -1.7;
  const inSite = (id) => !id || BUILDINGS.some((site) => site.id === id && insideBuilding(site, me));
  const spots = GUN_SPOTS.filter((spot) => spot.car !== undefined ? beside(spot) : !found.has(spot.id) && inSite(spot.site) && near(spot, spot.reach));
  for (const safe of SAFES) {
    if (Math.abs(safe.x - me.x) > 25 || Math.abs(safe.z - me.z) > 25 || !inSite(safe.site)) continue;
    const note = noteOf(safe, seed);
    if (!found.has('code:' + safe.id) && near(note, 1.7)) spots.push({ ...note, kind: 'note', id: 'code:' + safe.id, safe });
    if (!found.has(safe.id) && near(safe, safe.reach)) spots.push(safe);
  }
  return spots.sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0];
}
/** What the prompt says about it, whether you can, and what happens then. */
function search(spot) {
  if (spot.kind === 'note') return { prompt: 'Read the note', action: 'Read', run() {
    found.add(spot.id);
    say(`Safe code ${safeCode(seed, spot.safe.id)}`, `The gun safe in ${spot.safe.name}`);
    play('take');
  } };
  if (spot.kind === 'safe' && !found.has('open:' + spot.id)) {
    const code = found.has('code:' + spot.id);
    return { prompt: code ? `Open gun safe <b>${safeCode(seed, spot.id)}</b>` : 'Gun safe · Find the code in this house', action: 'Open', blocked: !code, run() {
      found.add('open:' + spot.id);
      say('', gunAt(spot, seed) ? `The safe is open · ${GUNS[gunAt(spot, seed)].name} inside` : 'The safe is open · No firearm inside');
      play('safe');
    } };
  }
  const id = gunAt(spot, seed), g = GUNS[id], has = me.own[id], closed = spot.kind === 'glove';
  const full = !!has && has.spare >= g.spare && has.clip >= g.clip;
  const look = closed ? 'Search glove compartment' : !g ? `Search ${spot.kind === 'safe' ? 'gun safe' : spot.name}` : null;
  // you can see what lies in the open, so only then can you know that you have no use for it
  return { prompt: look ?? (full ? `${g.name} · You are carrying a full one` : has ? `Take ${g.name.toLowerCase()} ammo` : `Take <b>${g.name}</b> from ${spot.kind === 'safe' ? 'the safe' : spot.name}`), action: look ? 'Search' : 'Take', blocked: !look && full, run() {
    if (g && full) { say('', `A ${g.name.toLowerCase()} · You are carrying a full one`); return; }
    found.add(spot.id);
    if (g) {
      const spare = g.spare === Infinity ? Infinity : Math.ceil(g.spare * (spot.kind === 'safe' ? 1 : .5));
      if (has) has.spare = Math.min(g.spare, has.spare + g.clip + spare);
      else { me.own[id] = { clip: g.clip, spare }; swap(id); }
      say(has ? '' : g.name, has ? `More ammo for your ${g.name.toLowerCase()}` : `${me.name} picked it up`);
      play('buy');
    } else {
      if (closed && !materials.map && roll(seed, spot.id + 'map') < .5) { pocket('map'); unlockMap(); }
      else { // no gun, but seldom nothing at all
        const r = roll(seed, spot.id + 'pocket'), [id, n] = closed ? r < .25 ? ['gas', 1] : r < .4 ? ['kit', 1] : r < .6 ? ['pills', 1] : ['hardware', 1] : r < .3 ? ['nines', 12] : r < .42 ? ['rounds', 15] : r < .52 ? ['shells', 6] : r < .7 ? ['bandage', 1] : ['hardware', 1];
        if (!Math.min(n, fits(id))) { found.delete(spot.id); packFull(); return; }
        say('', `No gun · Found ${pocket(id, Math.min(n, fits(id)))}`);
      }
      play('take');
    }
  } };
}

let saved = null; // somebody you rescued, standing in front of you
function takeStairs(flight, up, assist = true) {
  stairTravel = { flight, up, assist, progress: 0, from: { x: me.x, z: me.z }, to: up ? flight.landing : flight.lower };
  Object.assign(me, { vx: 0, vz: 0, vy: 0, y: 0, speed: 0 });
  set('ask', '');
  $('ask').className = '';
  document.querySelector('[data-do=use]').hidden = true;
  play('step');
}
function upstairsInteraction(flight, use) {
  const spot = UPPER_LOOT.get(flight.site.id).filter((item) => !found.has(item.id) && distanceTo(me, item) < 1.65 &&
    (facingTarget(item) > .45 || distanceTo(me, item) < .48) &&
    clear(me.x, me.z, item.reach.x, item.reach.z, flight.solids, 0)).sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0];
  if (distanceTo(me, flight.landing) < 1.15 && (facingTarget(flight.lower) > .4 || !spot)) {
    if (use) takeStairs(flight, false);
    return ['Go downstairs', 'Downstairs'];
  }
  if (!spot) return ['', 'Use'];
  if (use) {
    if (fits(spot.item) < spot.qty) packFull();
    else {
      pocket(spot.item, spot.qty); found.add(spot.id);
      say('', `Picked up ${spot.name}`); play('take'); checkpoint();
    }
  }
  return [`Take ${spot.name}`, 'Take'];
}
let canLootFallen = false;
function interact(use, loot = false) {
  saved = null;
  canLootFallen = false;
  const campaign = campaignSlot !== null;
  const cache = !campaign && availableCaches().find((place) => distanceTo(me, place) < COMMUNITY.cacheRange);
  const interior = buildings().find((building) => insideBuilding(building, me));
  const indoors = interior ?? (campaign && SAFEHOUSES.find((building) => insideBuilding(building, me)));
  const atDesk = campaign && indoors && !me.upper && (() => {
    const { desk, walls } = layout(indoors);
    return distanceTo(me, desk) < 2.05 && clear(me.x, me.z, desk.x, desk.z, walls, 0);
  })();
  const site = campaign ? atDesk && (!base || coastalShelter(indoors) && indoors !== base) && SAFEHOUSES.includes(indoors) && indoors :
    !base && bases().find((place) => distanceTo(me, place) < COMMUNITY.claimRange);
  if (relocation !== site) relocation = null;
  const home = base && (campaign ? indoors === base && atDesk : inBase(me) || distanceTo(me, base) < COMMUNITY.claimRange);
  const shop = !campaign && SHOPS.find((place) => distanceTo(me, place) < 2.3);
  const building = atDesk && interior;
  const pickup = campaign && [...readyGathering(), ...lying()].find((place) => distanceTo(me, place) < GATHER.range);
  const tree = campaign && GATHER_TREES.find((place) => !felled.has(place.id) && distanceTo(me, place) < GATHER.chopRange);
  const workbench = atTable();
  const facing = (point) => (-Math.sin(me.yaw) * (point.x - me.x) - Math.cos(me.yaw) * (point.z - me.z)) / (distanceTo(me, point) || 1);
  const friend = campaign && present().filter((member) => distanceTo(me, member) < TALK.range && facing(member) > .85 &&
    clear(me.x, me.z, member.x, member.z, solids, 0)).sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0];
  const strangersNear = campaign ? bodies().filter((body) => !body.parley).map((body) => ({ body, d: distanceTo(me, body), at: facing(body) })) : [];
  const stranger = strangersNear.filter(({ d, at }) => d < TALK.range && at > .8).sort((a, b) => a.d - b.d)[0]?.body;
  const hail = !stranger && strangersNear.filter(({ body, d, at }) => body.group && d < TALK.hail && at > .985 && factionStanding(body.group.trust) === 'Hostile').sort((a, b) => a.d - b.d)[0]?.body;
  const key = input.mode === 'touch' ? '' : input.mode === 'pad' ? 'B · ' : `${escapeText(keyOf('use'))} · `;
  let prompt = '', action = 'Use', blocked = false;
  const radio = campaign && base && radioPosition(base), atRadio = radio && inBase(me) && distanceTo(me, radio) < 1.9 && (facing(radio) > .45 || distanceTo(me, radio) < .8), toMend = campaign ? doorToMend() : -1;
  const loose = campaign && (indoors ? SITE_LOOT.get(indoors.id) : SHORE_LOOT)
    .filter((spot) => !found.has(spot.id) && distanceTo(me, spot) < 1.65 &&
      (facing(spot) > .45 || distanceTo(me, spot) < .5) &&
      clear(me.x, me.z, spot.reach.x, spot.reach.z, solids, 0))
    .sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0];
  const spot = campaign && armsNearby(facing), box = interior && boxNearby(interior, facing), load = campaign && carried(), fallen = campaign && fallenNear(facing), atLocker = campaign && base && !load && distanceTo(me, lockerSpot()) < STORE.reach && (facing(lockerSpot()) > .3 || distanceTo(me, lockerSpot()) < .7), wheels = campaign && !load && carJob(facing);
  const access = campaign && !load && accessJob(facing);
  const entrance = campaign && !load && doors.find((door) => door.id && !door.locked &&
    distanceTo(me, door) < 1.3 && (facing(door) > .55 || distanceTo(me, door) < .55));
  const by = campaign && envoy();
  const captive = campaign && captivePlaces().find((place) => distanceTo(me, place) < TRIBUTE.cageRange && facing(place) > .35 && clear(me.x, me.z, place.x, place.z, solids, 0));
  const flight = !load && interior && upperStorey(interior);
  if (me.upper && flight) {
    [prompt, action] = upstairsInteraction(flight, use);
  } else if (flight && distanceTo(me, flight.lower) < 1.05 && facing(flight.landing) > .56 &&
    !access && !spot && !stranger && !atLocker && !atRadio && toMend < 0) {
    prompt = 'Go upstairs'; action = 'Upstairs';
    if (use) takeStairs(flight, true);
  } else if (!load && by?.health > 0 && distanceTo(me, by) < TALK.range && facing(by) > .5 && clear(me.x, me.z, by.x, by.z, solids, 0)) {
    prompt = leader === active ? 'Hear the tribute demand' : 'Raiders want to speak to your leader';
    action = 'Talk';
    if (use) { openTribute(); if (state === 'tribute') return; }
  } else if (!load && captive) {
    blocked = captive.group.people.some((guard) => guard.health > 0 && distanceTo(guard, me) < 7 && clear(guard.x, guard.z, me.x, me.z, solids, 0));
    prompt = blocked ? 'The prisoner cage is guarded' : `Free ${escapeText(captive.member.name)}`;
    action = 'Free';
    if (use && !blocked) freeCaptive(captive);
  } else if (access && !(spot?.id === 'corpse-0' && access.action === 'Search')) {
    ({ prompt, action, blocked = false } = access);
    if (use && !blocked) { access.run(); checkpoint(); }
  } else if (home && campaign && !entrance && !stranger && !load && !fallen && !atRadio && !atLocker &&
    facing(layout(base).desk) > .5) {
    prompt = `Manage Community · ${base.name}`;
    action = 'Manage';
    if (use) toggleCommunity();
  } else if (site && !entrance && !stranger && !load && !fallen) {
    // Walls decide in Community Mode: whatever is still outside will stay there.
    const threatens = (being) => being.health > 0 && (campaign ? insideBuilding(site, being) : distanceTo(site, being) < COMMUNITY.claimThreatRange);
    const sweep = campaign && infectedRooms(site);
    const moving = campaign && !!base, underAttack = moving && (siege || demand);
    blocked = !!sweep || !!underAttack || horde.list.some(threatens) || factions.people.some((person) => factionStanding(person.group.trust) === 'Hostile' && threatens(person));
    prompt = sweep || (underAttack ? 'Resolve the attack on your current base first' :
      blocked ? campaign ? 'Clear the building to claim this shelter' : 'Clear nearby threats to claim this shelter' :
      moving ? relocation === site ? 'Confirm move · Supplies travel, structures stay' : `Move base to ${site.name}` : `Claim ${site.name} as base`);
    if (campaign) prompt += ' · Community Table';
    action = moving ? 'Move base' : 'Claim';
    if (use && !blocked) {
      if (moving && relocation !== site) { relocation = site; interact(false); return; }
      if (moving) { claims.delete(base.id); relocation = null; gates = []; radioFixed = false; }
      base = site;
      if (campaign) { claims.add(site.id); secureBase(); settleIn(); }
      tracked = campaign ? base : nearest(availableCaches()) ?? base; if (campaign) startRadioTask();
      say('Base claimed', campaign ? `${base.name} · First task: fix the radio` : `${base.name} · Open Community to manage it`);
      play('buy');
      checkpoint();
    }
  } else if (building && !entrance && !stranger && !load && !fallen && !claims.has(building.id)) {
    const occupant = occupying(building);
    const needs = requirements(building);
    if (houseLocked(building) && !openedWindow(found, building.id)) needs.unshift('get inside first');
    const sweep = infectedRooms(building);
    if (sweep || horde.list.some((zombie) => zombie.health > 0 && insideBuilding(building, zombie))) needs.unshift(sweep || 'Clear the infected');
    if (occupant && factionStanding(occupant.trust) !== 'Allied') needs.unshift(`${occupant.met ? occupant.site.name : 'an unidentified faction'} occupies it`);
    blocked = needs.length > 0;
    prompt = blocked ? `${building.name} · ${needs.join(' · ')}` : `Claim ${building.name}`;
    prompt += ' · Community Table';
    action = 'Claim';
    if (use && !blocked) claimBuilding(building);
  } else if (spot && !load) {
    const job = search(spot);
    ({ prompt, action } = job);
    blocked = !!job.blocked;
    if (use && !blocked) { job.run(); checkpoint(); }
  } else if (load) {
    const plot = plotAhead();
    if (digging) { prompt = `Digging a grave for ${escapeText(load.name)} <b>${Math.round((1 - digging.left / GRAVE.dig) * 100)}%</b>`; blocked = true; } else {
      blocked = !materials.shovel || !!plot.why;
      prompt = `${!materials.shovel ? 'You need a shovel to dig a grave' : plot.why ?? `Bury ${escapeText(load.name)} ${plot.open ? 'in the open grave' : 'here'}`}${input.mode === 'touch' ? '' : input.mode === 'pad' ? ' · X put down' : ` · ${keyOf('retire')} Put down`}`;
      action = 'Bury';
      if (use && !blocked) digging = { one: load, plot, left: plot.open ? GRAVE.dig / 2 : GRAVE.dig };
    }
  } else if (fallen && fallen.state === 'body' && !entrance) {
    canLootFallen = gearOn(fallen).length > 0;
    const lootKey = input.mode === 'touch' ? 'Loot' : input.mode === 'pad' ? 'X Loot gear' : `${escapeText(keyOf('retire'))} Loot gear`;
    prompt = `Carry ${escapeText(fallen.name)}${fallen.tapped ? '' : ` · <b>${input.mode === 'touch' ? 'Fire' : 'Attack'} to make sure they stay down</b>`}${canLootFallen ? ` · ${lootKey}` : ''}`;
    action = 'Carry';
    if (loot && canLootFallen) lootFallen(fallen);
    else if (use) { fallen.state = 'carried'; play('step'); }
  } else if (fallen?.state === 'buried' && fallen.visited !== clock.day) {
    prompt = `Pay respects to ${escapeText(fallen.name)}`;
    action = 'Respect';
    if (use) {
      fallen.visited = clock.day;
      if (fallen.words) for (const one of [me, ...present().filter((member) => distanceTo(member, me) < 8)]) one.health = Math.min(one.most, one.health + GRAVE.heals);
      say(fallen.name, fallen.words ?? 'No stone marks this grave yet'); play('take'); checkpoint();
    }
  } else if (stranger && mindOf(stranger).call && !mindOf(stranger).call.helped) {
    const npc = mindOf(stranger), { kind } = npc.call, fix = remedy(kind, { tool: freeing() });
    blocked = kind === 'siege';
    prompt = blocked ? `${escapeText(npc.name)} · Kill the dead around them` : fix ? `Help ${escapeText(npc.name)} <b>${{ trapped: 'Pry them free', wounded: 'Patch them up', hungry: 'Take care of them' }[kind]}</b>` : `Talk to ${escapeText(npc.name)} <b>needs ${TROUBLE[kind].need}</b>`;
    action = fix ? 'Help' : 'Talk';
    if (use && !blocked) { if (fix) rescued(npc); else { talkTo(stranger); return; } }
  } else if (stranger && mindOf(stranger).call?.helped) {
    const npc = mindOf(stranger), full = livingCount() >= beds();
    prompt = `${full ? `No room for ${escapeText(npc.name)}` : `Recruit ${escapeText(npc.name)}`} <b>${livingCount()}/${beds()} members</b>${input.mode === 'touch' ? '' : ` · ${input.mode === 'pad' ? 'X' : keyOf('retire')} Talk`}`;
    action = 'Recruit'; saved = stranger;
    if (use) { recruitSaved(npc); saved = null; return; }
  } else if (stranger) {
    const { name, role } = mindOf(stranger);
    prompt = `Talk to ${escapeText(name)} <b>${role}</b>`;
    action = 'Talk';
    if (use) { talkTo(stranger); return; }
  } else if (wheels) {
    ({ prompt, action, blocked = false } = wheels);
    if (use && !blocked) { wheels.run(); if (state !== 'play' || driving) return; }
  } else if (campaign && !load && toMend >= 0 && !entrance) {
    const whole = gates[toMend] ?? 1, cost = [SIEGE.repair, { metal: 2 }, { sticks: 4 }].find((one) => affords(one, stock()));
    blocked = !cost; prompt = `${whole ? 'Repair' : 'Rebuild'} the door <b>${Math.ceil(whole * 100)}% · ${Object.entries(cost ?? SIEGE.repair).map(([id, n]) => `${n} ${id}`).join(', ')}</b>`; action = 'Repair';
    if (use && !blocked) mendDoor(toMend);
  } else if (entrance) {
    const open = doorGoal(entrance);
    prompt = open ? 'Close door' : 'Open door';
    action = open ? 'Close' : 'Open';
    if (use) {
      const occupied = open && [me, ...present(), ...horde.list.filter(({ health }) => health > 0), ...bodies(), ...cars]
        .some((one) => one.x > entrance.x0 - .4 && one.x < entrance.x1 + .4 &&
          one.z > entrance.z0 - .45 && one.z < entrance.z1 + .45);
      if (occupied) say('', 'The doorway is blocked');
      else {
        doorPositions[entrance.id] = !open;
        secureBase(); play('safe'); checkpoint();
      }
    }
  } else if (atRadio) {
    const have = !hasRadio() && radioHave(); blocked = have && !radioReady(have);
    prompt = !have ? 'Listen to the radio' : blocked ? `Broken radio · Needs ${RADIO_FIX.parts} parts and ${RADIO_FIX.metal} metal <b>${Math.min(have.parts, RADIO_FIX.parts)}/${RADIO_FIX.parts} · ${Math.min(have.metal, RADIO_FIX.metal)}/${RADIO_FIX.metal}</b>` : 'Fix the radio'; action = have ? 'Fix' : 'Listen';
    if (use && !blocked) { if (have) fixRadio(); else { play('radio'); const pack = packs[0]; note('Radio', siege ? '"They are at your door!"' : pack ? `"${pack.kind === 'horde' ? 'A horde' : 'A swarm'} is moving through, ${Math.round(distanceTo(me, pack))} meters ${compass(pack)} of you. Keep your heads down."` : 'Nothing but static. The streets are quiet for now.'); } }
  } else if (atLocker && !(box && facing(box) > facing(lockerSpot()))) {
    prompt = `Open Locker <b>${locker.length}/${STORE.locker}</b>`;
    action = 'Locker';
    if (use) { storeAt = 'locker'; openPage('storage'); return; }
  } else if (loose && (!box || facing(loose) > facing(box) + .04)) {
    prompt = `Take ${loose.name}`;
    action = 'Take';
    if (use) {
      if (fits(loose.item) < loose.qty) packFull();
      else {
        pocket(loose.item, loose.qty);
        found.add(loose.id);
        say('', `Picked up ${loose.name}`);
        play('take');
        checkpoint();
      }
    }
  } else if (box) {
    prompt = `Search ${box.name}`;
    action = 'Search';
    if (use) searchBox(box);
  } else if (interior && !outerSite(interior) && !looted.has(interior.id) && distanceTo(me, interior.loot) < COMMUNITY.cacheRange && clear(me.x, me.z, interior.loot.x, interior.loot.z, solids, 0)) {
    const found = Math.ceil(interior.stock / 2) + (me.trait.scavenging ?? 0);
    const item = SCRAP_ITEMS[interior.scrap];
    prompt = `Loot ${interior.name} <b>+${found} ${item.name.toLowerCase()}</b>`;
    action = 'Loot';
    if (use) {
      const all = leftovers[interior.id] ?? [{ item: interior.scrap, qty: found }, ...Object.entries(GOODS).filter(([, good]) => good.found[interior.type]).map(([id, good]) => ({ item: id, qty: good.found[interior.type] }))], got = [], left = [];
      for (const { item: id, qty } of all) { const n = Math.min(qty, fits(id)); if (n) got.push(pocket(id, n)); if (n < qty) left.push({ item: id, qty: qty - n }); }
      if (!got.length) { packFull(); return; }
      if (left.length) leftovers[interior.id] = left; else { looted.add(interior.id); delete leftovers[interior.id]; }
      earn(interior.stock * 55 / (left.length ? 2 : 1));
      say('', `Recovered ${got.join(', ')}${left.length ? ' · Your pack is full, the rest is still there' : ''}`);
      play('take');
      checkpoint();
    }
  } else if (pickup) {
    const item = pickup.scrap && SCRAP_ITEMS[pickup.scrap];
    const yields = pickup.good || pickup.material, found = item || yields ? (pickup.qty ?? GATHER.starterItems) + (me.trait.scavenging ?? 0) : GATHER.sticks, what = (item ?? (yields ? pickup : { name: 'sticks' })).name.toLowerCase();
    prompt = pickup.good ? `Harvest ${what} <b>+${found} food</b>` : `Collect ${what}`;
    action = 'Collect';
    const kind_ = pickup.scrap ?? pickup.good ?? pickup.material ?? 'sticks';
    if (use && fits(kind_) < found) packFull();
    else if (use) {
      gathered[pickup.id] = clock.day;
      shelfOf(materials, kind_)[kind_] += found;
      if (tracked?.id === pickup.id) tracked = table();
      say('', pickup.good ? `Harvested ${what} · +${found} food` : `Collected ${found} ${what}`);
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
  } else if (workbench && !(home && campaign && layout(base).desk === layout(base).bench)) {
    prompt = 'Use Crafting Table';
    action = 'Craft';
    if (use) toggleCommunity('crafting');
  } else if (tree) {
    blocked = !materials.hatchet;
    prompt = blocked ? 'Craft a hatchet to cut this tree' : 'Cut tree for wood';
    action = 'Cut';
    if (use && !blocked && fits('wood') < GATHER.wood) packFull();
    else if (use && !blocked) {
      felled.add(tree.id);
      materials.wood += GATHER.wood;
      if (tracked?.id === tree.id) tracked = table();
      say('', `Cut timber · +${GATHER.wood} wood`);
      play('step');
      checkpoint();
    }
  } else if (friend) {
    prompt = `Talk to ${escapeText(friend.name)} <b>Community member</b>`;
    action = 'Talk';
    if (use) { talkTo(friend, true); return; }
  } else if (hail) {
    prompt = `Call out to ${escapeText(mindOf(hail).name)} <b>${hail.group.site.name}</b>`;
    action = 'Call';
    if (use) { talkTo(hail); return; }
  } else if (home && !campaign) {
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
  if (stairTravel) {
    const { flight, up, from, to, assist } = stairTravel;
    me.yaw -= w.look.x;
    me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - w.look.y));
    const movement = w.y * Math.cos(me.yaw) - w.x * Math.sin(me.yaw);
    const direction = Math.sign(to.z - from.z);
    const advance = assist ? dt / .95 : movement * direction * dt * (me.crouched ? 1.45 : 2.95) / Math.abs(to.z - from.z);
    const t = stairTravel.progress = Math.max(0, Math.min(1, stairTravel.progress + advance));
    if (!assist && t === 0 && advance < 0) { stairTravel = null; return; }
    me.x = from.x + (to.x - from.x) * t;
    me.z = from.z + (to.z - from.z) * t;
    me.speed = Math.abs(advance) * Math.abs(to.z - from.z) / dt;
    me.walk += me.speed * dt * 1.75;
    if (me.walk - stepAt > 2.4) { stepAt = me.walk; play('step'); }
    if (t === 1) {
      me.upper = up ? flight.site.id : null;
      stairTravel = null;
      checkpoint();
    }
    return;
  }
  regroup = Math.max(0, regroup - dt);
  if (w.did.has('crouch') && !building && !carried()) me.crouched = !me.crouched;
  if (carried() || building) me.crouched = false;
  document.querySelector('[data-do=crouch]').setAttribute('aria-pressed', me.crouched);
  me.crouchHeight += ((me.crouched ? .56 : 0) - me.crouchHeight) * Math.min(1, dt * 13);
  const sprint = !me.crouched && !w.aim && w.run && w.y < -.4 && !w.fire;
  const slow = 1 - .55 * aimed; me.yaw -= w.look.x * slow; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - w.look.y * slow)); const s = Math.sin(me.yaw), c = Math.cos(me.yaw), top = (me.crouched ? 1.65 : w.aim ? 2.4 : sprint ? 6.3 : 4.1) * (me.trait.speed ?? 1) * (carried() ? GRAVE.slow : 1), vx = (w.x * c + w.y * s) * top, vz = (-w.x * s + w.y * c) * top, k = Math.min(1, dt * 11); me.vx = (me.vx || 0) + (vx - (me.vx || 0)) * k; me.vz = (me.vz || 0) + (vz - (me.vz || 0)) * k;
  const bx = me.x, bz = me.z, flight = upperRoom();
  const stairs = !carried() && !building && campaignSlot !== null &&
    (flight || upperStorey(BUILDINGS.find((site) => insideBuilding(site, me))));
  if (stairs && me.y < .15 && Math.abs(me.x - stairs.x) < .46) {
    const entry = flight ? stairs.landing : stairs.lower, toward = (flight ? 1 : -1) * stairs.site.door;
    const along = (me.z - entry.z) * toward;
    if (along >= -.31 && along <= .40 && me.vz * toward > .18) {
      takeStairs(stairs, !flight, false);
      return;
    }
  }
  me.x += me.vx * dt; me.z += me.vz * dt;
  if (!flight) for (const z of horde.list) if (z.health > 0 && z.rise >= 1) { const dx = me.x - z.x, dz = me.z - z.z, d = Math.hypot(dx, dz), r = .38 + .3 * z.size; if (d < r && d > .001) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); } }
  push(me, .38, flight ? flight.solids : solids);
  if (!flight && stairs) push(me, .38, stairs.ground);
  if (flight && !insideBuilding(flight.site, me)) Object.assign(me, { x: bx, z: bz, vx: 0, vz: 0 });
  me.speed = Math.hypot(me.x - bx, me.z - bz) / dt; me.walk += me.speed * dt * 1.75;
  if (!me.crouched && w.did.has('jump') && me.y === 0) me.vy = 4.6; me.y += me.vy * dt; me.vy -= 14 * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } if (me.y === 0 && me.walk - stepAt > 2.4) { stepAt = me.walk; if (!me.crouched) { play('step'); noise(sprint && me.speed > 4.8 ? 'run' : 'walk'); } }
  if (!flight && (w.did.has('build') || building && w.did.has('following') || !building && input.mode === 'pad' && w.did.has('following'))) { if (building) stopBuilding(); else if (campaignSlot !== null) startBuilding(); w.did.delete('use'); }
  if (building) { buildStep(dt, w); me.held = w.fire; w.fire = w.aim = false; for (const name of ['swap', 'reload', 'use', 'retire', ...Array.from({ length: 11 }, (_, i) => `gun${i + 1}`)]) w.did.delete(name); }
  me.cool -= dt; me.bloom = Math.max(0, me.bloom - dt * 2.4); if (me.reload > 0) { me.reload -= dt; if (me.reload <= 0) { const g = GUNS[me.gun], a = own(), take = Math.min(g.clip - a.clip, a.spare); a.clip += take; a.spare -= take; me.reload = 0; } }
  if (campaignSlot !== null && !flight) graveStep(dt, w);
  if (carried()) { if (w.did.has('retire') || input.mode === 'pad' && w.did.has('reload')) putDown(); w.fire = false; for (const name of ['reload', 'retire']) w.did.delete(name); }
  if (!building && !carried() && w.did.has('melee')) strike(GUNS[me.gun].melee ? GUNS[me.gun] : BASH);
  if (w.fire && (GUNS[me.gun].auto || !me.held || input.mode === 'touch')) { const ready = me.cool <= 0 && me.reload <= 0; shoot(w); if (ready && me.cool > 0 && remains.length) doubleTap(); } if (!building) me.held = w.fire; if (w.did.has('reload') || !own().clip && me.cool <= -.1) reload(); if (w.did.has('swap')) swap(); [['gun1', 'pistol'], ['gun2', 'shotgun'], ['gun3', RIFLES.filter((id) => me.own[id]).find((id, i, all) => i > all.indexOf(me.gun)) ?? RIFLES.find((id) => me.own[id])], ['gun4', 'crossbow'], ['gun5', MELEE.find((id) => me.own[id])]].forEach(([a, g]) => w.did.has(a) && g && swap(g));
  animateDoors(dt);
  const infirmary = level >= 1 && atBase();
  me.calm += dt;
  if (me.calm > 4.5 && me.health < me.most) me.health = Math.min(me.most, me.health + ((infirmary ? COMMUNITY.infirmaryRecovery : 14) + (warmed(me) ? BUILD.warmth : 0)) * (me.trait.recovery ?? 1) * dt);
  if (infirmary) roster.forEach((member, index) => {
    if (index !== active && member.health > 0) member.health = Math.min(member.most, member.health + COMMUNITY.infirmaryRecovery * (member.trait.recovery ?? 1) * dt);
  });
  if (building) { canLootFallen = false; set('ask', ''); $('ask').className = ''; }
  else interact(w.did.has('use'), w.did.has('retire') || input.mode === 'pad' && w.did.has('reload'));
  if (saved && state === 'play' && (w.did.has('retire') || input.mode === 'pad' && w.did.has('reload'))) { talkTo(saved); return; }
  for (const [name, idle, busy] of [['fire', 'Fire', 'Place'], ['reload', 'Reload', 'Turn'], ['swap', 'Swap', 'Next'], ['build', 'Build', 'Done'], ['retire', carried() ? 'Put down' : canLootFallen ? 'Loot' : 'Talk', 'Remove']]) { const button = document.querySelector(`[data-do=${name}]`), label = building ? busy : idle; if (button.textContent !== label) button.textContent = label; }
  for (const [name, on] of [['build', campaignSlot !== null && !!base], ['retire', !!building || !!carried() || canLootFallen || !!saved]]) document.querySelector(`[data-do=${name}]`).hidden = !on;
  if (state !== 'play') return;
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t -= dt; d.g.rotation.y += dt * 2; d.g.position.y = .8 + Math.sin(time * 3) * .08; d.g.visible = d.t > 5 || Math.sin(d.t * 14) > 0; const got = Math.hypot(d.g.position.x - me.x, d.g.position.z - me.z) < 1.1; if (got) { play('take'); if (d.kind === 'ammo') { fill(); say('', 'Ammo filled'); } else { me.health = me.most; say('', 'Patched up'); } } if (got || d.t < 0) { scene.remove(d.g); drops.splice(i, 1); } }
}
function waves(dt) { if (pause > 0) { pause -= dt; if (pause <= 0) nextWave(); return; } next -= dt; if (queue.length && next <= 0 && horde.alive < MAX) { if (spawn(queue[0])) queue.shift(); next = gap; } if (!queue.length && !horde.alive) { pause = 7; if (n) { const recovered = COMMUNITY.waveSupplies + (leader === null ? 0 : 1); earn(100 + n * 20); supplies += recovered; const gun = me.own.pistol, got = gun ? Math.min(24, GUNS.pistol.spare - gun.spare) : 0; if (got) gun.spare += got; say('Wave cleared', `+${recovered} supplies${got ? ` · +${got} pistol rounds` : ''}`); } } }

function hud(dt) {
  const silent = state === 'play' && takedownTarget();
  set('stealth-status', silent ? `${input.mode === 'mouse' ? keyOf('melee') : 'Melee'} · Stealth takedown` :
    lastNoise?.until > time ? ({ gunshot: 'Loud · Gunshot', crossbow: 'Low noise · Crossbow', engine: 'Loud · Engine', crash: 'Loud · Crash', window: 'Loud · Broken window', door: 'Loud · Door impact', run: 'Loud · Running', walk: 'Low noise · Footsteps', melee: 'Low noise · Melee' }[lastNoise.kind]) :
    me.crouched ? 'Crouched · Quiet' : '');
  if (tracked?.id === 'radio-task' && !(hudTask > time)) { hudTask = time + .4; tracked = radioTask() ?? base; }
  set('destination', tracked ? escapeText(tracked.name) : 'Explore the town');
  const shelterSweep = tracked?.entry && !insideBuilding(tracked, me) && infectedRooms(tracked);
  const target = trackPoint(tracked);
  set('distance', tracked ? `${Math.round(distanceTo(me, target))} m · ${tracked === base ? 'Home' : shelterSweep || (tracked.type ? siteStatus(tracked) : tracked.kind ?? (tracked.supplies ? 'Supply cache' : tracked.color ? 'Faction outpost' : 'Claimable shelter'))}` : '');
  const interior = buildings().find((building) => insideBuilding(building, me));
  const invaded = inBase(me) && horde.list.some((z) => z.health > 0 && inBase(z));
  const safe = interior && SAFES.find(({ site, id }) => site === interior.id && !found.has(id));
  const safeNote = !safe ? '' : found.has('open:' + safe.id) ? ' · Safe open' : found.has('code:' + safe.id) ? ` · Safe code ${safeCode(seed, safe.id)}` : ' · Locked gun safe';
  const inside = interior ?? (campaignSlot !== null && SAFEHOUSES.find((site) => insideBuilding(site, me)));
  const sweep = inside && infectedRooms(inside);
  set('building-status', me.upper && interior ? `${interior.name} · Floor 2 · ${roomAt(upperRoom().upper, me)?.name ?? 'Landing'}` : inBase(me) ? `${base.name} · ${invaded ? 'Infected inside!' : gates.includes(0) ? 'Door breached' : doors.some((door) => door.held && door.manual === true) ? 'Door open' : 'Doors secured'}${safeNote}` :
    inside ? `${inside.name} · ${sweep || (SITE_LOOT.get(inside.id).some((spot) => !found.has(spot.id)) ? 'Loose loot inside' : 'Rooms searched')}${safeNote}` : '');
  set('room-status', inside && !me.upper ? [upperStorey(inside) && 'Floor 1', roomAt(inside, me)?.name].filter(Boolean).join(' · ') : '');
  const heading = target ? Math.atan2(target.x - me.x, me.z - target.z) + me.yaw : 0;
  $('bearing').style.transform = `rotate(${heading}rad)`;
  if (campaignSlot !== null) {
    const people = others(), followers = people.filter((member) => member.order === 'follow').length;
    set('squad-open', `Squad · ${people.length ? [followers && `${followers} following`, people.length - followers && `${people.length - followers} at base`].filter(Boolean).join(', ') : 'on your own'} <kbd>${keyOf('squad')}</kbd>`);
  }
  set('clock', `Day ${clock.day} · ${clock.clock} · ${clock.phase}`);
  $('top').classList.toggle('campaign-hud', campaignSlot !== null);
  set('community', `<span>${escapeText(me.name)} · ${livingCount()} alive · ${supplies} supplies</span>${me.infectedUntil === null ? '' : `<span class="infection">Infected · ${infectionTime(me.infectedUntil - elapsed)} left</span>`}Community <kbd>${keyOf('community')}</kbd>`);
  const a = own(); if (driving) set('ammo', `<small>${carName(driving)} · Gas ${tank(driving)}% · Body ${sound_(driving)}%</small><b>${Math.round(Math.abs(driving.v) * 3.6)}</b><span>km/h</span>`); if (!a) return; const [crowd, line_] = campaignSlot === null ? [n ? `Wave ${n}` : '', n && pause <= 0 ? `${queue.length + horde.alive} left` : ''] : crowdLine(); set('wave', crowd); set('left', line_); $('top').classList.toggle('danger', !!(siege || demand)); gainT -= dt; if (gainT < 0) gained = 0; set('points', `<b>${me.points}</b><span>${gained ? '+' + gained : ''}</span>`); if (!driving) set('ammo', GUNS[me.gun].melee ? `<small>Melee</small><b class="melee">${GUNS[me.gun].name}</b>` : `<small>${GUNS[me.gun].name}</small><b>${me.reload > 0 ? '··' : a.clip}</b><span>${a.spare === Infinity ? '∞' : a.spare}</span>`); $('ammo').className = !GUNS[me.gun].melee && GUNS[me.gun].clip > 1 && a.clip <= GUNS[me.gun].clip * .25 ? 'low' : '';
  const h = Math.ceil(me.health), key = h + '/' + me.most; if (shown.life !== key) { shown.life = key; const i = $('life').querySelector('i'); i.style.width = `${h / me.most * 100}%`; i.style.background = h / me.most > .5 ? '#7ed36b' : h / me.most > .25 ? '#f0b23c' : '#e2321c'; $('life').querySelector('span').textContent = h; }
  $('cross').style.setProperty('--gap', `${5 + (me.bloom * 9 + me.speed * 1.2) * (1 - aimed) + (me.gun === 'shotgun' ? 9 : 0)}px`); $('cross').style.opacity = aimed > .6 && !['shotgun', 'hunting'].includes(me.gun) ? 0 : 1; for (const id of ['mark', 'from']) { const e = $(id), o = +e.style.opacity; if (o > 0) e.style.opacity = Math.max(0, o - dt * (id === 'mark' ? 5 : .9)); } $('touch').querySelector('[data-do=aim]').classList.toggle('held', input.aim); if (body.classList.contains('touching') !== (input.mode === 'touch')) body.classList.toggle('touching', input.mode === 'touch');
}

let wander = 0, hudTask = 0;
/** The line at the top while your base is in danger, or a crowd is close. */
function crowdLine() {
  if (!siege && demand) return ['Tribute demand', `${Math.ceil(Math.max(0, demand.until - elapsed))}s · ${atBase() ? 'Send your leader' : `Return to ${base.name}`}`];
  if (!siege) { const pack = packs.filter(({ told }) => told).sort((a, b) => distanceTo(me, a) - distanceTo(me, b))[0]; return pack && distanceTo(me, pack) < 75 ? ['', `${PACKS[pack.kind].name} ${compass(pack)} · ${Math.round(distanceTo(me, pack))} m`] : ['', '']; }
  const left = Math.max(0, Math.ceil(siege.until - elapsed)), whole = Math.min(...doorways(base).map((_, i) => gates[i] ?? 1)), them = horde.list.filter((z) => z.siege && z.health > 0).length + siege.left.length;
  return siege.phase === 'warn' ? [`Siege in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, atBase() ? 'Bar the doors and get ready' : `Get back to ${base.name}`] : ['Siege', `${them} of the dead · ${whole > 0 ? `Door ${Math.ceil(whole * 100)}%` : 'Door down'}${atBase() ? '' : ` · Defend ${base.name}`}`];
}
function step(dt) {
  score(campaignSlot !== null && ['play', 'paused', 'manage', 'squad', 'talk', 'tribute'].includes(state));
  const w = input.read(dt);
  if (state === 'play' && GUNS[me.gun].melee) w.aim = false;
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
  if (state === 'campaign') w.did.clear(); // the town keeps moving behind the saves, but keys belong to the page
  if (state === 'intro') {
    introTime += dt;
    if (w.did.has('pause') || introTime >= (roster.length === 1 ? CRUISE_END : TRAIN_END)) finishIntro();
    return;
  }
  if (state === 'tribute') { if (w.did.has('pause')) closeTribute(); return; }
  if (state === 'talk') {
    if (w.did.has('pause')) talk.close();
    return;
  }
  if (state === 'manage' || state === 'squad') {
    const pad = input.mode === 'pad', on = state === 'squad', did = (...names) => names.some((name) => w.did.has(name));
    const direct = on && page === 'squad' && others().find((_, i) => did(`gun${i + 1}`));
    if (direct) { if (isChild(direct)) { pick(roster.indexOf(direct)); squadActions.control(); } else switchTo(direct); }
    else if (did('pause') || pad && did('use')) (on ? toggleSquad : toggleCommunity)();
    else if (did('community')) (on ? toggleSquad : toggleCommunity)();
    else if (pad ? did('prevtab') : did('swap')) turnPage(-1);
    else if (pad ? did('nexttab') : did('use')) turnPage(1);
    else if (on && did('left') || pad && on && did('squad')) pickNext(-1);
    else if (on && did('right')) pickNext(1);
    else if (did('squad')) { if (on) squadActions.control(); else if (campaignSlot !== null) openPage('squad'); }
    else if (did('map') && campaignSlot !== null && me.health > 0) { if (state === 'manage' && page === 'map') toggleCommunity(); else openPage('map'); }
    else if (on && did('order')) squadActions.order();
    else if (on && did('retire')) squadActions.retire();
    else if (did('previous')) focusCommunity(-1);
    else if (did('following')) focusCommunity(1);
    else if (did('activate')) document.activeElement?.click();
    return;
  }
  if (state === 'play' && campaignSlot !== null && w.did.has('squad')) { toggleSquad(); return; }
  if (campaignSlot !== null && w.did.has('map') && state === 'play') { openPage('map'); return; }
  if (state === 'play' && campaignSlot !== null && time > lookAt_) { lookAt_ = time + .25; lookAround(); }
  if (state === 'play' && w.did.has('community')) { openCommunity(); return; }
  if (w.did.has('pause')) { if (state === 'play') stop(); else if (state === 'paused' && input.mode === 'pad') go(); } else if (state !== 'play' && w.did.has('start') && document.activeElement?.id !== 'sound') go();
  if (state === 'paused') return;
  time += dt;
  aimed += ((state === 'play' && w.aim && me.reload <= 0 ? 1 : 0) - aimed) * Math.min(1, dt * 13);
  if (state === 'play') {
    advanceWorld(dt);
    if (state === 'play') driving ? driveStep(dt, w) : player(dt, w);
    if (state === 'play') {
      if (campaignSlot === null) waves(dt);
      else {
        infestBuildings();
        moveSquad(dt);
        pound(dt);
        rescueStep(dt);
        fightTraders();
        packStep(dt); siegeStep(dt); tributeStep();
        if (elapsed >= encounter && !testing()) {
          health = 65 + (clock.day - 1) * 4;
          pace = clock.light < .25 ? 1.12 : .9;
          if (horde.alive < CAMPAIGN.maxRoamers && !siege) spawn(clock.day >= 3 && Math.random() < .25 ? 'runner' : 'walker');
          encounter = elapsed + (clock.light < .25 ? CAMPAIGN.darkGap : CAMPAIGN.roamingGap);
        }
        if (elapsed >= autosave) checkpoint();
      }
    }
  }
  if (state === 'manage' || state === 'squad' || state === 'talk' || state === 'tribute') return;
  if (state === 'menu' || state === 'campaign') { wander += dt * .16; const g = { x: Math.cos(wander) * 8, z: Math.sin(wander) * 8 }; field.aim(g.x, g.z); if (horde.list.length < 9) { health = 60; pace = 1; const s = SPAWNS[Math.floor(Math.random() * SPAWNS.length)]; const z = horde.add(horde.list.length === 4 ? 'brute' : 'walker', s[0] * .55, s[1] * .55, 60, 1); if (z) push(z, .5, solids); } horde.step(dt, g, field, solids, {}); const a = time * .05 + .9; cam.position.set(Math.cos(a) * 15, 4.6 + Math.sin(time * .1), Math.sin(a) * 15); cam.lookAt(Math.cos(a + 1.9) * 7, 2.2, Math.sin(a + 1.9) * 7); push(V.copy(cam.position), .6, solids); cam.position.x = V.x; cam.position.z = V.z; }
  else { const goal = besieged(); field.aim(goal.x, goal.z); rawField?.aim(goal.x, goal.z); horde.step(dt, goal, rawField ? hunting : field, barred, { seek: (z) => seekPrey(z, goal), route: soundRoute, bite: state === 'play' ? (z) => z.trader ? biteTrader(z.trader, z) : z.prey ? harm(z.prey, z) : z.busy || hurt(z) : null, moan: (z) => { const d = Math.hypot(z.x - me.x, z.z - me.z); if (d < 30) play('moan', panTo(z.x, z.z), Math.min(1, 3.5 / (d + 1.5)), z.kind === 'brute'); } });
    me.shake = Math.max(0, me.shake - dt * 3); const low = state === 'over' ? Math.min(1.25, (me.fallen = (me.fallen || 0) + dt * 2.4)) : (me.fallen = 0), b = Math.min(1, me.speed / 4) * (1 - aimed * .8); cam.position.set(me.x, EYE + floorHeight() + me.y - me.crouchHeight + Math.abs(Math.sin(me.walk)) * -.045 * b - low, me.z); cam.rotation.set(me.pitch + Math.sin(time * 41) * .02 * me.shake, me.yaw + Math.sin(time * 37) * .02 * me.shake, Math.cos(me.walk) * .004 * b + low * .5 + me.shake * .03); }
  if (driving) chaseCamera(dt);
  if (state === 'play') factions.step(dt, me, field, elapsed, clock.light, (person) => {
    if (state !== 'play') return;
    identify(person.group);
    play('pistol', panTo(person.x, person.z), .5);
    noise('gunshot', person);
    hurt(person, HUMANS.damage, false);
  });
  const fov = 74 - aimed * (me.gun === 'hunting' ? 52 : RIFLES.includes(me.gun) ? 34 : 22) + (driving ? Math.abs(driving.v) * .5 : me.speed > 5 && state === 'play' ? 4 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); }
  arms.step(dt, { walk: me.walk, speed: me.speed, look: w.look, aiming: w.aim, reload: me.reload > 0 ? 1 - me.reload / (GUNS[me.gun].reload * (me.trait.reload ?? 1)) : 0, down: state === 'over' || carried() ? 1 : 0 });
  torch.intensity = state === 'menu' || state === 'campaign' ? 0 : 22; D.set(0, 0, -1).applyQuaternion(cam.quaternion); torch.position.copy(cam.position).addScaledVector(V.set(1, 0, 0).applyQuaternion(cam.quaternion), .25); torch.position.y -= .2; torch.target.position.copy(cam.position).addScaledVector(D, 12); if (driving) { const nose = toCar(driving, { x: 0, z: 2.3 }), beam = toCar(driving, { x: 0, z: 16 }); torch.position.set(nose.x, 1, nose.z); torch.target.position.set(beam.x, .3, beam.z); torch.intensity = runs(driving) ? 60 : 0; } burst.position.copy(cam.position).addScaledVector(D, .9); burst.intensity = Math.max(0, burst.intensity - dt * 700);
  for (let i = 0; i < BITS; i++) { const q = bits[i]; if (q.t > 0) { q.t -= dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .02) { q.p.y = .02; q.v.set(0, 0, 0); } if (q.t <= 0) q.p.y = -9; } q.p.toArray(bitPos, i * 3); } bitGeo.attributes.position.needsUpdate = true; for (const l of trails) if (l.m.visible) { l.t -= dt; l.m.visible = l.t > 0; }
  const weak = state === 'play' ? 1 - me.health / me.most : state === 'over' ? 1 : 0; $('hurt').style.opacity = Math.max(weak > .45 ? (weak - .45) * 1.5 + .12 * Math.sin(time * 7) * weak : 0, me.shake * .7); if (state === 'play' && weak > .65 && (beat -= dt) < 0) { beat = .85; play('heart'); }
  if (state === 'play') hud(dt);
}
function size() { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = arms.cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); arms.cam.updateProjectionMatrix(); } addEventListener('resize', size);
function drawCompanions() {
  const visible = campaignSlot !== null && ['play', 'talk', 'tribute'].includes(state);
  for (const model of companions.values()) model.root.visible = false;
  if (!visible) return;
  present().forEach((member, index) => {
    if (!companions.has(member.id)) {
      const model = character(member.look);
      model.weapon = inHand(model);
      companions.set(member.id, model);
      scene.add(model.root);
    }
    const model = companions.get(member.id), { root, pose } = model, mind = witsOf(member), wields = member.courage === 'helpless' ? null : member.gun;
    if (model.wields !== wields) { model.wields = wields; wield(model.weapon, wields); model.hold(!!wields); }
    root.visible = distanceTo(member, me) > .6;
    root.position.set(member.x, 0, member.z);
    root.rotation.y = member.yaw + Math.PI;
    if (mind.blow > 0) { pose(elapsed, 'strike', 1 - mind.blow); return; }
    pose(elapsed + index * .24, member.act === 'cower' ? 'cower' : mind.aims > elapsed ? 'aim' : member.moving && member.pace > .4 ? member.pace > 4.6 ? 'run' : 'walk' : 'idle');
  });
}
/** The survivors page is a scene of its own, with the names laid over it. */
function drawStage() {
  const people = crowd(), width = innerWidth, height = innerHeight, below = width <= 580, box = page === 'squad' ? $('squad-card').getBoundingClientRect() : null;
  const places = stage.draw(R, {
    members: people.map(({ member, index }) => ({ id: member.id, look: member.look, gun: index === active ? me.gun : member.gun })),
    selected: people.findIndex(({ index }) => index === picked), playing: people.findIndex(({ index }) => index === active), dead: obituaries.length,
    time: performance.now() / 1000, width, height, below, card: box ? (below ? height - box.top : width - box.left) : 0, graves: page === 'obituary',
  });
  if (page === 'squad') placeNames(places);
}
function draw() {
  drawBarks();
  R.toneMappingExposure = campaignSlot !== null && !['intro', 'squad'].includes(state) ? 1.08 : 1.25;
  if (state === 'squad') { drawStage(); return; }
  if (state === 'intro') { intro.frame(R, introTime, cam.aspect); return; }
  const fieldVisible = state !== 'menu' && state !== 'campaign';
  const expanded = campaignSlot !== null && fieldVisible;
  town.roundOnly.visible = town.beyond.visible = !expanded;
  campaignTerrain?.visuals.show(expanded, looted, siteStatus, { table: table(), gathered, felled, day: clock.day, doors: doors.filter((door) => !door.built), seed, found, me, claimReady });
  works.draw({ visible: expanded, builds, openings: new Map(doors.filter((door) => door.built).map((door) => [door.built, door.open])), ghost: building && state === 'play' ? planned : null, base, time });
  for (const board of town.boards) board.visible = fieldVisible && !expanded;
  drawCompanions();
  drawStrangers(expanded);
  drawRadio(expanded && base ? radioPosition(base) : null, hasRadio(), time);
  drawCars({ visible: expanded, cars, driving, me }); drawLocker(expanded && base ? lockerSpot() : null);
  cemetery.draw({ visible: expanded, remains, me, now: elapsed, daysOf: graveDays });
  updateMarkers({ visible: fieldVisible, base, looted, time, campaign: expanded, claimReady });
  factions.draw(fieldVisible);
  factions.drawCaptives(fieldVisible && expanded ? captivePlaces() : []);
  town.step(time, cam.position, fieldVisible ? clock.light : 0, expanded || !fieldVisible);
  scene.fog.density += expanded ? .018 : .012;
  R.clear(); R.render(scene, cam);
  if ((state === 'play' || state === 'over') && !driving) { R.clearDepth(); R.render(arms.scene, arms.cam); }
}
// ---- the clock. When a machine can't keep up, the picture gets a little coarser instead of slower
let slowFor = 0, manual = false; function tick(t) { requestAnimationFrame(tick); if (manual) return; const real = Math.min(.25, (t - last) / 1000 || .016); last = t; if (['paused', 'manage', 'squad', 'talk'].includes(state)) { step(.016); if (state === 'squad' || state === 'talk') draw(); return; } slowFor = real > .024 ? slowFor + real : Math.max(0, slowFor - real * .5); if (slowFor > 2.5 && ratio > .75) { ratio = Math.max(.75, ratio * .85); slowFor = 0; size(); } step(Math.min(.05, real)); if (!['manage', 'squad'].includes(state)) draw(); }
size(); arms.show('pistol'); enter('menu'); menuText(); addEventListener('pointerdown', () => { if (state !== 'play') setTimeout(menuText); }); requestAnimationFrame(tick);
/** For the tests: look at the game, or run it by hand. */
const testWorld = () => ({ elapsed, clock, leader, groups: factions.groups.map(({ site, trust }) => ({ id: site.id, trust })) });
const testTribute = () => ({ level: level + 1, beds: beds(), demand, prisoners: captivePlaces().map(({ id, x, z, member }) => ({ id, x, z, name: member.name })) });
window.DW = { me, horde, get field() { return field; }, get solids() { return solids; }, input, cam, R, wave: () => n, state: () => state, go, stop, draw, bare: () => { town.step(time, cam.position); R.clear(); R.render(scene, cam); }, manual: (on) => (manual = on), step, spawnAt: (k, x, z, h = 80) => { const o = horde.add(k, x, z, h, 1); if (o) o.rise = 1; return o; }, skip: (to) => { horde.clear(); queue = []; n = to - 1; pause = .01; }, buy: (k) => buy(SHOPS.find((s) => s.kind === k)), hold: () => { pause = 1e9; queue = []; }, drop };
Object.assign(window.DW, { startDemand, tribute: testTribute, tributeStep });
Object.assign(window.DW, { packs: () => packs, startPack, siege: () => siege, warnSiege, gates: () => gates, radio: () => ({ fixed: hasRadio(), spot: base && radioPosition(base), have: radioHave() }), nextSiege: () => nextSiege, cars: () => cars, driving: () => driving, riders: () => riders.map(({ name }) => name), locker: () => locker, limit: () => [packSlots(materials), packLimit()], lockerSpot, leaveCar, groups: () => factions.groups, remains: () => remains, harm, encounter: encounter_, inTrouble, tracked: () => tracked, builds: () => builds, materials: () => materials, building: () => building && { ...building, ...planned }, talk, npcs: () => npcs, wallet, talkTo: (id) => talkTo(bodies().find((body) => mindOf(body).id === id)), bodies: () => bodies().map((body) => ({ id: mindOf(body).id, x: body.x, z: body.z })), obituaries: () => obituaries, arsenal: () => ({ seed, found: [...found] }), world: testWorld, advanceWorld, squad: () => others().map(({ name, x, z, order: command }) => ({ name, x, z, order: command, inBase: inBase({ x, z }) })), mates: () => present() });
