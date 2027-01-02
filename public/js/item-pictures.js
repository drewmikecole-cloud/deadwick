import * as T from '../vendor/three.module.js';
import { Kit } from './kit.js';
import { weaponGeometry } from './arms.js';
import { PALETTES } from './campaign.js';
import { GUNS } from './rules.js';
import { trinket } from './furnish.js';

const colors = ['#596b59', '#777a51', '#695e50'];
function itemGeometry({ id, kind, look }) {
  if (id.startsWith('gun:')) return weaponGeometry(id.slice(4));
  const k = new Kit(), turn = Math.PI / 2;
  if (id === 'bag' || id === 'wear' && look?.garment === undefined && look?.gear === 0) {
    const size = kind ?? 1, color = colors[size - 1] ?? colors[0], h = .32 + size * .055, w = .27 + size * .024;
    k.ball(color, 1, 0, h / 2, 0, [w / 2, h / 2, .11], 16)
      .box(color, w * .92, h * .72, .17, 0, h * .44, .02)
      .box('#424b38', w * .78, h * .33, .09, 0, h * .27, .12)
      .box('#ac9870', w * .62, .013, .012, 0, h * .42, .167)
      .box('#2e372e', .10, .02, .045, 0, h + .015, -.01);
    for (const x of [-.087, .087]) k.box('#333c31', .029, h * .75, .015, x, h * .47, .164);
  } else if (id === 'wear' && look?.garment === undefined && look?.gear === 1) {
    k.ball('#544c44', 1, 0, .10, 0, [.14, .124, .13], 16)
      .rod('#3b3836', .145, .145, .052, 0, .037, 0, 16);
  } else if (id === 'wear') {
    const style = look?.garment, vest = style === undefined, h = style === 1 ? .45 : .34;
    const color = vest ? '#666f51' : PALETTES.outfit[look?.outfit]?.[1] ?? '#637569';
    k.box(color, .25, h, .13, 0, .02 + h / 2, 0)
      .box('#323631', .012, h - .01, .012, 0, .02 + h / 2, .071);
    if (style === 0 || style === 1) k.ball(color, 1, 0, h + .044, -.032, [.085, .082, .071], 12)
      .ball('#383d37', 1, 0, h + .046, .022, [.056, .052, .018], 12);
    if (style === 2) k.box(color, .16, .05, .09, 0, h + .032, 0);
    for (const side of [-1, 1]) {
      if (!vest) k.box(color, .087, .31, .093, side * .154, h - .16, 0, { rz: side * .24 });
      k.box('#353a33', .077, .08, .015, side * .066, .123, .073);
    }
  } else if (id === 'food') {
    k.rod('#788449', .12, .12, .22, 0, .12, 0, 20)
      .rod('#c4c1a7', .127, .127, .023, 0, .237, 0, 20)
      .rod('#d5c79e', .121, .121, .072, 0, .105, 0, 20)
      .rod('#989d96', .124, .124, .016, 0, .013, 0, 20);
  } else if (id === 'water') {
    k.rod('#5c97b2', .085, .10, .24, 0, .125, 0, 18).rod('#6c9db3', .045, .085, .056, 0, .267, 0, 18)
      .rod('#d3e1dd', .096, .098, .065, 0, .115, 0, 18).rod('#dae5db', .046, .047, .04, 0, .31, 0, 16);
  } else if (id === 'firstaid' || id === 'kit') {
    k.box(id === 'firstaid' ? '#a9ae90' : '#9e583e', .39, .25, .16, 0, .14, 0)
      .box('#393b32', .15, .032, .055, 0, .28, 0);
    if (id === 'firstaid') k.box('#a63c36', .145, .045, .012, 0, .14, .086).box('#a63c36', .049, .145, .012, 0, .14, .088);
    else for (const x of [-.11,.11]) k.box('#b3a27d', .04, .04, .021, x, .21, .089);
  } else if (id === 'gas') {
    k.box('#a84e3d', .29, .34, .19, 0, .18, 0).box('#893f32', .22, .043, .043, -.022, .378, 0)
      .rod('#454943', .042, .042, .039, .105, .37, 0, 10);
    for (const side of [-1,1]) k.box('#773d32', .022, .23, .01, 0, .17, .098, { rz: side * .68 });
  } else if (id === 'bandage') {
    k.rod('#d2cbb4', .093, .093, .15, 0, .095, 0, 20, { rx: turn })
      .rod('#817965', .036, .036, .008, 0, .094, .079, 14, { rx: turn })
      .box('#ddd2b9', .16, .025, .14, .09, .023, .082, { ry: .3 });
  } else if (id === 'medicine' || id === 'pills') {
    k.rod(id === 'pills' ? '#bd7743' : '#58877d', .069, .069, .19, 0, .106, 0, 16)
      .rod('#e0dcca', .073, .073, .071, 0, .105, 0, 16).rod('#e2dfcf', .078, .078, .04, 0, .211, 0, 16);
  } else if (id === 'snack') {
    k.box('#b47a38', .34, .109, .065, 0, .073, 0, { rz: .15 })
      .box('#ede0aa', .148, .068, .008, -.015, .071, .036, { rz: .15 });
  } else if (['ammo', 'nines', 'rounds', 'shells', 'bolts'].includes(id)) {
    if (id !== 'bolts') k.box(id === 'shells' ? '#98443c' : '#676f45', .26, .13, .17, 0, .075, -.032)
      .box('#d5c59a', .12, .025, .008, -.015, .092, .055);
    const length = { nines: .084, shells: .136, rounds: .16, bolts: .36, ammo: .12 }[id];
    for (let i=0; i<3; i++) {
      const x = (i - 1) * .051;
      k.rod(id === 'shells' ? '#a64235' : '#b19255', .014, .014, length, x, .023, .102, 10, { rx: turn })
        .rod('#c2ac70', .016, .016, .018, x, .023, .103 + length / 2, 10, { rx: turn });
    }
  } else if (id === 'stone') {
    k.ball('#818681', .12, -.071, .073, 0, [1, .7, .8], 6)
      .ball('#a3a294', .083, .083, .045, .044, [1,.7,.85], 6);
  } else if (id === 'sticks') {
    for (let i = 0; i < 4; i++) k.rod(i % 2 ? '#80684c' : '#9d815e', .018, .025, .37 - i * .032,
      (i - 1.5) * .045, .04 + (i % 2) * .035, 0, 7, { rx: turn, rz: .1, ry: (i - 1) * .25 });
  } else if (id === 'parts') {
    k.box('#496951', .27, .018, .17, 0, .025, 0, { ry: .18 })
      .box('#363b3a', .104, .023, .076, .033, .045, .012)
      .rod('#667d79', .032, .032, .073, -.085, .065, -.033, 12);
    for (let i = 0; i < 6; i++) k.box('#c1a677', .013, .009, .043, -.073 + i * .032, .037, .067);
  } else if (id === 'metal') {
    for (let i = 0; i < 3; i++) k.box(['#778287', '#9b9f98', '#687879'][i], .34 - .037 * i, .025, .13,
      0, .025 + i * .03, (i - 1) * .055, { ry: (i - 1) * .23 });
  } else if (id === 'utensils') {
    k.rod('#7a8488', .112, .08, .057, -.047, .065, 0, 14)
      .rod('#4e585b', .092, .092, .011, -.047, .095, 0, 14)
      .box('#8c999b', .18, .023, .031, .091, .055, .06, { ry: -.38 })
      .ball('#a8aaa2', .039, .087, .024, -.095, [1.15,.28,.68], 10)
      .box('#929690', .121, .008, .015, .168, .023, -.089, { ry: .16 });
  } else if (id === 'machinery') {
    for (const [x, z, radius] of [[-.069, -.043, .105], [.087, .065, .074]]) {
      k.rod('#626d6d', radius, radius, .063, x, .038, z, 12)
        .rod('#343c3d', radius * .34, radius * .34, .012, x, .071, z, 10);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        k.box('#8b8e83', .043, .044, .041, x + Math.sin(a) * radius, .041, z + Math.cos(a) * radius, { ry: a });
      }
    }
  } else if (id === 'hardware') {
    k.box('#737b7d', .33, .026, .21, 0, .027, 0, { ry: .3 })
      .rod('#565d5c', .07, .07, .047, -.05, .059, .04, 8).rod('#9c8e6f', .043, .043, .058, .09, .055, -.034, 6)
      .box('#a8a194', .17, .024, .048, .04, .015, .127, { ry: .52 });
  } else {
    trinket(k, { wood: 'planks', cloth: 'rags' }[id] ?? id);
  }
  return k.geometry();
}

