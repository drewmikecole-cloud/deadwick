import { CHILD, isChild, newNature, settleNature } from './natures.js';
import { nameFor } from './names.js';
import { newSurvivor, TRAITS, MELEE, loadout } from './rules.js';

const KEY = 'lost-hope.campaigns.v1';
export const PALETTES = {
  skin: [['Fair', '#e9b892'], ['Tan', '#bf8b66'], ['Brown', '#965b40'], ['Deep', '#634336']],
  hair: [['Black', '#252325'], ['Brown', '#614133'], ['Auburn', '#884331'], ['Blond', '#c9aa63'], ['Silver', '#bcc1be']],
  outfit: [['Pine', '#5b8273'], ['Rust', '#a45243'], ['Slate', '#557593'], ['Sand', '#a39168'], ['Plum', '#79617e']],
  garment: [['Hoodie', ''], ['Raincoat', ''], ['Field jacket', '']],
  body: [['Lean', ''], ['Average', ''], ['Broad', '']],
  face: [['Oval', ''], ['Square', ''], ['Angular', '']],
  hairStyle: [['Cropped', ''], ['Swept', ''], ['Tied back', ''], ['Bob', ''], ['Long', ''], ['Braid', ''], ['Curls', ''], ['Shaved', '']],
  sex: [['Male', ''], ['Female', '']],
  age: [['Young', ''], ['Middle-aged', ''], ['Older', ''], ['Child', '']],
  beard: [['Clean-shaven', ''], ['Stubble', ''], ['Beard', '']],
  gear: [['Small backpack', ''], ['Watch cap', ''], ['Utility vest', '']],
};
export const escapeText = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
/** Makes up a survivor. taken: names that are gone, besides those of the roster. */
export function profile(roster, taken = []) {
  const member = { ...newSurvivor(roster), ...loadout(MELEE[Math.floor(Math.random() * MELEE.length)]), id: crypto.randomUUID(), look: Object.fromEntries(
    [...Object.entries(PALETTES).map(([part, options]) => [part, Math.floor(Math.random() * options.length)]), ['unique', Math.floor(Math.random() * 1e6)]], // unique: the shape of their face
  ) };
  member.name = nameFor(member.look.sex, [...taken, ...roster.map(({ name }) => name)], Math.random());
  const r = Math.random();
  member.look.age = r < .4 ? 0 : r < .7 ? 1 : r < .9 ? 2 : CHILD;
  return settleNature(member);
}
export function newCrew(count = 3, founders = []) {
  const crew = [...founders];
  const silhouettes = PALETTES.garment.map((_, i) => i).filter((i) => !crew.some(({ look }) => look.garment === i));
  while (crew.length < count) {
    const member = profile(crew);
    if (isChild(member) && (!crew.length || crew.some(isChild))) member.look.age = 0; // somebody has to lead, and one child is plenty
    if (member.look.age !== CHILD && member.persona) Object.assign(member, newNature(member.look.age));
    if (!crew.length && member.courage === 'helpless') member.courage = 'steady';
    [member.look.garment] = silhouettes.splice(Math.floor(Math.random() * silhouettes.length), 1);
    if (!isChild(member)) Object.assign(member, loadout(MELEE[crew.length])); // one of each to start with
    if (member.look.garment === 2) member.look.gear = 0;
    crew.push(member);
  }
  return crew;
}
export const colorsFor = (look) => Object.fromEntries(Object.entries(PALETTES).map(([part, options]) => [part, (options[look?.[part]] ?? options[0])[1]]));
export function portrait(look) {
  return `<span class="survivor-portrait" aria-hidden="true" data-portrait="${escapeText(JSON.stringify(look ?? {}))}"></span>`;
}
export function legacyProfile(member) {
  return { id: member.id, name: member.name, trait: TRAITS.findIndex((trait) => trait.name === member.trait.name), look: { ...member.look }, courage: member.courage, persona: member.persona };
}
export function fromLegacy(member, roster) {
  const fresh = profile(roster), trait = TRAITS[member.trait] ?? fresh.trait;
  const most = trait.maxHealth ?? 100;
  const back = { ...fresh, name: member.name, trait, look: { ...member.look }, courage: member.courage, persona: member.persona, most, health: most };
  if (!isChild(back) && !back.gun) Object.assign(back, loadout(MELEE[0]));
  return settleNature(back);
}
export function readCampaigns() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(data?.slots) && data.slots.length === 3 && Array.isArray(data.legacy)) return data;
  } catch { /* Missing or unavailable storage. */ }
  return { slots: [null, null, null], legacy: [] };
}
export function writeCampaigns(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
