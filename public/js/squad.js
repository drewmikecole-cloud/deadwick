// The people you are not playing: how they walk, and the quick menu to switch to them or give them orders.
import { GUNS, SQUAD, INFECTION_SECONDS, clear, push, infectionTime } from './rules.js';
import { COURAGE, PERSONAS, isChild } from './natures.js';
import { escapeText, portrait } from './campaign.js';
import { relationshipActivity } from './relationships.js';

const way = { x: 0, z: 0 };
const turnTo = (member, x, z, dt) => {
  let turn = (Math.atan2(member.x - x, member.z - z) - member.yaw) % (Math.PI * 2);
  if (turn > Math.PI) turn -= Math.PI * 2; else if (turn < -Math.PI) turn += Math.PI * 2;
  member.yaw += turn * Math.min(1, dt * 8);
};
/** One step towards goal, stopping short of it. field must be aimed at the goal. yaw counts as the player's does. */
export function walk(member, goal, dt, { solids, field, stop, hurry = true, slack = SQUAD.slack, fast = 0 }) {
  const dx = goal.x - member.x, dz = goal.z - member.z, d = Math.hypot(dx, dz);
  member.moving = d > stop + (member.moving ? 0 : slack);
  if (!member.moving) { member.pace = member.stuck = 0; return; }
  const speed = fast ? fast : !hurry ? SQUAD.walk : d > 7 ? SQUAD.run : d > 4 ? SQUAD.jog : SQUAD.walk;
  way.x = way.z = 0;
  if (d >= 9 || !clear(member.x, member.z, goal.x, goal.z, solids)) field.way(member.x, member.z, way);
  if (!way.x && !way.z) { way.x = dx / d; way.z = dz / d; }
  const { x, z } = member, far = Math.min(speed * dt, d);
  turnTo(member, x + way.x, z + way.z, dt);
  member.x += way.x * far; member.z += way.z * far;
  push(member, SQUAD.radius, solids);
  const pace = Math.hypot(member.x - x, member.z - z) / dt;
  member.pace = pace;
  member.stuck = pace < speed * .2 ? (member.stuck || 0) + dt : 0;
}
/** Nobody stands inside anybody else, or in your face. */
export function spread(members, player, solids) {
  members.forEach((member, i) => {
    for (const other of [player, ...members.slice(0, i)]) {
      const dx = member.x - other.x, dz = member.z - other.z, d = Math.hypot(dx, dz);
      if (d >= SQUAD.room) continue;
      const k = d > .001 ? (SQUAD.room - d) / d : 0;
      member.x += k ? dx * k : SQUAD.room; member.z += dz * k;
      push(member, SQUAD.radius, solids);
    }
  });
}
export const lookAt = turnTo;

const $ = (id) => document.getElementById(id);
const percent = (value) => Math.round(value * 100);
/** What somebody is good at, in numbers: everyone is at 100%, and a trait lifts one of them. */
export const skills = ({ trait }) => [
  ['Speed', percent(trait.speed ?? 1)], ['Accuracy', percent(1 / (trait.spread ?? 1))],
  ['Reloading', percent(1 / (trait.reload ?? 1))], ['Recovery', percent(trait.recovery ?? 1)],
];
const bar = (label, text, part, tone = '') => `<div class="vital ${tone}"><span>${label}</span><b>${text}</b><i><u style="width:${Math.max(0, Math.min(100, part * 100)).toFixed(1)}%"></u></i></div>`;

