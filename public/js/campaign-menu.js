import { PALETTES, escapeText, fromLegacy, newCrew, portrait, profile, readCampaigns, writeCampaigns } from './campaign.js';
import { TRAITS, worldClock } from './rules.js';

const $ = (id) => document.getElementById(id);
export function campaignMenu({ open, close, start, renderPortraits }) {
  const content = $('campaign-content');
  let tab, slot, crew, deleting = null;
  const error = () => { $('campaign-message').textContent = 'Could not save. Check that browser storage is available.'; };
  function render(view = tab) {
    tab = view;
    const data = readCampaigns();
    $('campaign-message').textContent = '';
    $('campaign-title').textContent = { slots: 'Community Saves', setup: 'Set Up Your Survivors', legacy: 'Legacy Pool' }[tab];
    $('campaign-description').textContent = {
      slots: 'Three campaigns saved in this browser.',
      setup: 'Customize your three founders before boarding the train.',
      legacy: 'Retired survivors can found a new campaign with fresh gear and health.',
    }[tab];
    if (tab === 'slots') {
      content.innerHTML = `<div class="slot-grid">${data.slots.map((save, index) => `<article class="save-card">
        <h3>Save ${index + 1}</h3>
        <p>${save ? `Day ${worldClock(save.elapsed).day} · ${save.roster.filter(({ health }) => health > 0).length} alive` : 'Empty slot'}</p>
        ${save ? `<p>${escapeText(save.baseName ?? 'Searching for shelter')}</p>
          ${!save.ended ? `<button data-action="resume" data-index="${index}">Continue Save ${index + 1}</button>` : '<p>Community lost</p>'}
          <button data-action="delete" data-index="${index}">${deleting === index ? 'Confirm Delete' : 'Delete Save'}</button>
          ${deleting === index ? '<button data-action="cancel">Cancel Delete</button>' : ''}
        ` : `<button data-action="new" data-index="${index}">New Save ${index + 1}</button>`}
        </article>`).join('')}</div><button data-action="legacy">Legacy Pool</button>`;
    } else if (tab === 'legacy') {
      content.innerHTML = data.legacy.length ? `<div class="slot-grid">${data.legacy.map((member) => `<article class="save-card">
        ${portrait(member.look)}<h3>${escapeText(member.name)}</h3><p>${TRAITS[member.trait]?.name ?? ''}</p></article>`).join('')}</div>`
        : '<p class="save-card">The pool is empty. Retire a healthy survivor from the Camp panel in a Community save to add them.</p>';
    } else {
      content.innerHTML = `<div class="slot-grid">${crew.map((member, index) => `<article class="save-card founder" data-founder="${index}">
        ${portrait(member.look)}<h3>Founder ${index + 1}</h3>
        <label>Name <input data-name maxlength="24" value="${escapeText(member.name)}"></label>
        <p>${member.trait.name} · ${member.trait.scavenging ? '+1 item per salvage find' : member.trait.detail}</p>
        <div class="appearance">${Object.entries(PALETTES).map(([part, choices]) => {
          const label = part === 'hairStyle' ? 'Hairstyle' : part[0].toUpperCase() + part.slice(1);
          return `<label>${label}<select aria-label="${label}" data-look="${part}">${choices.map(([name], choice) => `<option value="${choice}" ${(member.look[part] ?? (part === 'garment' ? 2 : 0)) === choice ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
        }).join('')}</div>
        <button data-action="roll" data-index="${index}">Reroll Founder ${index + 1}</button>
        ${data.legacy.length ? `<label>Use Legacy Survivor <select data-legacy><option value="">Choose from pool</option>${data.legacy.map((entry, pick) => `<option value="${pick}" ${crew.some((founder) => founder.legacyId === entry.id) ? 'disabled' : ''}>${escapeText(entry.name)}</option>`).join('')}</select></label>` : ''}
      </article>`).join('')}</div><button data-action="start">Start Campaign</button>`;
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
    if (target.dataset.look) {
      crew[index].look[target.dataset.look] = Number(target.value);
      card.querySelector('.survivor-portrait').outerHTML = portrait(crew[index].look);
      renderPortraits(card);
    } else if (target.matches('[data-legacy]') && target.value !== '') {
      const member = readCampaigns().legacy[Number(target.value)];
      if (!member) return;
      crew[index] = { ...fromLegacy(member, crew), legacyId: member.id };
      render();
    }
  });
  content.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-action]');
    if (!button) return;
    const index = Number(button.dataset.index);
    switch (button.dataset.action) {
      case 'new': slot = index; crew = newCrew(); render('setup'); break;
      case 'legacy': render('legacy'); break;
      case 'roll': crew[index] = profile(crew); render(); break;
      case 'resume': start(index, readCampaigns().slots[index]); break;
      case 'start':
        if (!start(slot, null, crew.map((member, i) => ({ ...member, name: member.name.trim() || `Survivor ${i + 1}` })))) error();
        break;
      case 'cancel': deleting = null; render(); break;
      case 'delete': {
        if (deleting !== index) { deleting = index; render(); break; }
        const data = readCampaigns();
        data.slots[index] = null;
        if (!writeCampaigns(data)) { error(); break; }
        deleting = null;
        render();
      }
    }
  });
  return () => { deleting = null; open(); render('slots'); $('campaign-back').focus(); };
}
