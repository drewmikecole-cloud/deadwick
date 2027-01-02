import * as T from '../vendor/three.module.js';
import { BASES, CACHES, SAFEHOUSES } from './plan.js';
import { COMMUNITY, SHELTERS, DIPLOMACY, CLAIM_LIMITS, SCRAP_ITEMS, CRAFT_RECIPES, MATERIALS, armorOf, givesText, GOODS, canCraft, relationOf, RELATIONS, infectionTime } from './rules.js';
import { upperStorey } from './storeys.js';
import { COURAGE, PERSONAS, isChild } from './natures.js';
import { PALETTES, escapeText, portrait } from './campaign.js';
import { layout } from './interiors.js';

const $ = (id) => document.getElementById(id);
export const distanceTo = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function drawCommunity({ roster, active, supplies, base, level, looted, tracked, position, home, groups, day, elapsed, leader, campaign, retirement, buildings, beds, claims, siteStatus, salvageStatus, requirements, strength, gathering, materials, stock, loads, remains, atTable, ammoNeeded, whereabouts, radioObjective, demand }) {
  const living = roster.filter((member) => member.health > 0).length;
  const shelter = SHELTERS[level], upgrade = SHELTERS[level + 1];
  const panel = $('community-panel');
  const focus = panel.contains(document.activeElement) ? document.activeElement.dataset : {};
  $('community-summary').textContent = `${living} ${living === 1 ? 'survivor' : 'survivors'} · ${supplies} ${supplies === 1 ? 'supply' : 'supplies'}${base ? ` · ${living}/${beds} members` : ''}${campaign ? ` · ${claims.size}/${CLAIM_LIMITS[level]} claims · Strength ${strength}` : ''}`;
  $('roster').innerHTML = roster.map((member, index) => {
    const survivor = index === active ? position : member;
    const hp = Math.ceil(survivor.health);
    const status = index === active ? 'Active' : member.retired ? 'Retired' : member.captured ? 'Captive' : hp <= 0 ? 'Lost' : isChild(member) ? 'Child' : 'Switch';
    const name = escapeText(member.name);
    return `<article class="survivor ${index === active ? 'active' : ''}">
      <div>${campaign ? portrait(member.look) : ''}<h4>${name}${index === leader ? ' <span class="role-label">Camp leader</span>' : ''}${member.captured ? ' <span class="role-label captive-label">Taken prisoner</span>' : ''}</h4><p>${member.trait.name} · ${campaign && member.trait.scavenging ? '+1 item per salvage find' : member.trait.detail}</p>
      ${campaign && member.courage ? `<small><b class="courage ${member.courage}">${COURAGE[member.courage].name}</b> · ${PERSONAS[member.persona].name}</small>` : ''}
      <small>${member.captured ? `Held at ${escapeText(groups.find((g) => g.site.id === member.captured)?.site.name ?? 'enemy camp')} · Break them out` : hp > 0 ? `${hp} / ${survivor.most} health${campaign && index !== active ? ` · ${whereabouts(member)}` : ''}${campaign && member.record ? ` · ${member.record.kills} zombie ${member.record.kills === 1 ? 'kill' : 'kills'}` : ''}` : status}</small>
      ${hp > 0 && survivor.infectedUntil !== null ? `<small class="infection">Infected · ${infectionTime(survivor.infectedUntil - elapsed)} left</small>` : ''}</div>
      <div class="roster-actions"><button data-survivor="${index}" aria-label="${status} ${name}" ${status !== 'Switch' ? 'disabled' : ''}>${status}</button>
      ${status === 'Captive' ? `<button data-track="captive-${member.id}">Track prisoner</button>` : ''}
      ${campaign && status === 'Switch' && survivor.infectedUntil === null ? `<button data-retire="${index}">${retirement === index ? 'Confirm Retirement' : 'Send to Legacy'}</button>` : ''}</div>
    </article>`;
  }).join('');
  $('leadership').innerHTML = `<p>${leader === null ? 'No leader appointed.' : `Camp leader: ${escapeText(roster[leader].name)}`}</p>
    <p>${campaign ? 'The leader organizes a daily stick delivery once you claim a base.' : 'The leader keeps the camp organized and earns one extra supply per cleared wave.'}</p>
    <button data-leader="appoint" ${active === leader ? 'disabled' : ''}>Appoint active survivor</button>`;
  $('faction-help').textContent = `Send one aid package per faction each day. Allies deliver ${campaign ? 'salvage items' : 'supplies'} at the start of each day.`;
  $('factions').innerHTML = groups.map(({ site, trust, met, lastAid, people, post }) => {
    const alive = people.some((person) => person.health > 0);
    if (!met) return `<article class="faction-row"><div><h4>Unidentified faction</h4><p>${materials.map ? 'Somebody holds this place, but you have not met them. Go and find out who they are.' : 'There are others in the city. You have not met them, and without a map you do not know where they are.'}</p>
      <small>${alive ? 'Unidentified' : 'Outpost lost'}</small>${materials.map && post && alive ? `<small>Occupies ${post.name}</small>` : ''}</div>
      ${materials.map && post && alive ? `<div class="faction-actions"><button data-track="${post.id}" aria-label="Track unidentified faction at ${post.name}" aria-pressed="${tracked === post}">${tracked === post ? 'Tracking' : 'Track outpost'}</button></div>` : ''}</article>`;
    return `<article class="faction-row"><div><h4>${site.name}</h4><p>${site.detail}</p>
      <small class="relation" style="border-color:${RELATIONS[relationOf({ met, trust })]}">${alive ? `${relationOf({ met, trust })} · Trust ${trust}` : 'Outpost lost'}</small>${post && alive ? `<small>Occupies ${post.name}</small>` : ''}</div>
      <div class="faction-actions">
        <button data-aid="${site.id}" aria-label="Send aid to ${site.name}" ${!alive || lastAid === day || supplies < DIPLOMACY.aidCost || trust >= 100 ? 'disabled' : ''}>${lastAid === day ? 'Aid sent today' : `Send aid · ${DIPLOMACY.aidCost}`}</button>
        <button data-track="${(post ?? site).id}" aria-label="Track ${site.name}" aria-pressed="${tracked === (post ?? site)}">${tracked === (post ?? site) ? 'Tracking' : 'Track outpost'}</button>
      </div></article>`;
  }).join('');
  $('base').innerHTML = base ? `
    <h4>${base.name} <span>Level ${level + 1}</span></h4>
    <p>${shelter.name} · ${shelter.detail}</p>
    ${demand ? `<div class="location"><div><strong>Tribute demand</strong><small>${demand.cost} supplies · They want to speak to your leader</small></div><button data-track="tribute-demand">Track envoy</button></div>` : ''}
    ${radioObjective ? `<div class="location"><div><strong>Fix the radio</strong><small>${radioObjective.kind}</small></div><button data-track="radio-task" aria-pressed="${tracked?.id === 'radio-task'}">Track radio repair</button></div>` : ''}
    ${level >= 1 ? '<small>Infirmary recovery stays active.</small>' : ''}
    ${level >= 2 ? '<small>Base defenses cut incoming damage, and hostile raiders may demand tribute.</small>' : ''}
    ${home ? '' : '<p>Return to base to upgrade or recruit.</p>'}
    <div class="base-actions">
      ${upgrade ? `<button data-manage="upgrade" ${!home || supplies < upgrade.cost ? 'disabled' : ''}>Upgrade to ${upgrade.name} · ${upgrade.cost} · ${upgrade.beds} members</button>` : ''}
      <button data-manage="recruit" ${!home || living >= beds || supplies < COMMUNITY.recruitCost ? 'disabled' : ''}>Recruit survivor · ${COMMUNITY.recruitCost}</button>
    </div>
    ${living >= beds ? '<small>Your group is full. Upgrade the base for more members, or build a bed in building mode.</small>' : ''}
  ` : campaign ? '<p>Follow a shelter marker and clear its rooms before claiming your first base. Your first task at camp is to fix the radio.</p>' : '<p>Follow a shelter marker and claim it to unlock upgrades and recruitment.</p>';
  if (campaign) $('base').insertAdjacentHTML('beforeend', `<p><small>Base capacity · ${SHELTERS.map(({ beds }, index) => `Level ${index + 1}: ${beds}`).join(' · ')}</small></p>`);
  const locations = [...(campaign ? [...SAFEHOUSES, ...(base && !SAFEHOUSES.includes(base) ? [base] : [])] : base ? [base] : BASES), ...(campaign ? gathering : CACHES.filter((cache) => !looted.has(cache.id))), ...buildings.filter((site) => site !== base)];
  if (campaign) locations.sort((a, b) => Number(claims.has(b.id)) - Number(claims.has(a.id)) || distanceTo(position, a) - distanceTo(position, b));
  $('locations').innerHTML = locations.map((place) => {
    const d = Math.round(distanceTo(position, place));
    const label = place === base ? 'Home' : place.supplies ? `+${place.supplies} supplies` : place.kind ?? 'Shelter';
    return `<div class="location"><div><strong>${escapeText(place.name)}</strong><small>${place.type ? `${place.quarter} · ${siteStatus(place)} · ${salvageStatus(place)}${upperStorey(place) ? ' · 2 floors' : ''}` : label} · ${d} m</small>
      ${place.type && !claims.has(place.id) ? `<small>${requirements(place).length ? `Requires ${requirements(place).join(', ')}` : 'Claim requirements met'}</small>` : ''}</div>
      <div class="roster-actions"><button data-track="${place.id}" aria-label="Track ${escapeText(place.name)}" aria-pressed="${tracked?.id === place.id}">${tracked?.id === place.id ? 'Tracking' : 'Track'}</button>
      ${place !== base && claims.has(place.id) ? `<button data-release="${place.id}" aria-label="Release ${place.name}">Release</button>` : ''}</div></div>`;
  }).join('');
  if (campaign) {
    $('crafting-help').textContent = atTable ? 'Break down what you found into materials, then craft with them or build around your base in building mode.' : 'Return to the crafting table to break things down and craft.';
    if (atTable && base) $('crafting-help').textContent += ' What is in your locker counts too.';
    $('materials').innerHTML = `${Object.entries(MATERIALS).map(([id, name]) => `<span><b>${stock[id]}</b> ${name}</span>`).join('')}<span><b>${supplies}</b> Supplies</span>`;
    $('crafting-actions').innerHTML = `<div class="community-section"><h3>Pack</h3>
      ${Object.entries(GOODS).filter(([id, good]) => good.use && (materials.goods[id] || !good.fits)).map(([id, good]) => `<div class="location"><div><strong>${good.name}</strong><small>${materials.goods[id]} carried · ${good.detail}</small></div><button data-good="${id}" ${!materials.goods[id] || (good.heals ? position.health >= position.most : good.fits ? !loads(id).length : !ammoNeeded) ? 'disabled' : ''}>${good.use} ${good.name}</button></div>`).join('')}
      </div><div class="community-section"><h3>Clothes</h3>
      <p><small>${escapeText(roster[active].name)} is wearing a ${wearName({ garment: position.look?.garment ?? 2, outfit: position.look?.outfit ?? 0 }).toLowerCase()} · ${Math.round((1 - armorOf(position.look)) * 100)}% protection</small></p>
      ${materials.wardrobe.map((one, i) => `<div class="location"><div><strong>${wearName(one)}</strong><small>${wearDetail(one)}</small></div><div class="roster-actions"><button data-wear="${i}">Wear ${wearName(one)}</button><button data-rip="${i}" ${atTable ? '' : 'disabled'}>Cut up for 2 cloth</button></div></div>`).join('') || '<p><small>Nothing spare. Search wardrobes, lockers and clothes shops.</small></p>'}
      </div><div class="community-section"><h3>Break Down</h3>
      ${Object.values(materials.items).some(Boolean) ? `<button data-scrap="all" ${atTable ? '' : 'disabled'}>Break down everything</button>` : '<p><small>Nothing to break down. Look for cans, phones, tools and old rags.</small></p>'}
      ${Object.entries(SCRAP_ITEMS).filter(([id]) => materials.items[id]).map(([id, item]) => `<div class="location"><div><strong>${item.name}</strong><small>${materials.items[id]} carried · ${givesText(item.gives)} each</small></div><button data-scrap="${id}" ${!atTable || !materials.items[id] ? 'disabled' : ''}>Scrap ${item.name}</button></div>`).join('')}
      </div><div class="community-section"><h3>Headstones</h3>
      ${remains.filter(({ state, words }) => state === 'buried' && !words).map(({ id, name }) => `<div class="location headstone"><div><strong>${escapeText(name)}</strong><small>2 stone + 1 metal · Stands at their grave</small><input data-words="${id}" maxlength="48" placeholder="Words for the stone" aria-label="Words for ${escapeText(name)}'s headstone"></div><button data-stone="${id}" ${atTable && stock.stone >= 2 && stock.metal >= 1 ? '' : 'disabled'}>Make Headstone for ${escapeText(name)}</button></div>`).join('') || `<p><small>${remains.some(({ state }) => state === 'buried') ? 'Every grave has its stone.' : 'No graves yet. Bury somebody first: digging turns up the stone you need.'}</small></p>`}
      </div><div class="community-section"><h3>Recipes</h3>
      ${Object.entries(CRAFT_RECIPES).map(([id, recipe]) => {
        const owned = ['hatchet', 'shovel'].includes(id) && materials[id], detail = owned ? `${recipe.name.replace('Craft ', '')} ready` : id === 'ammo' && !ammoNeeded ? 'Needs a long gun or crossbow with missing ammo' : recipe.detail;
        const cost = Object.entries(recipe.cost).map(([key, count]) => `${count} ${key === 'sticks' && count === 1 ? 'stick' : key}`).join(' + ');
        return `<div class="location"><div><strong>${recipe.name.replace('Craft ', '')}</strong><small>${cost} · ${detail}</small></div><button data-craft="${id}" ${!atTable || !canCraft(recipe, stock) || owned || id === 'ammo' && !ammoNeeded ? 'disabled' : ''}>${recipe.name}</button></div>`;
      }).join('')}</div>`;
  }
  const buttons = [...panel.querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[hidden]'));
  const replacement = buttons.find((button) => Object.keys(focus).some((key) => button.dataset[key] === focus[key]));
  if (replacement) replacement.focus({ preventScroll: true });
  else if (Object.keys(focus).length) $('resume').focus({ preventScroll: true });
}

/** "Rust raincoat", "Watch cap". */
export const wearName = ({ garment, outfit, gear }) => garment === undefined ? PALETTES.gear[gear][0] : `${PALETTES.outfit[outfit][0]} ${PALETTES.garment[garment][0].toLowerCase()}`;
const wearDetail = ({ garment, gear }) => { const part = garment === undefined ? { garment: 0, gear } : { garment, gear: 0 }, less = Math.round((1 - armorOf(part)) * 100); return less ? `Stops ${less}% of a blow` : 'Looks good, stops nothing'; };

// The same markers identify interactable sites in the field and in the HUD.
export function siteMarkers(scene) {
  const markers = [...BASES, ...CACHES, ...SAFEHOUSES].map((place) => {
    const marker = new T.Group(), color = place.supplies ? '#ffcd70' : '#9edadd';
    const material = new T.MeshBasicMaterial({ color });
    const ring = new T.Mesh(new T.RingGeometry(.78, .85, 24).rotateX(-Math.PI / 2), material);
    const token = new T.Mesh(new T.OctahedronGeometry(.17), material);
    token.position.y = place.supplies ? .9 : 1.23;
    const beam = new T.Mesh(new T.CylinderGeometry(.014, .022, .85, 6), new T.MeshBasicMaterial({ color, transparent: true, opacity: .39, depthWrite: false }));
    beam.position.y = token.position.y + .62;
    marker.add(ring, token, beam);
    if (place.supplies) {
      const crate = new T.Mesh(new T.BoxGeometry(.64, .4, .44), new T.MeshStandardMaterial({ color: '#75563c', roughness: 1 }));
      crate.position.y = .22;
      marker.add(crate);
    }
    const point = place.entry ? layout(place).desk : place;
    marker.position.set(point.x, place.entry ? .84 : .05, point.z);
    if (place.entry) marker.scale.setScalar(.48);
    scene.add(marker);
    return { place, marker, token, material };
  });
  return ({ visible, base, looted, time, campaign, claimReady }) => {
    for (const { place, marker, token, material } of markers) {
      marker.visible = visible && campaign === !!place.entry && !looted.has(place.id) &&
        (campaign ? claimReady(place) : !base || place.supplies || place === base);
      token.rotation.y = time * 1.8;
      material.color.set(place === base ? '#a9ef9a' : place.supplies ? '#ffcd70' : '#9edadd');
    }
  };
}
