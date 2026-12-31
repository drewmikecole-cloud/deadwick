// Gathers simple coloured shapes into one mesh, so that a whole town is a single draw call.
import * as T from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const paint = new T.Color();
export class Kit {
  constructor() { this.list = []; this.base = new T.Matrix4(); }
  /** Everything fn adds stands at x, z and is turned by ry. */
  at(x, y, z, ry, fn) { const old = this.base; this.base = old.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(this); this.base = old; return this; }
  add(color, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, pat = 0, lum = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, c = new Float32Array(n * 3), p = new Float32Array(n).fill(pat); paint.set(color).multiplyScalar(lum); // lum: for what faces down, where no light comes from
    for (let i = 0; i < n; i++) paint.toArray(c, i * 3); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('pat', new T.BufferAttribute(p, 1));
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)).premultiply(this.base)); this.list.push(g); return this;
  }
  box(color, w, h, d, x, y, z, o) { return this.add(color, new T.BoxGeometry(w, h, d), x, y, z, o); }
  rod(color, r0, r1, h, x, y, z, n = 10, o) { return this.add(color, new T.CylinderGeometry(r0, r1, h, n), x, y, z, o); }
  ball(color, r, x, y, z, s = 1, n = 12, o = {}) { return this.add(color, new T.SphereGeometry(r, n, Math.ceil(n * .7)), x, y, z, { ...o, s }); }
  geometry() { const g = mergeGeometries(this.list); this.list = []; return g; }
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
