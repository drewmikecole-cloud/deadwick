// Cars you can repair, fill up and drive: what state they are found in, and how they move. No drawing in here.
// A car points along (sin yaw, cos yaw). Speeds in m/s, distances in metres.
import { push, roll } from './rules.js';

export const CAR_TYPES = {
  sedan: { name: 'Sedan', top: 17, pull: 6.5, tough: 100, seats: 4, thirst: .05 },
  pickup: { name: 'Pickup', top: 15, pull: 6, tough: 140, seats: 3, thirst: .065 },
  van: { name: 'Van', top: 13, pull: 5, tough: 170, seats: 6, thirst: .075 },
};
export const DRIVE = { reverse: 5, brake: 15, seat: 1.3, rides: 14, crash: 5, run: 3.5, bite: .3, tow: 4 };
/** Most cars are wrecked and dry; about one in eight still runs on what is left in the tank. */
export function findCar({ type }, index, seed) {
  const { tough } = CAR_TYPES[type], a = roll(seed, `car-${index}-body`), b = roll(seed, `car-${index}-tank`), runs = a > .87;
  return { health: runs ? Math.round(tough * (.4 + b * .4)) : a > .68 ? Math.round(tough * (.2 + b * .3)) : 0, fuel: runs ? Math.round(18 + b * 30) : b > .86 ? Math.round(10 + a * 20) : 0, trunk: [], known: false };
}
/** Solid parts of a car: four squares along its length, so that it can stand at any angle. */
export const carBoxes = ({ x, z, yaw }) => [-1.2, -.4, .4, 1.2].map((off) => { const cx = x + Math.sin(yaw) * off, cz = z + Math.cos(yaw) * off; return { x0: cx - .92, x1: cx + .92, z0: cz - .92, z1: cz + .92, h: 1.45 }; });
/** A point as the car sees it: x to its left, z towards its nose. */
export const fromCar = (car, { x, z }) => { const dx = x - car.x, dz = z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw); return { x: dx * c - dz * s, z: dx * s + dz * c }; };
export const toCar = (car, { x, z }) => { const s = Math.sin(car.yaw), c = Math.cos(car.yaw); return { x: car.x + x * c + z * s, z: car.z - x * s + z * c }; };
/** Distance from a point to the side of the car. */
export const gapTo = (car, point) => { const p = fromCar(car, point); return Math.hypot(Math.max(0, Math.abs(p.x) - .92), Math.max(0, Math.abs(p.z) - 2.12)); };
export const runs = ({ health, fuel }) => health > 0 && fuel > 0;
/** One moment of driving. gas: -1..1; steer: -1 left .. 1 right. Returns how hard it hit something, in m/s. */
export function drive(car, { gas, steer, brake }, dt, solids) {
  const { top, pull, thirst } = CAR_TYPES[car.type]; let v = car.v ?? 0;
  if (!runs(car)) gas = Math.min(0, gas) * (v > .5 ? 1 : 0);
  if (gas > 0) v += (v < 0 ? DRIVE.brake : pull * Math.max(0, 1 - v / top)) * gas * dt;
  else if (gas < 0) v = v > .3 ? Math.max(0, v + DRIVE.brake * gas * dt) : Math.max(-DRIVE.reverse, v + pull * .7 * gas * dt);
  v *= Math.exp(-(gas ? .06 : runs(car) ? .5 : .9) * dt); if (brake) v = Math.sign(v) * Math.max(0, Math.abs(v) - DRIVE.brake * dt);
  if (!gas && Math.abs(v) < .15) v = 0;
  car.wheel = (car.wheel ?? 0) + (steer * .58 / (1 + Math.abs(v) * .075) - (car.wheel ?? 0)) * Math.min(1, dt * 6);
  car.yaw -= v / 2.6 * Math.tan(car.wheel) * dt;
  const step = v * dt, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
  car.x += fx * step; car.z += fz * step; car.fuel = Math.max(0, car.fuel - Math.abs(step) * thirst);
  // three round bumpers along its length, pushed out of whatever they touch
  let hit = 0;
  for (const off of [1.25, -1.25, 0]) {
    const p = { x: car.x + fx * off, z: car.z + fz * off }, { x, z } = p; push(p, .96, solids);
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < 1e-5) continue;
    car.x += dx; car.z += dz; car.yaw += Math.max(-.05, Math.min(.05, (dx * fz - dz * fx) * off * .3));
    const against = -(dx * fx + dz * fz) / d * Math.sign(v); if (against > .25) { hit = Math.max(hit, Math.abs(v) * against); v *= 1 - against * .95; }
  }
  car.v = v;
  return hit;
}
