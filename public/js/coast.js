import * as T from '../vendor/three.module.js';
import { Kit, canvasTex } from './kit.js';
import { AQUARIUM_TANK, BEACH, GOLF_COURSE, PIER, VALLEY_HALF, ZOO } from './valley.js';

const PI = Math.PI;
const paint = new T.MeshLambertMaterial({ vertexColors: true });
const glowing = new T.MeshBasicMaterial({ vertexColors: true });
const hash = (n) => { const v = Math.sin(n * 79.231) * 49381.72; return v - Math.floor(v); };

function model(kit, group, material = paint) {
  const mesh = new T.Mesh(kit.geometry(), material);
  group.add(mesh);
  return mesh;
}

function sign(group, title, detail, x, y, z, rotation = 0, width = 7) {
  const map = canvasTex(768, 192, (g) => {
    g.fillStyle = '#183a3c'; g.fillRect(0, 0, 768, 192);
    g.strokeStyle = '#ceb989'; g.lineWidth = 6; g.strokeRect(10, 10, 748, 172);
    g.fillStyle = '#f4e4bd'; g.textAlign = 'center';
    g.font = 'bold 58px Georgia'; g.fillText(title, 384, 82, 694);
    g.fillStyle = '#b2c8b5'; g.font = 'bold 28px Arial'; g.fillText(detail, 384, 136, 680);
  });
  const board = new T.Mesh(new T.PlaneGeometry(width, width / 4), new T.MeshBasicMaterial({ map, side: T.DoubleSide }));
  board.position.set(x, y, z);
  board.rotation.y = rotation;
  group.add(board);
}

function shore(group) {
  const kit = new Kit(), water = new Kit(), breakers = new Kit();
  const oceanDepth = VALLEY_HALF - BEACH.zWater;
  kit.box('#b1a079', BEACH.x1 - BEACH.x0, .017, BEACH.zWater - BEACH.zSand,
    0, -.008, (BEACH.zWater + BEACH.zSand) / 2, { pat: 5 });
  kit.box('#897f62', BEACH.x1 - BEACH.x0, .013, 4, 0, -.003, BEACH.zWater - 1.9, { pat: 5 });
  water.box('#3d6973', VALLEY_HALF * 2, .018, oceanDepth, 0, -.29, BEACH.zWater + oceanDepth / 2);
  for (let i = 0; i < 182; i++) {
    const x = (hash(i + 50) - .5) * (BEACH.x1 - BEACH.x0), z = BEACH.zWater + hash(i + 444) * oceanDepth;
    breakers.box(i % 4 ? '#63868a' : '#b1bcb0', 1 + hash(i + 120) * 7, .008, .10 + .19 * hash(i + 180), x, -.275, z);
  }
  kit.box('#8d7458', PIER.w, .045, PIER.z1 - PIER.z0, PIER.x, -.011, (PIER.z0 + PIER.z1) / 2, { pat: 1 });
  for (let z = PIER.z0 + .5; z < PIER.z1; z += .48) kit.box('#675943', PIER.w, .005, .031, PIER.x, .012, z);
  for (const side of [-1, 1]) {
    const x = PIER.x + side * (PIER.w / 2 + .2), mid = (PIER.z0 + PIER.z1) / 2;
    for (const y of [.42, 1.03]) kit.box('#a39d86', .1, .09, PIER.z1 - PIER.z0, x, y, mid);
    for (let z = PIER.z0 + 1; z <= PIER.z1; z += 2.6) kit.box('#7b6b50', .19, 1.2, .19, x, .6, z);
    for (let z = BEACH.zWater + 2; z < PIER.z1; z += 5) kit.rod('#554838', .17, .19, .72, x - side * .3, -.35, z, 8);
  }
  kit.box('#a39d86', PIER.w, .10, .11, PIER.x, 1.03, PIER.z1);
  for (const x of [-188, -60, 91, 220]) {
    for (let i = 0; i < 3; i++) {
      const shade = x + i * 6.5, z = 325 - (i % 2) * 2.8;
      kit.rod('#847756', .034, .041, 2.2, shade, 1.1, z, 8);
      kit.rod(i % 2 ? '#b47d62' : '#638984', .04, 1.14, .41, shade, 2.18, z, 9);
      kit.box('#bc9e72', .65, .019, 1.8, shade + 1.1, .015, z + .34, { ry: .25 });
    }
  }
  model(kit, group); model(water, group);
  const swell = model(breakers, group);
  sign(group, 'HARBOR PIER', 'Hope City Beach', PIER.x, 2.5, PIER.z0 + .3, 0, 7);
  return (t) => { swell.position.z = Math.sin(t * .52) * .48; };
}

