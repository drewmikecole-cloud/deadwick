import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';
import { townPaint } from './town.js';
import { ARRIVAL_SALVAGE, BUILDINGS, DISTRICT_HALF, GATHER_TREES, STICK_PILES, buildingWalls } from './plan.js';

const paint = townPaint();
function mesh(kit, parent) {
  const model = new T.Mesh(kit.geometry(), paint);
  model.receiveShadow = true;
  parent.add(model);
}

function sign(site, parent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 112;
  const g = canvas.getContext('2d');
  g.fillStyle = '#202820'; g.fillRect(0, 0, 512, 112);
  g.strokeStyle = '#c5b887'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 96);
  g.fillStyle = '#eee6c4'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 42px Arial'; g.fillText(site.name.toUpperCase(), 256, 56, 466);
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
  const width = Math.min(site.w - .8, Math.max(3, site.name.length * .35));
  const board = new T.Mesh(new T.PlaneGeometry(width, width * .19), new T.MeshBasicMaterial({ map: texture }));
  board.position.set(site.cx, site.h - .65, site.cz + site.d / 2 * site.door + site.door * .19);
  board.rotation.y = site.door < 0 ? Math.PI : 0;
  parent.add(board);
}

function buildInterior(site, kit) {
  const { cx, cz, w, d, type } = site;
  if (type === 'Arena') {
    kit.box('#9e713d', w * .66, .025, d * .62, cx, .019, cz);
    for (const s of [-1, 1]) {
      kit.box('#eee5cc', w * .61, .012, .09, cx, .036, cz + s * d * .27);
      kit.box('#ccc5a5', 1.55, .87, .1, cx, 2.9, cz + s * d * .29);
      for (let i = 0; i < 3; i++) kit.box('#675548', .7, .21 + i * .32, d * .63, cx + s * (w * .36 + i * .8), .1 + i * .16, cz);
    }
    kit.add('#eee5cc', new T.RingGeometry(1.9, 2, 28).rotateX(-Math.PI / 2), cx, .037, cz);
    return;
  }
  const school = type === 'School', medical = type === 'Hospital', church = type === 'Church';
  const industrial = ['Warehouse', 'Factory', 'Garage'].includes(type);
  for (const side of [-1, 1]) {
    const x = cx + side * w * .36;
    for (let i = 0; i < Math.min(6, Math.floor(d / 3)); i++) {
      const z = cz - d * .32 + i * 2.4;
      const length = church ? Math.min(w * .26, 3.3) : industrial ? 1.8 : 1.35;
      kit.box(medical ? '#cad0bf' : church ? '#61432a' : industrial ? '#797365' : '#81725c', length, .13, medical ? 1.45 : .67, x, medical ? .51 : .69, z);
      for (const s of [-1, 1]) kit.box('#424743', .09, .65, .64, x + s * length * .39, .33, z);
      if (church || school) kit.box('#594c3c', length, .38, .12, x, .91, z + .26);
      if (medical) kit.box('#e2dccc', .55, .1, .35, x, .64, z + .45);
      if (industrial) kit.rod(i % 2 ? '#896b4c' : '#65726c', .23, .23, .31, x, .913, z, 8);
    }
  }
  if (school) kit.box('#385447', Math.min(w * .42, 4), 1.15, .1, cx, 1.52, cz - d / 2 + .28);
  if (type === 'Mall') {
    kit.box('#989779', w * .62, .012, d * .7, cx, .026, cz);
    for (const side of [-1, 1]) {
      kit.box('#9d7764', 4.8, .28, .15, cx + side * w * .31, 2.55, cz + d * .18);
      for (const direction of [-1, 1]) {
        const x = cx + side * w * .18, z = cz + direction * d * .2;
        kit.box('#74785f', 2.15, .76, 1.04, x, .38, z, { pat: 1 });
        kit.box('#c1ad8d', 2.32, .14, 1.22, x, .83, z);
      }
    }
  }
  if (church) kit.box('#936e49', 2, .78, .75, cx, .42, cz - d * .32);
}

