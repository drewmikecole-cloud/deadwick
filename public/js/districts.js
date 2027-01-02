import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';
import { layout } from './interiors.js';
import { townPaint } from './town.js';
import { ACCESS, gunAt, noteOf, roll } from './rules.js';
import { houseKeyKind, openedWindow } from './access.js';
import { entryWindow, houseKeyPlace, outerSite } from './plan.js';
import { weaponGeometry } from './arms.js';
import { character } from './characters.js';
import { buildLand, landmarkPaint, pondBanks, yachtShip } from './land.js';
import { OUTER_ROADS } from './valley.js';
import { SITE_LOOT, SHORE_LOOT, UPPER_LOOT } from './field-loot.js';
import { STOREY_HEIGHT, slabs, upperStorey } from './storeys.js';
import { colorsOf, facade, landmark, furnish, trinket } from './furnish.js';
import { ARRIVAL_SALVAGE, CONTAINERS, LITTER, insideBuilding, CORPSES, RACKS, SAFES, BUILDINGS, HARVEST, TOWN_HALF, GATHER_TREES, SAFEHOUSES, STICK_PILES, buildingWalls } from './plan.js';

const paint = townPaint();
function mesh(kit, parent, material = paint) {
  const model = new T.Mesh(kit.geometry(), material);
  model.receiveShadow = true;
  parent.add(model);
  return model;
}

function buildInterior(site, kit, flight) {
  const { cx, cz, w, d, type } = site;
  if (type === 'Arena') {
    kit.box('#9e713d', 27, .025, d * .62, cx, .019, cz);
    for (const s of [-1, 1]) {
      kit.box('#eee5cc', 25, .012, .09, cx, .036, cz + s * d * .27).box('#ccc5a5', 1.55, .87, .1, cx, 2.9, cz + s * d * .29);
      for (let i = 0; i < 2; i++) kit.box('#675548', .6, .3 + i * .3, d * .5, cx + s * (14.2 + i * .55), .15 + i * .15, cz);
    }
    kit.add('#eee5cc', new T.RingGeometry(1.9, 2, 28).rotateX(-Math.PI / 2), cx, .037, cz);
  }
  if (type === 'Police' || type === 'Gun Store') {
    const police = type === 'Police';
    for (const { side, x, z } of RACKS.filter((rack) => rack.site === site.id)) {
      const wall = x + side * .46;
      kit.box(police ? '#39444f' : '#5c4027', .1, 1.35, 2.5, wall, 1.5, z, { pat: police ? 0 : 1 });
      for (const y of [1.08, 1.98]) kit.box(police ? '#6d7c8b' : '#8b6a42', .16, .06, 2.5, wall - side * .05, y, z);
      kit.box(police ? '#55636f' : '#6e4e30', .55, .72, 2.4, x + side * .2, .36, z, { pat: police ? 0 : 1 }).box('#a7b3b6', .59, .05, 2.46, x + side * .2, .745, z);
    }
  }
  if (type === 'Prison') for (const { kind, doorX, doorZ, side, z0, z1 } of layout(site).rooms) { // bars along the hall
    if (kind !== 'cellblock') continue;
    for (let z = z0 + .3; z < z1 - .2; z += .32) if (Math.abs(z - doorZ) > .85) kit.box('#23292b', .06, 2.6, .06, doorX - side * .14, 1.3, z);
    for (const y of [.5, 1.5, 2.5]) for (const [a, b] of [[z0 + .2, doorZ - .85], [doorZ + .85, z1 - .2]]) kit.box('#23292b', .05, .07, b - a, doorX - side * .14, y, (a + b) / 2);
  }
  if (type === 'Yacht') { // the grand saloon
    kit.box('#7a2f38', 15, .012, 9.5, cx, .034, cz).box('#c4a35c', 14, .012, 8.5, cx, .038, cz).box('#7a2f38', 13.5, .012, 8, cx, .042, cz);
    for (const s of [-1, 1]) for (const e of [-1, 1]) kit.rod('#c4a35c', .14, .2, 6.4, cx + s * 11.3, 3.2, cz + e * 3, 14);
    kit.rod('#c4a35c', .03, .03, 1.6, cx, 6, cz, 6).add('#c4a35c', new T.TorusGeometry(1.3, .06, 8, 28).rotateX(Math.PI / 2), cx, 5.2, cz); for (let i = 0; i < 12; i++) kit.ball('#fff1c4', .11, cx + Math.cos(i * .524) * 1.3, 5.32, cz + Math.sin(i * .524) * 1.3, 1, 8);
  }
  furnish(site, kit, flight);
}