function golf(group) {
  const kit = new Kit();
  const oval = (color, { x, z, rx, rz }, y) =>
    kit.add(color, new T.CircleGeometry(1, 36).rotateX(-PI / 2), x, y, z, { s: [rx, 1, rz] });
  for (const area of GOLF_COURSE.fairways) oval('#607949', area, .001);
  for (const area of GOLF_COURSE.greens) oval('#879659', area, .004);
  for (const area of GOLF_COURSE.bunkers) oval('#b5a478', area, .005);
  for (const [i, [x, z]] of GOLF_COURSE.flags.entries()) {
    oval('#383f30', { x, z, rx: .14, rz: .14 }, .008);
    kit.rod('#c8c2ae', .027, .027, 1.8, x, .9, z, 8);
    kit.box(i % 2 ? '#c49a56' : '#9c5450', .54, .24, .025, x + .22, 1.66, z);
  }
  kit.box('#8b846a', 3.2, .014, 195, -289, -.009, 103, { pat: 5 });
  model(kit, group);
  sign(group, 'IRON PINES', 'Golf Course and Clubhouse', -286, 2, 11, PI / 2, 6.6);
}

function gorilla(group) {
  const root = new T.Group(), arms = [];
  group.add(root);
  const fur = '#3d4240', back = '#666967', face = '#68645b', sick = '#77907b';
  const core = new Kit().ball(back, 1, 0, 1.43, -.05, [.76, .68, .56], 15)
    .ball(fur, 1, 0, 1.72, .27, [.88, .61, .61], 15)
    .ball('#56615a', 1, 0, 1.63, .68, [.57, .46, .21], 14)
    .ball(fur, 1, 0, 1.94, .84, [.46, .42, .45], 15)
    .ball(face, 1, 0, 1.82, 1.15, [.32, .25, .30], 14)
    .ball('#302d2a', 1, 0, 1.79, 1.41, [.22, .09, .048], 12)
    .ball(sick, 1, -.38, 1.72, .67, [.15, .19, .11], 12)
    .ball('#7b6564', 1, -.34, 1.98, 1.10, [.11,.14,.11], 10)
    .ball('#8a8270', 1, .47, 1.60, .67, [.19,.10,.062], 10);
  const eyes = new Kit();
  for (const side of [-1, 1]) {
    core.ball(fur, 1, side * .45, 1.92, .75, [.13, .18, .13], 10)
      .ball('#4e5049', 1, side * .17, 1.99, 1.19, [.15, .07, .12], 12)
      .ball(fur, 1, side * .39, .82, -.24, [.31, .45, .31], 12)
      .ball(face, 1, side * .44, .25, -.36, [.26, .17, .35], 12);
    eyes.ball('#c8d3ad', .047, side * .15, 1.957, 1.28, [1, .63, .53], 12);
    const arm = model(new Kit().ball(fur, 1, side * .15, -.2, .03, [.29, .54, .33], 13)
      .ball(side < 0 ? sick : fur, 1, side * .27, -.72, .21, [.24, .46, .25], 13)
      .ball(face, 1, side * .28, -1.08, .31, [.23, .18, .27], 12), root);
    arm.position.set(side * .69, 1.37, .36);
    arms.push(arm);
  }
  model(core, root); model(eyes, root, glowing);
  return (me, t) => {
    const a = t * .24, p = ZOO.gorilla;
    root.position.set(p.x + Math.cos(a) * 6.7, Math.sin(t * 5.2) * .035, p.z + Math.sin(a) * 5.5);
    const visitor = Math.hypot(me.x - root.position.x, me.z - root.position.z) < 29;
    const yaw = visitor ? Math.atan2(me.x - root.position.x, me.z - root.position.z) : Math.atan2(-Math.sin(a) * 6.7, Math.cos(a) * 5.5);
    root.rotation.set(.065, yaw, Math.sin(t * 2.6) * .06);
    arms.forEach((arm, i) => { arm.rotation.x = Math.sin(t * 4.4 + i * PI) * .33; });
  };
}

