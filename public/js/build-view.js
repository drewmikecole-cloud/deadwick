// Draws what a community has built, the outline of what it is about to build, and the circle it may build in.
import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';
import { BUILD, PIECES, buildRadius } from './builds.js';

const shapes = {
  wall(k) { for (let i = 0; i < 9; i++) k.box(i % 3 ? '#8a6a45' : '#755738', .215, 2.42 + (i * 7 % 3) * .05, .09, -.9 + i * .225, 1.22, 0, { pat: 1 }); for (const y of [.55, 1.85]) k.box('#5c442c', 2.06, .13, .07, 0, y, -.075); for (const x of [-1, 1]) k.box('#5c442c', .17, 2.55, .17, x, 1.27, 0); },
  metal(k) { for (let i = 0; i < 12; i++) k.box(i % 2 ? '#7d8588' : '#6a7376', .17, 2.4, i % 2 ? .1 : .05, -.93 + i * .169, 1.2, 0); k.box('#8a4f35', .5, .7, .115, .35, 1.5, 0).box('#5a6164', 2.06, .1, .14, 0, 2.42, 0).box('#5a6164', 2.06, .1, .14, 0, .1, 0); for (const x of [-1, 1]) k.box('#4d5457', .16, 2.55, .16, x, 1.27, 0); },
  window(k) { for (let i = 0; i < 9; i++) k.box(i % 3 ? '#8a6a45' : '#755738', .215, 1.02, .09, -.9 + i * .225, .51, 0, { pat: 1 }).box(i % 3 ? '#8a6a45' : '#755738', .215, .6, .09, -.9 + i * .225, 2.15, 0, { pat: 1 }); k.box('#5c442c', 2.06, .1, .22, 0, 1.05, 0).box('#5c442c', 2.06, .1, .16, 0, 1.86, 0); for (const x of [-1, 1]) k.box('#5c442c', .17, 2.55, .17, x, 1.27, 0); },
  gate(k) { for (const x of [-1, 1]) k.box('#4b3826', .19, 2.6, .19, x, 1.3, 0); k.box('#4b3826', 2.1, .18, .19, 0, 2.52, 0); },
  leaf(k) { for (let i = 0; i < 4; i++) k.box(i % 2 ? '#9a7348' : '#87633d', .215, 2.3, .07, .12 + i * .222, 1.2, 0, { pat: 1 }); for (const y of [.5, 1.9]) k.box('#4a4f50', .84, .1, .1, .45, y, 0); k.box('#c4a35c', .05, .18, .16, .8, 1.15, 0); },
  roof(k) { for (let i = 0; i < 6; i++) k.box(i % 2 ? '#6d5a48' : '#5e4d3e', .345, .07, 2.12, -.86 + i * .345, 2.62 + (i % 2) * .03, 0, { pat: 1 }); for (const z of [-.8, .8]) k.box('#4b3826', 2.1, .1, .1, 0, 2.54, z); },
  spikes(k) { for (let i = 0; i < 5; i++) { k.rod('#8b6b48', .012, .05, 1.15, -.42 + i * .21, .42, .1, 6, { rx: .95 }); k.rod('#7a5c3d', .012, .05, 1.05, -.32 + i * .19, .4, -.1, 6, { rx: -.95 }); } k.rod('#5c442c', .06, .06, 1.15, 0, .38, 0, 7, { rz: Math.PI / 2 }); },
  bed(k) { k.box('#6d5237', 1, .2, 1.95, 0, .22, 0, { pat: 1 }).box('#b9b19a', .92, .16, 1.85, 0, .4, 0).box('#5b7a86', .96, .1, 1.25, 0, .47, .32).box('#e0d9c6', .62, .12, .36, 0, .52, -.68); for (const x of [-.44, .44]) for (const z of [-.9, .9]) k.box('#4b3826', .09, .5, .09, x, .25, z); },
  radio(k) { k.box('#6d5237', 1, .06, .6, 0, .74, 0, { pat: 1 }); for (const x of [-.44, .44]) for (const z of [-.24, .24]) k.box('#4b3826', .07, .74, .07, x, .37, z); k.box('#4a5a4c', .62, .34, .3, -.08, .95, 0).box('#1c2224', .24, .14, .02, -.2, 1, .155).box('#e0a94a', .2, .1, .01, -.2, 1, .168); for (const x of [.02, .12]) k.rod('#c9c2a8', .035, .035, .03, x, .9, .16, 12, { rx: Math.PI / 2 }); k.rod('#9aa3a4', .008, .008, 1.5, .18, 1.8, -.1, 5).box('#23282b', .09, .16, .06, .36, .86, .1).rod('#23282b', .11, .11, .05, -.34, .8, .16, 14); },
  fire(k) { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; k.ball(i % 2 ? '#6b6a66' : '#5a5956', .13, Math.cos(a) * .48, .08, Math.sin(a) * .48, [1, .75, 1], 7); } for (let i = 0; i < 4; i++) k.rod('#4a3322', .05, .06, .7, 0, .16, 0, 6, { rz: 1.25, ry: i * .8 }); },
};
/** The radio of your base. Broken it hangs open, with its insides out; fixed it glows. */
export function radioView(scene, paint) {
  const root = new T.Group(), set = new Kit(), loose = new Kit(); shapes.radio(set);
  loose.box('#2b3230', .5, .03, .28, .2, .8, .26, { ry: .4 }).box('#4a5a4c', .3, .02, .3, -.42, .79, .2, { rz: .3 }); for (let i = 0; i < 5; i++) loose.rod(['#a8402f', '#c9a24a', '#3f6f8a'][i % 3], .008, .008, .34, -.05 + i * .07, .84, .2, 5, { rx: 1.2, rz: i * .35 - .7 }); loose.rod('#d9c9a0', .025, .025, .08, .34, .83, .2, 8).rod('#d9c9a0', .025, .025, .08, .42, .8, .3, 8, { rz: 1.5 });
  const body = new T.Mesh(set.geometry(), paint), guts = new T.Mesh(loose.geometry(), paint), dial = new T.Mesh(new T.PlaneGeometry(.2, .1), new T.MeshBasicMaterial({ color: '#ffd27a' })), lamp = new T.Mesh(new T.SphereGeometry(.022, 10, 8), new T.MeshBasicMaterial({ color: '#ff4a3a' }));
  dial.position.set(-.2, 1, .175); lamp.position.set(.16, 1.05, .16); body.castShadow = true; root.add(body, guts, dial, lamp); scene.add(root);
  return (at, fixed, time) => { root.visible = !!at; if (!at) return; root.position.set(at.x, 0, at.z); root.rotation.y = at.yaw; guts.visible = !fixed; dial.visible = fixed; lamp.material.color.set(fixed ? '#7dff9a' : '#ff4a3a'); lamp.visible = fixed || Math.sin(time * 5) > 0; };
}
export function buildView(scene, paint) {
  const group = new T.Group(), cache = {}, live = new Map(), geometry = (id) => { if (!cache[id]) { const k = new Kit(); shapes[id](k); cache[id] = k.geometry(); } return cache[id]; };
  const glow = new T.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }), flame = new T.ConeGeometry(.2, .75, 7).translate(0, .5, 0);
  const good = new T.MeshBasicMaterial({ color: '#7dff9a', transparent: true, opacity: .42, depthWrite: false }), short = new T.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: .4, depthWrite: false }), bad = new T.MeshBasicMaterial({ color: '#ff5a48', transparent: true, opacity: .42, depthWrite: false }), ghosts = [];
  const circle = new T.Mesh(new T.RingGeometry(.985, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#8dffb0', transparent: true, opacity: .8, depthWrite: false })), fence = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96, 1, true), new T.MeshBasicMaterial({ color: '#8dffb0', transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false }));
  scene.add(group, circle, fence); circle.visible = fence.visible = false;
  function add(piece) {
    const root = new T.Group(), body = new T.Mesh(geometry(piece.type), paint); body.castShadow = body.receiveShadow = true; root.add(body);
    if (piece.type === 'gate') root.userData.leaves = [-1, 1].map((side) => { const leaf = new T.Mesh(geometry('leaf'), paint); leaf.position.x = side * .93; leaf.castShadow = true; root.add(leaf); return leaf; });
    if (piece.type === 'fire') { const f = new T.Mesh(flame, glow); root.add(f); root.userData.flame = f; }
    root.position.set(piece.x, 0, piece.z); root.rotation.y = piece.turn % 2 ? Math.PI / 2 : 0; group.add(root);
    return root;
  }
  return {
    /** builds: what stands. openings: how far each door is open, by id. ghost: { pieces, state } or null. */
    draw({ visible, builds, openings, ghost, base, time }) {
      group.visible = visible;
      for (const [id, root] of live) if (!builds.some((piece) => piece.id === id)) { group.remove(root); live.delete(id); }
      if (visible) for (const piece of builds) {
        if (!live.has(piece.id)) live.set(piece.id, add(piece));
        const root = live.get(piece.id), worn = 1 - piece.health / PIECES[piece.type].health;
        root.rotation.z = piece.type === 'roof' ? 0 : worn * .1 * (piece.id % 2 ? 1 : -1); root.position.y = -worn * .12;
        root.userData.leaves?.forEach((leaf, i) => { leaf.rotation.y = (i ? Math.PI : 0) + (i ? 1 : -1) * (openings.get(piece.id) ?? 0) * 1.5; });
        if (root.userData.flame) root.userData.flame.scale.set(1 + Math.sin(time * 9 + piece.id) * .12, 1 + Math.sin(time * 13 + piece.id) * .22, 1);
      }
      const wanted = visible && ghost ? ghost.pieces : [];
      while (ghosts.length < wanted.length) { const mesh = new T.Mesh(geometry('wall'), good); mesh.renderOrder = 4; scene.add(mesh); ghosts.push(mesh); }
      ghosts.forEach((mesh, i) => { const piece = wanted[i]; mesh.visible = !!piece; if (!piece) return; mesh.geometry = geometry(piece.type); mesh.material = ghost.state === 'bad' ? bad : piece.short || ghost.state === 'short' ? short : good; mesh.position.set(piece.x, .01, piece.z); mesh.rotation.y = piece.turn % 2 ? Math.PI / 2 : 0; });
      circle.visible = fence.visible = visible && !!ghost && !!base;
      if (circle.visible) { const r = buildRadius(base); circle.position.set(base.cx, .05, base.cz); circle.scale.set(r, 1, r); fence.position.set(base.cx, .6, base.cz); fence.scale.set(r, 1.2, r); }
    },
  };
}