/** The names over their heads. Each is a button as tall as the person under it. */
export function drawNames({ people, selected, active, leader }) {
  let key = 0;
  $('squad-list').innerHTML = people.map(({ member, index }) => {
    const you = index === active, n = you ? 0 : ++key;
    return `<button type="button" class="pick${index === selected ? ' selected' : ''}" data-pick="${index}" aria-pressed="${index === selected}">
      <span class="pick-badge">${index === leader ? '★ ' : ''}${you ? 'You' : n <= 5 ? `<kbd>${n}</kbd>` : ''}</span><strong>${escapeText(member.name)}</strong><em class="courage ${member.courage}">${isChild(member) ? 'Child' : COURAGE[member.courage].name}</em></button>`;
  }).join('');
}
export function placeNames(places) {
  [...$('squad-list').children].forEach((label, i) => {
    const { left, right, top, bottom } = places[i];
    label.style.left = `${left}px`; label.style.width = `${right - left}px`;
    label.style.top = `${top - 60}px`; label.style.height = `${bottom - top + 66}px`;
  });
}
/** Vitals, skills, record and weapons of the one you picked. */
export function drawCard({ member, person, you, leads, day, elapsed, status, rapport }) {
  const infected = person.infectedUntil !== null, left = person.infectedUntil - elapsed, health = Math.ceil(person.health), { kills, heads, since } = member.record;
  $('squad-card').innerHTML = `<h3>${escapeText(member.name)}</h3><p class="card-status">${you ? 'You are playing as them' : status}${leads ? ' · Camp leader' : ''}</p>
    ${rapport ? `<h4>Relationship</h4>${bar(rapport.name, `${rapport.points} / 100`, rapport.points / 100, 'good')}<p class="card-trait">${relationshipActivity(rapport)}</p>` : ''}
    <h4>Vitals</h4>
    ${bar('Health', `${health} / ${person.most}`, person.health / person.most, person.health / person.most > .5 ? 'good' : person.health / person.most > .25 ? 'fair' : 'bad')}
    ${bar('Infection', infected ? `${infectionTime(left)} left` : 'None', infected ? 1 - left / INFECTION_SECONDS : 0, 'bad')}
    <h4>Personality</h4><p class="card-trait"><b class="courage ${member.courage}">${COURAGE[member.courage].name}</b> · ${COURAGE[member.courage].detail}</p>
    <p class="card-trait"><b>${PERSONAS[member.persona].name}</b> · ${PERSONAS[member.persona].detail}</p>
    <h4>Skills</h4><p class="card-trait"><b>${member.trait.name}</b> · ${member.trait.scavenging ? '+1 item per salvage find' : member.trait.detail}</p>
    <dl>${skills(member).map(([name, value]) => `<div class="${value > 100 ? 'better' : ''}"><dt>${name}</dt><dd>${value}%</dd></div>`).join('')}</dl>
    <h4>Record</h4><dl><div><dt>Zombie kills</dt><dd>${kills}</dd></div><div><dt>Headshots</dt><dd>${heads}</dd></div><div><dt>Days here</dt><dd>${day - since + 1}</dd></div></dl>
    <h4>Weapons</h4><ul>${Object.entries(person.own).map(([id, { clip, spare }]) => `<li${id === person.gun ? ' class="held"' : ''}>${GUNS[id].name}<span>${GUNS[id].melee ? 'Melee' : `${clip} + ${spare === Infinity ? '∞' : spare}`}</span></li>`).join('') || `<li>${isChild(member) ? 'None. They are a child' : 'None'}</li>`}</ul>`;
}
export function drawObituaries(obituaries) {
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  $('obituary-view').innerHTML = `<header><h2>Obituary</h2><p>${obituaries.length ? `${count(obituaries.length, 'survivor')} lost along the way` : ''}</p></header>` + (obituaries.length
    ? `<div class="grave-grid">${[...obituaries].reverse().map(({ name, look, trait, day, clock, cause, kills, heads, days, leader, turned, rest, was, buried, words, lying }) => `<article class="grave">
      ${portrait(look)}<div><h3>${escapeText(name)}</h3><p class="grave-date">${day ? `Day ${day}${clock ? ` · ${clock}` : ''}` : 'Date unknown'}</p>
      <p class="grave-cause">${escapeText(cause)}</p>
      <p>${was ? `${was} · ` : ''}${trait}${leader ? ' · Camp leader' : ''}${days ? ` · ${count(days, 'day')} with the community` : ''}</p>
      <p>${count(kills, 'zombie kill')} · ${count(heads, 'headshot')}</p>
      ${rest ? `<p class="grave-rest">Laid to rest by ${escapeText(rest.by)} on day ${rest.day}</p>` : turned ? '<p class="grave-turned">Turned. Still out there somewhere.</p>' : ''}
      ${words ? `<p class="grave-words">“${escapeText(words)}”</p>` : ''}${buried ? `<p class="grave-rest">Buried on day ${buried}</p>` : lying ? '<p>Not buried yet</p>' : ''}</div></article>`).join('')}</div>`
    : '<p class="no-graves">Nobody has died. Keep it that way.</p>');
}