function buildStorey(flight, kit) {
  const { site, upper, hole } = flight;
  const { cx, cz, w, d, door } = site;
  const stairX = flight.x;
  for (const [x0, x1, z0, z1] of slabs(cx - w / 2 + .16, cx + w / 2 - .16, cz - d / 2 + .16, cz + d / 2 - .16, hole)) {
    kit.box('#776956', x1 - x0, .13, z1 - z0, (x0 + x1) / 2, STOREY_HEIGHT - .067, (z0 + z1) / 2, { pat: 1 });
  }
  const run = hole.z1 - hole.z0, low = door > 0 ? hole.z1 : hole.z0;
  for (let i = 0; i < 15; i++) {
    const rise = (i + 1) * STOREY_HEIGHT / 15;
    kit.box(i % 2 ? '#917554' : '#8b7150', 1.19, .18, run / 15 + .008, stairX, rise - .09, low - door * (i + .5) * run / 15, { pat: 1 });
  }
  for (const x of [hole.x0, hole.x1]) {
    for (let i = 0; i <= 5; i++) {
      kit.box('#5d4d3b', .055, .8, .055, x, STOREY_HEIGHT * i / 5 + .4, low - door * i * run / 5);
      kit.box('#5d4d3b', .06, .9, .06, x, STOREY_HEIGHT + .45, low - door * i * run / 5);
    }
    kit.box('#795a3f', .08, .09, Math.hypot(run, STOREY_HEIGHT), x, STOREY_HEIGHT / 2 + .8, low - door * run / 2, { rx: door * Math.atan2(STOREY_HEIGHT, run) });
    kit.box('#795a3f', .08, .09, run, x, STOREY_HEIGHT + .9, low - door * run / 2);
  }
  kit.box('#795a3f', 1.22, .11, .075, stairX, STOREY_HEIGHT + .9, low);
  kit.at(0, STOREY_HEIGHT, 0, 0, (floor) => furnish(upper, floor, flight));
}

const salvageModel = (kit, x, z, kind, n) => kit.at(x, 0, z, n ?? 0, (k) => trinket(k, kind, n));

