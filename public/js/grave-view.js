// Draws the fallen where they lie, their graves and their headstones.
import * as T from '../vendor/three.module.js';
import { Kit, canvasTex } from './kit.js';
import { character } from './characters.js';

const build = (fn) => { const k = new Kit(); fn(k); return k.geometry(); };
export function graveView(scene, paint) {
  const group = new T.Group(), people = new Map(), plots = new Map(); scene.add(group);
  const mound = build((k) => { k.ball('#4a3524', .5, 0, -.02, 0, [1, .5, 2.05], 22).ball('#543c29', .42, .05, .05, -.25, [.9, .5, 1.5], 18); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .35 + (i % 7) / 10; k.ball(['#5b422c', '#3f2c1e', '#6b5a48'][i % 3], .035 + (i % 5) * .013, Math.cos(a) * .5 * r * 1.1, .24 * Math.sqrt(Math.max(0, 1 - r * r)), Math.sin(a) * 1.02 * r * 1.1, [1, .7, 1.1], 6); } });
  const hole = build((k) => { k.box('#0c0806', .82, .02, 1.95, 0, .035, 0); for (const s of [-1, 1]) { k.ball('#4a3524', .3, s * .62, -.02, 0, [.75, .6, 3.3], 16); for (let i = 0; i < 24; i++) k.ball(['#5b422c', '#3f2c1e', '#6b5a48'][i % 3], .05 + (i % 4) * .018, s * (.5 + (i * 7 % 5) * .08), .06 + (i % 3) * .035, -.95 + i * .08, [1, .7, 1], 6); } });
  const cross = build((k) => k.box('#6d5237', .07, .75, .05, 0, .37, 0, { pat: 1 }).box('#6d5237', .42, .07, .05, 0, .55, 0, { pat: 1 }).box('#8b6b48', .06, .06, .07, 0, .55, 0));
  const stone = build((k) => k.box('#6b6a6d', .94, .14, .34, 0, .06, 0).box('#8a8a8c', .74, .72, .15, 0, .46, 0).add('#8a8a8c', new T.CylinderGeometry(.37, .37, .15, 28).rotateX(Math.PI / 2), 0, .82, 0));
  const lettering = (name, words, days) => canvasTex(512, 512, (g) => {
    g.fillStyle = '#1d1b1a'; g.textAlign = 'center'; g.font = '900 78px Georgia'; g.fillText(name.toUpperCase(), 256, 180, 470); g.fillRect(150, 208, 212, 5); g.font = '700 42px Georgia'; g.fillText(days, 256, 268, 460);
    g.font = 'italic 44px Georgia'; const lines = ['']; for (const word of words.split(' ')) { if (g.measureText(lines.at(-1) + ' ' + word).width > 440 && lines.at(-1)) lines.push(''); lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim(); } lines.slice(0, 4).forEach((text, i) => g.fillText(text, 256, 340 + i * 50, 470));
  });
  function person({ look, sick }) {
    const actor = character(look), root = new T.Group(); if (sick) actor.infect(true);
    actor.sleep(); actor.pose(1); actor.root.rotation.x = -Math.PI / 2; actor.root.position.set(0, .13, .85); root.add(actor.root); group.add(root);
    return { actor, root, sick, bag: look.bag };
  }
  function plot(one, days) {
    const root = new T.Group(), open = one.state !== 'buried', add = (geometry, z = 0) => { const mesh = new T.Mesh(geometry, paint); mesh.position.z = z; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); return mesh; };
    add(open ? hole : mound);
    if (one.words) { const slab = add(stone, -1.28), face = new T.Mesh(new T.PlaneGeometry(.7, .8), new T.MeshBasicMaterial({ map: lettering(one.name, one.words, days), transparent: true, depthWrite: false })); face.position.set(0, .68, .082); slab.add(face); if (open) { slab.rotation.set(-.22, 0, .13); slab.position.y = -.03; } } else { const wood = add(cross, -1.15); if (open) { wood.rotation.z = 1.2; wood.position.y = .05; } }
    root.position.set(one.grave.x, 0, one.grave.z); group.add(root);
    return root;
  }
  const drop = (root) => { group.remove(root); root.traverse((part) => { if (part.material?.map && part.material !== paint) { part.material.map.dispose(); part.material.dispose(); part.geometry.dispose(); } }); };
  return {
    /** remains: everybody who fell. daysOf(one): the line of dates on a stone. now: hides those still falling as one of the dead. */
    draw({ visible, remains, me, now, daysOf }) {
      group.visible = visible;
      const lying = new Set(), dug = new Set();
      for (const one of visible ? remains : []) {
        if (['body', 'carried'].includes(one.state) && now >= one.from && Math.hypot(one.x - me.x, one.z - me.z) < 55) {
          lying.add(one.id);
          const prior = people.get(one.id);
          if (prior && (prior.sick !== one.sick || prior.bag !== one.look.bag)) { prior.actor.dispose(); group.remove(prior.root); people.delete(one.id); }
          if (!people.has(one.id)) people.set(one.id, person(one));
          const { root } = people.get(one.id);
          if (one.state === 'carried') { root.position.set(me.x - Math.sin(me.yaw) * .78, .82 + me.y, me.z - Math.cos(me.yaw) * .78); root.rotation.y = me.yaw + Math.PI / 2; } else { root.position.set(one.x, 0, one.z); root.rotation.y = one.yaw; }
        }
        if (one.grave) { dug.add(one.id); const sign = [one.state === 'buried', one.words, one.grave.x, one.grave.z].join(); if (plots.get(one.id)?.sign !== sign) { if (plots.has(one.id)) drop(plots.get(one.id).root); plots.set(one.id, { sign, root: plot(one, daysOf(one)) }); } }
      }
      if (!visible) return;
      for (const [id, { actor, root }] of people) if (!lying.has(id)) { actor.dispose(); group.remove(root); people.delete(id); }
      for (const [id, { root }] of plots) if (!dug.has(id)) { drop(root); plots.delete(id); }
    },
  };
}
