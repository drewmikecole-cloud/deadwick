import * as T from '../vendor/three.module.js';
import { colorsFor } from './campaign.js';
import { bodyMesh, ease } from './body-mesh.js';

const sphere = new T.SphereGeometry(.5, 24, 16);
const bevel = new T.BoxGeometry(1, 1, 1);
const chestPoint = (y) => .127 * Math.sqrt(Math.max(.12, 1 - ((y - 1.22) / .32) ** 2));

export function character(look = {}) {
  const { skin, hair, outfit } = colorsFor(look), build = look.body ?? 1;
  const garment = look.garment ?? 2;
  const wide = [.91, 1, 1.14][build] ?? 1;
  const height = [1.035, 1, .975][build] ?? 1;
  const root = new T.Group(), materials = new Map(), owned = [];
  const mat = (key, color) => {
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, roughness: .87 }));
    return materials.get(key);
  };
  function part(parent, key, color, scale, position, geometry = sphere) {
    const mesh = new T.Mesh(geometry, mat(key, color));
    mesh.position.set(...position); mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }
  function joint(parent, name, x, y, z = 0) {
    const bone = new T.Bone();
    bone.name = name; bone.position.set(x, y, z); parent.add(bone);
    return bone;
  }
  const hip = joint(root, 'pelvis', 0, .91);
  const torso = joint(hip, 'spine', 0, 0);
  const head = joint(torso, 'head', 0, .655, .01);
  head.scale.set(1.055, 1.035, 1.055);
  const limbs = [-1, 1].map((side) => {
    const suffix = side < 0 ? '.L' : '.R';
    const arm = joint(torso, 'shoulder' + suffix, side * .205 * wide, .515);
    const elbow = joint(arm, 'elbow' + suffix, side * .115, -.26);
    const wrist = joint(elbow, 'wrist' + suffix, side * .103, -.237);
    const thigh = joint(hip, 'thigh' + suffix, side * .096 * wide, -.016);
    const knee = joint(thigh, 'knee' + suffix, side * .017, -.424);
    const ankle = joint(knee, 'ankle' + suffix, side * .011, -.40);
    return { arm, elbow, wrist, thigh, knee, ankle, side };
  });
  const geometry = bodyMesh(build, garment).clone();
  owned.push(geometry);
  const xyz = geometry.attributes.position;
  const colors = new T.Float32BufferAttribute(new Float32Array(xyz.count * 3), 3);
  geometry.setAttribute('color', colors);
  const body = new T.SkinnedMesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
  materials.set('body', body.material);
  root.add(body);
  body.frustumCulled = false;
  root.updateMatrixWorld(true);
  body.bind(new T.Skeleton([hip, torso, ...limbs.flatMap(({ arm,elbow,wrist,thigh,knee,ankle }) => [arm,elbow,wrist,thigh,knee,ankle])]));
  root.scale.y = height;

  const outline = [[.183,.242,.197],[.197,.228,.199],[.171,.249,.191]][look.face ?? 0];
  const faceShape = sphere.clone();
  owned.push(faceShape);
  const face = faceShape.attributes.position;
  for (let i=0;i<face.count;i++) {
    const x=face.getX(i),y=face.getY(i),z=face.getZ(i);
    const jaw=y<-.13?(look.face===1?1.06:look.face===2?.82:.94):1;
    const nose=z>.17 ? Math.exp(-((x*x)/.011+(y+.01)**2/.019))*.17 : 0;
    face.setXYZ(i,x*jaw,y,z+nose);
  }
  faceShape.computeVertexNormals();
  const faceColors = new T.Float32BufferAttribute(new Float32Array(face.count * 3), 3);
  faceShape.setAttribute('color', faceColors);
  part(head,'face','#ffffff',outline,[0,.102,0],faceShape).material.vertexColors = true;
  for (const side of [-1,1]) {
    part(head,'skin',skin,[.031,.053,.031],[side*outline[0]*.49,.096,-.009]);
    part(head,'ear-shadow','#6b4036',[.015,.031,.012],[side*outline[0]*.56,.099,.002]);
  }
  const eyes=[], brows=[];
  const eyeHeight=look.face===2?.132:.128;
  for (const side of [-1,1]) {
    part(head,'socket','#705048',[.053,.024,.013],[side*.043,eyeHeight,.084]).rotation.z=side*.08;
    const eye = part(head,'white','#d8d7c7',[.043,.014,.012],[side*.043,eyeHeight,.09]);
    const pupil = part(head,'iris',look.hair===2?'#535f48':'#524138',[.013,.013,.009],[side*.041,eyeHeight,.097]);
    part(head,'pupil','#242628',[.005,.007,.005],[side*.041,eyeHeight,.102]);
    eyes.push({eye,pupil});
    brows.push(part(head,'hair',hair,[.05,.009,.013],[side*.044,eyeHeight+.023,.087]));
  }
  const mouth=part(head,'lip','#69463e',[.055,.013,.013],[0,.059,.097]);
  const teeth=part(head,'teeth','#b8ad93',[.034,.006,.006],[0,.066,.104]); teeth.visible=false;
  part(head,'hair',hair,[outline[0]*1.095,.133,.206],[0,.169,-.026]);
  if (look.hairStyle===1) {
    part(head,'hair',hair,[.151,.065,.177],[-.024,.203,.019]).rotation.z=-.27;
    part(head,'hair',hair,[.059,.1,.097],[-.063,.143,-.032]);
  } else if (look.hairStyle===2) {
    part(head,'hair',hair,[.10,.117,.099],[0,.085,-.116]).rotation.x=-.18;
    part(head,'hair',hair,[.05,.117,.071],[.081,.114,-.026]);
  }
  if (look.gear===1) {
    part(head,'cap','#444c41',[.203,.136,.218],[0,.182,-.016]);
    part(head,'cap-band','#515b48',[.207,.037,.218],[0,.147,-.012]);
  }
  // The hood sits behind the neck. Outerwear trims sit on the chest rather than floating in front of it.
  if (garment===0) part(torso,'hood',outfit,[.262,.201,.166],[0,.49,-.086]);
  if (garment===1) {
    part(torso,'collar',outfit,[.192,.123,.145],[0,.526,-.019]);
    part(torso,'storm-flap','#555b46',[.045,.408,.015],[.018,.254,.122],bevel);
  }
  const zipTone=garment===0?'#beb9a4':'#766755';
  function trim(name, color, points, radius) {
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points),16,radius,5);
    owned.push(tube);
    part(torso,name,color,[1,1,1],[0,0,0],tube);
  }
  trim('zip',zipTone,Array.from({length:9},(_,i)=>{
    const y=1.008+i*.052;
    return new T.Vector3(0,y-.91,chestPoint(y)+.009);
  }),.004);
  if (garment===0) {
    for (const side of [-1,1]) {
      part(torso,'cord','#d3ceba',[.007,.108,.009],[side*.053,.429,.127],bevel).rotation.z=side*.23;
      part(torso,'pocket',outfit,[.097,.07,.025],[side*.063,.197,.129]);
    }
  } else {
    for (const side of [-1,1]) part(torso,'pocket','#515346',[.093,.079,.027],[side*.086,.203,.12],bevel).rotation.y=side*.21;
  }
  if (look.gear===0) {
    part(torso,'pack','#534739',[.267,.374,.205],[0,.295,-.208]);
    part(torso,'pack-panel','#665746',[.23,.155,.106],[0,.218,-.286]);
    part(torso,'zip',zipTone,[.168,.011,.012],[0,.268,-.331],bevel);
    for (const side of [-1,1]) {
      const points=Array.from({length:12},(_,i)=>{
        const y=1.043+i*.033, x=side*(.101+i*.006)*wide;
        return new T.Vector3(x,y-.91,chestPoint(y)*Math.sqrt(Math.max(.32,1-(x/(.247*wide))**2))+.014);
      });
      points.push(new T.Vector3(side*.166*wide,.573,.015),new T.Vector3(side*.128*wide,.49,-.133));
      trim('strap','#343833',points,.015);
    }
  } else if (look.gear===2) {
    for (const side of [-1,1]) for (let i=0;i<2;i++) part(torso,'pouch','#66634c',[.073,.093,.047],[side*.096,.162+i*.12,.128],bevel);
  }

  const safeSkin=new T.Color(skin), cloth=new T.Color(outfit), pants=new T.Color('#394244'), boot=new T.Color('#35312b');
  const sick=new T.Color('#b2b6a1'), grime=new T.Color('#534b3c'), stain=new T.Color('#5c403d'), tone=new T.Color();
  let turned=false;
  function infect(value) {
    turned=value;
    mat('skin',skin).color.copy(safeSkin).lerp(sick,value?.68:0);
    for (const [name, material] of materials) if (['hood','collar','pocket'].includes(name)) material.color.copy(cloth).lerp(grime,value?.18:0);
    mat('iris').color.set(value?'#a8afa2':look.hair===2?'#535f48':'#524138');
    mat('white').color.set(value?'#d5d9cd':'#d8d7c7');
    mat('pupil').color.set(value?'#abb2a6':'#242628');
    mat('lip').color.set(value?'#4d3835':'#69463e');
    teeth.visible=value;
    for (let i=0;i<face.count;i++) {
      const x=face.getX(i),y=face.getY(i),z=face.getZ(i);
      const cheek=Math.exp(-((x+.34)**2*21+(y+.14)**2*12+(z-.41)**2*9));
      const temple=Math.exp(-((x-.4)**2*24+(y-.21)**2*18+(z-.27)**2*12));
      const patch=Math.sin(x*32+y*24)*Math.sin(z*24-y*19);
      tone.copy(safeSkin).lerp(value?sick:stain,value?.65:.11*(cheek+temple));
      if (value) tone.lerp(stain,Math.min(.61,(cheek+temple)*(.40+.18*patch)));
      faceColors.setXYZ(i,tone.r,tone.g,tone.b);
    }
    faceColors.needsUpdate=true;
    for (let i=0;i<xyz.count;i++) {
      const x=xyz.getX(i), y=xyz.getY(i), z=xyz.getZ(i), ax=Math.abs(x);
      const exposed=(y>1.50 && ax<.09) || (ax>.35*wide && y<.934 && y>.78);
      const trousers=y<(garment===1?.795:.928) && ax<.27;
      tone.copy(exposed?safeSkin:y<.175?boot:trousers?pants:cloth);
      const grain=Math.sin(x*41+y*22+z*37)*Math.sin(y*82-z*44);
      tone.multiplyScalar(.93+.10*grain+.045*Math.sin(y*17));
      if (value) {
        tone.lerp(exposed?sick:grime,exposed?.64:.12+.11*grain);
        const abrasion=Math.abs(y - (1.17 + x*.49)) < .031 + .012*grain && z > .085 && x > -.09 && x < .175;
        if (abrasion) tone.lerp(stain,.77);
      }
      colors.setXYZ(i,tone.r,tone.g,tone.b);
    }
    colors.needsUpdate=true;
  }
  function pose(t, motion='idle') {
    const seated=motion==='sit', aimed=motion==='aim', run=motion==='run', move=run||motion==='walk';
    const cycle=t*(run?11:turned?5.3:7.6);
    const reach = run ? .36 : .22;
    const extension = move ? Math.max(0, .82 - Math.sqrt(.823 ** 2 - (Math.sin(cycle) * reach) ** 2)) : 0;
    hip.position.y=seated?.554:.91-extension;
    torso.rotation.set(seated?-.025:turned?.18:run?.12:aimed?.045:.012, Math.sin(cycle)*.085*(move?1:0), turned?-.085+Math.sin(cycle*.5)*.045:0);
    head.rotation.set(turned?-.13:.017*Math.sin(t*1.42),aimed?0:Math.sin(t*1.02)*.125,turned?.105:.015);
    const blink=!turned && Math.sin(t*1.95)>.985;
    eyes.forEach(({eye,pupil},i)=>{
      eye.scale.y=blink?.002:.014; pupil.visible=!blink;
      brows[i].position.y=eyeHeight+.023+Math.sin(t*2+i)*.004;
      brows[i].rotation.z=(i===0?-1:1)*(turned?.25:.11);
    });
    mouth.scale.y=turned?.031:run?.018:.013;
    limbs.forEach(({arm,elbow,wrist,thigh,knee,ankle,side},i)=>{
      const phase=cycle+i*Math.PI, stride=Math.sin(phase), lift=Math.max(0,Math.cos(phase));
      arm.rotation.set(aimed?-.99:seated?-.47:turned?-.59-i*.25:move?stride*(run?.66:.39):.014*Math.sin(t*2),0, aimed?-side*.21:-side*(seated?.17:.05));
      elbow.rotation.x=aimed?-.77:seated?-.56:turned?-.21:run?-.86:move?-.44:-.13;
      wrist.rotation.x=aimed?.20:0;
      if (seated) {
        thigh.rotation.x=-1.43;
        knee.rotation.x=1.46;
        ankle.rotation.x=-.03;
      } else {
        const forward=move?stride*(turned&&i===1?.09:reach):0;
        const support=.844-(move?lift*(run?.23:turned&&i===1?.035:.11):0);
        const a=.424,b=.40, down=support-.024-extension;
        const length=Math.min(a+b-.001,Math.hypot(forward,down));
        const bend=Math.PI-Math.acos(T.MathUtils.clamp((a*a+b*b-length*length)/(2*a*b),-1,1));
        thigh.rotation.x=-Math.atan2(forward,down)-Math.acos(T.MathUtils.clamp((a*a+length*length-b*b)/(2*a*length),-1,1));
        knee.rotation.x=bend;
        ankle.rotation.x=-thigh.rotation.x-bend+(move?lift*.11:0);
      }
    });
  }
  infect(false);
  pose(0);
  const weaponSocket = joint(limbs[1].wrist,'weapon',0,-.045,.027);
  return { root, head, body, height, weaponSocket, pose, infect, dispose() {
    root.removeFromParent(); body.skeleton.dispose();
    for (const resource of owned) resource.dispose();
    for (const resource of materials.values()) resource.dispose();
  } };
}
