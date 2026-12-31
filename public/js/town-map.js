// The city map, drawn on a canvas, for those who have found one.
// Added landmarks with icons for locations to make it like a tourist map

const landmarks = [
  { name: "Hope Bakery", x: 40, z: 20, icon: 'bakery_icon' },
  { name: "Hope Public Library", x: 100, z: 80, icon: 'library_icon' },
  { name: "Hope Police Dept", x: 200, z: -50, icon: 'police_icon' },
  { name: "Hope Medical Center", x: -80, z: 100, icon: 'medical_icon' },
  { name: "Hope City Station", x: -150, z: -80, icon: 'station_icon' },
  { name: "Cafe de Hope", x: -200, z: 150, icon: 'cafe_icon' },
  { name: "Hope Gas", x: 60, z: -120, icon: 'gas_icon' }
];

// draw landmarks function
function drawLandmarks(g, k, atX, atZ) {
  for (const place of landmarks) {
    const x = atX(place.x), z = atZ(place.z);
    // draw a round badge with icon placeholder
    g.fillStyle = '#6a8c98';
    g.beginPath();
    g.arc(x, z, 10, 0, 2 * Math.PI);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '9px serif';
    g.textAlign = 'center';
    g.fillText(place.name, x, z + 12);
    // icon placeholder: simple letters instead of images
    g.fillStyle = '#003f5c';
    g.font = 'bold 12px sans-serif';
    const ic = place.icon ? place.icon.split('_')[0][0].toUpperCase() : '?';
    g.fillText(ic, x, z + 4);
  }
}

import { BUILDINGS, DISTRICT_HALF, SAFEHOUSES, TOWN_HALF } from './plan.js';
import { BEACH, PIER, GOLF_COURSE, ZOO, CRAGS, FARMS, FARM_LANE, LAKE, OUTER_ROADS, PASS, PONDS, PRISON, YACHT, depth } from './valley.js';
import { RELATIONS } from './rules.js';

