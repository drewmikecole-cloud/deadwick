// The stage behind the survivors menu: everyone alive standing in the dark, and headstones for those who are not.
import * as T from '../vendor/three.module.js';
import { Kit, canvasTex } from './kit.js';
import { character } from './characters.js';
import { weaponGeometry } from './arms.js';
import { GUNS } from './rules.js';

const ORANGE = '#e8842f', FOV = 24, TAN = Math.tan(FOV * Math.PI / 360);
/** Where person i of n stands: a shallow crowd, every other one a step back. */
export const standing = (i, n, gap) => ({ x: (i - (n - 1) / 2) * gap, z: n < 2 ? 0 : i % 2 ? -.75 : .15 + (i % 4 ? .1 : 0) });

const steel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .2 }), shapes = {};
/** Puts a weapon, or nothing, in somebody's right hand. */
export function wield(weapon, id) {
  weapon.visible = !!id;
  if (!id) return;
  weapon.geometry = shapes[id] ??= weaponGeometry(id);
  const { melee } = GUNS[id];
  weapon.rotation.set(melee ? 2.5 : 1.15, melee ? 0 : Math.PI, 0, 'YXZ');
  weapon.position.set(.01, .02, melee ? .03 : .05);
}
export const inHand = (actor) => { const weapon = new T.Mesh(new T.BufferGeometry(), steel); weapon.visible = false; actor.weaponSocket.add(weapon); return weapon; };
export function lineup(shadows) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .1, 60), people = new Map(), at = new T.Vector3();
  scene.background = new T.Color('#0b0708'); scene.fog = new T.Fog('#0b0708', 9, 21);
  const floor = new T.Mesh(new T.PlaneGeometry(40, 24).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .8, map: canvasTex(1024, 614, (g, w, h) => {
    g.fillStyle = '#6d6674'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.globalAlpha = .05 + Math.random() * .1; g.fillStyle = Math.random() < .5 ? '#2c2734' : '#a29aac'; const r = 2 + Math.random() * 16; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, r * 1.8, r, Math.random() * 3, 0, 7); g.fill(); }
  }) }));
  floor.receiveShadow = true;
  const smoke = new T.Mesh(new T.PlaneGeometry(34, 15), new T.MeshBasicMaterial({ fog: false, map: canvasTex(1024, 450, (g, w, h) => {
    g.fillStyle = '#0b0708'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = h * (.1 + Math.random() * .62), r = 40 + Math.random() * 130, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(${120 + Math.random() * 60},${24 + Math.random() * 26},${14 + Math.random() * 14},.15)`); c.addColorStop(1, 'rgba(60,10,8,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const low = g.createLinearGradient(0, h * .55, 0, h); low.addColorStop(0, 'rgba(11,7,8,0)'); low.addColorStop(1, '#0b0708'); g.fillStyle = low; g.fillRect(0, h * .5, w, h * .5);
  }) }));
  smoke.position.set(0, 4.4, -8.5);
  const key = new T.SpotLight('#ffe2c0', 150, 26, .62, .8, 1.7); key.position.set(-2.6, 6.8, 6); key.target.position.set(0, .6, 0);
  key.castShadow = shadows; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0008; key.shadow.normalBias = .03;
  const rim = new T.DirectionalLight('#ff7a33', 1.7); rim.position.set(3.5, 3, -5);
  const cold = new T.DirectionalLight('#7f93c8', .7); cold.position.set(5, 3, 4);
  scene.add(floor, smoke, key, key.target, rim, cold, new T.HemisphereLight('#8d86a8', '#2a1d1a', .85));

  const glow = (draw) => { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, map: canvasTex(256, 256, (g) => { g.translate(128, 128); draw(g); }) })); m.position.y = .012; scene.add(m); return m; };
  const spot = glow((g) => { const c = g.createRadialGradient(0, 0, 10, 0, 0, 118); c.addColorStop(0, 'rgba(255,150,50,.85)'); c.addColorStop(.7, 'rgba(240,120,30,.55)'); c.addColorStop(1, 'rgba(230,100,20,0)'); g.fillStyle = c; g.fillRect(-128, -128, 256, 256); });
  // a compass rose marks the one you are playing
  const rose = glow((g) => { g.strokeStyle = g.fillStyle = '#ff8b2e'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); const l = i % 2 ? 66 : 122; g.moveTo(0, -l); g.lineTo(11, -30); g.lineTo(-11, -30); g.fill(); } });

  const outline = new T.MeshBasicMaterial({ color: ORANGE, side: T.BackSide, toneMapped: false, fog: false });
  outline.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * .011;'); };
  function join(member) {
    const actor = character(member.look), hulls = [], parts = [];
    actor.root.traverse((part) => { if (part.isMesh) parts.push(part); });
    for (const part of parts) {
      part.castShadow = shadows;
      if (part.userData.soft) continue;
      part.geometry.computeBoundingSphere();
      if (part.geometry.boundingSphere.radius * Math.max(...part.scale.toArray()) < .09) continue; // eyes and buttons stay clean
      let hull;
      if (part.isSkinnedMesh) { hull = new T.SkinnedMesh(part.geometry, outline); hull.bind(part.skeleton, part.bindMatrix); hull.frustumCulled = false; hull.position.copy(part.position); part.parent.add(hull); }
      else { hull = new T.Mesh(part.geometry, outline); part.add(hull); }
      hulls.push(hull);
    }
    const weapon = inHand(actor);
    weapon.castShadow = shadows;
    scene.add(actor.root);
    return { actor, hulls, weapon, gun: undefined };
  }
  const stones = Array.from({ length: 7 }, (_, i) => {
    const kit = new Kit(), tint = ['#77737c', '#6a6870', '#807a7a'][i % 3];
    kit.box('#55525a', .86, .14, .42, 0, .07, 0).box(tint, .62, .72, .16, 0, .5, 0).add(tint, new T.CylinderGeometry(.31, .31, .16, 28).rotateX(Math.PI / 2), 0, .86, 0).box('#4b484f', .34, .03, .01, 0, .74, .085).box('#4b484f', .26, .02, .01, 0, .64, .085).box('#4b484f', .3, .02, .01, 0, .56, .085);
    const stone = new T.Mesh(kit.geometry(), steel);
    stone.castShadow = stone.receiveShadow = shadows;
    stone.position.set((i % 2 ? 1 : -1) * (.85 + Math.floor((i + 1) / 2) * 1.15), 0, -2.6 - (i % 3) * .55);
    stone.rotation.set(0, (i * 1.7 % 1 - .5) * .5, (i * 2.3 % 1 - .5) * .09);
    scene.add(stone);
    return stone;
  });
  function clear() { for (const { actor } of people.values()) actor.dispose(); people.clear(); }
  /**
   * members: { id, look, gun }; card: how many pixels the details take on the right, or below on a tall screen.
   * Returns where everybody ended up on screen, in pixels.
   */
  function draw(renderer, { members, selected, playing, dead, time, width, height, card, below, graves }) {
    for (const [id, { actor }] of people) if (!members.some((member) => member.id === id)) { actor.dispose(); people.delete(id); }
    const n = Math.max(1, members.length), wide = below ? 1 : (width - card) / width, tall = below ? (height - card) / height : 1;
    const gap = Math.min(1.3, Math.max(.86, 4.6 / n)), need = (n - 1) * gap + 1.35;
    const aspect = width / height, foot = 96 / height, room = Math.max(.3, tall - foot - 104 / height); // the bars and names above and below them
    const distance = Math.max(2.05 / room / (2 * TAN), need / (2 * TAN * aspect * wide) + .4), seen = 2 * TAN * distance;
    camera.aspect = aspect;
    camera.position.set(seen * aspect * (1 - wide) / 2, 1.5, distance);
    camera.rotation.set(0, 0, 0);
    // everyone's feet stay clear of the bar along the bottom
    camera.position.y = seen * (.5 - foot - (1 - tall));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    scene.fog.near = distance + 2; scene.fog.far = distance + 13;
    stones.forEach((stone, i) => { stone.visible = i < dead; });
    spot.visible = rose.visible = false;
    const places = members.map((member, i) => {
      if (!people.has(member.id)) people.set(member.id, join(member));
      const person = people.get(member.id), { actor, weapon, hulls } = person, { x, z } = standing(i, members.length, gap), chosen = i === selected;
      actor.root.visible = !graves;
      actor.root.position.set(x, 0, z);
      actor.root.rotation.y = -x * .13 + (i % 2 ? .28 : -.22);
      actor.pose(time + i * 1.9, 'idle');
      for (const hull of hulls) hull.visible = chosen;
      if (person.gun !== member.gun) {
        person.gun = member.gun;
        wield(weapon, member.gun);
        actor.hold(!!member.gun);
      }
      if (!graves && chosen) { spot.visible = true; spot.position.set(x, .012, z); }
      if (!graves && i === playing) { rose.visible = true; rose.position.set(x, .016, z); }
      const feet = at.set(x, 0, z).project(camera).y, top = at.set(x, 1.92 * actor.height, z).project(camera).y, left = at.set(x - gap / 2, 1, z).project(camera).x, right = at.set(x + gap / 2, 1, z).project(camera).x;
      return { left: (left + 1) / 2 * width, right: (right + 1) / 2 * width, top: (1 - top) / 2 * height, bottom: (1 - feet) / 2 * height };
    });
    renderer.clear(); renderer.render(scene, camera);
    return places;
  }
  return { draw, clear };
}
