import * as T from '../vendor/three.module.js';
import { character } from './characters.js';
import { play } from './sound.js';

export const CRUISE_END = 14;

export function cruiseIntro(member) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(56, 1, .05, 160);
  scene.background = new T.Color('#829ca2');
  scene.fog = new T.FogExp2('#829ca2', .017);
  scene.add(new T.HemisphereLight('#c9e9ff', '#5b605d', 2));
  const sun = new T.DirectionalLight('#ffd2a5', 2.1);
  sun.position.set(-12, 12, 8);
  scene.add(sun);

  const geometry = new T.BoxGeometry(), materials = new Map();
  function box(color, w, h, d, x, y, z) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  box('#21464e', 190, .24, 190, 0, -.18, 39);
  const waves = Array.from({ length: 135 }, (_, i) => {
    const x = ((i * 29) % 139 - 69) * .75, z = ((i * 37) % 113 - 30) * .88;
    return { x, mesh: box(i % 3 ? '#40676a' : '#759499', 1.4 + i % 6, .013, .15, x, -.056, z) };
  });
  box('#23323e', 13, 4, 32, 0, 1.55, -4);
  box('#c5c6b7', 13.2, 1.1, 32, 0, 3.35, -4);
  box('#977657', 12.8, .23, 31.6, 0, 3.89, -4);
  for (let x = -5.8; x < 6; x += .64) box('#6f5d4f', .018, .008, 31.4, x, 4.01, -4);
  box('#b9bfb5', 9.4, 4.8, 12, 0, 6.4, -11.8);
  box('#dadbd0', 9.6, .25, 12.3, 0, 8.9, -11.8);
  box('#a14737', 2.4, 3.2, 2.8, -1.9, 10.4, -12.2);
  box('#302f32', 2.5, .38, 2.9, -1.9, 11.9, -12.2);
  box('#2e4146', 2.35, 2.7, .15, 0, 5.35, -5.72);
  for (const x of [-3, 3]) {
    box('#344b53', 2.1, 1.05, .08, x, 7.2, -5.76);
    box('#e0d8bd', .12, 1.05, .1, x, 7.2, -5.71);
  }
  for (const side of [-1, 1]) {
    box('#e8e3d4', .12, .12, 31.5, side * 6.32, 5.05, -4);
    box('#98aaa6', .075, .075, 31.5, side * 6.32, 4.5, -4);
    for (let z = -19; z <= 11; z += 2) box('#d1d7cb', .08, 1.05, .08, side * 6.32, 4.54, z);
    for (let z = -17; z < -6; z += 2) box('#354b52', .09, 1.1, 1.53, side * 4.72, 7.2, z);
    for (let z = -3; z < 8; z += 3.2) {
      box('#e7dfcf', 1.34, .18, 1.77, side * 4.48, 4.43, z);
      box('#45697a', 1.25, .68, .17, side * 4.48, 4.72, z - .75);
    }
  }
  for (const x of [-3.95, 3.95]) box('#e8e3d4', 4.7, 1.04, .07, x, 4.52, 11.72);
  box('#a99b77', 110, 2.8, 32, 0, .3, 64);
  box('#534a3d', 6.2, .55, 15, 0, .96, 45);
  for (let i = 0; i < 18; i++) {
    const h = 5 + (i * 13) % 12;
    box(i % 2 ? '#768487' : '#8c9189', 3.7 + i % 4, h, 5.5, (i - 8.5) * 5, 1.7 + h / 2, 58 + i % 3 * 5);
  }

  const hero = character(member.look);
  const dead = Array.from({ length: 9 }, (_, i) => {
    const actor = character({ unique: 703 + i * 13, sex: i % 2, skin: i % 4, garment: i % 3, outfit: i % 5 });
    actor.infect(true);
    return actor;
  });
  for (const actor of [hero, ...dead]) scene.add(actor.root);
  const splash = Array.from({ length: 22 }, () => box('#c0d5d3', .12, .075, .12, 0, 0, 0));
  let previous = -1;
  const deck = 4.01;
  return {
    frame(renderer, t, aspect) {
      const dive = t - 7.7, swim = t - 8.65;
      document.getElementById('intro-caption').textContent =
        t < 2.4 ? 'Cruise ship · Offshore' : t < 4.3 ? 'The dead are coming up onto the deck.' :
        t < 7.7 ? 'Run for the stern.' : swim < 0 ? 'Dive!' : 'Swim to Hope City.';
      if (previous < 2.4 && t >= 2.4) play('moan', 0, .9);
      if (previous < 8.65 && swim >= 0) play('splash');
      previous = t;
      waves.forEach(({ x, mesh }, i) => { mesh.position.x = x + Math.sin(t * 1.3 + i) * .46; });
      dead.forEach((actor, i) => {
        const advance = Math.max(0, t - 2.1 - i * .19);
        actor.root.visible = advance > 0;
        actor.root.position.set((i % 3 - 1) * Math.min(1.25, advance * .4), deck, Math.min(10.8, -5.3 + advance * (1.05 + i % 3 * .11) - i * .36));
        actor.pose(t + i * .61, 'walk');
      });

      if (dive < 0) {
        const z = 2.35 + Math.max(0, t - 4.3) * 2.77;
        hero.root.position.set(0, deck, z);
        hero.root.rotation.set(0, t < 4.3 ? Math.PI : 0, 0);
        hero.pose(t, t < 4.3 ? 'idle' : 'run');
        if (t < 4.3) { camera.position.set(2.7, 5.9, 4.2); camera.lookAt(0, 5.1, -.9); }
        else { camera.position.set(2.45, 5.65, z + 2.2); camera.lookAt(0, 5.04, z - 1.1); }
      } else if (swim < 0) {
        hero.root.position.set(0, deck + 1.6 * dive - 6.45 * dive * dive, 11.75 + dive * 5.5);
        hero.root.rotation.set(Math.min(2.05, .4 + dive * 2), 0, 0);
        hero.pose(t, 'dive');
        camera.position.set(5.7, 4.4, 17.8);
        camera.lookAt(0, hero.root.position.y + .45, hero.root.position.z);
      } else {
        const z = 14.9 + swim * 3.1;
        hero.root.position.set(Math.sin(swim * 2) * .06, -.035 + Math.sin(swim * 6) * .08, z);
        hero.root.rotation.set(1.48, 0, Math.sin(swim * 5) * .19);
        hero.pose(t, 'swim');
        camera.position.set(2.45, 1.35 + swim * .13, z - 3.6);
        camera.lookAt(0, .39, z + 2.2);
      }
      splash.forEach((mesh, i) => {
        mesh.visible = swim >= 0 && swim < .9;
        if (!mesh.visible) return;
        const angle = i * 2.4;
        mesh.position.set(Math.cos(angle) * swim * 2.5, Math.max(0, Math.sin(swim * 3.5)) * (.4 + i % 5 * .13), 16.4 + Math.sin(angle) * swim * 2.7);
      });
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.clear();
      renderer.render(scene, camera);
    },
    dispose() {
      for (const actor of [hero, ...dead]) actor.dispose();
      for (const material of materials.values()) material.dispose();
      geometry.dispose();
    }
  };
}
