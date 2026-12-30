import * as T from '../vendor/three.module.js';
import { character } from './characters.js';
import { play } from './sound.js';

export const TRAIN_END = 14;
export function trainIntro(crew) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(59, 1, .04, 55);
  scene.background = new T.Color('#081417');
  scene.fog = new T.FogExp2('#081417', .045);
  const geometry = new T.BoxGeometry(), materials = new Map();
  function prop(color, size, position, glowing = false) {
    if (!materials.has(color)) {
      const Mat = glowing ? T.MeshBasicMaterial : T.MeshStandardMaterial;
      materials.set(color, new Mat({ color }));
    }
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.position.set(...position); mesh.scale.set(...size); scene.add(mesh);
    return mesh;
  }
  prop('#363a39', [3.1, .18, 16], [0, -.1, -1]);
  prop('#426065', [3.1, .14, 16], [0, 2.61, -1]);
  prop('#293c3d', [3.3, 2.65, .14], [0, 1.32, -9]);
  prop('#465857', [.94, 2.36, .08], [0, 1.18, -8.9]);
  const windows = [], lamps = [];
  for (const side of [-1, 1]) {
    const x = side * 1.52;
    prop('#435353', [.1, 1.02, 16], [x, .5, -1]);
    prop('#85978f', [.12, .36, 16], [x, 2.4, -1]);
    prop('#283334', [1, 2.6, .14], [side * 1.05, 1.3, 7]);
    for (let z = -7; z <= 5; z += 2) {
      prop('#526562', [.13, 1.38, .38], [x, 1.63, z + .9]);
      prop('#485f6d', [.035, 1.02, 1.56], [side * 1.57, 1.59, z], true);
      const streak = prop('#91afb0', [.036, .023, .38], [side * 1.544, 1.47, z], true);
      windows.push({ streak, z });
      prop('#68463b', [.79, .19, .96], [side * 1.02, .365, z]);
      prop('#7e5748', [.82, .79, .17], [side * 1.03, .79, z - .46]);
      prop('#505c5b', [.72, .07, .11], [side * .99, .3, z + .2]);
    }
  }
  for (let z = -6; z < 7; z += 4) lamps.push(prop('#ffdf9b', [.34, .04, 1.23], [0, 2.51, z], true));
  prop('#333b39', [9, .3, 9], [0, -.42, 11]);
  for (const side of [-1, 1]) {
    prop('#545657', [.09, .08, 12], [side * .62, -.17, 11]);
    for (let i = 0; i < 10; i++) prop('#2f2927', [1.65, .1, .14], [0, -.24, 7 + i * .85]);
  }
  const ambient = new T.HemisphereLight('#c7e7e9', '#4c392e', 1.05);
  const cabin = new T.PointLight('#ffc590', 32, 15, 1.28);
  const emergency = new T.PointLight('#f24e3c', 10, 10, 1.1);
  const moon = new T.DirectionalLight('#92c4dc', 1.46);
  const aisleFill = new T.PointLight('#dfebe5', 0, 8, 1.35);
  cabin.position.set(0, 2.34, 0); emergency.position.set(0, 2, -6.5); moon.position.set(3, 6, 10);
  aisleFill.position.set(.45, 2.15, 5.4);
  scene.add(ambient, cabin, emergency, moon, aisleFill);
  const people = crew.map((member) => character(member.look));
  const infected = Array.from({ length: 7 }, (_, i) => {
    const model = character({ sex: i % 2, unique: i * 11, hairStyle: i % 7, skin: i % 4, hair: i % 5, outfit: i % 5, body: i % 3, garment: i % 3, gear: (i + 1) % 3 });
    model.infect(true); return model;
  });
  for (const actor of [...people, ...infected]) scene.add(actor.root);
  let previous = -1, caption = '';
  function frame(renderer, t, aspect) {
    const flicker = t < 3.6 || t > 6.1 && Math.sin(t * 15) > .2;
    const black = t >= 3.6 && t < 4.8;
    const scare = t >= 4.8 && t < 5.72;
    const escape = t >= 8.2;
    const line = t < 3.6 ? 'Night train · Outskirts' : black ? 'The lights go out.' : scare ? 'Something lunges from the aisle.' : escape ? 'Run. Stay together.' : 'The cabin fills with the dead.';
    if (line !== caption) { caption = line; document.getElementById('intro-caption').textContent = line; }
    if (previous < 0) play('train');
    if (previous < 3.6 && t >= 3.6) play('brake');
    if (previous < 4.8 && t >= 4.8) { play('hurt'); play('moan', 0, 1, true); }
    if (previous < 8.2 && escape) play('train');
    previous = t;
    cabin.intensity = flicker ? (escape ? 4 : 24) : 0;
    ambient.intensity = black ? .025 : escape ? 1.4 : scare ? 1.15 : .7;
    emergency.intensity = t >= 4.8 ? 22 : 0;
    aisleFill.intensity = black ? 0 : scare ? 4.2 : t >= 4.8 ? 10 : 5.3;
    moon.intensity = escape ? 2.3 : black ? 0 : .26;
    lamps.forEach((lamp) => { lamp.visible = flicker; });
    windows.forEach(({ streak, z }) => { streak.position.z = z + ((t * 7) % 1.2) - .6; streak.visible = !black; });
    people.forEach((actor, i) => {
      const lane = i === 1 ? 1 : -1;
      if (escape) {
        actor.root.position.set((i - 1) * .45, 0, 3.4 + (t - 8.2) * 1.53 - i * .7);
        actor.root.rotation.y = (i - 1) * .11;
        actor.pose(t + i * .36, 'run');
      } else {
        actor.root.position.set(lane, 0, i === 2 ? -.82 : 1.18);
        actor.root.rotation.y = -lane * .31;
        actor.pose(t + i * .72, 'sit');
      }
    });
    infected.forEach((actor, i) => {
      actor.root.visible = t >= (i === 0 ? 4.8 : 5.72);
      const z = i === 0 && scare ? 3.25 + Math.min(1.32, (t - 4.8) * 4.7) : -2.7 - i * .59 + Math.max(0, t - 5.72) * .98;
      actor.root.position.set(i === 0 ? 0 : (i % 3 - 1) * .61, 0, z);
      actor.pose(t + i * .54, 'walk');
    });
    if (t >= 11.6) {
      camera.position.set(-2.7, 1.52, 12.5 + (t - 11.6) * .76);
      camera.lookAt(0, 1.16, 8.7 + (t - 11.6) * 1.52);
    } else if (escape) {
      camera.position.set(1.75, 1.37, Math.min(13, 6.85 + (t - 8.2) * 1.21));
      camera.lookAt(0, 1.18, 4.6 + (t - 8.2) * 1.5);
    } else if (scare) {
      camera.position.set(Math.sin(t * 33) * .049, 1.58, 5.15);
      camera.lookAt(0, 1.57, 3.1);
    } else {
      camera.position.set(Math.sin(t * .84) * .1, 1.45, 5.5 - Math.min(t, 3.6) * .11);
      camera.lookAt(.04, 1.34, -3.7);
    }
    camera.aspect = aspect; camera.updateProjectionMatrix();
    renderer.clear(); renderer.render(scene, camera);
  }
  return { frame, scene, dispose() {
    for (const actor of [...people, ...infected]) actor.dispose();
    for (const material of materials.values()) material.dispose();
    geometry.dispose();
  } };
}
