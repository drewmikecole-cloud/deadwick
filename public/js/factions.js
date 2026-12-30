import * as T from '../vendor/three.module.js';
import { FACTIONS } from './plan.js';
import { Field, HUMANS, clear, factionStanding, push } from './rules.js';
import { character } from './characters.js';

export function buildFactions(scene, solids) {
  const box = new T.BoxGeometry(1, 1, 1);
  const gear = new T.MeshLambertMaterial({ color: '#273138' });
  const flashMaterial = new T.MeshBasicMaterial({ color: '#ffd19a' });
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
    const field = new Field(solids);
    field.aim(site.x, site.z);
    const group = { site, flag, colors, met: true, field, post: null, trust: site.trust, lastAid: 0, truceUntil: 0, people: [] };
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
      for (const person of group.people) {
        const { site } = group;
        Object.assign(person, { x: site.x + person.side * 1.25, z: site.z + 1.4, health: HUMANS.health, aim: 0, alert: 0, flashTime: 0 });
        push(person, HUMANS.radius, solids);
      }
    }
  }
  function step(dt, player, playerField, time, light, shoot) {
    for (const person of people) {
      if (person.health <= 0) continue;
      const { group } = person;
      const dx = player.x - person.x, dz = player.z - person.z, distance = Math.hypot(dx, dz);
      const sees = distance < HUMANS.notice * (.68 + .32 * light) && clear(person.x, person.z, player.x, player.z, solids, .1);
      const hostile = factionStanding(group.trust) === 'Hostile' && group.truceUntil <= time;
      person.alert = hostile && sees ? 5 : Math.max(0, person.alert - dt);
      person.aim -= dt;
      person.flashTime -= dt;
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
  function draw(visible) {
    for (const group of groups) { group.flag.visible = visible; group.colors.color.set(group.met ? group.site.color : '#8b8883'); }
    for (const person of people) {
      person.model.visible = visible && person.health > 0;
      person.model.position.set(person.x, 0, person.z);
      person.flash.visible = person.flashTime > 0;
    }
  }
  reset();
  return { groups, people, reset, step, draw, setTerrain, station };
}
