import * as T from '../vendor/three.module.js';
import { colorsFor } from './campaign.js';

const ellipsoid = new T.SphereGeometry(.5, 14, 10);
const box = new T.BoxGeometry(1, 1, 1);
const capsule = new T.CapsuleGeometry(.5, .5, 5, 12);
const palette = { trousers: '#333d3d', boot: '#282724', strap: '#403b32', seam: '#d6b98d' };

// Each generated character uses the same joint hierarchy. Accessories are
// attached to the joint that carries them, including hats and torso gear.
export function character(look = {}) {
  const visuals = colorsFor(look);
  const root = new T.Group();
  const materials = new Map();
  const material = (key, color) => {
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness: .86 }));
    return materials.get(key);
  };
  function shape(parent, key, color, size, pos, geometry = ellipsoid) {
    const mesh = new T.Mesh(geometry, material(key, color));
    mesh.scale.set(...size); mesh.position.set(...pos); parent.add(mesh);
    return mesh;
  }
  function bone(parent, name, x, y, z) {
    const joint = new T.Bone(); joint.name = name; joint.position.set(x, y, z);
    parent.add(joint); return joint;
  }
  const width = [.9, 1, 1.13][look.body ?? 1] ?? 1;
  const height = [1.03, 1, .97][look.body ?? 1] ?? 1;
  root.scale.y = height;
  const hips = bone(root, 'hips', 0, .91, 0);
  const torso = bone(hips, 'spine', 0, .02, 0);
  const head = bone(torso, 'neck', 0, .54, 0);
  const jacket = visuals.outfit, skin = visuals.skin, hair = visuals.hair;
  shape(hips, 'trousers', palette.trousers, [.35 * width, .24, .24], [0, -.025, 0]);
  shape(torso, 'jacket', jacket, [.46 * width, .39, .27], [0, .24, 0], capsule);
  shape(torso, 'zip', palette.seam, [.014, .38, .008], [0, .25, .134], box);
  for (const side of [-1, 1]) shape(torso, 'pockets', '#50473c', [.1, .086, .035], [side * .105 * width, .18, .128], box);
  shape(head, 'skin', skin, [.112, .16, .11], [0, .01, 0]);
  const faceWidth = [.20, .225, .19][look.face ?? 0] ?? .2;
  shape(head, 'skin', skin, [faceWidth, .259, .209], [0, .178, .025]);
  shape(head, 'skin', skin, [faceWidth * .76, .097, .168], [0, .105, .052]);
  shape(head, 'skin', skin, [.042, .06, .044], [0, .16, .121]);
  const eyes = [], brows = [];
  for (const side of [-1, 1]) {
    shape(head, 'skin', skin, [.035, .059, .039], [side * faceWidth * .49, .164, .016]);
    shape(head, 'eye-white', '#e8e6db', [.051, .021, .015], [side * .047, .19, .111]);
    eyes.push(shape(head, 'iris', '#493f31', [.017, .018, .008], [side * .047, .188, .12]));
    const brow = shape(head, 'hair', hair, [.055, .011, .014], [side * .045, .214, .108]);
    brow.rotation.z = -side * .12; brows.push(brow);
  }
  const mouth = shape(head, 'mouth', '#603e38', [.068, .014, .009], [0, .124, .129]);
  shape(head, 'hair', hair, [faceWidth * 1.07, .12, .22], [0, .266, -.003]);
  if (look.hairStyle === 1) {
    shape(head, 'hair', hair, [.14, .064, .18], [-.052, .298, .038]).rotation.z = -.24;
  } else if (look.hairStyle === 2) {
    shape(head, 'hair', hair, [.075, .17, .083], [0, .174, -.115]).rotation.x = -.27;
  }
  if (look.gear === 1) {
    shape(head, 'hat', '#656552', [.255, .118, .242], [0, .284, -.007]);
    shape(head, 'hat', '#656552', [.265, .062, .25], [0, .247, -.008]);
  } else if (look.gear === 2) {
    for (const side of [-1, 1]) shape(torso, 'vest', '#797052', [.126, .3, .065], [side * .125 * width, .32, .125], capsule);
  } else {
    shape(torso, 'pack', '#57493e', [.31, .295, .196], [0, .28, -.217], capsule);
    shape(torso, 'strap', palette.strap, [.24, .11, .07], [0, .22, -.342], capsule);
    for (const side of [-1, 1]) shape(torso, 'strap', palette.strap, [.035, .347, .027], [side * .126 * width, .316, .107], capsule);
  }
  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const arm = bone(torso, side < 0 ? 'arm.L' : 'arm.R', side * .248 * width, .444, .006);
    const elbow = bone(arm, 'elbow', 0, -.265, 0);
    shape(arm, 'jacket', jacket, [.145, .181, .14], [0, -.13, 0], capsule);
    shape(elbow, 'jacket', jacket, [.108, .15, .108], [0, -.1, 0], capsule);
    shape(elbow, 'skin', skin, [.078, .112, .072], [0, -.229, .003]);
    arms.push({ arm, elbow, side });
    const thigh = bone(hips, side < 0 ? 'leg.L' : 'leg.R', side * .105 * width, -.035, 0);
    const knee = bone(thigh, 'knee', 0, -.4, 0);
    shape(thigh, 'trousers', palette.trousers, [.168, .28, .165], [0, -.178, 0], capsule);
    shape(knee, 'trousers', palette.trousers, [.124, .238, .13], [0, -.157, 0], capsule);
    shape(knee, 'boot', palette.boot, [.129, .127, .235], [0, -.398, .05], capsule);
    legs.push({ thigh, knee });
  }
  const marks = [
    shape(head, 'mottle', '#738272', [.043, .061, .012], [-.062, .135, .117]),
    shape(head, 'mottle', '#738272', [.032, .069, .013], [.069, .214, .107]),
    shape(torso, 'grime', '#414238', [.09, .13, .012], [-.07, .26, .136]),
    shape(torso, 'tear', '#302d28', [.071, .041, .014], [.105, .375, .13], box),
    shape(torso, 'lining', '#aa9780', [.051, .01, .014], [.105, .395, .144], box),
  ];
  marks[3].rotation.z = -.29;
  marks[4].rotation.z = -.29;
  let turned = false;
  function infect(value) {
    turned = value;
    materials.get('skin').color.set(skin);
    materials.get('jacket').color.set(jacket);
    if (turned) {
      materials.get('skin').color.lerp(new T.Color('#a7b09a'), .69);
      materials.get('jacket').color.lerp(new T.Color('#565247'), .26);
    }
    materials.get('iris').color.set(turned ? '#a7bdaf' : '#493f31');
    materials.get('eye-white').color.set(turned ? '#d9dfd2' : '#e8e6db');
    marks.forEach((mark) => { mark.visible = turned; });
  }
  function pose(t, motion = 'idle') {
    const gait = motion === 'run' ? 1 : motion === 'walk' ? .62 : 0;
    const cycle = t * (motion === 'run' ? 11 : turned ? 5.1 : 7.1);
    hips.position.y = .91 + Math.abs(Math.sin(cycle)) * .032 * gait;
    torso.rotation.set(turned ? .2 : motion === 'run' ? .26 : .03, Math.sin(cycle) * .11 * gait, turned ? -.1 + Math.sin(cycle * .51) * .09 : 0);
    head.rotation.set(turned ? -.14 : .02 + Math.sin(t * 1.2) * .035, Math.sin(t * 1.15) * .16, turned ? .13 : .018);
    const blink = !turned && Math.sin(t * 2.4) > .993;
    eyes.forEach((eye, i) => { eye.scale.y = blink ? .003 : .018; brows[i].position.y = .214 + (turned ? 0 : Math.sin(t * 1.7 + i) * .006); });
    mouth.scale.y = turned ? .046 : .014 + (motion === 'run' ? .018 : 0);
    arms.forEach(({ arm, elbow, side }, i) => {
      const swing = Math.sin(cycle + i * Math.PI);
      arm.rotation.set((turned ? -.66 - i * .32 : 0) + swing * gait * (turned ? .28 : .65), 0, side * (turned ? .28 : .19));
      elbow.rotation.x = turned ? -.29 : -.14 - gait * .61;
      legs[i].thigh.rotation.x = motion === 'sit' ? -1.32 : -swing * gait * (turned && i === 1 ? .35 : .79);
      legs[i].knee.rotation.x = motion === 'sit' ? 1.39 : Math.max(0, Math.cos(cycle + i * Math.PI)) * gait * (turned && i === 1 ? .32 : .96);
    });
  }
  infect(false);
  return { root, head, pose, infect, dispose() { root.removeFromParent(); for (const entry of materials.values()) entry.dispose(); } };
}