function salvageModel(kit, x, z, kind) {
  if (kind === 'utensils') {
    kit.rod('#727f7e', .27, .19, .085, x, .07, z, 12);
    kit.box('#514737', .38, .046, .067, x + .32, .091, z);
    kit.rod('#a29c8b', .09, .09, .19, x - .23, .085, z - .24, 10, { rz: 1.22 });
  } else if (kind === 'machinery') {
    kit.rod('#8c7760', .27, .27, .13, x, .075, z, 12);
    kit.rod('#535c59', .1, .1, .28, x, .14, z, 8);
    kit.box('#6f6e60', .36, .13, .13, x + .24, .074, z + .18, { ry: .47 });
  } else {
    kit.box('#768583', .43, .047, .31, x, .042, z, { ry: .3 });
    kit.box('#a09579', .35, .065, .09, x + .13, .079, z - .10, { ry: -.29 });
    kit.rod('#4f5958', .11, .11, .16, x - .22, .08, z + .13, 8);
  }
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
  const piles = [ARRIVAL_SALVAGE, ...STICK_PILES].map((spot) => {
    const root = new T.Group(), kit = new Kit();
    if (spot.scrap) salvageModel(kit, spot.x, spot.z, spot.scrap);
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
    for (const { spot, root } of piles) root.visible = (gathered[spot.id] ?? 0) < day;
    for (const { tree, live, foot } of trees) {
      live.visible = !felled.has(tree.id);
      foot.visible = !live.visible;
    }
  };
}

export function districts(scene) {
  const group = new T.Group(), roads = new Kit(), sites = [], asphalt = '#383b39';
  scene.add(group);
  group.visible = false;
  const drawGathering = gatheringVisuals(group);
  const far = DISTRICT_HALF;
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
    for (let n = -far; n <= far; n += 5) {
      roads.box('#4a4636', .16, 1.8, .16, direction * (far - .2), .9, n);
      roads.box('#4a4636', .16, 1.8, .16, n, .9, direction * (far - .2));
    }
    for (const y of [.55, 1.25]) {
      roads.box('#666451', .06, .035, far * 2, direction * (far - .2), y, 0);
      roads.box('#666451', far * 2, .035, .06, 0, y, direction * (far - .2));
    }
  }
  mesh(roads, group);
  for (const site of BUILDINGS) {
    const { cx, cz, w, d, h, loot } = site, root = new T.Group(), shell = new Kit(), interior = new Kit();
    group.add(root);
    shell.box('#555549', w + 2.2, .035, d + 2.2, cx, -.007, cz);
    interior.box('#777167', w - .19, .017, d - .19, cx, .012, cz);
    for (const wall of buildingWalls(site)) {
      const isPartition = wall.z1 - wall.z0 < .3;
      (isPartition ? interior : shell).box(isPartition ? '#777466' : site.wall, wall.x1 - wall.x0, wall.h, wall.z1 - wall.z0, (wall.x0 + wall.x1) / 2, wall.h / 2, (wall.z0 + wall.z1) / 2, { pat: site.type === 'Home' ? 1 : 2 });
    }
    const roof = new Kit();
    roof.box('#484644', w + .56, .26, d + .56, cx, h, cz);
    if (site.type === 'Church') roof.add('#4c5253', new T.ConeGeometry(2.1, 4.6, 4), cx, h + 2.3, cz + d * .2);
    if (site.type === 'Factory') for (const x of [-w * .33, w * .33]) roof.rod('#684c44', .52, .72, 5, cx + x, h + 2.5, cz - d * .2, 10);
    if (site.type === 'Hospital') {
      roof.box('#973c36', .55, .14, 3.2, cx, h + .18, cz).box('#973c36', 3.2, .14, .55, cx, h + .18, cz);
    }
    for (const edge of [-1, 1]) {
      const frontage = cz + edge * d / 2, opening = w < 25 ? 2.6 : 4;
      shell.box(site.wall, opening, h - 2.85, .32, cx, (h + 2.85) / 2, frontage, { pat: site.type === 'Home' ? 1 : 2 });
      shell.box('#343931', opening + .45, .22, 1, cx, 2.81, frontage + edge * .32);
      shell.box('#69665a', w, .22, .18, cx, h - .31, frontage + edge * .2);
      for (const side of [-1, 1]) for (let row = 1.62; row < h - 1.15; row += 2.6) {
        for (let i = 0; i < (w > 19 ? 3 : 1); i++) {
          const x = cx + side * w * ((w > 19 ? .19 : .28) + i * .113);
          const glass = Math.min(w * .19, w > 19 ? 2.15 : 1.9);
          shell.box('#263439', glass, 1.05, .05, x, row, frontage + edge * .165);
          shell.box('#a39c85', glass + .14, .1, .2, x, row - .52, frontage + edge * .19);
          shell.box('#535a51', .057, 1.03, .09, x, row, frontage + edge * .2);
        }
      }
    }
    buildInterior(site, interior);
    mesh(shell, root); mesh(interior, root);
    const roofGroup = new T.Group(); root.add(roofGroup); mesh(roof, roofGroup);
    sign(site, root);
    const lootKit = new Kit();
    salvageModel(lootKit, loot.x, loot.z, site.scrap);
    const lootGroup = new T.Group(); root.add(lootGroup); mesh(lootKit, lootGroup);
    const marker = new T.Mesh(new T.RingGeometry(.68, .79, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e9c37e' }));
    marker.position.set(site.x, .03, site.z); root.add(marker);
    sites.push({ site, lootGroup, marker });
  }
  return {
    show(expanded, looted, siteStatus, gathering) {
      group.visible = expanded;
      if (!expanded) return;
      drawGathering(gathering);
      for (const { site, lootGroup, marker } of sites) {
        lootGroup.visible = !looted.has(site.id);
        marker.material.color.set(({ Claimed: '#9eda99', Infested: '#cf795d', Occupied: '#75b4d5' })[siteStatus(site)] ?? '#e9c37e');
      }
    },
  };
}
