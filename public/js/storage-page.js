// The Storage page: your pack, the trunk or locker next to it, and who wears which backpack.
import { BAGS, nameOf, slotsFor, stackOf } from './storage.js';
import { GOODS, GUNS } from './rules.js';
import { escapeText } from './campaign.js';

const $ = (id) => document.getElementById(id);
const meter = (used, limit) => `<div class="store-meter ${used >= limit ? 'full' : ''}"><i style="width:${Math.min(100, used / limit * 100)}%"></i></div>`;
const row = (name, detail, buttons) => `<div class="location"><div><strong>${name}</strong><small>${detail}</small></div><div class="roster-actions">${buttons}</div></div>`;
export function drawStorage({ rows, slots, limit, guns, me, people, bags, stores, to, base, wearName, ready }) {
  const title = (one) => one.id === 'wear' ? wearName(one.look) : nameOf(one), into = to ? `in ${to.key}` : '';
  $('storage-pack').innerHTML = `<h3>Your pack <span>${slots}/${limit}</span></h3>${meter(slots, limit)}
    <p><small>One stack takes one place. People who walk with you help carry, and so does a backpack.</small></p>
    ${rows.map((one) => { const name = title(one), n = slotsFor(one.id, one.qty), more = to && one.qty > stackOf(one.id);
      return row(`${name}${one.qty > 1 ? ` <em>×${one.qty}</em>` : ''}`, one.id === 'bag' ? `Room for ${BAGS[one.kind].slots} more stacks` : GOODS[one.id]?.detail ?? `${n} ${n === 1 ? 'place' : 'places'}`,
        to ? `<button data-stash="${one.id}" data-at="${one.at ?? 0}" aria-label="Store ${escapeText(name)} ${into}">Store</button>${more ? `<button data-stash="${one.id}" data-all="1" aria-label="Store all ${escapeText(name)} ${into}">All</button>` : ''}` : ''); }).join('') || '<p><small>Your pack is empty.</small></p>'}
    <h3>Weapons</h3>${guns.map(({ id, clip, spare }) => row(GUNS[id].name, `${id === me.gun ? 'In hand · ' : ''}${GUNS[id].melee ? 'Melee' : `${clip} + ${spare === Infinity ? '∞' : spare}`}`, to ? `<button data-stash="gun:${id}" ${guns.length < 2 ? 'disabled' : ''} aria-label="Store ${GUNS[id].name} ${into}">Store</button>` : '')).join('')}`;
  $('storage-place').innerHTML = !to ? `<h3>Trunk and locker</h3><p>${base ? `Go to the locker in ${base.name}, or to the back of a car, to leave things there.` : 'Go to the back of a car to use its trunk. Once you claim a base, it has a locker with 100 places.'}</p>` : `
    ${stores.length > 1 ? `<div class="store-tabs">${stores.map(({ key, name }) => `<button data-open="${key}" aria-pressed="${key === to.key}">${name}</button>`).join('')}</div>` : ''}
    <h3>${to.name} <span>${to.list.length}/${to.limit}</span></h3>${meter(to.list.length, to.limit)}
    ${to.car ? `<div class="car-card"><small>Body ${ready.body}% · Gas ${ready.fuel}%</small><div class="roster-actions"><button data-fix="kit" ${ready.kit ? '' : 'disabled'}>Repair · 1 repair kit</button><button data-fix="gas" ${ready.gas ? '' : 'disabled'}>Fill up · 1 gas can</button></div></div>` : ''}
    ${to.list.map((one, i) => { const gun = one.id.startsWith('gun:') && GUNS[one.id.slice(4)], name = title(one);
      return row(`${name}${one.qty > 1 ? ` <em>×${one.qty}</em>` : ''}`, gun ? gun.melee ? 'Melee' : `${one.clip} + ${one.spare ?? '∞'}` : one.id === 'bag' ? `Room for ${BAGS[one.kind].slots} more stacks` : one.id === 'wear' ? 'Clothes' : `Stack of up to ${stackOf(one.id)}`, `<button data-fetch="${i}" aria-label="Take ${escapeText(name)}">Take</button>`); }).join('') || '<p><small>Nothing in it yet.</small></p>'}`;
  $('storage-bags').innerHTML = `<h3>Backpacks</h3><p><small>One to a person. ${bags.length ? `Spare: ${bags.map((kind) => BAGS[kind].name.toLowerCase()).join(', ')}.` : 'No spare one. Look in wardrobes, lockers, schools and clothes shops, or craft one from 6 cloth.'}</small></p>
    ${people.map(({ id, name, look }) => row(escapeText(name), look.bag ? `${BAGS[look.bag].name} · +${BAGS[look.bag].slots}` : 'No backpack',
      `${[...new Set(bags)].map((kind) => `<button data-member="${id}" data-wearbag="${bags.indexOf(kind)}" ${kind === look.bag ? 'disabled' : ''} aria-label="Give ${escapeText(name)} the ${BAGS[kind].name.toLowerCase()}">Wear ${BAGS[kind].name.toLowerCase()}</button>`).join('')}${look.bag ? `<button data-member="${id}" aria-label="Take off ${escapeText(name)}'s backpack">Take off</button>` : ''}`)).join('')}`;
}
