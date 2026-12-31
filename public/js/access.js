import { ACCESS, roll } from './rules.js';

export const accessId = (type, id) => `${type}:${id}`;
export const hasKey = (found, id) => found.has(`key:${id}`);
export const opened = (found, id) => found.has(`unlocked:${id}`);
export const openedWindow = (found, house) => found.has(`broken:house:${house}`);
export const carLocked = (seed, index, found) =>
  index !== 0 && (index === 1 || roll(seed, `car-lock-${index}`) < ACCESS.carChance) && !opened(found, accessId('car', index));
export const houseKeyKind = (seed, id) => id === 'old-home-0' ? 'rug' : id === 'old-home-1' ? null :
  roll(seed, `house-hide-${id}`) < ACCESS.houseKeyChance ? roll(seed, `house-cover-${id}`) < .5 ? 'rug' : 'rock' : null;
