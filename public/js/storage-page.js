// Shared inventory cards for the player's pack, the community locker and vehicle trunks.
import { BAGS, nameOf, slotsFor, stackOf } from './storage.js';
import { GOODS, GUNS } from './rules.js';
import { escapeText } from './campaign.js';

const $ = (id) => document.getElementById(id);
const meter = (used, limit) => `<div class="store-meter ${used >= limit ? 'full' : ''}"><i style="width:${Math.min(100, used / limit * 100)}%"></i></div>`;
const header = (name, used, limit) => `<h3>${escapeText(name)} <span>${used}/${limit}</span></h3>${meter(used, limit)}`;
const grid = (tiles, empty, extra = '') => `<div class="inventory-grid ${extra}">${tiles.join('')}${'<div class="inventory-slot empty" aria-hidden="true"></div>'.repeat(Math.max(0, empty))}</div>`;
const ammoText = (gun, clip, spare) => gun.melee ? 'Melee' : `${clip} loaded · ${Number.isFinite(spare) ? spare : '∞'} spare`;
export function drawStorage({ rows, slots, limit, guns, me, people, bags, stores, to, base, wearName, ready, picture }) {
  const title = (one) => one.id === 'wear' ? wearName(one.look) : nameOf(one);
  const into = to ? `in ${to.key}` : '';
  const tile = (one, name, detail, actions = '', equipped = false) => `<article class="inventory-slot${equipped ? ' equipped' : ''}" aria-label="${escapeText(name)}">
    <div class="inventory-art">${one.qty ? `<span class="inventory-count">×${one.qty}</span>` : ''}<img src="${picture(one)}" alt="" width="144" height="98" draggable="false"></div>
    <div class="inventory-label"><strong>${escapeText(name)}</strong><small>${escapeText(detail)}</small></div>
    ${actions ? `<div class="inventory-actions">${actions}</div>` : ''}
  </article>`;
  const carried = guns.map(({ id, clip, spare }) => tile({ id: 'gun:' + id }, GUNS[id].name,
    `${id === me.gun ? 'In hand · ' : ''}${ammoText(GUNS[id], clip, spare)}`,
    to ? `<button data-stash="gun:${id}" ${guns.length < 2 ? 'disabled' : ''} aria-label="Store ${GUNS[id].name} ${into}">Store</button>` : '', id === me.gun));
  const outfit = { garment: me.look?.garment ?? 2, outfit: me.look?.outfit ?? 0 };
  carried.push(tile({ id: 'wear', look: outfit }, wearName(outfit), 'Worn clothing'));
  if (me.look?.bag) {
    const kind = me.look.bag, bag = BAGS[kind];
    carried.push(tile({ id: 'bag', kind }, bag.name, `+${bag.slots} pack slots`, '', true));
  }
  const pack = rows.map((one) => {
    const name = title(one), count = slotsFor(one.id, one.qty);
    const detail = one.id === 'bag' ? `+${BAGS[one.kind].slots} pack slots` : count > 1 ? `${count} stacks` : GOODS[one.id]?.detail ?? (one.id === 'wear' ? 'Clothes' : '1 slot');
    return tile(one, name, detail, to ? `<button data-stash="${one.id}" data-at="${one.at ?? 0}" aria-label="Store ${escapeText(name)} ${into}">Store</button>
      ${one.qty > stackOf(one.id) ? `<button data-stash="${one.id}" data-all="1" aria-label="Store all ${escapeText(name)} ${into}">All</button>` : ''}` : '');
  });
  $('storage-pack').innerHTML = `<h3>Equipment</h3>${grid(carried, 0, 'inventory-equipment')}
    ${header('Your pack', slots, limit)}
    ${rows.length ? '' : '<p class="inventory-note">Your pack is empty.</p>'}
    ${grid(pack, Math.min(6, limit - slots))}`;
  const info = base ? `Use the locker at ${escapeText(base.name)} or stand at the back of a car to use its trunk.` :
    'Use a car trunk to store gear. Claim a base to get a community locker.';
  const stored = to?.list.map((one, i) => {
    const gun = one.id.startsWith('gun:') && GUNS[one.id.slice(4)], name = title(one);
    const detail = gun ? ammoText(gun, one.clip, one.spare) : one.id === 'bag' ? `+${BAGS[one.kind].slots} pack slots` :
      one.id === 'wear' ? 'Clothes' : `Stack limit ${stackOf(one.id)}`;
    return tile(one, name, detail, `<button data-fetch="${i}" aria-label="Take ${escapeText(name)}">Take</button>`);
  });
  $('storage-place').innerHTML = !to ? `<h3>Community locker</h3><p class="inventory-note">${info}</p>` : `
    ${stores.length > 1 ? `<div class="store-tabs">${stores.map(({ key, name }) => `<button data-open="${key}" aria-pressed="${key === to.key}">${name}</button>`).join('')}</div>` : ''}
    ${header(to.name, to.list.length, to.limit)}
    ${to.car ? `<div class="car-card"><small>Body ${ready.body}% · Gas ${ready.fuel}%</small><div class="roster-actions"><button data-fix="kit" ${ready.kit ? '' : 'disabled'}>Repair · 1 repair kit</button><button data-fix="gas" ${ready.gas ? '' : 'disabled'}>Fill up · 1 gas can</button></div></div>` : ''}
    ${to.list.length ? '' : '<p class="inventory-note">Nothing in it yet.</p>'}
    ${grid(stored, Math.min(8, to.limit - to.list.length))}`;
  $('storage-bags').innerHTML = `<h3>Backpacks</h3><div class="inventory-people">${people.map(({ id, name, look }) => {
    const bag = BAGS[look.bag];
    return `<div class="inventory-person"><div class="inventory-person-icon">${bag ? `<img src="${picture({ id: 'bag', kind: look.bag })}" alt="">` : ''}</div>
      <div><strong>${escapeText(name)}</strong><small>${bag ? `${bag.name} · +${bag.slots} slots` : 'No backpack'} </small></div>
      <div class="roster-actions">${[...new Set(bags)].map((kind) => `<button data-member="${id}" data-wearbag="${bags.indexOf(kind)}" ${kind === look.bag ? 'disabled' : ''} aria-label="Give ${escapeText(name)} the ${BAGS[kind].name.toLowerCase()}">Wear ${BAGS[kind].name.toLowerCase()}</button>`).join('')}${bag ? `<button data-member="${id}" aria-label="Take off ${escapeText(name)}'s backpack">Take off</button>` : ''}</div></div>`;
  }).join('')}</div>`;
}