function zoo(group) {
  const kit = new Kit();
  function fence(x, z, length, alongX, height = 2.4) {
    for (const y of [.26, height - .14]) kit.box('#59605b', alongX ? length : .07, .08, alongX ? .07 : length, x, y, z);
    const count = Math.ceil(length / .70);
    for (let i = 0; i <= count; i++) {
      const offset = length * (i / count - .5), heavy = i % 4 === 0;
      kit.box(heavy ? '#4d5754' : '#70796f', heavy ? .13 : .032, height, heavy ? .13 : .032, alongX ? x + offset : x, height / 2, alongX ? z : z + offset);
    }
  }
  const { x0, x1, z0, z1, gate, gorilla: pen } = ZOO;
  for (const z of [z0,z1]) fence((x0+x1)/2, z, x1-x0, true, 2.6);
  fence(x1, (z0+z1)/2, z1-z0, false, 2.6);
  const start = gate.z - gate.w / 2, end = gate.z + gate.w / 2;
  fence(x0, (start+z0)/2, start-z0, false, 2.6);
  fence(x0, (end+z1)/2, z1-end, false, 2.6);
  kit.box('#8c8a6d', gate.w, .016, 7, x0 + 3.5, -.007, gate.z);
  kit.box('#a59b82', 7, .017, z1-z0-7, x0 + 5, -.006, (z0+z1)/2, { pat: 5 });
  for (const { x, z, w, d } of ZOO.pens) {
    for (const s of [-1,1]) { fence(x, z + s*d/2, w, true); fence(x+s*w/2,z,d,false); }
    kit.box('#867659', w-.7, .018, d-.7, x, -.007, z, { pat: 5 });
    for (let i = 0; i < 9; i++) kit.ball('#6d6855', 1.06, x-8+hash(i+80)*16, .45, z-6+hash(i+16)*12, [1.35,.67,.87], 8);
  }
  kit.box('#5b6744', pen.w - .5, .018, pen.d - .5, pen.x, -.006, pen.z, { pat: 5 });
  for (const s of [-1, 1]) {
    kit.box('#6c7064', pen.w, .56, .59, pen.x, .28, pen.z + s * pen.d / 2);
    kit.box('#6c7064', .59, .56, pen.d, pen.x + s * pen.w / 2, .28, pen.z);
    fence(pen.x, pen.z+s*pen.d/2, pen.w, true);
    fence(pen.x+s*pen.w/2, pen.z, pen.d, false);
  }
  for (let i = 0; i < 20; i++) {
    const x = pen.x + (hash(i + 58) - .5) * 26, z = pen.z + (hash(i + 74) - .5) * 22;
    if (Math.hypot(x - pen.x, z - pen.z) < 9) continue;
    kit.ball(i % 2 ? '#67675b' : '#848171', .85 + hash(i + 381), x, .28, z, [1.5,.68,.92], 9);
  }
  kit.box('#645337', 5.2, .33, .42, pen.x + 2, .68, pen.z - 5, { pat: 1, ry: .26 });
  kit.box('#658072', 3, .026, 2.6, pen.x + 9, .017, pen.z + 8);
  model(kit, group);
  sign(group, 'HOPE CITY ZOO', 'Eastside wildlife park', gate.x - .1, 3.15, gate.z, -PI / 2, 8);
  sign(group, 'GORILLA ENCLOSURE', 'Primate habitat', pen.x - pen.w / 2 - .1, 2.98, pen.z - 6, -PI / 2, 6.4);
  for (const exhibit of ZOO.pens) sign(group, exhibit.name.toUpperCase(), 'Wildlife trail', exhibit.x-exhibit.w/2-.1, 2.9, exhibit.z, -PI/2, 5);
  return gorilla(group);
}

function whale(group) {
  const root = new T.Group(); group.add(root);
  const color = '#647c78', pale = '#8caa95', dark = '#263f40';
  const shell = new Kit().ball(color, 1, .4, 0, 0, [2.18,.8,.72], 20)
    .ball(pale, 1, .78, -.25, 0, [1.92,.56,.63], 18)
    .ball(color, 1, 1.91, .03, 0, [.85,.72,.69], 18)
    .ball(dark, 1, 2.21, -.23, 0, [.69,.1,.59], 16)
    .ball(color, 1, -1.45, 0, 0, [1.18,.39,.35], 14)
    .ball('#6f8c70', 1, .35, .14, -.66, [.52,.24,.08], 12)
    .ball('#385453', 1, -.65, .69, 0, [.49,.55,.10], 12, { rz: -.36 });
  const eyes = new Kit();
  for (const side of [-1,1]) {
    shell.ball(color, 1, .4, -.34, side * .85, [.78,.09,.29], 14, { ry: side*.61, rx: side*.20 });
    shell.ball('#4d655e', 1, 1.6, .06, side * .62, [.12,.10,.10], 12);
    for (let i = 0; i < 4; i++) shell.ball('#8d9e82', 1, -.42 + i * .19, -.11 + i * .06, side * (.64 + i * .015), [.046,.22,.052], 9, { rz: -.35 });
    eyes.ball('#bbc7a1', .065, 1.65, .075, side*.704, [1,.73,.59], 12);
  }
  model(shell, root); model(eyes, root, glowing);
  const tail = model(new Kit().ball(color, 1, -.26, 0, -.44, [.49,.09,.65], 12, { ry: .29 })
    .ball(color, 1, -.26, 0, .44, [.49,.09,.65], 12, { ry: -.29 }), root);
  tail.position.x = -2.55;
  return (t) => {
    const a = t * .39, tank = AQUARIUM_TANK.whale;
    root.position.set(tank.x + Math.cos(a)*3.1, 1.9 + Math.sin(t*.9)*.28, tank.z + Math.sin(a)*2.3);
    root.rotation.set(Math.sin(a)*.13, Math.atan2(-Math.cos(a)*2.3, -Math.sin(a)*3.1), Math.cos(t*1.6)*.07);
    tail.rotation.z = Math.sin(t*2.6)*.32;
  };
}

