// Builds the town of Deadwick from its map: houses, church, diner, garage, roads, lamps, fires, forest and sky.
import * as T from '../vendor/three.module.js';
import { Kit, canvasTex } from './kit.js';
import { HALF, } from './rules.js';
import { HOUSES, CHURCH, DINER, GARAGE, CARS, LAMPS, FIRES, CRATES, TREES, GRAVES, TOWER, SHOPS } from './plan.js';

const PI = Math.PI; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, FOG = '#2a4048';

/** Paint for the whole town. pat: 0 plain, 1 boards, 2 bricks, 3 shingles. Everything gets grime. */
export function townPaint() {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (q) => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float pat;varying float vPat;varying vec3 vW,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat=pat;vW=position;vN=normal;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying float vPat;varying vec3 vW,vN;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 a=abs(vN);vec2 p=a.y>.75?vW.xz:a.x>a.z?vW.zy:vW.xy;float k=1.;
if(vPat>.5&&vPat<1.5){float b=fract(p.y*4.2);k=.62+.38*smoothstep(0.,.16,b);k*=.88+.2*h2(vec2(floor(p.y*4.2),floor(p.x*.45+h2(vec2(floor(p.y*4.2),3.))*9.)));}
else if(vPat>1.5&&vPat<2.5){float r=floor(p.y*5.);vec2 q=vec2(p.x*2.4+mod(r,2.)*.5,p.y*5.);vec2 f=fract(q);k=(smoothstep(0.,.09,f.x)*smoothstep(0.,.16,f.y))*.45+.55;k*=.8+.35*h2(floor(q));}
else if(vPat>3.5&&vPat<4.5){vec2 q=p*.62+n2(p*.7)*.35,i=floor(q),f=fract(q);float d1=9.,d2=9.;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){vec2 o=vec2(a,b),r=o+vec2(h2(i+o),h2(i+o+7.3))*.8-f;float e=dot(r,r);if(e<d1){d2=d1;d1=e;}else if(e<d2)d2=e;}k=.34+.66*smoothstep(.02,.13,sqrt(d2)-sqrt(d1));}
else if(vPat>4.5){k=.66+.34*smoothstep(.1,.6,abs(fract(p.x*.52)-.5)*2.);}
else if(vPat>2.5){float r=floor(vW.y*4.6);vec2 q=vec2(dot(vW.xz,vec2(1.))*2.2+mod(r,2.)*.5,vW.y*4.6);vec2 f=fract(q);k=(.6+.4*smoothstep(0.,.3,f.y))*(.72+.4*h2(floor(q)));}
float g=n2(p*1.1)*.6+n2(p*5.3)*.3+n2(p*17.)*.1;k*=.6+.62*g;k*=.72+.28*smoothstep(0.,1.4,vW.y);diffuseColor.rgb*=k;}`);
  };
  return m;
}

function groundTex(size) {
  return canvasTex(size, size, (g, w) => {
    const k = w / (HALF * 2), P = (v) => (v + HALF) * k, box = (c, x, z, a, b) => { g.fillStyle = c; g.fillRect(P(x - a / 2), P(z - b / 2), a * k, b * k); }, specks = (n, colors, s, x = 0, z = 0, a = 72, b = 72) => { for (let i = 0; i < n; i++) { g.globalAlpha = .12 + rnd() * .3; g.fillStyle = colors[Math.floor(rnd() * colors.length)]; const r = s * (.4 + rnd()) * k; g.beginPath(); g.ellipse(P(x + (rnd() - .5) * a), P(z + (rnd() - .5) * b), r, r * (.4 + rnd() * .6), rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
    g.fillStyle = '#28331f'; g.fillRect(0, 0, w, w); specks(2600, ['#1c2616', '#35432a', '#3d3a24', '#222d1b'], .8); specks(9000, ['#46552f', '#18200f', '#4f4a2c'], .1);
    // graveyard earth, the forecourt of the garage and the car park behind the diner
    specks(160, ['#2d2519', '#3a2f20'], 1.6, -14, -22, 12, 22); box('#2e3133', -17, 18, 19, 19); specks(240, ['#1b1d1f', '#43474a'], .7, -17, 18, 18, 18); box('#2a2d30', 16, 25, 17, 13); specks(180, ['#191b1d', '#3b3f42'], .7, 16, 25, 16, 12); g.fillStyle = '#7f7d6c'; for (let i = 0; i < 6; i++) { g.globalAlpha = .45; g.fillRect(P(8.6 + i * 2.9), P(22.4), .12 * k, 5 * k); } g.globalAlpha = 1;
    for (const [x, z, a, b] of [[-26, -6.9, 3, 5], [14, -7.6, 1.8, 6], [28.5, -7.6, 1.8, 6], [17, 7.4, 16, 4]]) box('#4a4941', x, z, a, b);
    // pavements with their joints, then the two roads
    for (const e of [-1, 1]) { box('#4b4d4b', e * 5, 0, 2, 72); box('#4b4d4b', 0, e * 5, 72, 2); } specks(900, ['#33353a', '#5e5f58'], .22, 0, 0, 12, 72); specks(900, ['#33353a', '#5e5f58'], .22, 0, 0, 72, 12); g.fillStyle = '#26282a'; for (let i = -36; i < 36; i += 1.5) for (const e of [-1, 1]) { g.fillRect(P(e * 5 - 1), P(i), 2 * k, .05 * k); g.fillRect(P(i), P(e * 5 - 1), .05 * k, 2 * k); }
    box('#212427', 0, 0, 8, 72); box('#212427', 0, 0, 72, 8); specks(1500, ['#15171a', '#30343a', '#1b1d20'], .5, 0, 0, 8, 72); specks(1500, ['#15171a', '#30343a', '#1b1d20'], .5, 0, 0, 72, 8);
    g.fillStyle = '#8f8a63'; for (let i = -35; i < 36; i += 3) if (Math.abs(i) > 6) { g.globalAlpha = .3 + rnd() * .4; g.fillRect(P(-.08), P(i), .16 * k, 1.6 * k); g.fillRect(P(i), P(-.08), 1.6 * k, .16 * k); } g.fillStyle = '#aaa99c'; for (const e of [-1, 1]) for (let i = -3.4; i < 3.6; i += 1) { g.globalAlpha = .25 + rnd() * .3; g.fillRect(P(i), P(e * 5.1 - .8), .5 * k, 1.6 * k); g.fillRect(P(e * 5.1 - .8), P(i), 1.6 * k, .5 * k); } g.globalAlpha = 1;
    // cracks, puddles of oil and old blood
    g.strokeStyle = '#0f1113'; for (let i = 0; i < 70; i++) { let x = (rnd() - .5) * 68, z = (rnd() - .5) * 7; if (i % 2) [x, z] = [z, x]; g.globalAlpha = .7; g.lineWidth = .04 * k; g.beginPath(); g.moveTo(P(x), P(z)); for (let j = 0; j < 6; j++) { x += (rnd() - .5) * 1.5; z += (rnd() - .5) * 1.5; g.lineTo(P(x), P(z)); } g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = (rnd() - .5) * 60, z = (rnd() - .5) * 60, r = .4 + rnd() * .8; for (let j = 0; j < 14; j++) { g.globalAlpha = .22; g.fillStyle = '#3d0c0a'; g.beginPath(); g.arc(P(x + (rnd() - .5) * r * 2), P(z + (rnd() - .5) * r * 2), r * rnd() * .6 * k, 0, 7); g.fill(); } } g.globalAlpha = 1;
  });
}

function car(k, paint) {
  k.box(paint, 1.78, .5, 4.1, 0, .62, 0); k.box(paint, 1.6, .16, 1.15, 0, .93, 1.38, { rx: .07 }); k.box(paint, 1.62, .14, .85, 0, .93, -1.6); k.box('#0c1114', 1.5, .48, 1.9, 0, 1.1, -.2); k.box(paint, 1.42, .08, 1.45, 0, 1.36, -.28); for (const x of [-.74, .74]) for (const z of [-1.1, -.15, .72]) k.box(paint, .07, .5, .09, x, 1.1, z, { rx: z > .5 ? -.45 : 0 });
  for (const x of [-.82, .82]) for (const z of [-1.3, 1.3]) k.rod('#111214', .36, .36, .24, x, .36, z, 14, { rz: PI / 2 }).rod('#6b6d70', .17, .17, .26, x, .36, z, 10, { rz: PI / 2 }); k.box('#5a5c5e', 1.84, .14, .14, 0, .5, 2.08).box('#5a5c5e', 1.84, .14, .14, 0, .5, -2.08); for (const x of [-.62, .62]) k.box('#b8b49c', .3, .16, .06, x, .7, 2.05).box('#5a1512', .3, .13, .06, x, .72, -2.06); k.box('#141517', .9, .15, .05, 0, .68, 2.06);
}

export function buildTown(scene, { low }) {
  const core = new Kit(), coreGlow = new Kit(), original = new Kit(), originalGlow = new Kit(), dark = [], uniforms = { t: { value: 0 }, daylight: { value: 0 }, overcast: { value: 0 } }; scene.fog = new T.FogExp2(FOG, .0165); scene.background = new T.Color(FOG);
  let kit = original, glow = originalGlow;
  const roundOnly = new T.Group();
  scene.add(roundOnly);
  const ground = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: groundTex(low ? 1536 : 3072) })); ground.receiveShadow = true; scene.add(ground);
  const beyond = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#1a2316' })); beyond.position.y = -.03; scene.add(beyond);
  const windowAt = (x, y, z, ry, w = 1, h = 1.3, lit = false) => kit.at(x, y, z, ry, (k) => { k.box('#b7ad94', w + .22, .1, .12, 0, h / 2 + .06, .03).box('#b7ad94', w + .3, .12, .2, 0, -h / 2 - .06, .06); for (const e of [-1, 1]) k.box('#b7ad94', .1, h, .12, e * (w / 2 + .05), 0, .03); if (lit) { glow.at(x, y, z, ry, (g) => g.box('#ffb34d', w, h, .02, 0, 0, .012)); k.box('#6d5a3a', .05, h, .05, 0, 0, .04).box('#6d5a3a', w, .05, .05, 0, .05, .04); } else { k.box('#07090b', w, h, .03, 0, 0, .01); for (let i = 0; i < 3; i++) k.box('#5b4a33', w + .35, .19, .05, 0, (i - 1) * h * .32, .09, { rz: (rnd() - .5) * .3 }); } });
  const gable = (x, z, w, d, y, up, color, along, wall) => { const alongX = along === 'x', L = (alongX ? w : d) + .9, S = (alongX ? d : w) / 2 + .45, a = Math.atan2(up, S), l = Math.hypot(S, up); kit.at(x, y, z, alongX ? 0 : PI / 2, (k) => { for (const e of [-1, 1]) k.box(color, L, .16, l + .1, 0, up / 2 + .04, e * S / 2, { rx: e * a, pat: 3 }); k.box(color, L, .16, .3, 0, up + .06, 0); const s = new T.Shape([new T.Vector2(-S + .45, 0), new T.Vector2(S - .45, 0), new T.Vector2(0, up * (S - .45) / S)]), g = new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); for (const e of [-1, 1]) k.add(wall, g, e * (L / 2 - .5), 0, 0, { ry: PI / 2, pat: 1 }); }); };

  // houses with porches, boarded windows and chimneys
  HOUSES.forEach((b, n) => {
    kit.box('#4a4844', b.w + .2, .5, b.d + .2, b.x, .25, b.z, { pat: 2 }).box(b.wall, b.w, b.h, b.d, b.x, b.h / 2, b.z, { pat: 1 }); for (const a of [-1, 1]) for (const c of [-1, 1]) kit.box('#a39b86', .22, b.h, .22, b.x + a * b.w / 2, b.h / 2, b.z + c * b.d / 2); gable(b.x, b.z, b.w, b.d, b.h, 2.3, b.roof, b.gable, b.wall); kit.box('#5d3a30', .8, 2.6, .8, b.x + b.w * .28, b.h + 1.6, b.z - b.d * .1, { pat: 2 });
    const front = { s: 0, w: -PI / 2, n: PI, e: PI / 2 }[b.door], turned = b.door === 'w' || b.door === 'e', deep = (turned ? b.w : b.d) / 2, wide = turned ? b.d : b.w;
    kit.at(b.x, 0, b.z, front, (k) => { k.box('#3a2418', 1.1, 2.2, .1, 0, 1.45, deep + .02).box('#b7ad94', 1.4, .14, .16, 0, 2.62, deep + .04).box('#9b7a35', .08, .08, .1, .38, 1.4, deep + .1).box('#59503f', wide * .8, .16, .5, 0, 2.95, deep + .28, { rx: .25, pat: 3 }).box('#4a4844', 1.8, .2, .55, 0, .1, deep + .25); });
    for (const [a, lit] of [[-1, n % 2 === 0], [1, false]]) { const f = new T.Vector3(a * wide * .31, 1.75, deep + .01).applyAxisAngle(new T.Vector3(0, 1, 0), front); windowAt(b.x + f.x, f.y, b.z + f.z, front, 1.1, 1.3, lit); const u = new T.Vector3(a * wide * .27, 4.1, deep + .01).applyAxisAngle(new T.Vector3(0, 1, 0), front); windowAt(b.x + u.x, u.y, b.z + u.z, front, .9, 1.1, !lit && n !== 1); }
    for (const e of [-1, 1]) { const f = new T.Vector3(e * wide / 2 + e * .01, 2, 0).applyAxisAngle(new T.Vector3(0, 1, 0), front); windowAt(b.x + f.x, f.y, b.z + f.z, front + e * PI / 2, 1, 1.3, false); }
  });

  // the church with its tower and the graveyard beside it
  { const c = CHURCH, t = c.tower; kit.box('#6d6a62', c.w, c.h, c.d, c.x, c.h / 2, c.z, { pat: 2 }); gable(c.x, c.z, c.w, c.d, c.h, 3.8, '#2a2c33', 'z', '#6d6a62'); kit.box('#74716a', t.w, t.h, t.w, t.x, t.h / 2, t.z, { pat: 2 }).box('#4d4a45', t.w + .5, .35, t.w + .5, t.x, t.h, t.z).box('#4d4a45', t.w + .3, .3, t.w + .3, t.x, t.h * .6, t.z).add('#24262d', new T.ConeGeometry(3.3, 6.5, 4).rotateY(PI / 4), t.x, t.h + 3.4, t.z, { pat: 3 }).box('#97834e', .14, 1.7, .14, t.x, t.h + 7.2, t.z).box('#97834e', .9, .14, .14, t.x, t.h + 7.4, t.z);
    for (const e of [0, 1, 2, 3]) kit.at(t.x, t.h - 2, t.z, e * PI / 2, (k) => { k.box('#08090b', 1.5, 2.2, .06, 0, 0, t.w / 2).box('#3b3833', 1.5, .1, .1, 0, .3, t.w / 2 + .03).box('#3b3833', 1.5, .1, .1, 0, -.4, t.w / 2 + .03); });
    kit.at(t.x, 0, t.z + t.w / 2, 0, (k) => { k.box('#3a2418', 2, 3, .14, 0, 1.6, .03).box('#1b110b', .06, 3, .16, 0, 1.6, .04).box('#8b887e', 2.6, .3, .35, 0, 3.2, .1).box('#8b887e', .3, 3.2, .3, -1.2, 1.6, .1).box('#8b887e', .3, 3.2, .3, 1.2, 1.6, .1).box('#55524c', 3, .2, 1, 0, .1, .5); }); glow.add('#e8743a', new T.CircleGeometry(.85, 24), t.x, 5.6, t.z + t.w / 2 + .03); kit.add('#3b3833', new T.TorusGeometry(.9, .1, 6, 24), t.x, 5.6, t.z + t.w / 2 + .05); for (let i = 0; i < 4; i++) kit.box('#3b3833', 1.8, .06, .06, t.x, 5.6, t.z + t.w / 2 + .06, { rz: i * PI / 4 });
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const z = c.z - 5.6 + i * 3.6; kit.box('#5d5a53', .7, 5.4, .6, c.x + e * (c.w / 2 + .3), 2.7, z + 1.8, { pat: 2 }); glow.box(i % 2 ? '#7a2c4a' : '#2c5f7a', .03, 2.6, .9, c.x + e * (c.w / 2 + .02), 3.4, z); kit.box('#3b3833', .08, .08, 1, c.x + e * (c.w / 2 + .05), 3.6, z).box('#3b3833', .08, 2.7, .08, c.x + e * (c.w / 2 + .05), 3.4, z); }
    GRAVES.forEach(([x, z, n], i) => kit.at(x, 0, z, (rnd() - .5) * .3, (k) => { const s = ['#6e7270', '#5f6466', '#7a786d', '#565c5a'][n]; k.box('#2d2418', 1, .14, 1.9, 0, .04, 1.05); if (n === 1) k.box(s, .16, 1.25, .16, 0, .62, 0).box(s, .75, .16, .16, 0, .88, 0); else { k.box(s, .8, .75, .18, 0, .38, 0, { rx: (rnd() - .6) * .2 }); if (n !== 3) k.add(s, new T.CylinderGeometry(.4, .4, .18, 16, 1, false, 0, PI).rotateX(-PI / 2).rotateZ(0), 0, .74, 0, { rz: PI / 2 - PI / 2 }); } if (i % 5 === 0) k.box('#1b140d', .9, .5, 1.6, 0, -.19, 1.05); }));
    for (let i = 0; i < 17; i++) for (const z of [-33.6]) kit.box('#17191c', .06, 1.3, .06, -20.4 + i * .85, .65, z); }

  // the diner, its sign still buzzing
  { const b = DINER; kit.box('#7c8b8d', b.w, b.h, b.d, b.x, b.h / 2, b.z).box('#8c2f28', b.w + .1, .5, b.d + .1, b.x, 1.05, b.z).box('#c4c2b4', b.w + .3, .35, b.d + .3, b.x, b.h + .1, b.z).box('#8c2f28', b.w + .5, .16, 1.3, b.x, 3.1, b.z - b.d / 2 - .6); for (let i = 0; i < 5; i++) { const x = b.x - 6.3 + i * 2.9; if (i === 1) { kit.box('#23282b', 1.2, 2.4, .08, x, 1.3, b.z - b.d / 2 - .02).box('#b9b7a8', .06, .7, .1, x + .4, 1.3, b.z - b.d / 2 - .08); continue; } windowAt(x, 1.95, b.z - b.d / 2 - .01, PI, 2, 1.3, i === 3); } windowAt(b.x - 4, 2, b.z + b.d / 2 + .01, 0, 1.4, 1, false); kit.box('#2f3234', 1.1, 2.2, .08, b.x + 3, 1.1, b.z + b.d / 2 + .02).box('#4c5052', 1.8, .9, 1.4, b.x + 5.5, b.h + .7, b.z).box('#30403a', 2.1, 1.3, 1.2, b.x + 5.6, .65, b.z + b.d / 2 + .7); }
  // the garage with its canopy and pumps
  { const b = GARAGE, c = b.canopy; kit.box('#8b8672', b.w, b.h, b.d, b.x, b.h / 2, b.z, { pat: 2 }).box('#2f5d58', b.w + .3, .6, b.d + .3, b.x, b.h, b.z).box('#3d4346', .1, 3, 3.6, b.x + b.w / 2 + .02, 1.5, b.z - 2.6); for (let i = 0; i < 6; i++) kit.box('#2c3134', .14, .05, 3.6, b.x + b.w / 2 + .03, .4 + i * .5, b.z - 2.6); kit.box('#23282b', .1, 2.2, 1.1, b.x + b.w / 2 + .02, 1.1, b.z + 4); windowAt(b.x + b.w / 2 + .01, 1.9, b.z + 2.1, PI / 2, 1.5, 1.2, true);
    kit.box('#a8a594', c.w, .45, c.d, c.x, c.h + .2, c.z).box('#2f5d58', c.w + .1, .16, c.d + .1, c.x, c.h + .2, c.z); for (const a of [-1, 1]) for (const e of [-1, 1]) kit.box('#8f8c80', .3, c.h, .3, c.x + a * (c.w / 2 - .5), c.h / 2, c.z + e * (c.d / 2 - .5)); kit.box('#6a6c6a', 5, .16, 1.7, c.x, .08, c.z); for (const e of [-1.7, 1.7]) { kit.box('#a83a2c', .6, 1.5, .95, c.x + e, .85, c.z).box('#d0ccb8', .64, .4, .7, c.x + e, 1.3, c.z).rod('#16181a', .03, .03, 1, c.x + e + .34, .9, c.z + .4, 6); } glow.box('#dff1ff', 1.6, .04, .3, c.x - 2, c.h - .04, c.z); }
  kit = core;
  glow = coreGlow;
  // the water tower
  kit.at(TOWER.x, 0, TOWER.z, 0, (k) => { for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod('#4d3f36', .11, .13, 9.2, a * 1.55, 4.6, b * 1.55, 6, { rz: a * .03, rx: -b * .03 }); for (const y of [2.6, 5.6, 8.6]) for (const e of [-1, 1]) k.box('#4d3f36', 3.2, .1, .1, 0, y, e * 1.6).box('#4d3f36', .1, .1, 3.2, e * 1.6, y, 0); k.rod('#6d4b3a', 2.3, 2.3, 3.2, 0, 10.8, 0, 18, { pat: 1 }).add('#3b3130', new T.ConeGeometry(2.6, 1.3, 18), 0, 13, 0); });
  // the fountain in the middle of the crossing, dry, with an angel
  kit.rod('#66665f', 1.95, 2.05, .75, 0, .38, 0, 20).rod('#101614', 1.7, 1.7, .05, 0, .76, 0, 20).rod('#737169', .5, .7, 1.9, 0, .95, 0, 12).rod('#7d7b72', .62, .5, .2, 0, 1.95, 0, 12).add('#86847a', new T.ConeGeometry(.42, 1.35, 10), 0, 2.7, 0).ball('#86847a', .19, 0, 3.5, 0); for (const e of [-1, 1]) kit.add('#86847a', new T.ConeGeometry(.3, 1.5, 4), e * .45, 3.1, -.16, { rz: -e * .5, s: [1, 1, .25] }).add('#86847a', new T.CapsuleGeometry(.07, .5, 4, 8), e * .2, 3, .24, { rx: -1.1, rz: e * .3 });
  for (const [x, z, turn, paint] of CARS) original.at(x, 0, z, turn, (k) => car(k, paint));
  for (const [x, z, s] of CRATES) original.at(x, s / 2, z, 0, (k) => { k.box('#6a5136', s, s, s, 0, 0, 0, { pat: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('#4b3825', .1, s + .02, .1, a * (s / 2 - .04), 0, b * (s / 2 - .04)).box('#4b3825', s + .02, .1, .1, 0, a * (s / 2 - .04), b * (s / 2 - .04)); });

  // street lamps, and barrels with fire in them
  const lamps = [], cone = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;void main(){float a=pow(abs(dot(normalize(n),normalize(v))),2.)*u.y*u.y;gl_FragColor=vec4(1.,.66,.3,a*.16);}' });
  for (const [x, z, on] of LAMPS) { const tx = x > 0 ? -1 : 1; kit.rod('#1d2326', .07, .1, 5.2, x, 2.6, z, 8).rod('#1d2326', .16, .2, .5, x, .25, z, 8).box('#1d2326', 1.2, .08, .08, x + tx * .55, 5.15, z).box('#2a3135', .6, .14, .3, x + tx * 1.05, 5.08, z); if (!on) continue; glow.box('#ffc67a', .46, .05, .22, x + tx * 1.05, 5, z); const m = new T.Mesh(new T.CylinderGeometry(.25, 2.5, 5, 24, 1, true), cone); m.position.set(x + tx * 1.05, 2.5, z); m.renderOrder = 3; scene.add(m); const l = new T.PointLight('#ffa54f', 46, 17, 1.7); l.position.set(x + tx * 1.05, 4.6, z); scene.add(l); lamps.push({ l, m, power: 46, bad: lamps.length === 2 }); }
  const flame = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms, vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vec2(u.x*2.-1.,u.y);p.x+=(n(vec2(p.x*2.+s,u.y*3.-t*2.6))-.5)*.8*u.y;float w=.62*(1.-u.y)*smoothstep(0.,.12,u.y+.05),a=smoothstep(w,w*.25,abs(p.x))*(.55+.6*n(vec2(p.x*4.,u.y*5.-t*4.)));a*=smoothstep(1.,.86,u.y);gl_FragColor=vec4(mix(vec3(1.,.25,.03),vec3(1.,.85,.4),a*(1.-u.y)),a);}` });
  for (const [x, z] of FIRES) { kit.rod('#5a3524', .36, .33, .95, x, .48, z, 14).rod('#2b1810', .38, .38, .06, x, .3, z, 14).rod('#2b1810', .38, .38, .06, x, .7, z, 14); for (const r of [0, PI / 2]) { const f = new T.Mesh(new T.PlaneGeometry(.95, 1.5), flame); f.position.set(x, 1.55, z); f.rotation.y = r; f.renderOrder = 3; scene.add(f); } const l = new T.PointLight('#ff7a2a', 26, 13, 1.7); l.position.set(x, 1.9, z); scene.add(l); lamps.push({ l, power: 26, fire: true }); }

  // bare trees in town, black pines all round
  const branch = (k, x, y, z, l, r, rx, rz, n) => { const q = new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), d = new T.Vector3(0, l, 0).applyQuaternion(q), g = new T.CylinderGeometry(r * .62, r, l, 6).translate(0, l / 2, 0).applyQuaternion(q); k.add('#2b241e', g, x, y, z); if (n) for (let i = 0; i < 3; i++) branch(k, x + d.x * (.72 + i * .13), y + d.y * (.72 + i * .13), z + d.z * (.72 + i * .13), l * (.55 + rnd() * .2), r * .55, rx + (rnd() - .5) * 1.7, rz + (rnd() - .5) * 1.7, n - 1); };
  for (const [x, z, s] of TREES) branch(original, x, 0, z, 2.6 * s, .24 * s, 0, .05, 3);
  { const k = new Kit(); k.rod('#1c1712', .14, .2, 1.6, 0, .8, 0, 6); for (let i = 0; i < 4; i++) k.add(i % 2 ? '#101a14' : '#14201a', new T.ConeGeometry(1.75 - i * .38, 2.6, 7), 0, 2.2 + i * 1.45, 0, { ry: i }); const N = low ? 110 : 190, trees = new T.InstancedMesh(k.geometry(), new T.MeshLambertMaterial({ vertexColors: true }), N), M = new T.Matrix4(); for (let i = 0; i < N; i++) { const a = i / N * PI * 2 * 3, r = 39 + (i % 3) * 5 + rnd() * 4, far = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), s = .95 + rnd() * .8; M.compose(new T.Vector3(Math.cos(a) * r / far, 0, Math.sin(a) * r / far), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6), new T.Vector3(s, s * (.9 + rnd() * .5), s)); trees.setMatrixAt(i, M); } trees.frustumCulled = false; roundOnly.add(trees); }
  kit = original;
  // the fence round the town: posts and wire
  for (let i = -HALF; i <= HALF; i += 3) for (const e of [-1, 1]) kit.box('#3f3527', .16, 2.4, .16, i, 1.2, e * (HALF - .3)).box('#3f3527', .16, 2.4, .16, e * (HALF - .3), 1.2, i); for (const y of [.6, 1.3, 2]) for (const e of [-1, 1]) kit.box('#4a4136', HALF * 2, .11, .05, 0, y, e * (HALF - .3)).box('#4a4136', .05, .11, HALF * 2, e * (HALF - .3), y, 0);

  const paint = townPaint(), lights = new T.MeshBasicMaterial({ vertexColors: true });
  for (const [parts, lit, parent] of [[core, coreGlow, scene], [original, originalGlow, roundOnly]]) {
    const town = new T.Mesh(parts.geometry(), paint);
    town.castShadow = town.receiveShadow = true;
    parent.add(town, new T.Mesh(lit.geometry(), lights));
  }

  // boards that say what you can buy
  const icons = { shotgun: ['SHOTGUN', '#ffb14a'], rifle: ['RIFLE', '#ff7b5a'], ammo: ['AMMO', '#7fd6ff'], health: ['TOUGHER', '#8dff9a'] }, boards = SHOPS.map((s) => { const [word, color] = icons[s.kind], t = canvasTex(512, 256, (g) => { g.fillStyle = '#0b0f10'; g.fillRect(0, 0, 512, 256); g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(12, 12, 488, 232); g.fillStyle = color; g.textAlign = 'center'; g.font = '900 88px "Arial Narrow",Impact,sans-serif'; g.fillText(word, 256, 122, 440); g.font = '700 62px "Arial Narrow",Arial,sans-serif'; g.fillStyle = '#f2ead6'; g.fillText(s.cost + ' points', 256, 206, 440); }), m = new T.Mesh(new T.BoxGeometry(1.5, .75, .06), [0, 1, 2, 3, 4, 5].map((i) => new T.MeshBasicMaterial(i === 4 ? { map: t } : { color: '#15191a' }))); m.position.set(s.x, 1.75, s.z); m.rotation.y = s.yaw; scene.add(m); const post = new T.Mesh(new T.BoxGeometry(.09, 1.5, .09), new T.MeshLambertMaterial({ color: '#4a3a28' })); post.position.y = -1; m.add(post); return m; });
  { const t = canvasTex(1024, 256, (g) => { g.shadowColor = '#ff3b5e'; g.shadowBlur = 34; g.fillStyle = '#ffd3da'; g.font = '900 190px "Arial Narrow",Impact,sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) g.fillText('DINER', 512, 196); }), m = new T.Mesh(new T.PlaneGeometry(6, 1.5), new T.MeshBasicMaterial({ map: t, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(DINER.x, DINER.h + 1.1, DINER.z - DINER.d / 2); m.rotation.y = PI; scene.add(m); const l = new T.PointLight('#ff3b5e', 16, 12, 1.7); l.position.set(DINER.x, DINER.h + .9, DINER.z - DINER.d / 2 - 1.2); scene.add(l); lamps.push({ l, m, power: 16, bad: true }); }

  // night sky: a big moon, thin cloud and stars
  const sky = new T.Mesh(new T.SphereGeometry(150, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;uniform float daylight;uniform float overcast;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 e=normalize(d),m=normalize(vec3(.45,.42,-.79));float y=max(e.y,0.),k=dot(e,m);vec3 c=mix(vec3(.034,.074,.09),vec3(.01,.02,.045),smoothstep(0.,.55,y));vec2 q=e.xz/(y+.18);float cl=n(q*1.3+t*.01)*.6+n(q*3.1-t*.014)*.3+n(q*7.)*.1;c+=vec3(.55,.68,.8)*exp(-(1.-k)*38.)*.35;float disc=smoothstep(.9983,.9986,k);vec2 s=(e-m*k).xy*17.;c=mix(c,vec3(.93,.94,.84)*(.75+.25*n(s*2.+4.)),disc);vec2 gp=e.xz/(y+.3)*70.,g=floor(gp);c+=step(.994,h(g))*smoothstep(.22,.05,length(fract(gp)-.5))*1.6*smoothstep(.12,.5,y)*(.35+.3*sin(t*2.+h(g)*50.))*(1.-disc);c=mix(c,vec3(.05,.085,.11)+vec3(.2,.24,.27)*exp(-(1.-k)*9.),smoothstep(.5,.85,cl)*.75*smoothstep(0.02,.25,y));vec3 day=mix(vec3(.57,.70,.76),vec3(.14,.36,.66),smoothstep(0.,.82,y));day=mix(day,vec3(.83,.88,.90),smoothstep(.56,.81,cl)*.58*smoothstep(.02,.25,y));vec3 cloud=mix(vec3(.29,.33,.33),vec3(.075,.103,.118),smoothstep(0.,.89,y));
cloud*=.66+.42*cl;
cloud=mix(cloud,vec3(.090,.118,.132)*(.7+.3*cl),1.-daylight);
gl_FragColor=vec4(mix(mix(c,day,daylight),cloud,overcast),1.);
#include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const ambient = new T.HemisphereLight('#8fb0d6', '#2c3226', 1.9); scene.add(ambient); const moon = new T.DirectionalLight('#a9c4ff', 2.1); moon.castShadow = !low; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .05; scene.add(moon, moon.target);
  const nightFog = new T.Color(FOG), dayFog = new T.Color('#9fb6c4');
  const moonColor = new T.Color('#a9c4ff'), sunColor = new T.Color('#fff0cc');
  const ashFog = new T.Color('#596764'), gloomFog = new T.Color('#202a2e'), coldOvercast = new T.Color('#b0bec0');
  const clearSkyLight = new T.Color('#8fb0d6'), cloudLight = new T.Color('#a4b4b6');
  return { boards, roundOnly, beyond, step(t, p, daylight = 0, overcast = false) {
    uniforms.t.value = t;
    uniforms.daylight.value = daylight;
    uniforms.overcast.value = Number(overcast);
    ambient.color.copy(overcast ? cloudLight : clearSkyLight);
    ambient.intensity = overcast ? 1.55 + daylight * .47 : 1.9 + daylight * .65;
    moon.color.copy(moonColor).lerp(overcast ? coldOvercast : sunColor, daylight);
    moon.intensity = overcast ? 1.30 + daylight * .36 : 2.1 + daylight * 1.1;
    scene.fog.color.copy(overcast ? gloomFog : nightFog).lerp(overcast ? ashFog : dayFog, daylight);
    scene.fog.density = overcast ? .021 - daylight * .003 : .0165 - daylight * .006; sky.position.set(p.x, 0, p.z); const s = 52 / 1024 * 8, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s; moon.position.set(x + 27, 32, z - 47); moon.target.position.set(x, 0, z); for (const o of lamps) { const k = o.fire ? .8 + .2 * Math.sin(t * 11 + o.power) * Math.sin(t * 7.3) + .1 * Math.sin(t * 23) : o.bad ? (Math.sin(t * 1.7) + Math.sin(t * 4.1) > -1.1 || Math.sin(t * 47) > .2 ? 1 : .12) : 1; o.l.intensity = o.power * k * (o.fire ? 1 : 1 - daylight * .88); if (o.m) o.m.visible = k > .3 && daylight < .55; } } };
}
