import * as T from '../vendor/three.module.js';
import { FACTIONS } from './plan.js';
import { Field, HUMANS, clear, factionStanding, push } from './rules.js';
import { character } from './characters.js';

export function buildFactions(scene, solids) {
  // New function to set gruesome and evil behaviors for hostile factions
  function makeEvil(group) {
    group.isEvil = true;
    group.captiveSurvivors = [];
    group.chainedZombiesPositions = [{x:3.1,z:2.4},{x:-3.1,z:2.4}];
    group.doGruesomeActs = true;
    group.takeWhatTheyWant = true;
  }

  const box = new T.BoxGeometry(1, 1, 1);
  const gear = new T.MeshLambertMaterial({ color: '#273138' });
  const rust = new T.MeshLambertMaterial({ color: '#51372c' });
  const bloodMat = new T.MeshLambertMaterial({ color: '#470f0c', transparent: true, opacity: .88, depthWrite: false });
  const chainMat = new T.MeshStandardMaterial({ color: '#3b3d3e', metalness: .7, roughness: .5 });
  const boneMat = new T.MeshLambertMaterial({ color: '#d4cab2' });
  const fireMat = new T.MeshBasicMaterial({ color: '#ff7d2e' });
  const flashMaterial = new T.MeshBasicMaterial({ color: '#ffd19a' });
  const buildRaiderCamp = (camp, part) => {
    // Iron prisoner cage
    const cage = new T.Group();
    cage.position.set(2.9, 0, -1.6);
    part(cage, gear, 2.35, .1, 2.15, 0, .05, 0); // floor
    part(cage, gear, 2.42, .1, 2.22, 0, 2.15, 0); // roof
    for (const sx of [-1.1, 1.1]) for (const sz of [-1, 1]) part(cage, gear, .09, 2.15, .09, sx, 1.075, sz);
    for (let i = -3; i <= 3; i++) {
      part(cage, rust, .04, 2.1, .04, i * .32, 1.08, 1.01);
      part(cage, rust, .04, 2.1, .04, i * .32, 1.08, -1.01);
      if (Math.abs(i) < 3) {
        part(cage, rust, .04, 2.1, .04, 1.11, 1.08, i * .34);
        part(cage, rust, .04, 2.1, .04, -1.11, 1.08, i * .34);
      }
    }
    camp.add(cage);
    // Chained zombies on spiked posts
    const chained = [-1, 1].map((side, i) => {
      const px = side * 3.1, pz = 2.4;
      part(camp, rust, .16, 2.35, .16, px, 1.175, pz);
      part(camp, boneMat, .22, .22, .22, px, 2.45, pz); // grim trophy skull on post
      // Spike barricade beside the post
      part(camp, rust, .1, 1.25, .1, px + side * .65, .58, pz - .25);
      part(camp, rust, .1, 1.15, .1, px + side * 1.1, .52, pz - .45);
      // Chained-up undead lunging outward on a chain
      const actor = character({ sex: i, unique: 901 + i * 37, skin: 2 + i, hair: 0, hairStyle: i, body: 1, garment: i, outfit: 1, gear: 0 });
      actor.infect(true);
      actor.root.position.set(px, 0, pz + 1.05);
      camp.add(actor.root);
      const link = new T.Mesh(new T.BoxGeometry(.05, .05, 1.25), chainMat);
      link.position.set(px, 1.15, pz + .58);
      camp.add(link);
      return { actor, link, px, pz, side };
    });
    // Burn barrel & blood stains
    const barrel = new T.Mesh(new T.CylinderGeometry(.32, .32, .92, 12), rust);
    barrel.position.set(-2.3, .46, -1.1);
    const flames = new T.Mesh(new T.ConeGeometry(.24, .55, 8), fireMat);
    flames.position.set(-2.3, 1.02, -1.1);
    const glow = new T.PointLight('#ff6e24', 9, 10, 1.5);
    glow.position.set(-2.3, 1.35, -1.1);
    const stain = new T.Mesh(new T.CircleGeometry(1.15, 16).rotateX(-Math.PI / 2), bloodMat);
    stain.position.set(2.9, .025, -.1);
    const stain2 = new T.Mesh(new T.CircleGeometry(.85, 14).rotateX(-Math.PI / 2), bloodMat);
    stain2.position.set(-2.9, .025, 3.1);
    // Razor/barbed barricade planks
    part(camp, rust, 2.2, .16, .1, 0, .95, -2.5);
    part(camp, rust, 2.2, .16, .1, 0, .5, -2.5);
    for (const sx of [-.95, 0, .95]) part(camp, gear, .12, 1.35, .12, sx, .65, -2.5);
    // Warning trophy spikes
    for (const [sx, sz] of [[-1.6, -2.5], [1.6, -2.5]]) {
      part(camp, rust, .11, 2.1, .11, sx, 1.05, sz);
      part(camp, boneMat, .19, .19, .19, sx, 2.16, sz);
    }
    camp.add(barrel, flames, glow, stain, stain2);
    // Prisoner visual inside the cage (shown when someone is captured or as a brutal NPC captive)
    const captive = character({ sex: 0, unique: 777, skin: 1, hair: 1, hairStyle: 3, body: 2, garment: 2, outfit: 3, gear: 0 });
    captive.root.position.set(2.9, .1, -1.6);
    captive.root.rotation.y = Math.PI;
    camp.add(captive.root);
    return { camp, cage, chained, captive, flames, glow };
  };
  const groups = FACTIONS.map((site) => {
    const flag = new T.Group();
    const colors = new T.MeshLambertMaterial({ color: site.color });
    const part = (parent, material, w, h, d, x, y, z) => {
      const mesh = new T.Mesh(box, material);
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    part(flag, gear, .07, 2.35, .07, 0, 1.175, 0);
    part(flag, colors, .65, .36, .055, .33, 2.12, 0);
    flag.position.set(site.x, 0, site.z);
    scene.add(flag);
    const camp = site.id === 'collectors' ? (() => {
      const root = new T.Group();
      root.position.set(site.x, 0, site.z);
      scene.add(root);
      return buildRaiderCamp(root, part);
    })() : null;
    const field = new Field(solids);
    field.aim(site.x, site.z);
    const group = { site, flag, camp, colors, met: true, field, post: null, trust: site.trust, lastAid: 0, truceUntil: 0, people: [] };
    for (const side of [-1, 1]) {
      const index = FACTIONS.indexOf(site), variant = side > 0 ? 1 : 0;
      const look = { sex: variant, unique: index * 7 + variant, skin: (index + variant) % 4, face: (index + variant) % 3, hair: (index + variant) % 5, hairStyle: index, body: (index + variant) % 3, garment: index, outfit: [0,3,1][index], gear: variant ? 1 : 2 };
      const actor = character({ ...look });
      actor.hold();
      const model = actor.root, weapon = actor.weaponSocket;
      // The grip follows the skinned rig's right hand.
      weapon.rotation.x = .35;
      part(weapon, gear, .064, .077, .21, .01, .038, .059);
      const flash = part(weapon, flashMaterial, .105, .082, .12, .01, .038, .208);
      scene.add(model);
      group.people.push({ id: `${site.id}-${variant}`, look, group, actor, model, flash, side, x: site.x, z: site.z, health: HUMANS.health });
    }
    return group;
  });
  const people = groups.flatMap((group) => group.people);
  const way = { x: 0, z: 0 };
  function setTerrain(terrain) {
    if (terrain === solids) return;
    solids = terrain;
    for (const group of groups) {
      const home = group.home ?? group.site;
      group.field = new Field(solids);
      group.field.aim(home.x, home.z);
    }
  }
  function station(group, post, move = true) {
    group.post = post;
    const home = post ? { x: post.cx, z: post.cz - post.door * 2 } : group.site;
    group.home = home;
    group.field.aim(home.x, home.z);
    group.flag.position.set(post?.x ?? home.x, 0, post?.z ?? home.z);
    if (group.camp) group.camp.camp.position.set(home.x, 0, home.z);
    if (move) for (const person of group.people) {
      person.x = home.x + person.side * 1.25;
      person.z = home.z + 1.4;
      person.alert = 0;
      push(person, HUMANS.radius, solids);
    }
  }
  function reset() {
    for (const group of groups) {
      group.trust = group.site.trust;
      group.lastAid = group.truceUntil = 0;
      station(group, null, false);
      // Set enemy factions to be brutal and evil
      if (group.site.isHostile) {
        group.evil = true;
        group.willTakePrisoners = true;
        group.willChainZombies = true;
        group.willDemandSupplies = true;
        group.willSteal = true;
      }
      for (const person of group.people) {
        const { site } = group;
        Object.assign(person, { x: site.x + person.side * 1.25, z: site.z + 1.4, health: HUMANS.health, aim: 0, alert: 0, flashTime: 0, parley: false, defending: null, defendAt: 0, holdPost: false });
        push(person, HUMANS.radius, solids);
      }
    }
  }
  function step(dt, player, playerField, time, light, shoot) {
    for (const person of people) {
      if (person.health <= 0) continue;
      const { group } = person;
      const dx = player.x - person.x, dz = player.z - person.z, distance = Math.hypot(dx, dz);
      if (person.parley) { person.model.rotation.y = Math.atan2(dx, dz); person.actor.pose(time, 'idle'); continue; }
      const sees = distance < HUMANS.notice * (.68 + .32 * light) && clear(person.x, person.z, player.x, player.z, solids, .1);
      const hostile = factionStanding(group.trust) === 'Hostile' && group.truceUntil <= time;
      person.alert = hostile && sees ? 5 : Math.max(0, person.alert - dt);
      person.aim -= dt;
      person.flashTime -= dt;
      if (person.defending?.health > 0 && !hostile) {
        person.model.rotation.y = person.yaw;
        person.actor.pose(time, 'aim');
        continue;
      }
      if (hostile && sees && distance <= HUMANS.range) {
        person.model.rotation.y = Math.atan2(dx, dz);
        person.actor.pose(time, 'aim');
        if (person.aim <= 0) {
          shoot(person);
          person.flashTime = .11;
          person.aim = HUMANS.shotDelay;
        }
        continue;
      }
      person.aim = Math.max(.65, person.aim);
      if (person.holdPost) { person.actor.pose(time, 'idle'); continue; }
      const chase = hostile && person.alert > 0;
      const site = group.home;
      const patrolX = site.x + person.side * 1.9 + Math.sin(time * .32) * .85;
      const patrolZ = site.z + 1.4 + Math.cos(time * .32) * .9;
      if (!chase && clear(person.x, person.z, patrolX, patrolZ, solids, .28)) {
        const x = patrolX - person.x, z = patrolZ - person.z, length = Math.max(1, Math.hypot(x, z));
        way.x = x / length; way.z = z / length;
      } else (chase ? playerField : group.field).way(person.x, person.z, way);
      const speed = chase ? HUMANS.speed : HUMANS.speed * .48;
      person.x += way.x * dt * speed;
      person.z += way.z * dt * speed;
      if (Math.hypot(way.x, way.z) > .08) person.model.rotation.y = Math.atan2(way.x, way.z);
      push(person, HUMANS.radius, solids);
      person.actor.pose(time * (chase ? 1.16 : .76), Math.hypot(way.x, way.z) > .08 ? 'walk' : 'idle');
    }
  }
  const held = new Map();
  function drawCaptives(places) {
    const alive = new Set(places.map(({ id }) => id));
    const holding = new Set(places.map(({ group }) => group));
    for (const group of groups) if (group.camp) {
      group.camp.cage.visible = !holding.has(group);
      group.camp.captive.root.visible = !holding.has(group);
    }
    for (const [id, { cage, actor }] of held) if (!alive.has(id)) { actor.dispose(); scene.remove(cage); held.delete(id); }
    const occupied = new Map();
    for (const { id, member, group, x, z } of places) {
      if (!held.has(id)) {
        const cage = new T.Group();
        const bar = (w, h, d, x, y, z) => { const mesh = new T.Mesh(box, rust); mesh.scale.set(w, h, d); mesh.position.set(x, y, z); cage.add(mesh); };
        for (const side of [-1, 1]) {
          bar(2.1, .09, 1.85, 0, side < 0 ? .04 : 2.05, 0);
          for (let i = -3; i <= 3; i++) {
            bar(.045, 2, .045, i * .31, 1.02, side * .91);
            bar(.045, 2, .045, side * 1.03, 1.02, i * .29);
          }
        }
        const actor = character(member.look);
        scene.add(cage, actor.root);
        held.set(id, { cage, actor });
      }
      const { cage, actor } = held.get(id), slot = occupied.get(group) ?? 0;
      occupied.set(group, slot + 1);
      cage.visible = !slot;
      cage.position.set(x, 0, z);
      actor.root.position.set(x + (slot % 3 - 1) * .52, 0, z + (slot % 2) * .52 - .28);
      actor.pose(performance.now() / 1000, 'sit');
    }
  }
  function draw(visible, time = performance.now() / 1000) {
    for (const group of groups) {
      group.flag.visible = visible;
      group.colors.color.set(group.met ? group.site.color : '#8b8883');
      if (group.camp) {
        group.camp.camp.visible = visible;
        group.camp.flames.scale.set(1 + Math.sin(time * 9) * .12, 1 + Math.sin(time * 13) * .22, 1 + Math.cos(time * 11) * .12);
        group.camp.glow.intensity = 7.5 + Math.sin(time * 14) * 2.2;
        group.camp.captive.pose(time * .8, 'sit');
        for (const ch of group.camp.chained) {
          const sway = Math.sin(time * 1.9 + ch.side) * .32;
          ch.actor.root.position.set(ch.px + sway, 0, ch.pz + 1.05 + Math.abs(Math.cos(time * 2.1 + ch.side)) * .38);
          ch.actor.root.rotation.y = sway * .9;
          ch.actor.pose(time * 1.35 + ch.side, 'walk');
          ch.link.position.x = ch.px + sway * .5;
          ch.link.rotation.y = sway * .55;
        }
      }
    }
    for (const person of people) {
      person.model.visible = visible && person.health > 0;
      person.model.position.set(person.x, 0, person.z);
      person.flash.visible = person.flashTime > 0;
    }
  }
  reset();
  return { groups, people, reset, step, draw, drawCaptives, setTerrain, station };
}