function looseVisuals(group) {
  const raised = [...UPPER_LOOT.values()].flat().map((spot) => ({ ...spot, y: spot.y + STOREY_HEIGHT }));
  const models = [...SITE_LOOT.values()].flat().concat(SHORE_LOOT, raised).map((spot, i) => {
    const kit = new Kit();
    kit.at(spot.x, spot.y, spot.z, i * 2.4, (k) => {
      const { item } = spot;
      if (item === 'water') k.rod('#57869a', .05, .065, .26, 0, .13, 0, 10).rod('#e4dacf', .043, .043, .047, 0, .273, 0, 10).rod('#adbfc4', .064, .064, .082, 0, .116, 0, 10);
      else if (item === 'firstaid') k.box('#c3c5a6', .46, .17, .33, 0, .09, 0).box('#a64238', .23, .016, .07, 0, .18, 0).box('#a64238', .07, .016, .21, 0, .18, 0);
      else if (item === 'gas') k.box('#a84237', .29, .4, .19, 0, .2, 0).box('#a84237', .23, .055, .07, 0, .44, 0).rod('#424642', .045, .045, .05, .101, .422, 0, 8);
      else if (['bandage', 'pills', 'medicine', 'snack', 'nines', 'shells'].includes(item)) {
        const color = { bandage: '#e3d9c6', pills: '#d48e45', medicine: '#68a49a', snack: '#bb7b34', nines: '#657443', shells: '#8f4643' }[item];
        k.box(color, .26, .12, .18, 0, .065, 0).box('#e9dfc6', .12, .008, .13, -.03, .128, 0);
      } else trinket(k, { food: 'cans', kit: 'tools' }[item] ?? item, i);
    });
    const model = new T.Mesh(kit.geometry(), paint);
    group.add(model);
    return { spot, model };
  });
  return ({ found, me }) => {
    const place = [...SAFEHOUSES, ...BUILDINGS].find((site) => insideBuilding(site, me));
    for (const { spot, model } of models) model.visible = !found.has(spot.id) &&
      (spot.site ? (me.upper && place ? place.id + '-upper' : place?.id) === spot.site : !me.upper && Math.hypot(me.x - spot.x, me.z - spot.z) < 28);
  };
}

function gatheringVisuals(group) {
  const bench = new T.Group(), benchKit = new Kit();
  group.add(bench);
  benchKit.box('#876746', 1.56, .13, .74, 0, .87, 0, { pat: 1 });
  for (const x of [-.61, .61]) for (const z of [-.26, .26]) benchKit.box('#515b57', .1, .8, .1, x, .4, z);
  benchKit.box('#655241', 1.37, .085, .6, 0, .27, 0, { pat: 1 });
  benchKit.box('#416b67', .31, .18, .29, .54, 1, -.18);
  benchKit.box('#a8aaa0', .32, .05, .24, .54, 1.11, -.18);
  benchKit.box('#824739', .14, .055, .44, -.39, .955, .02, { ry: -.49 });
  benchKit.box('#777f78', .25, .1, .12, -.43, 1, -.16, { ry: -.49 });
  mesh(benchKit, bench);
  const desks = new Kit();
  const sharedDesks = [];
  for (const place of [...SAFEHOUSES, ...BUILDINGS]) {
    const { desk, bench: workbench } = layout(place);
    const kit = desk === workbench ? new Kit() : desks;
    const { x, z } = desk;
    kit.box('#54645d', .88, .09, .5, x, .775, z, { pat: 1 });
    for (const dx of [-.36, .36]) for (const dz of [-.19, .19])
      kit.box('#353e3b', .065, .74, .065, x + dx, .37, z + dz);
    kit.box('#e0d1a6', .29, .022, .24, x - .14, .831, z, { ry: .18 });
    kit.box('#b59452', .22, .055, .17, x + .19, .851, z - .05);
    kit.box('#b58f50', .56, .13, .025, x, .68, z + .255);
    if (kit !== desks) sharedDesks.push({ x, z, model: mesh(kit, group) });
  }
  mesh(desks, group);
  const piles = [ARRIVAL_SALVAGE, ...LITTER, ...HARVEST, ...STICK_PILES].map((spot, n) => {
    const root = new T.Group(), kit = new Kit();
    if (spot.scrap || spot.crop) salvageModel(kit, spot.x, spot.z, spot.scrap ?? spot.crop, n);
    else if (spot.material) for (let i = 0; i < 6; i++) kit.ball(i % 2 ? '#96918a' : '#7b766e', .14 + i * .018, spot.x + Math.cos(i * 1.9) * .24, .1 + (i > 3 ? .16 : 0), spot.z + Math.sin(i * 1.9) * .24, [1, .75, 1.1], 7);
    else for (let i = 0; i < 5; i++) kit.box(i % 2 ? '#a49267' : '#77624b', .58 + i * .06, .06, .065, spot.x + (i - 2) * .11, .059 + i * .007, spot.z + (i - 2) * .065, { ry: i * .42 });
    group.add(root); mesh(kit, root);
    return { spot, root };
  });
  const trees = GATHER_TREES.map((tree) => {
    const { x, z, size } = tree;
    const live = new T.Group(), crown = new Kit(), stump = new Kit(), foot = new T.Group();
    stump.rod('#5b4834', .2 * size, .25 * size, .35, x, .175, z, 9).rod('#ad9570', .17 * size, .17 * size, .019, x, .357, z, 9);
    crown.rod('#584833', .13 * size, .23 * size, 3.6 * size, x, 1.8 * size, z, 9);
    for (let i = 0; i < 4; i++) crown.add(i % 2 ? '#374738' : '#263d30', new T.ConeGeometry((1.48 - i * .24) * size, 1.8 * size, 7), x, (2.27 + i * .71) * size, z, { ry: i * .5 });
    group.add(live, foot); mesh(crown, live); mesh(stump, foot);
    return { tree, live, foot };
  });
  return ({ table, gathered, felled, day }) => {
    bench.position.set(table.x, 0, table.z);
    for (const { x, z, model } of sharedDesks) model.visible = x !== table.x || z !== table.z;
    for (const { spot, root } of piles) root.visible = (gathered[spot.id] ?? 0) < day;
    for (const { tree, live, foot } of trees) {
      live.visible = !felled.has(tree.id);
      foot.visible = !live.visible;
    }
  };
}

