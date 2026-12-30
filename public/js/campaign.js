import { newSurvivor, TRAITS } from './rules.js';

const KEY = 'lost-hope.campaigns.v1';
export const PALETTES = {
  skin: [['Fair', '#e9b892'], ['Tan', '#bf8b66'], ['Brown', '#965b40'], ['Deep', '#634336']],
  hair: [['Black', '#252325'], ['Brown', '#614133'], ['Auburn', '#884331'], ['Blond', '#c9aa63'], ['Silver', '#bcc1be']],
  outfit: [['Pine', '#5b8273'], ['Rust', '#a45243'], ['Slate', '#557593'], ['Sand', '#a39168'], ['Plum', '#79617e']],
  garment: [['Hoodie', ''], ['Raincoat', ''], ['Field jacket', '']],
  body: [['Lean', ''], ['Average', ''], ['Broad', '']],
  face: [['Oval', ''], ['Square', ''], ['Angular', '']],
  hairStyle: [['Cropped', ''], ['Swept', ''], ['Tied back', '']],
  gear: [['Daypack', ''], ['Watch cap', ''], ['Utility vest', '']],
};
export const escapeText = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export function profile(roster) {
  return { ...newSurvivor(roster), id: crypto.randomUUID(), look: Object.fromEntries(
    Object.entries(PALETTES).map(([part, options]) => [part, Math.floor(Math.random() * options.length)]),
  ) };
}
export function newCrew() {
  const crew = [];
  const silhouettes = PALETTES.garment.map((_, i) => i);
  while (crew.length < 3) {
    const member = profile(crew);
    [member.look.garment] = silhouettes.splice(Math.floor(Math.random() * silhouettes.length), 1);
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
  return { id: member.id, name: member.name, trait: TRAITS.findIndex((trait) => trait.name === member.trait.name), look: { ...member.look } };
}
export function fromLegacy(member, roster) {
  const fresh = profile(roster), trait = TRAITS[member.trait] ?? fresh.trait;
  const most = trait.maxHealth ?? 100;
  return { ...fresh, name: member.name, trait, look: { ...member.look }, most, health: most };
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
