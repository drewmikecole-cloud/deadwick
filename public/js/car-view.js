// Draws the cars of Community Mode and the storage locker of your base.
import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';

const PI = Math.PI, GLASS = '#16222a', TRIM = '#24282a', CHROME = '#9aa1a3';
/** A flat outline (z along the car, y up) pulled out to a width, with soft edges. */
const slab = (points, width, soft = .05) => new T.ExtrudeGeometry(new T.Shape(points.map(([z, y]) => new T.Vector2(z, y))), { depth: width - soft * 2, bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 2, steps: 1 }).translate(0, 0, -(width - soft * 2) / 2).rotateY(-PI / 2);
const arch = (z, r = .42, y = .36) => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [z - Math.cos(a) * r, y + Math.sin(a) * r]; });
// from the tail along the bottom to the nose, and back over the top; a cabin of glass stands on it, with a roof
const SHAPES = {
  sedan: { body: [[-2.02, .34], ...arch(-1.28), ...arch(1.3), [2.02, .34], [2.06, .62], [1.98, .8], [.98, .93], [-1.32, .96], [-2.02, .9]], cabin: [[-1.42, .92], [1, .9], [.36, 1.36], [-.92, 1.38]], roof: [[.34, 1.37], [-.9, 1.39]], pillars: [[.98, .92, .36, 1.38], [-1.4, .94, -.92, 1.4], [-.24, .92, -.24, 1.39]] },
  pickup: { body: [[-2.06, .44], ...arch(-1.3, .46, .42), ...arch(1.32, .46, .42), [2.04, .44], [2.08, .8], [1.98, 1.02], [.92, 1.08], [-.46, 1.06], [-.5, .78], [-2.06, .78]], cabin: [[-.42, 1.04], [.9, 1.04], [.4, 1.6], [-.32, 1.62]], roof: [[.38, 1.61], [-.32, 1.63]], pillars: [[.9, 1.06, .38, 1.62], [-.42, 1.06, -.32, 1.64]] },
  van: { body: [[-2.06, .4], ...arch(-1.3), ...arch(1.36), [2.06, .4], [2.1, .74], [2, .98], [1.5, 1.1], [.9, 1.94], [.6, 2.02], [-1.98, 2.02], [-2.08, 1.9]], cabin: null, roof: null, pillars: [] },
};
const bar = (k, color, x, [z0, y0, z1, y1], t = .09) => k.box(color, t, Math.hypot(z1 - z0, y1 - y0) + .04, .1, x, (y0 + y1) / 2, (z0 + z1) / 2, { rx: Math.atan2(z1 - z0, y1 - y0) });
function shell(type, paint) {
  const k = new Kit(), { body, cabin, roof, pillars } = SHAPES[type], high = type === 'pickup' ? .09 : .02;
  k.add(paint, slab(body, 1.76));
  if (cabin) k.add(GLASS, slab(cabin, 1.52, .03)).add(paint, slab([[roof[0][0], roof[0][1] - .03], [roof[0][0], roof[0][1] + .05], [roof[1][0], roof[1][1] + .05], [roof[1][0], roof[1][1] - .03]], 1.46, .03));
  for (const line of pillars) for (const s of [-1, 1]) bar(k, paint, s * .75, line);
  k.box(TRIM, 1.66, .1, 3.6, 0, .36 + high, 0);
  for (const s of [-1, 1]) {
    k.box(CHROME, 1.8, .13, .12, 0, .46 + high, s * 2.08).box(TRIM, 1.5, .05, .13, 0, .46 + high, s * 2.09);
    k.box('#d9d6c0', .34, .15, .05, s * .62, .7 + high * 1.6, 2.06).box('#7a1d17', type === 'van' ? .13 : .32, type === 'van' ? .4 : .13, .05, s * (type === 'van' ? .78 : .62), type === 'van' ? 1 : .74, type === 'pickup' ? -2.1 : -2.07);
    k.box(TRIM, .1, .11, .16, s * .95, type === 'sedan' ? 1.02 : 1.2, type === 'van' ? 1.2 : .72);
    for (const z of type === 'pickup' ? [-.02] : [-.72, .22]) k.box(TRIM, .02, .5, .015, s * .885, type === 'van' ? 1.1 : .66, z - .42).box(CHROME, .03, .03, .14, s * .895, type === 'van' ? 1.12 : .82, z - .3);
  }
  k.box(TRIM, .82, .16, .04, 0, .68 + high * 1.6, 2.08).box('#cfc9ae', .44, .13, .02, 0, .47 + high, -2.16);
  if (type === 'pickup') { k.box('#2b2d2c', 1.4, .03, 1.44, 0, .8, -1.28); for (const s of [-1, 1]) k.box(paint, .1, .32, 1.56, s * .82, .92, -1.28); k.box(paint, 1.72, .32, .1, 0, .92, -2.03).box(paint, 1.72, .3, .08, 0, .92, -.5); }
  if (type === 'van') { k.box(GLASS, 1.56, .78, .04, 0, 1.52, 1.24, { rx: -.62 }).box(TRIM, .03, 1.5, .02, 0, 1.2, -2.13); for (const s of [-1, 1]) k.box(GLASS, .03, .5, .72, s * .895, 1.5, .55).box(GLASS, .5, .42, .03, s * .4, 1.55, -2.12).box(TRIM, .02, .04, 2.1, s * .9, 1.18, -.95); }
  return k.geometry();
}
const wheelShape = () => { const k = new Kit(); k.add('#161718', new T.TorusGeometry(.26, .105, 9, 20).rotateY(PI / 2)).rod('#8b9092', .19, .19, .15, 0, 0, 0, 14, { rz: PI / 2 }).rod('#33373a', .06, .06, .19, 0, 0, 0, 8, { rz: PI / 2 }); for (let i = 0; i < 5; i++) k.box('#5e6467', .17, .3, .05, 0, 0, 0, { rx: i / 5 * PI }); return k.geometry(); };
/** What tells you from afar that a car will not start: an open hood over a cold engine, rust and a flat stance. */
function wreckage(type) {
  const k = new Kit(), y = { sedan: .92, pickup: 1.1, van: 1.02 }[type], z = type === 'van' ? 1.72 : 1.45;
  k.box('#3a3c3b', 1.3, .1, .72, 0, y, z).box('#555a5a', .5, .16, .4, -.1, y + .06, z).rod('#7a3f2a', .09, .09, .5, .35, y + .1, z, 9, { rz: PI / 2 }).box('#5a4a3c', 1.5, .05, type === 'van' ? .55 : .95, 0, y + .38, z - (type === 'van' ? .3 : .42), { rx: -.95 }).rod(CHROME, .012, .012, .5, .6, y + .2, z - .05, 5, { rx: -.3 });
  for (let i = 0; i < 9; i++) k.box(i % 2 ? '#6d4129' : '#5a3524', .012, .1 + i % 3 * .06, .2 + i % 4 * .09, (i % 2 ? 1 : -1) * .888, .5 + i % 3 * .1, -1.75 + i * .42 + (Math.abs(-1.75 + i * .42) < 1.6 && Math.abs(-1.75 + i * .42) > .95 ? .4 : 0));
  return k.geometry();
}
export function carView(scene, paint) {
  const group = new T.Group(), shapes = {}, shape = (id, make) => shapes[id] ??= make(), shown = []; scene.add(group);
  const lamp = new T.MeshBasicMaterial({ color: '#fff3c9' }), gloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .2 });
  const wheel = () => new T.Mesh(shape('wheel', wheelShape), gloss);
  return ({ visible, cars, driving, me }) => {
    group.visible = visible; if (!visible) return;
    cars.forEach((car, i) => {
      let one = shown[i];
      const close = Math.hypot(car.x - me.x, car.z - me.z) < 150;
      if (one && one.sign !== car.type + car.paint) { group.remove(one.root); one = shown[i] = null; }
      if (!one) {
        if (!close) return;
        const root = new T.Group(), body = new T.Mesh(shape(car.type + car.paint, () => shell(car.type, car.paint)), gloss), broken = new T.Mesh(shape('wreck' + car.type, () => wreckage(car.type)), paint), lights = new T.Group(), wheels = [];
        body.castShadow = true; body.receiveShadow = true;
        for (const s of [-1, 1]) { const light = new T.Mesh(shape('lamp', () => new T.BoxGeometry(.32, .13, .02)), lamp); light.position.set(s * .62, .7 + (car.type === 'pickup' ? .144 : .032), 2.1); lights.add(light); }
        for (const z of [1.3, -1.28]) for (const s of [-1, 1]) { const turn = new T.Group(), w = wheel(); turn.position.set(s * .8, car.type === 'pickup' ? .41 : .365, z); if (car.type === 'pickup') w.scale.setScalar(1.12); turn.add(w); root.add(turn); wheels.push({ turn, w, front: z > 0 }); }
        root.add(body, broken, lights); group.add(root); one = shown[i] = { sign: car.type + car.paint, root, broken, lights, wheels };
      }
      const { root, broken, lights, wheels } = one, mine = driving === car;
      root.visible = close; root.position.set(car.x, 0, car.z); root.rotation.set(0, car.yaw, 0);
      broken.visible = car.health <= 0; lights.visible = mine && car.health > 0 && car.fuel > 0;
      if (car.health <= 0) root.rotation.z = .018;
      for (const { turn, w, front } of wheels) { if (front) turn.rotation.y = -(car.wheel ?? 0); w.rotation.x = (car.rolled ?? 0) / .36; }
    });
  };
}
/** A steel locker with two doors, one of them ajar. Its back is at z = -.28. */
export function lockerView(scene, paint) {
  const k = new Kit();
  k.box('#3d5a58', 1.5, 2, .06, 0, 1, -.25).box('#2f4746', 1.5, .06, .56, 0, .06, 0).box('#3d5a58', 1.5, .06, .56, 0, 1.97, 0);
  for (const x of [-.73, 0, .73]) k.box('#3d5a58', .05, 1.95, .54, x, 1, 0);
  for (const y of [.62, 1.15, 1.62]) k.box('#2f4746', 1.44, .04, .48, 0, y, 0);
  k.box('#4b6d6a', .7, 1.86, .035, -.365, 1, .27).box('#c9a53c', .05, .16, .05, -.09, 1.05, .3); for (let i = 0; i < 4; i++) k.box('#243533', .36, .022, .01, -.365, 1.72 - i * .06, .291);
  k.at(.72, 0, .27, -1.05, (d) => d.box('#4b6d6a', .7, 1.86, .035, -.35, 1, 0));
  for (let i = 0; i < 4; i++) k.box(['#8f5a3c', '#5b6b45', '#a3935f', '#6a7480'][i], .24, .22 + i % 2 * .08, .3, .2 + i % 2 * .32, [.2, .2, .78, 1.3][i], 0).box('#a43b30', .3, .2, .22, .4, 1.76, 0);
  const locker = new T.Mesh(k.geometry(), paint); locker.castShadow = locker.receiveShadow = true; scene.add(locker);
  return (at) => { locker.visible = !!at; if (at) { locker.position.set(at.x, 0, at.z); locker.rotation.y = at.yaw; } };
}