/** A shelter: brick walls, boarded windows, one door, and somewhere to sleep. */
function buildSafehouse(place, parent) {
  const { cx, cz, w, d, h, door, wall } = place, kit = new Kit(), glow = new Kit();
  kit.box('#555549', w + 1.6, .035, d + 1.6, cx, -.007, cz).box('#7d6c55', w - .2, .017, d - .2, cx, .012, cz, { pat: 1 });
  for (const s of buildingWalls(place)) kit.box(wall, s.x1 - s.x0, s.h, s.z1 - s.z0, (s.x0 + s.x1) / 2, s.h / 2, (s.z0 + s.z1) / 2, { pat: 2 });
  const front = cz + door * d / 2;
  kit.box(wall, 2.6, h - 2.7, .32, cx, (h + 2.7) / 2, front, { pat: 2 }).box('#343931', 3.05, .2, .9, cx, 2.72, front + door * .3);
  kit.box('#484644', w + .56, .26, d + .56, cx, h, cz);
  if (place.id === 'pier') {
    kit.box('#d2d4bb', w + .06, .19, d + .06, cx, 3.37, cz);
    kit.box('#48665a', 3.9, .18, 1.8, cx, 2.93, front + door * .81);
    for (const side of [-1, 1]) kit.rod('#c4c3a7', .08, .08, 2.85, cx + side * 1.87, 1.43, front + door * 1.56, 8);
  }
  if (place.id === 'clubhouse') {
    for (const side of [-1, 1]) {
      kit.box('#526554', w * .56, .14, d + 1.15, cx + side * w * .26, h + .72, cz, { rz: -side * .13 });
      kit.box('#797059', w * .55, .13, 2.4, cx + side * w * .26, 2.83, front + door * 1.08);
      kit.box('#c6b18d', .17, 2.71, .17, cx + side * 4.9, 1.36, front + door * 2.08);
    }
  }
  for (const side of [-1, 1]) for (const face of [-1, 1]) {
    // boards on both faces of the wall, so the windows read as shut from inside too
    const x = cx + side * w * .32, z = front + face * .175;
    kit.box('#1c2528', 1.6, 1.1, .03, x, 1.65, z);
    for (let i = 0; i < 3; i++) kit.box('#8a6d47', 1.95, .24, .06, x, 1.3 + i * .36, z + face * .03, { rz: (i - 1) * .06 * side, pat: 1 });
  }
  furnish(place, kit);
  for (const { x0, x1, z0, z1 } of layout(place).rooms) { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; kit.rod('#24282a', .02, .02, .3, x, 2.6, z, 6).rod('#3a3d38', .24, .1, .16, x, 2.42, z, 10); glow.ball('#ffdf9c', .11, x, 2.32, z); }
  mesh(kit, parent);
  parent.add(new T.Mesh(glow.geometry(), new T.MeshBasicMaterial({ vertexColors: true })));
}

