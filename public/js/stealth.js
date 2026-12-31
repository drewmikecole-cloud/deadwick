import { clear } from './rules.js';

// Hearing radii in metres. A wall muffles sound without making a room soundproof.
export const NOISE = { gunshot: 67, crossbow: 7, engine: 32, crash: 53, window: 37, door: 34, run: 17, walk: 4, melee: 3 };
export const BASH = { reach: 1.55, damage: 24, every: .56, cleave: 1, shove: .45, kick: .15, melee: true };
export function hears(zombie, source, radius, solids) {
  const d = Math.hypot(source.x - zombie.x, source.z - zombie.z);
  return d < radius && (d < radius * .58 || clear(zombie.x, zombie.z, source.x, source.z, solids, 0));
}
const behind = (zombie, player, d) =>
  ((player.x - zombie.x) * Math.sin(zombie.yaw) + (player.z - zombie.z) * Math.cos(zombie.yaw)) / d < -.45;
export function sees(zombie, player, crouched, solids) {
  const d = Math.hypot(player.x - zombie.x, player.z - zombie.z);
  return d < (crouched ? 8 : 27) && (!crouched || d < 1.05 || !behind(zombie, player, d)) &&
    clear(zombie.x, zombie.z, player.x, player.z, solids, 0);
}
export function canTakedown(zombie, player, time, solids) {
  const d = Math.hypot(player.x - zombie.x, player.z - zombie.z);
  return zombie.health > 0 && zombie.rise >= 1 && zombie.kind !== 'brute' && !zombie.swing &&
    !(zombie.alertUntil > time) && d > 1.05 && d < 1.95 && behind(zombie, player, d) &&
    clear(zombie.x, zombie.z, player.x, player.z, solids, 0);
}