/** Render and cache inventory images on demand with the game's existing renderer. */
export function itemPictures(renderer) {
  const width = 144, height = 98, cache = new Map();
  const target = new T.WebGLRenderTarget(width, height, { colorSpace: T.SRGBColorSpace, samples: 4 });
  const pixels = new Uint8Array(width * height * 4), canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const context = canvas.getContext('2d'), image = context.createImageData(width, height);
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .01, 20);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .73 });
  const key = new T.DirectionalLight('#fff4dd', 2.7);
  key.position.set(-2, 3, 4);
  scene.add(key, new T.HemisphereLight('#d7e7ee', '#7c725e', 2));
  return (one) => {
    const id = one.id, cacheKey = id === 'bag' ? id + one.kind :
      id === 'wear' ? `wear:${one.look?.garment}:${one.look?.outfit}:${one.look?.gear}` : id;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const geometry = itemGeometry(one), mesh = new T.Mesh(geometry, material);
    const gun = id.startsWith('gun:') && GUNS[id.slice(4)];
    mesh.rotation.set(gun?.melee ? .12 : .18, gun && !gun.melee ? 1.31 : .46, gun?.melee ? -.82 : gun ? -.15 : -.07);
    mesh.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(mesh, true), center = bounds.getCenter(new T.Vector3()), size = bounds.getSize(new T.Vector3());
    mesh.position.sub(center);
    const half = Math.max(size.y, size.x * height / width) * .59;
    Object.assign(camera, { left: -half * width / height, right: half * width / height, top: half, bottom: -half });
    camera.position.set(0, 0, 5);
    camera.updateProjectionMatrix();
    scene.add(mesh);
    const previous = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), opacity = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setClearColor(color, opacity);
      mesh.removeFromParent();
      geometry.dispose();
    }
    for (let y = 0; y < height; y++) image.data.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
    context.putImageData(image, 0, 0);
    const src = canvas.toDataURL();
    cache.set(cacheKey, src);
    return src;
  };
}