/** Double doors for the shelters and the current base. Each leaf turns on its hinge. */
function doorVisuals(group) {
  const kit = new Kit(), pairs = [];
  kit.box('#5b4632', .98, 2.58, .1, .5, 1.3, 0, { pat: 1 });
  for (const y of [.4, 1.3, 2.2]) for (const z of [-.07, .07]) kit.box('#3d4443', .94, .16, .05, .5, y, z);
  kit.box('#b19a5c', .05, .3, .26, .9, 1.12, 0);
  const geometry = kit.geometry();
  return (doors) => {
    while (pairs.length < doors.length) {
      const pair = [0, 1].map(() => { const leaf = new T.Mesh(geometry, paint); group.add(leaf); return leaf; });
      pairs.push(pair);
    }
    pairs.forEach((pair, i) => pair.forEach((leaf, side) => {
      const door = doors[i];
      leaf.visible = !!door;
      if (!door) return;
      const s = side ? 1 : -1;
      leaf.position.set(door.x + s * door.width / 2, 0, door.z);
      leaf.scale.x = door.width / 2;
      // They swing inwards, so nobody standing outside is in the way.
      leaf.rotation.y = (side ? Math.PI : 0) + s * -door.edge * door.open * 1.5;
    }));
  };
}

/** Everything to do with guns lying about: racks, safes and their codes, and the dead who carried one. */
function armoury(group) {
  const metal = new T.MeshLambertMaterial({ vertexColors: true }), paper = new T.MeshBasicMaterial({ color: '#efe5c4' }), blood = new T.MeshLambertMaterial({ color: '#3f0d0a', transparent: true, opacity: .85, depthWrite: false });
  const shapes = {}, shape = (id) => shapes[id] ??= weaponGeometry(id);
  const gunMesh = (parent) => { const mesh = new T.Mesh(shape('pistol'), metal); parent.add(mesh); return mesh; };
  const racks = RACKS.map((spot) => {
    const gun = gunMesh(group);
    gun.position.set(spot.x + spot.side * .32, 1.5, spot.z);
    return { spot, gun };
  });
  const body = new Kit(), leaf = new Kit();
  body.box('#2b3336', .8, 1.5, .05, 0, .75, -.28).box('#39444a', .8, .06, .6, 0, .03, 0).box('#39444a', .8, .06, .6, 0, 1.47, 0);
  for (const e of [-1, 1]) body.box('#39444a', .06, 1.5, .6, e * .37, .75, 0);
  leaf.box('#46545b', .76, 1.4, .06, .38, .75, 0).box('#2b3336', .6, 1.2, .02, .38, .75, .035).rod('#c4b27a', .075, .075, .05, .3, .92, .06, 18, { rx: Math.PI / 2 }).rod('#d9dcd8', .012, .012, .24, .55, .92, .07, 8, { rz: .5 }).rod('#d9dcd8', .012, .012, .24, .55, .92, .07, 8, { rz: -.9 });
  const bodyShape = body.geometry(), leafShape = leaf.geometry(), sheet = new T.BoxGeometry(.24, .012, .17);
  const safes = SAFES.map((spot) => {
    const root = new T.Group(), door = new T.Mesh(leafShape, metal), gun = gunMesh(root), note = new T.Mesh(sheet, paper);
    root.position.set(spot.x, 0, spot.z); root.rotation.y = spot.door < 0 ? Math.PI : 0;
    door.position.set(-.38, 0, .28);
    gun.position.set(0, .5, -.06); gun.rotation.x = Math.PI / 2; gun.scale.setScalar(.95);
    root.add(new T.Mesh(bodyShape, metal), door);
    group.add(root, note);
    return { spot, door, gun, note };
  });
  const corpses = CORPSES.map((spot) => {
    const root = new T.Group(), gun = gunMesh(root), pool = new T.Mesh(new T.CircleGeometry(.72, 18).rotateX(-Math.PI / 2), blood);
    root.position.set(spot.x, 0, spot.z); root.rotation.y = spot.yaw;
    pool.position.set(.1, .024, -1); pool.scale.set(1, 1, .75);
    gun.position.set(.75, .05, -.7); gun.rotation.set(0, .8, Math.PI / 2, 'YXZ');
    root.add(pool); group.add(root);
    return { spot, root, gun, person: null };
  });
  let shown = null;
  return ({ seed, found, me }) => {
    if (shown !== seed) {
      shown = seed;
      for (const { spot, gun } of [...racks, ...safes, ...corpses]) { const id = gunAt(spot, seed); gun.userData.id = id; if (id) gun.geometry = shape(id); }
      for (const { gun } of racks) { gun.rotation.z = gun.userData.id === 'crossbow' ? Math.PI / 2 : 0; gun.scale.setScalar(gun.userData.id === 'pistol' ? 1.6 : 1.15); }
      for (const { spot, note } of safes) {
        const place = noteOf(spot, seed);
        note.position.set(place.x, place.y, place.z);
        note.rotation.set(place.wall ? Math.PI / 2 : 0, place.wall ? 0 : .4, 0);
      }
    }
    for (const { spot, gun } of racks) gun.visible = !found.has(spot.id);
    for (const { spot, door, gun, note } of safes) {
      const open = found.has('open:' + spot.id);
      door.rotation.y = open ? -1.9 : 0;
      gun.visible = open && !found.has(spot.id);
      note.visible = !found.has('code:' + spot.id);
    }
    for (const corpse of corpses) {
      const { spot, root, gun } = corpse;
      root.visible = Math.hypot(spot.x - me.x, spot.z - me.z) < 55;
      gun.visible = !!gun.userData.id && !found.has(spot.id);
      if (!root.visible || corpse.person) continue;
      const pick = (part, n) => Math.floor(roll(7, spot.id + part) * n);
      corpse.person = character({ sex: pick('sex', 2), unique: pick('unique', 1e6), skin: pick('skin', 4), hair: pick('hair', 5), hairStyle: pick('style', 3), face: pick('face', 3), body: pick('body', 3), garment: pick('garment', 3), outfit: pick('outfit', 5), gear: pick('gear', 3) });
      corpse.person.sleep(); corpse.person.pose(1);
      corpse.person.root.rotation.x = -Math.PI / 2;
      corpse.person.root.position.y = .13;
      root.add(corpse.person.root);
    }
  };
}

