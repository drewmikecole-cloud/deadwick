import * as T from '../vendor/three.module.js';
import { character } from './characters.js';
import { play } from './sound.js';

const LIGHTS_OUT = 3.6, IMPACTS = [4.65, 5.42, 6.18], BREACH = 6.9, RUN = 9, OUTSIDE = 12, WOODS = 15.1;
const ground = -.84;
export const TRAIN_END = 19;
const unit = (n) => Math.max(0, Math.min(1, n));
const mix = T.MathUtils.lerp;

export function trainIntro(crew) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(57, 1, .04, 85);
  scene.background = new T.Color('#111e24');
  scene.fog = new T.FogExp2('#111e24', .05);
  const box = new T.BoxGeometry(), bark = new T.CylinderGeometry(.71, 1, 1, 7);
  const needles = new T.ConeGeometry(1, 1, 7);
  const materials = new Map();
  const cabinParts = new T.Group(), exterior = new T.Group();
  scene.add(cabinParts, exterior);
  function prop(color, size, position, { glowing = false, shape = box, parent = cabinParts } = {}) {
    if (!materials.has(color)) {
      const Material = glowing ? T.MeshBasicMaterial : T.MeshStandardMaterial;
      materials.set(color, new Material({ color, roughness: .84 }));
    }
    const mesh = new T.Mesh(shape, materials.get(color));
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  prop('#383a39', [3.1, .16, 16], [0, -.08, -1]);
  prop('#4c5957', [3.15, .16, 19.4], [0, 2.65, .45]);
  prop('#405052', [2.12, .12, 19.36], [0, 2.79, .45]);
  prop('#2a3234', [.84, .013, 15.8], [0, .002, -1]);
  for (const side of [-1, 1]) {
    const x = side * 1.54;
    prop('#435457', [.62, .11, 19.37], [side * 1.29, 2.744, .45]).rotation.z = -side * .19;
    prop('#5d7273', [.13, 1.09, 16], [x, .54, -1]);
    prop('#8b9890', [.13, .48, 16], [x, 2.37, -1]);
    prop('#263f47', [.10, .20, 16], [side * 1.62, .86, -1]);
    prop('#4b5650', [.58, .08, 14.8], [side * 1.18, 2.08, -1]);
    prop('#9b9482', [.044, .049, 14.8], [side * .89, 2.06, -1]);
    prop('#344747', [.88, 2.59, .14], [side * 1.17, 1.30, 6.95]);
    prop('#344747', [.81, 2.59, .16], [side * 1.15, 1.30, -8.95]);
    prop('#465a5c', [.1, 2.54, 2.9], [x, 1.28, side < 0 ? 8.4 : -10.5]);
  }
  prop('#4b6060', [1.52, .29, .19], [0, 2.45, -8.95]);

  const breachDoor = new T.Group();
  breachDoor.position.set(-.75, 0, -8.92);
  cabinParts.add(breachDoor);
  const hinged = { parent: breachDoor };
  prop('#435454', [1.47, 2.23, .11], [.735, 1.115, 0], hinged);
  prop('#293634', [1.2, .79, .045], [.735, .56, .071], hinged);
  prop('#18282d', [1.15, .46, .048], [.735, 1.79, .071], hinged);
  prop('#546e6b', [1.19, .064, .056], [.735, 2.025, .082], hinged);
  prop('#86968a', [.11, .32, .089], [1.27, 1.11, .087], hinged);
  prop('#c2aa76', [.30, .065, .068], [1.24, 1.12, .151], hinged);
  const exitDoor = prop('#667674', [.115, 2.4, 1.55], [1.55, 1.20, 8.12]);
  prop('#abb4a5', [.12, .20, 2.95], [1.57, 2.48, 8.44]);
  prop('#344747', [3.18, 2.59, .16], [0, 1.29, 9.85]);
  prop('#405451', [3.05, .20, 2.95], [0, -.099, 8.43]);
  prop('#3b4848', [.13, 2.54, .84], [1.55, 1.27, 9.45]);
  prop('#667370', [3.1, .18, 4.8], [0, -.099, -11.4]);
  prop('#2a3b3c', [3.1, 2.6, .14], [0, 1.3, -15.1]);
  prop('#354749', [3.1, .18, 1.4], [0, -.1, -14.45]);
  prop('#344747', [.12, 2.58, 4.8], [-1.55, 1.29, -11.35]);
  prop('#344747', [.12, 2.58, 1.9], [1.55, 1.29, -12.8]);

  const windows = [], lamps = [];
  for (const side of [-1, 1]) for (let z = -7; z <= 5; z += 2) {
    const x = side * 1.54;
    prop('#516566', [.13, 1.11, .27], [x, 1.62, z + .91]);
    prop('#243b46', [.041, 1.02, 1.62], [side * 1.56, 1.59, z], { glowing: true });
    const streak = prop('#587580', [.036, .09, .7], [side * 1.53, 1.48, z], { glowing: true });
    windows.push({ streak, z });
    prop('#3f4b47', [.68, .29, .79], [side * 1.02, .145, z]);
    prop('#775348', [.79, .17, .96], [side * 1.02, .321, z]);
    prop('#79584d', [.81, .75, .16], [side * 1.02, .76, z - .44]);
    prop('#a78c74', [.62, .21, .047], [side * 1.02, 1.014, z - .35]);
    prop('#4e5955', [.093, .066, .56], [side * .58, .53, z - .12]);
  }
  for (let z = -6; z < 7; z += 4) {
    prop('#394648', [.43, .085, 1.38], [0, 2.56, z]);
    lamps.push(prop('#ffe1b0', [.31, .025, 1.22], [0, 2.51, z], { glowing: true }));
  }
  prop('#bd3d31', [.32, .10, .055], [0, 2.36, -8.81], { glowing: true });
  prop('#5f9a7e', [.35, .12, .035], [.99, 2.29, 7.03], { glowing: true });

  const outside = { parent: exterior };
  prop('#303d36', [95, .5, 95], [14, ground - .25, 7], outside);
  prop('#51534a', [4, .075, 38], [0, ground + .04, 0], outside);
  for (const side of [-1, 1]) prop('#7e7770', [.085, .12, 38], [side * .66, ground + .16, 0], outside);
  for (let z = -18; z <= 18; z += .78) prop('#41392f', [2.46, .085, .19], [0, ground + .10, z], outside);
  for (const z of [-6.5, 5.7]) {
    prop('#303234', [2.2, .49, 1.65], [0, -.34, z], outside);
    for (const x of [-.86, .86]) for (const axle of [-.56, .56]) {
      const wheel = prop('#292c2f', [.34, .22, .34], [x, -.43, z + axle], { ...outside, shape: bark });
      wheel.rotation.z = Math.PI / 2;
    }
  }
  for (let i = 0; i < 3; i++) {
    const top = -.21 * (i + 1);
    prop('#555b54', [.42, .10, 1.47], [1.74 + .36 * i, top - .05, 8.12], outside);
    prop('#96988a', [.046, .029, 1.46], [1.94 + .36 * i, top, 8.12], outside);
  }
  prop('#514a3d', [20.7, .014, 1.45], [12.7, ground + .009, 12.02], outside).rotation.y = -.38;
  for (let i = 0; i < 29; i++) {
    const x = 3.1 + i * .65, z = 8.18 + i * .26 + (i % 3 - 1) * .33;
    const stone = prop(i % 3 ? '#565146' : '#676157', [.10 + i % 4 * .025, .025, .08], [x, ground + .024, z], outside);
    stone.rotation.y = i * 1.9;
  }
  for (let i = 0; i < 82; i++) {
    const x = 5 + (i * 53 % 101) * .35, z = -13 + (i * 29 % 121) * .37;
    if (Math.abs(z - (8.18 + (x - 3.1) * .4)) < 2.05 || x < 8 && z > 6 && z < 12) continue;
    const h = 3 + (i * 13 % 21) * .24, width = 1.04 + i % 5 * .16;
    prop('#454139', [.15, h, .15], [x, ground + h / 2, z], { ...outside, shape: bark });
    for (let layer = 0; layer < 3; layer++) {
      const r = width * (1 - layer * .21);
      prop(['#273c36', '#314942', '#3b4e43'][(layer + i) % 3], [r, h * .46, r], [x, ground + h * (.54 + layer * .155), z],
        { ...outside, shape: needles }).rotation.y = i * 1.8;
    }
  }
  for (let i = 0; i < 35; i++) {
    const x = 4 + i * 11 % 50 * .43, side = i % 2 ? -1 : 1, z = 8.18 + (x - 3.1) * .4 + side * (1.3 + i % 5 * .25);
    prop(i % 3 ? '#425544' : '#5d5f46', [.25 + i % 3 * .11, .35 + i % 4 * .14, .32],
      [x, ground + .18, z], { ...outside, shape: needles });
  }

  const ambient = new T.HemisphereLight('#c8e1e6', '#66544c', 1.05);
  const cabin = new T.PointLight('#ffd1a0', 20, 18, 1.28);
  const emergency = new T.PointLight('#f55942', 0, 12, 1.25);
  const rim = new T.PointLight('#a8cbdf', 0, 11, 1.35);
  const moon = new T.DirectionalLight('#a0c9e1', 1.4);
  cabin.position.set(0, 2.34, .2);
  emergency.position.set(.4, 2.22, -7.85);
  rim.position.set(0, 1.95, 5.6);
  moon.position.set(4, 9, 7);
  scene.add(ambient, cabin, emergency, rim, moon);

  const people = crew.map(({ look }, i) => ({ actor: character(look), seatX: i === 1 ? 1 : -1, seatZ: i === 2 ? -1.04 : .96, delay: i * .25 }));
  const infected = Array.from({ length: 12 }, (_, i) => {
    const actor = character({ sex: i % 2, unique: 109 + i * 37, hairStyle: i % 8, skin: i % 4,
      hair: i % 5, outfit: (i * 3) % 5, body: i % 3, garment: i % 3, gear: (i + 1) % 3 });
    actor.infect(true);
    return actor;
  });
  for (const actor of [...people.map(({ actor }) => actor), ...infected]) scene.add(actor.root);

  function escapePoint(t) {
    if (t < 12.05) return { x: 0, y: 0, z: 1.9 + (t - RUN) * 2.05, yaw: 0 };
    if (t < 13.05) {
      const u = unit(t - 12.05);
      return { x: u * 2.85, y: ground * unit((u - .53) * 2.13), z: 8.15, yaw: Math.PI / 2 };
    }
    const x = 2.85 + (t - 13.05) * 3.0;
    return { x, y: ground, z: 8.15 + Math.max(0, x - 3.1) * .40, yaw: Math.atan2(1, .4) };
  }

  let previous = -1, caption = '';
  function frame(renderer, t, aspect) {
    const power = t < LIGHTS_OUT, open = t >= BREACH, outsideShot = t >= OUTSIDE;
    const bang = IMPACTS.reduce((shake, beat) => {
      const since = t - beat;
      return shake + (since >= 0 && since < .33 ? Math.sin(since * 59) * Math.exp(-since * 11) : 0);
    }, 0);
    const line = power ? 'Night train · Outskirts' : t < IMPACTS[0] ? 'The lights go out.' :
      !open ? 'Something is pounding on the door.' : t < RUN ? 'The dead spill into the carriage.' :
      !outsideShot ? 'Run. Stay together.' : t < WOODS ? 'Off the train!' : 'Into the woods.';
    if (line !== caption) { caption = line; document.getElementById('intro-caption').textContent = line; }
    if (previous < 0) play('train');
    if (previous < LIGHTS_OUT && !power) play('brake');
    for (const beat of IMPACTS) if (previous < beat && t >= beat) play('thud');
    if (previous < BREACH && open) { play('break'); play('herd', 0); }
    if (previous < OUTSIDE && outsideShot) play('step');
    previous = t;

    ambient.intensity = power ? .91 : outsideShot ? 1.24 : open ? .82 : .28;
    cabin.intensity = power ? 21 : 0;
    emergency.intensity = power ? 0 : open ? 20 : 15 + bang * 5;
    rim.intensity = power ? 7 : outsideShot ? 7 : open ? 13 : 3.5;
    moon.intensity = outsideShot ? 2.1 : .27;
    lamps.forEach((lamp) => { lamp.visible = power; });
    windows.forEach(({ streak, z }) => { streak.position.z = power ? z + ((t * 7) % 1) - .5 : z; });
    breachDoor.rotation.y = open ? -1.70 * Math.sin(unit((t - BREACH) / .46) * Math.PI / 2) : -.085 * bang;
    exitDoor.position.z = 8.12 + 1.44 * unit((t - 11.45) / .62);

    people.forEach(({ actor, seatX, seatZ, delay }, i) => {
      const at = t - delay;
      if (at < 7.9) {
        actor.root.position.set(seatX, 0, seatZ);
        actor.root.rotation.y = -seatX * .19;
        actor.pose(t + i * .68, 'sit');
      } else if (at < RUN) {
        const u = unit((at - 7.9) / (RUN - 7.9));
        actor.root.position.set(mix(seatX, 0, u), 0, mix(seatZ, 1.9, u));
        actor.root.rotation.y = -seatX * Math.sin(u * Math.PI) * .56;
        actor.pose(t + i * .25, 'walk');
      } else {
        const p = escapePoint(at);
        actor.root.position.set(p.x, p.y, p.z + (at > 13.05 ? (i - 1) * .27 : 0));
        actor.root.rotation.y = p.yaw;
        actor.pose(t + i * .22, 'run');
      }
    });
    infected.forEach((actor, i) => {
      const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
      const at = t - BREACH - row * .11;
      actor.root.visible = at >= 0;
      actor.root.position.set(side * (.35 + Math.sin(t * 2 + i) * .04), 0,
        Math.min(8.15, -9.90 - row * .84 - (i % 2) * .22 + at * 1.55));
      actor.pose(t + i * .47, 'walk');
    });

    if (t >= WOODS) {
      const p = escapePoint(t);
      camera.position.set(p.x - 4.5, 1.34, p.z + 2.4);
      camera.lookAt(p.x + 1.0, .9, p.z + .45);
    } else if (outsideShot) {
      camera.position.set(6.6 + (t - OUTSIDE) * .48, 1.49, 12.3 + (t - OUTSIDE) * .56);
      camera.lookAt(1.7 + Math.max(0, t - 13.2) * 1.75, .74, 8.2);
    } else if (t >= RUN) {
      const p = escapePoint(t);
      camera.position.set(.44, 1.45, p.z - 2.2);
      camera.lookAt(0, 1.20, p.z + 2.9);
    } else if (open) {
      camera.position.set(.38, 1.51, -5.05 + (t - BREACH) * .58);
      camera.lookAt(-.10, 1.19, -9.10);
    } else if (!power) {
      camera.position.set(.46 + bang * .07, 1.33 + bang * .045, -7.66 - Math.min(.12, (t - LIGHTS_OUT) * .04));
      camera.lookAt(.40, 1.18, -8.90);
    } else {
      camera.position.set(.41, 1.51, 3.55 - t * .16);
      camera.lookAt(-.10, 1.28, -.54);
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.clear();
    renderer.render(scene, camera);
  }

  return { frame, dispose() {
    for (const { actor } of people) actor.dispose();
    for (const actor of infected) actor.dispose();
    for (const material of materials.values()) material.dispose();
    for (const shape of [box, bark, needles]) shape.dispose();
  } };
}