function aquarium(group) {
  const root = new T.Group(), kit = new Kit();
  group.add(root);
  const murk = new T.MeshBasicMaterial({ color:'#35746e', transparent:true, opacity:.29, depthWrite:false, side:T.DoubleSide });
  for (const { x,z,w,d,h } of Object.values(AQUARIUM_TANK)) {
    kit.box('#213535', w,.39,d,x,.195,z);
    kit.box('#283b3d', w,.30,d,x,h-.16,z);
    kit.box('#192b2d', w,h-.55,.17,x,h/2,z-d/2);
    for (const side of [-1,1]) for (const edge of [-1,1]) kit.box('#3d534f', .22,h,.22,x+side*w/2,h/2,z+edge*d/2);
    const front = new T.Mesh(new T.PlaneGeometry(w,h-.56),murk);
    front.position.set(x,h/2,z+d/2); root.add(front);
    for (const side of [-1,1]) {
      const glass = new T.Mesh(new T.PlaneGeometry(d,h-.56),murk);
      glass.rotation.y=PI/2; glass.position.set(x+side*w/2,h/2,z); root.add(glass);
    }
    for (let i=0;i<24;i++) {
      const a=x+(hash(i+44)-.5)*(w-1), b=z+(hash(i+79)-.5)*(d-1);
      kit.ball(i%2?'#244844':'#4b6454', .15+hash(i+33)*.26,a,.41,b,[1.2,1,.66],7);
      if(i%3===0) kit.rod('#365d54', .016,.065,.55+hash(i+51)*.62,a,.69,b,5,{rz:hash(i+91)*.42-.21});
    }
  }
  model(kit, root);
  sign(root,'WHALE BASIN','Deep water viewing gallery',62,4.49,278.05,0,7.3);
  sign(root,'REEF TANK','Fish and rays',38,3.52,278.05,0,4.1);
  sign(group,'HOPE CITY AQUARIUM','Whale basin and reef gallery',52,5.1,286.2,0,10);
  const moveWhale = whale(root), tailShape = new T.ConeGeometry(.19,.34,3);
  const fish = Array.from({length:12}, (_, i)=>{
    const color = i%3 ? '#749282' : '#92a385';
    const kit = new Kit().ball(color,1,0,0,0,[.40,.17,.13],10)
      .add('#465f59',tailShape,-.42,0,0,{rz:PI/2})
      .ball('#c1cfad',.037,.27,.04,.116,1,8)
      .ball('#3b6155',.084,-.06,0,.113,1,8);
    if(i%4===0) kit.ball(color,1,0,-.02,0,[.26,.05,.47],10);
    return model(kit,root);
  });
  tailShape.dispose();
  return (me,t) => {
    root.visible=Math.hypot(me.x-52,me.z-270)<42;
    if (!root.visible) return;
    moveWhale(t);
    const tank=AQUARIUM_TANK.side;
    fish.forEach((one,i)=>{
      const a=t*(.51+i%3*.06)+i*1.37, r=.72+i%4*.22;
      one.position.set(tank.x+Math.cos(a)*r, .83+i%5*.35+Math.sin(a*2)*.12,tank.z+Math.sin(a)*r*2);
      one.rotation.y=Math.atan2(-Math.cos(a)*2,-Math.sin(a));
    });
  };
}

export function coastalLand(group) {
  const moveShore = shore(group), moveGorilla = zoo(group), moveAquarium = aquarium(group);
  golf(group);
  return (me,t) => {
    if (me.z > 270) moveShore(t);
    if (Math.hypot(me.x - ZOO.gorilla.x, me.z - ZOO.gorilla.z) < 75) moveGorilla(me,t);
    moveAquarium(me,t);
  };
}