/** A small light over everything nearby that nobody has searched yet. */
function glints(group) {
  const most = 60, mesh = new T.InstancedMesh(new T.OctahedronGeometry(.055), new T.MeshBasicMaterial({ color: '#ffd77a', toneMapped: false }), most), at = new T.Matrix4();
  mesh.frustumCulled = false; group.add(mesh);
  return ({ me, found }) => {
    mesh.count = 0;
    const place = BUILDINGS.find((one) => insideBuilding(one, me));
    if (!place) return;
    const y = .06 * Math.sin(performance.now() / 300);
    for (const box of CONTAINERS) if (box.site === place.id && mesh.count < most && !found.has(box.id) && Math.abs(box.x - me.x) + Math.abs(box.z - me.z) < 12) mesh.setMatrixAt(mesh.count++, at.makeTranslation(box.x, box.y + .32 + y, box.z));
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export { paint as townPainting };
export function districts(scene) {
  const group = new T.Group(), roads = new Kit(), sites = [], asphalt = '#383b39';
  scene.add(group);
  group.visible = false;
  const drawGathering = gatheringVisuals(group);
  const far = TOWN_HALF, moveLand = buildLand(group);
  pondBanks(group);
  const drawLoose = looseVisuals(group);
  const length = far - 36;
  for (const direction of [-1, 1]) {
    const midpoint = direction * (36 + length / 2);
    roads.box(asphalt, 10, .018, length, 0, -.013, midpoint);
    roads.box(asphalt, length, .018, 10, midpoint, -.013, 0);
    roads.box('#41443d', 6, .018, far * 2, direction * 39, -.014, 0);
    roads.box('#41443d', far * 2, .018, 6, 0, -.014, direction * 38);
    for (let n = 39; n < far; n += 6) {
      roads.box('#b2aa6b', .1, .012, 2.8, 0, .005, direction * n);
      roads.box('#b2aa6b', 2.8, .012, .1, direction * n, .005, 0);
    }
  }
  // out of town: east past the farms, west to the prison gate, and south down to the lake
  roads.box(asphalt, 80, .018, 10, 146, -.013, 0).box(asphalt, 14, .018, 10, -112, -.013, 0).box('#75684c', 9, .016, 13, 0, -.012, 112.6); for (let n = 111; n < 185; n += 6) roads.box('#b2aa6b', 2.8, .012, .1, n, .005, 0);
  for (const [x, z, w, d] of OUTER_ROADS) roads.box('#494942', w, .018, d, x, -.012, z);
  mesh(roads, group);
  for (const place of SAFEHOUSES) buildSafehouse(place, group);
  const drawDoors = doorVisuals(group), drawGuns = armoury(group), drawGlints = glints(group);
  const glassPaint = new T.MeshLambertMaterial({ color: '#729eac', transparent: true, opacity: .57, depthWrite: false });
  const pane = new T.BoxGeometry(ACCESS.windowWidth - .12, ACCESS.lintel - ACCESS.sill - .1, .036);
  const shards = new T.BufferGeometry(), halfPane = ACCESS.windowWidth / 2 - .06, bottomPane = (ACCESS.sill - ACCESS.lintel) / 2 + .05;
  shards.setAttribute('position', new T.Float32BufferAttribute([
    -halfPane, bottomPane, 0, -.32, bottomPane, 0, -halfPane, bottomPane + .45, 0,
    -.32, bottomPane, 0, .04, bottomPane, 0, -.09, bottomPane + .24, 0,
    .57, bottomPane, 0, halfPane, bottomPane, 0, halfPane, bottomPane + .56, 0,
  ], 3));
  shards.computeVertexNormals();
  const shardPaint = new T.MeshBasicMaterial({ color: '#9cc6d0', transparent: true, opacity: .64, side: T.DoubleSide, depthWrite: false });
  for (const site of BUILDINGS) {
    const { cx, cz, w, d, h, loot } = site, root = new T.Group(), shell = new Kit(), interior = new Kit();
    group.add(root);
    shell.box('#555549', w + 2.2, .035, d + 2.2, cx, -.007, cz);
    interior.box('#777167', w - .19, .017, d - .19, cx, .012, cz);
    const [paintwork] = colorsOf(site), pat = ['Home', 'Mansion', 'Motel', 'Barn'].includes(site.type) ? 1 : 2;
    const ship = site.type === 'Yacht', high = ship || site.type === 'Prison';
    for (const wall of buildingWalls(site)) {
      const bottom = wall.y0 ?? 0;
      shell.box(paintwork, wall.x1 - wall.x0, wall.h - bottom, wall.z1 - wall.z0, (wall.x0 + wall.x1) / 2, (wall.h + bottom) / 2, (wall.z0 + wall.z1) / 2, { pat: ship ? 0 : pat });
    }
    const window = entryWindow(site);
    let glass, brokenGlass, rug, rock;
    if (window) {
      const { x, z, side } = window, center = (ACCESS.lintel + ACCESS.sill) / 2;
      const angle = side ? Math.PI / 2 : 0;
      shell.at(x, 0, z, angle, (frame) => {
        for (const y of [ACCESS.sill, ACCESS.lintel]) frame.box('#7b6e54', ACCESS.windowWidth + .16, .11, .43, 0, y, 0);
        for (const edge of [-1, 1]) frame.box('#7b6e54', .09, ACCESS.lintel - ACCESS.sill, .38, edge * ACCESS.windowWidth / 2, center, 0);
      });
      glass = new T.Mesh(pane, glassPaint);
      glass.position.set(x, center, z); glass.rotation.y = angle; root.add(glass);
      brokenGlass = new T.Mesh(shards, shardPaint);
      brokenGlass.position.copy(glass.position); brokenGlass.rotation.y = angle; root.add(brokenGlass);
      const mat = houseKeyPlace(site, 'rug'), stone = houseKeyPlace(site, 'rock');
      rug = new T.Group(); rock = new T.Group();
      mesh(new Kit().box('#6a4736', .9, .035, .55, mat.x, .041, mat.z, { pat: 1 }), rug);
      mesh(new Kit().add('#7e8175', new T.DodecahedronGeometry(.28), stone.x, .12, stone.z, { s: [1.35, .64, .86], ry: .5 }), rock);
      root.add(rug, rock);
    }
    const roof = new Kit();
    if (ship) { yachtShip(root); roof.box('#8f8a80', w, .1, d, cx, h, cz); } else { facade(site, shell, roof, window); landmark(site, shell, roof); }
    interior.box('#6b675c', w - .4, .04, d - .4, cx, h - .12, cz, { lum: 2 });
    const flight = upperStorey(site);
    buildInterior(site, interior, flight);
    if (flight) buildStorey(flight, interior);
    const inside = new T.Group(); root.add(inside);
    mesh(shell, root, high ? landmarkPaint : paint); mesh(interior, inside);
    const roofGroup = new T.Group(); root.add(roofGroup); mesh(roof, roofGroup, high ? landmarkPaint : paint);
    const lootKit = new Kit();
    const lootGroup = new T.Group(); root.add(lootGroup);
    if (!outerSite(site)) {
      salvageModel(lootKit, loot.x, loot.z, site.scrap);
      mesh(lootKit, lootGroup);
    }
    const marker = new T.Mesh(new T.RingGeometry(.68, .79, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e9c37e' }));
    const { desk } = layout(site);
    marker.position.set(desk.x, .84, desk.z);
    marker.scale.setScalar(.48);
    inside.add(marker);
    sites.push({ site, lootGroup, marker, inside, glass, brokenGlass, rug, rock });
  }
  return {
    show(expanded, looted, siteStatus, gathering) {
      group.visible = expanded;
      if (!expanded) return;
      moveLand(gathering.me, performance.now() / 1000);
      drawGathering(gathering);
      drawLoose(gathering);
      drawDoors(gathering.doors);
      drawGuns(gathering);
      drawGlints(gathering);
      for (const { site, lootGroup, marker, inside, glass, brokenGlass, rug, rock } of sites) {
        if (glass) {
          glass.visible = !openedWindow(gathering.found, site.id);
          brokenGlass.visible = !glass.visible;
          const key = houseKeyKind(gathering.seed, site.id);
          rug.visible = key === 'rug'; rock.visible = key === 'rock';
        }
        inside.visible = Math.hypot(Math.max(0, Math.abs(gathering.me.x - site.cx) - site.w / 2), Math.max(0, Math.abs(gathering.me.z - site.cz) - site.d / 2)) < 26; // furniture is not worth drawing from across town
        lootGroup.visible = !looted.has(site.id);
        marker.visible = inside.visible && gathering.claimReady(site);
        if (marker.visible) marker.material.color.set(siteStatus(site) === 'Claimed' ? '#9eda99' : '#e9c37e');
      }
    },
  };
}
