import * as T from '../vendor/three.module.js';
import { BASES, CACHES } from './plan.js';
import { COMMUNITY, SHELTERS, DIPLOMACY, CLAIM_LIMITS, factionStanding, infectionTime } from './rules.js';
import { escapeText, portrait } from './campaign.js';

const $ = (id) => document.getElementById(id);
export const distanceTo = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function drawCommunity({ roster, active, supplies, base, level, looted, tracked, position, home, groups, day, elapsed, leader, campaign, retirement, buildings, claims, siteStatus, requirements, strength }) {
  const living = roster.filter((member) => member.health > 0).length;
  const shelter = SHELTERS[level], upgrade = SHELTERS[level + 1];
  const panel = $('community-panel');
  const focus = panel.contains(document.activeElement) ? document.activeElement.dataset : {};
  $('community-summary').textContent = `${living} ${living === 1 ? 'survivor' : 'survivors'} · ${supplies} ${supplies === 1 ? 'supply' : 'supplies'}${base ? ` · ${living}/${shelter.beds} beds filled` : ''}${campaign ? ` · ${claims.size}/${CLAIM_LIMITS[level]} claims · Strength ${strength}` : ''}`;
  $('roster').innerHTML = roster.map((member, index) => {
    const survivor = index === active ? position : member;
    const hp = Math.ceil(survivor.health);
    const status = index === active ? 'Active' : member.retired ? 'Retired' : hp <= 0 ? 'Lost' : 'Switch';
    const name = escapeText(member.name);
    return `<article class="survivor ${index === active ? 'active' : ''}">
      <div>${campaign ? portrait(member.look) : ''}<h4>${name}${index === leader ? ' <span class="role-label">Camp leader</span>' : ''}</h4><p>${member.trait.name} · ${member.trait.detail}</p>
      <small>${hp > 0 ? `${hp} / ${survivor.most} health` : status}</small>
      ${hp > 0 && survivor.infectedUntil !== null ? `<small class="infection">Infected · ${infectionTime(survivor.infectedUntil - elapsed)} left</small>` : ''}</div>
      <div class="roster-actions"><button data-survivor="${index}" aria-label="${status} ${name}" ${status !== 'Switch' ? 'disabled' : ''}>${status}</button>
      ${campaign && status === 'Switch' && survivor.infectedUntil === null ? `<button data-retire="${index}">${retirement === index ? 'Confirm Retirement' : 'Send to Legacy'}</button>` : ''}</div>
    </article>`;
  }).join('');
  $('leadership').innerHTML = `<p>${leader === null ? 'No leader appointed.' : `Camp leader: ${escapeText(roster[leader].name)}`}</p>
    <p>${campaign ? 'The leader organizes a daily supply delivery once you claim a base.' : 'The leader keeps the camp organized and earns one extra supply per cleared wave.'}</p>
    <button data-leader="appoint" ${active === leader ? 'disabled' : ''}>Appoint active survivor</button>`;
  $('factions').innerHTML = groups.map(({ site, trust, lastAid, people, post }) => {
    const alive = people.some((person) => person.health > 0);
    return `<article class="faction-row"><div><h4>${site.name}</h4><p>${site.detail}</p>
      <small style="color:${site.color}">${alive ? `${factionStanding(trust)} · Trust ${trust}` : 'Outpost lost'}</small>${post && alive ? `<small>Occupies ${post.name}</small>` : ''}</div>
      <div class="faction-actions">
        <button data-aid="${site.id}" aria-label="Send aid to ${site.name}" ${!alive || lastAid === day || supplies < DIPLOMACY.aidCost || trust >= 100 ? 'disabled' : ''}>${lastAid === day ? 'Aid sent today' : `Send aid · ${DIPLOMACY.aidCost}`}</button>
        <button data-track="${(post ?? site).id}" aria-label="Track ${site.name}" aria-pressed="${tracked === (post ?? site)}">${tracked === (post ?? site) ? 'Tracking' : 'Track outpost'}</button>
      </div></article>`;
  }).join('');
  $('base').innerHTML = base ? `
    <h4>${base.name} <span>Level ${level + 1}</span></h4>
    <p>${shelter.name} · ${shelter.detail}</p>
    ${level === 2 ? '<small>Infirmary recovery stays active.</small>' : ''}
    ${home ? '' : '<p>Return to base to upgrade or recruit.</p>'}
    <div class="base-actions">
      ${upgrade ? `<button data-manage="upgrade" ${!home || supplies < upgrade.cost ? 'disabled' : ''}>Upgrade to ${upgrade.name} · ${upgrade.cost}</button>` : ''}
      <button data-manage="recruit" ${!home || living >= shelter.beds || supplies < COMMUNITY.recruitCost ? 'disabled' : ''}>Recruit survivor · ${COMMUNITY.recruitCost}</button>
    </div>
    ${living >= shelter.beds ? '<small>All beds are filled.</small>' : ''}
  ` : '<p>Follow a shelter marker and claim it to unlock upgrades and recruitment.</p>';
  const locations = [...(base ? [base] : BASES), ...CACHES.filter((cache) => !looted.has(cache.id)), ...buildings.filter((site) => site !== base)];
  if (campaign) locations.sort((a, b) => Number(claims.has(b.id)) - Number(claims.has(a.id)) || distanceTo(position, a) - distanceTo(position, b));
  $('locations').innerHTML = locations.map((place) => {
    const d = Math.round(distanceTo(position, place));
    const label = place === base ? 'Home' : place.supplies ? `+${place.supplies} supplies` : 'Shelter';
    return `<div class="location"><div><strong>${place.name}</strong><small>${place.type ? `${place.quarter} · ${siteStatus(place)} · ${looted.has(place.id) ? 'Looted' : 'Loot available'}` : label} · ${d} m</small>
      ${place.type && !claims.has(place.id) ? `<small>${requirements(place).length ? `Requires ${requirements(place).join(', ')}` : 'Claim requirements met'}</small>` : ''}</div>
      <div class="roster-actions"><button data-track="${place.id}" aria-label="Track ${place.name}" aria-pressed="${tracked === place}">${tracked === place ? 'Tracking' : 'Track'}</button>
      ${place !== base && claims.has(place.id) ? `<button data-release="${place.id}" aria-label="Release ${place.name}">Release</button>` : ''}</div></div>`;
  }).join('');
  const buttons = [...panel.querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[hidden]'));
  const replacement = buttons.find((button) => Object.keys(focus).some((key) => button.dataset[key] === focus[key]));
  if (replacement) replacement.focus({ preventScroll: true });
  else if (Object.keys(focus).length) $('resume').focus({ preventScroll: true });
}

// The same markers identify interactable sites in the field and in the HUD.
export function siteMarkers(scene) {
  const markers = [...BASES, ...CACHES].map((place) => {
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
    marker.position.set(place.x, .05, place.z);
    scene.add(marker);
    return { place, marker, token, material };
  });
  return ({ visible, base, looted, time }) => {
    for (const { place, marker, token, material } of markers) {
      marker.visible = visible && !looted.has(place.id) && (!base || place.supplies || place === base);
      token.rotation.y = time * 1.8;
      material.color.set(place === base ? '#a9ef9a' : place.supplies ? '#ffcd70' : '#9edadd');
    }
  };
}