const TONES = { Home: '#8b7a5c', Mansion: '#8b7a5c', Apartment: '#8b7a5c', Motel: '#8b7a5c', Yacht: '#f3f0e4', Prison: '#85806f' }; // plain, so that only held ground has a color
let rocks = null;
/** Squares of mountain, darker the deeper in: worked out once. */
const rock = () => { if (rocks) return rocks; rocks = []; for (let z = -DISTRICT_HALF; z < DISTRICT_HALF; z += 4) for (let x = -DISTRICT_HALF; x < DISTRICT_HALF; x += 4) { const d = depth(x + 2, z + 2); if (d > .5) rocks.push([x, z, d < 5 ? '#a08f6c' : d < 12 ? '#8f7e5e' : d < 24 ? '#7e6e52' : '#6e5f47']); } return rocks; };
const BIG = ['Zoo', 'Aquarium', 'Hotel', 'Yacht', 'Prison', 'Hospital', 'Clinic', 'Mall', 'Arena', 'School', 'Factory', 'Gym'];
export function drawMap(canvas, { me, base, tracked, calls, held, siteStatus, whole = true, cars = [], packs = [], siege = false }) {
  // the whole valley, or 100 metres around you
  const size = canvas.width, g = canvas.getContext('2d'), half = whole ? DISTRICT_HALF : 100, limit = DISTRICT_HALF - half, k = size / (half * 2), ox = Math.max(-limit, Math.min(limit, me.x)), oz = Math.max(-limit, Math.min(limit, me.z)), atX = (v) => (v - ox + half) * k, atZ = (v) => (v - oz + half) * k;
  g.fillStyle = '#cbb98d'; g.fillRect(0, 0, size, size);
  g.strokeStyle = '#b5a176'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(size * i / 8, 0); g.lineTo(size * i / 8, size); g.moveTo(0, size * i / 8); g.lineTo(size, size * i / 8); g.stroke(); }
  // the land: lake, fields, streets, prison walls and rock
  const rect = (x0, z0, x1, z1) => g.fillRect(atX(x0), atZ(z0), (x1 - x0) * k, (z1 - z0) * k);
  g.fillStyle = '#d7bb81'; rect(BEACH.x0, BEACH.zSand, BEACH.x1, BEACH.zWater);
  g.fillStyle = '#67929a'; rect(-DISTRICT_HALF, BEACH.zWater, DISTRICT_HALF, DISTRICT_HALF);
  g.fillStyle = '#a1845b'; rect(PIER.x - PIER.w / 2, PIER.z0, PIER.x + PIER.w / 2, PIER.z1);
  g.fillStyle = '#9aa975'; rect(GOLF_COURSE.x0, GOLF_COURSE.z0, GOLF_COURSE.x1, GOLF_COURSE.z1);
  g.fillStyle = '#a7ac85'; rect(ZOO.x0, ZOO.z0, ZOO.x1, ZOO.z1);
  g.fillStyle = '#b89d6c'; g.strokeStyle = '#7d6844'; g.lineWidth = 2; g.setLineDash([7, 4]); g.beginPath(); g.ellipse(atX(LAKE.x), atZ(LAKE.z), LAKE.rx * k, LAKE.rz * k, 0, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
  for (const { field, crop } of FARMS) { g.fillStyle = { corn: '#a3a45c', wheat: '#d3ae54', pumpkin: '#c08a4c' }[crop]; rect(field.x - field.w / 2, field.z - field.d / 2, field.x + field.w / 2, field.z + field.d / 2); }
  g.fillStyle = '#a9a08a'; rect(PRISON.x0, PRISON.z0, PRISON.x1, PRISON.z1); g.strokeStyle = '#4a3c28'; g.lineWidth = 2.5; g.strokeRect(atX(PRISON.x0), atZ(PRISON.z0), (PRISON.x1 - PRISON.x0) * k, (PRISON.z1 - PRISON.z0) * k);
  g.fillStyle = '#e8dcb8'; for (const [c, wide] of [[39, 3], [-39, 3]]) rect(c - wide, -TOWN_HALF, c + wide, TOWN_HALF); for (const [c, wide] of [[38, 3], [-38, 3]]) rect(-TOWN_HALF, c - wide, TOWN_HALF, c + wide);
  rect(-5, -TOWN_HALF, 5, 114); rect(PRISON.x1, -5, 186, 5); rect(FARM_LANE.x - 2, FARM_LANE.z0, FARM_LANE.x + 2, FARM_LANE.z1);
  for (const [x, z, w, d] of OUTER_ROADS) rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  for (const { x, z, rx, rz } of PONDS) {
    g.fillStyle = '#789994'; g.beginPath(); g.ellipse(atX(x), atZ(z), rx * k, rz * k, 0, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = '#e8dcb8'; g.lineWidth = 6 * k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const [x, z] of PASS.points) g.lineTo(atX(x), atZ(z)); g.lineTo(atX(PASS.clearing.x), atZ(PASS.clearing.z)); g.stroke(); g.lineCap = 'butt';
  for (const [x, z, shade] of rock()) { g.fillStyle = shade; g.fillRect(atX(x), atZ(z), 4 * k + 1, 4 * k + 1); }
  g.fillStyle = '#f3f0e4'; g.beginPath(); g.moveTo(atX(YACHT.x + YACHT.w / 2), atZ(YACHT.z - YACHT.d / 2)); g.quadraticCurveTo(atX(YACHT.x + YACHT.w / 2 + 14), atZ(YACHT.z - 8), atX(YACHT.x + YACHT.w / 2 + YACHT.bow), atZ(YACHT.z)); g.quadraticCurveTo(atX(YACHT.x + YACHT.w / 2 + 14), atZ(YACHT.z + 8), atX(YACHT.x + YACHT.w / 2), atZ(YACHT.z + YACHT.d / 2)); g.fill();
  g.fillStyle = '#7d8f94'; g.beginPath(); g.arc(atX(0), atZ(0), 2.2 * k, 0, 7); g.fill();
  drawLandmarks(g, k, atX, atZ);

  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const place of [...BUILDINGS, ...SAFEHOUSES]) {
    const { cx, cz, w, d, type, name } = place, status = place.type ? siteStatus(place) : place === base ? 'Claimed' : '';
    g.fillStyle = status === 'Claimed' ? RELATIONS.Yours : TONES[type] ?? '#93866d'; g.fillRect(atX(cx - w / 2), atZ(cz - d / 2), w * k, d * k); g.strokeStyle = status === 'Infested' ? '#8f2f22' : '#4a3c28'; g.lineWidth = status === 'Infested' ? 2.5 : 1.2; g.strokeRect(atX(cx - w / 2), atZ(cz - d / 2), w * k, d * k);
  }
  // ground held by a faction, in the color of what they are to you
  for (const { relation, spot, reach } of held) { const c = RELATIONS[relation]; g.beginPath(); g.arc(atX(spot.x), atZ(spot.z), reach * k, 0, 7); g.fillStyle = c + '55'; g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.setLineDash(relation === 'Unidentified' ? [9, 8] : []); g.stroke(); g.setLineDash([]); }
  for (const { relation, post } of held) if (post) { g.fillStyle = RELATIONS[relation]; g.fillRect(atX(post.cx - post.w / 2), atZ(post.cz - post.d / 2), post.w * k, post.d * k); g.strokeStyle = '#2b2117'; g.lineWidth = 2; g.strokeRect(atX(post.cx - post.w / 2), atZ(post.cz - post.d / 2), post.w * k, post.d * k); }
  // names last, so that no building covers one; houses and flats go without
  g.font = `700 ${Math.round(size / 52)}px Arial`; g.lineWidth = 3; g.strokeStyle = '#e8dcb8cc'; g.fillStyle = '#2b2117';
  for (const { name, x, z } of PONDS) { g.strokeText(name, atX(x), atZ(z)); g.fillText(name, atX(x), atZ(z)); }
  for (const { id, cx, cz, w, d, type, name } of [...BUILDINGS, ...SAFEHOUSES]) { if (whole && held.some(({ post }) => post?.id === id)) continue; if (['Home', 'Apartment', 'Barn'].includes(type) || whole && type && !BIG.includes(type)) continue; const wide = Math.max(w + 3, whole ? 32 : 19) * k, y = w > 24 ? atZ(cz) : atZ(cz + d / 2) + size / 70; g.strokeText(name, atX(cx), y, wide); g.fillText(name, atX(cx), y, wide); }
  for (const [name, x, z] of [...FARMS.map(({ name, field }) => [name, field.x, field.z]), ['Hope City Beach', -14, 322], ['Iron Pines Golf Course', -310, 92], ['Gorilla Enclosure', ZOO.gorilla.x, ZOO.gorilla.z], ['Dry Lake', -52, 146], ['Ironback Mountains', -70, -150], ['Ironback Mountains', 120, -160], ['Ironback Lodge', 48, -160], ...CRAGS.map(([x, z]) => ['Blackridge', x, z])]) { g.strokeText(name, atX(x), atZ(z)); g.fillText(name, atX(x), atZ(z)); }
  for (const { x, z, name } of calls) { g.strokeStyle = '#b3261a'; g.lineWidth = 3; g.beginPath(); g.arc(atX(x), atZ(z), size / 42, 0, 7); g.stroke(); g.beginPath(); g.arc(atX(x), atZ(z), size / 160, 0, 7); g.fillStyle = '#b3261a'; g.fill(); g.font = `800 ${Math.round(size / 58)}px Arial`; g.lineWidth = 4; g.strokeStyle = '#f2e6c4'; g.strokeText(name, atX(x), atZ(z) - size / 28); g.fillText(name, atX(x), atZ(z) - size / 28); }
  for (const { relation, name, spot, reach } of held) { // who it is, on a plate above the ground they hold
    if ([atX(spot.x), atZ(spot.z)].some((v) => v < -reach * k || v > size + reach * k)) continue;
    const x = atX(spot.x), y = Math.max(size / 20, atZ(spot.z) - reach * k - size / 34), big = Math.round(size / 48), lines = relation === 'Unidentified' ? ['?  Unidentified'] : [name, relation]; g.font = `800 ${big}px Arial`;
    const wide = Math.max(...lines.map((line) => g.measureText(line).width)) + big, high = lines.length * big * 1.15 + big * .5, cx = Math.max(wide / 2 + 6, Math.min(size - wide / 2 - 6, x));
    g.fillStyle = '#1b1512e8'; g.fillRect(cx - wide / 2, y - high / 2, wide, high); g.fillStyle = RELATIONS[relation]; g.fillRect(cx - wide / 2, y + high / 2 - 5, wide, 5);
    lines.forEach((line, i) => { g.fillStyle = i ? { Allied: '#8fdba6', Neutral: '#f2c46b', Enemies: '#ff9484' }[relation] : '#fff6e4'; g.fillText(line, cx, y + (i - (lines.length - 1) / 2) * big * 1.15 - 2); });
  }
  for (const { x, z, kind } of packs) { g.fillStyle = '#8f1d12'; for (let i = 0; i < (kind === 'horde' ? 16 : 7); i++) { g.beginPath(); g.arc(atX(x) + Math.cos(i * 2.4) * Math.sqrt(i) * size / 150, atZ(z) + Math.sin(i * 2.4) * Math.sqrt(i) * size / 150, size / 240, 0, 7); g.fill(); } g.font = `800 ${Math.round(size / 60)}px Arial`; g.lineWidth = 4; g.strokeStyle = '#f2e6c4'; g.strokeText(kind === 'horde' ? 'Horde' : 'Swarm', atX(x), atZ(z) - size / 28); g.fillText(kind === 'horde' ? 'Horde' : 'Swarm', atX(x), atZ(z) - size / 28); }
  if (siege && base) { g.strokeStyle = '#c23b2a'; g.lineWidth = 5; g.beginPath(); g.arc(atX(base.cx), atZ(base.cz), size / 26, 0, 7); g.stroke(); }
  for (const { x, z, kind } of packs) { g.fillStyle = '#8f1d12'; for (let i = 0; i < (kind === 'horde' ? 16 : 7); i++) { g.beginPath(); g.arc(atX(x) + Math.cos(i * 2.4) * Math.sqrt(i) * size / 150, atZ(z) + Math.sin(i * 2.4) * Math.sqrt(i) * size / 150, size / 240, 0, 7); g.fill(); } g.font = `800 ${Math.round(size / 60)}px Arial`; g.lineWidth = 4; g.strokeStyle = '#f2e6c4'; g.strokeText(kind === 'horde' ? 'Horde' : 'Swarm', atX(x), atZ(z) - size / 28); g.fillText(kind === 'horde' ? 'Horde' : 'Swarm', atX(x), atZ(z) - size / 28); }
  if (siege && base) { g.strokeStyle = '#c23b2a'; g.lineWidth = 5; g.beginPath(); g.arc(atX(base.cx), atZ(base.cz), size / 26, 0, 7); g.stroke(); }
  for (const { x, z, yaw } of cars) { g.save(); g.translate(atX(x), atZ(z)); g.rotate(-yaw); g.fillStyle = '#2f6fa3'; g.strokeStyle = '#fff6dc'; g.lineWidth = 2; g.beginPath(); g.roundRect(-size / 190, -size / 95, size / 95, size / 48, 4); g.fill(); g.stroke(); g.restore(); }
  if (tracked) { g.strokeStyle = '#2f5d8a'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(atX(me.x), atZ(me.z)); g.lineTo(atX(tracked.x), atZ(tracked.z)); g.stroke(); g.setLineDash([]); }
  g.save(); g.translate(atX(me.x), atZ(me.z)); g.rotate(-me.yaw); g.fillStyle = '#d2601f'; g.strokeStyle = '#fff6dc'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -size / 52); g.lineTo(size / 80, size / 80); g.lineTo(0, size / 160); g.lineTo(-size / 80, size / 80); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#4a3c28'; g.font = `900 ${Math.round(size / 34)}px Georgia`; g.fillText('N', size - size / 26, size / 26); g.fillRect(size - size / 26 - 1, size / 17, 2, size / 26);
}
