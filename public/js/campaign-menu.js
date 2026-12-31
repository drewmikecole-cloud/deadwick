import { PALETTES, escapeText, fromLegacy, newCrew, portrait, profile, readCampaigns, writeCampaigns } from './campaign.js';
import { COURAGE, PERSONAS, isChild, settleNature } from './natures.js';
import { person } from './humans.js';
import { GUNS, MELEE, TRAITS, loadout, worldClock } from './rules.js';

const $ = (id) => document.getElementById(id);
export function campaignMenu({ open, close, start, talkTest, renderPortraits }) {
  const screen = $('campaign-screen'), content = $('campaign-content');
  let tab, slot, crew, deleting = null;
  const error = () => { $('campaign-message').textContent = 'Could not save. Check that browser storage is available.'; };
  function render(view = tab) {
    tab = view;
    screen.dataset.page = tab;
    $('campaign-start').hidden = tab !== 'setup';
    $('campaign-back').classList.toggle('lead', tab === 'legacy');
    const data = readCampaigns();
    $('campaign-message').textContent = '';
    $('campaign-title').textContent = { slots: 'Community Saves', setup: 'Set Up Your Survivors', legacy: 'Legacy Pool' }[tab];
    $('campaign-description').textContent = {
      slots: 'Three campaigns saved in this browser.',
      setup: crew?.length === 1 ? 'Customize the survivor aboard the cruise ship.' : 'Customize your founders aboard the night train.',
      legacy: 'Retired survivors can found a new campaign with fresh gear and health.',
    }[tab];
    if (tab === 'slots') {
      // the name is what a button does; the line under it only describes it
      const button = (action, name, detail = '', { index = '', lead = false } = {}) => `<button type="button" data-action="${action}" data-index="${index}" aria-label="${name}"${lead ? ' class="lead"' : ''}><span>${name}</span>${detail ? `<small>${detail}</small>` : ''}</button>`;
      content.innerHTML = `<div class="save-list menu-actions">${data.slots.map((save, index) => {
        const about = save && `Day ${worldClock(save.elapsed).day} · ${save.roster.filter(({ health }) => health > 0).length} alive · ${escapeText(save.baseName ?? 'Searching for shelter')}`, sure = deleting === index;
        return `<article class="save-card${sure ? ' deleting' : ''}">${!save ? button('new', `New Save ${index + 1}`, 'Empty slot', { index, lead: !index })
          : `${save.ended ? `<div class="save-lost"><span>Save ${index + 1}</span><small>Community lost · Day ${worldClock(save.elapsed).day}</small></div>` : button('resume', `Continue Save ${index + 1}`, about, { index, lead: !index })}
            ${button('delete', sure ? 'Confirm Delete' : 'Delete Save', '', { index })}${sure ? button('cancel', 'Cancel Delete', '', { index }) : ''}`}</article>`;
      }).join('')}</div><div class="save-extras menu-actions">${button('legacy', 'Legacy Pool', 'Retired survivors')}${button('talk-test', data.test ? 'Continue Talk Test' : 'NPC Talk Test', 'Try talking and trading')}${data.test ? button('talk-fresh', 'Restart Talk Test', 'Start it over') : ''}</div>`;
    } else if (tab === 'legacy') {
      content.innerHTML = data.legacy.length ? `<div class="slot-grid">${data.legacy.map((member) => `<article class="save-card">
        ${portrait(member.look)}<h3>${escapeText(member.name)}</h3><p>${TRAITS[member.trait]?.name ?? ''}</p></article>`).join('')}</div>`
        : '<p class="save-card">The pool is empty. Retire a healthy survivor from the Camp panel in a Community save to add them.</p>';
    } else {
      content.innerHTML = `<div class="founder-count" role="group" aria-label="Starting survivors">
        <button type="button" data-action="solo" aria-pressed="${crew.length === 1}">One Survivor</button>
        <button type="button" data-action="group" aria-pressed="${crew.length === 3}">Three Survivors</button>
      </div><div class="slot-grid">${crew.map((member, index) => `<article class="save-card founder" data-founder="${index}">
        ${portrait(member.look)}<h3>Founder ${index + 1}</h3>
        <label>Name <input data-name maxlength="24" value="${escapeText(member.name)}"></label>
        <p>${member.trait.name} · ${member.trait.scavenging ? '+1 item per salvage find' : member.trait.detail}</p>
        <p>${member.gun ? `Starts with a ${GUNS[member.gun].name.toLowerCase()}` : 'A child: cannot fight, and cannot be the one you play'}</p>
        <p><b class="courage ${member.courage}">${COURAGE[member.courage].name}</b> · ${COURAGE[member.courage].detail}</p>
        <p><b>${PERSONAS[member.persona].name}</b> · ${PERSONAS[member.persona].detail}</p>
        <div class="appearance">${Object.entries(PALETTES).filter(([part]) => part !== 'beard' || !isChild(member)).map(([part, choices]) => {
          const label = part === 'hairStyle' ? 'Hairstyle' : part === 'beard' ? 'Facial hair' : part[0].toUpperCase() + part.slice(1);
          return `<label>${label}<select aria-label="${label}" data-look="${part}">${choices.map(([name], choice) => `<option value="${choice}" ${(member.look[part] ?? person(member.look)[part] ?? (part === 'garment' ? 2 : 0)) === choice ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
        }).join('')}
        ${isChild(member) ? '' : `<label>Courage<select aria-label="Courage" data-nature="courage">${Object.entries(COURAGE).map(([id, { name }]) => `<option value="${id}" ${member.courage === id ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`}
        <label>Personality<select aria-label="Personality" data-nature="persona">${Object.entries(PERSONAS).filter(([, one]) => !!one.child === isChild(member)).map(([id, { name }]) => `<option value="${id}" ${member.persona === id ? 'selected' : ''}>${name}</option>`).join('')}</select></label></div>
        <div class="menu-actions"><button type="button" data-action="roll" data-index="${index}"><span>Reroll Founder ${index + 1}</span></button></div>
        ${data.legacy.length ? `<label>Use Legacy Survivor <select data-legacy><option value="">Choose from pool</option>${data.legacy.map((entry, pick) => `<option value="${pick}" ${crew.some((founder) => founder.legacyId === entry.id) ? 'disabled' : ''}>${escapeText(entry.name)}</option>`).join('')}</select></label>` : ''}
      </article>`).join('')}</div>`;
    }
    renderPortraits(content);
  }
  $('campaign-back').onclick = () => {
    if (tab === 'slots') close();
    else render('slots');
  };
  content.addEventListener('input', ({ target }) => {
    if (target.matches('[data-name]')) crew[Number(target.closest('[data-founder]').dataset.founder)].name = target.value;
  });
  content.addEventListener('change', ({ target }) => {
    const card = target.closest('[data-founder]');
    if (!card) return;
    const index = Number(card.dataset.founder);
    if (target.dataset.nature) { crew[index][target.dataset.nature] = target.value; render(); content.querySelector(`[data-founder="${index}"] [data-nature="${target.dataset.nature}"]`)?.focus(); return; }
    if (target.dataset.look) {
      crew[index].look[target.dataset.look] = Number(target.value);
      if (target.dataset.look === 'age') {
        settleNature(crew[index]);
        if (!isChild(crew[index]) && !crew[index].gun) Object.assign(crew[index], loadout(MELEE[index]));
        render(); content.querySelector(`[data-founder="${index}"] [data-look="age"]`)?.focus(); return;
      }
      card.querySelector('.survivor-portrait').outerHTML = portrait(crew[index].look);
      renderPortraits(card);
    } else if (target.matches('[data-legacy]') && target.value !== '') {
      const member = readCampaigns().legacy[Number(target.value)];
      if (!member) return;
      crew[index] = { ...fromLegacy(member, crew), legacyId: member.id };
      render();
    }
  });
  const focusOn = (action, index) => content.querySelector(`[data-action="${action}"][data-index="${index}"]`)?.focus();
  screen.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-action]');
    if (!button) return;
    const index = Number(button.dataset.index);
    switch (button.dataset.action) {
      case 'talk-test': talkTest(false); return;
      case 'talk-fresh': talkTest(true); return;
      case 'new': slot = index; crew = newCrew(); render('setup'); break;
      case 'solo':
        if (crew.length > 1) { crew = [crew.find((member) => !isChild(member)) ?? newCrew(1)[0]]; render(); content.querySelector('[data-action="solo"]').focus(); }
        break;
      case 'group':
        if (crew.length === 1) { crew = newCrew(3, crew); render(); content.querySelector('[data-action="group"]').focus(); }
        break;
      case 'legacy': render('legacy'); break;
      case 'roll': crew[index] = profile(crew); render(); break;
      case 'resume': start(index, readCampaigns().slots[index]); break;
      case 'start':
        if (crew.every(isChild)) { $('campaign-message').textContent = 'At least one founder has to be a grown-up.'; break; }
        if (!start(slot, null, crew.map((member, i) => ({ ...member, name: member.name.trim() || `Survivor ${i + 1}` })))) error();
        break;
      case 'cancel': deleting = null; render(); focusOn('delete', index); break;
      case 'delete': {
        if (deleting !== index) { deleting = index; render(); focusOn('delete', index); break; }
        const data = readCampaigns();
        data.slots[index] = null;
        if (!writeCampaigns(data)) { error(); break; }
        deleting = null;
        render();
        focusOn('new', index);
      }
    }
  });
  return () => { deleting = null; open(); render('slots'); content.querySelector('.lead')?.focus({ preventScroll: true }); };
}
