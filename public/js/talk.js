// The conversation screen: free typing, trade offers to accept or counter, and what came of it.
import { ITEMS, TALK, amount, asking, cleanOffer, consequence, count, fair, isWeapon, listing, makeAmends, packList, problems, remember, rulings, scene, settle, shortages, spare, standingWith, vet } from './npc.js';
import { agreesTo, readingOf, write } from './mind.js';
import { relationshipActivity, smallTalk } from './relationships.js';
import { COURAGE, PERSONAS, isChild } from './natures.js';
import { escapeText, portrait } from './campaign.js';

const $ = (id) => document.getElementById(id);
/** worldFor(npc): the live game around them. joins(npc): takes them into the group. changed(): save. closed(): back to the game. */
export function conversation({ worldFor, joins, sendOff, changed, closed, renderPortraits, bondWith, orderMate, canOrderMate }) {
  let npc = null, member = null, turn = 0, busy = false, ended = false, editing = null, topics = false;
  const worldOf = () => ({ ...worldFor(npc), community: !!member });
  const topicText = { check: 'How are you holding up?', road: 'How has the road been treating you?', story: 'What was your life like before all this?' };
  // the local server marks the page when it has an AI to ask; the public site does not
  let ai = document.documentElement.hasAttribute('data-npc-ai'), trouble = '';

  const log = (who, text) => { npc.lines.push({ who, text }); npc.lines.splice(0, Math.max(0, npc.lines.length - TALK.lines)); };
  async function consult(event, world, ruling) {
    const answer = await fetch('./api/npc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scene: scene(npc, world, ruling), lines: npc.lines.filter(({ who }) => who !== 'note').slice(-10), event }) });
    const data = await answer.json().catch(() => ({}));
    if (!answer.ok) throw new Error(data.error || 'no reply');
    trouble = '';
    return data;
  }
  /** Gets a line from whoever is writing, and only lets through what the game allows. */
  async function reply(event, world, ruling) {
    if (ai) try {
      let checked = vet(npc, await consult(event, world, ruling), ruling, world);
      if (checked.bad && event.kind === 'say') { // one chance to correct itself
        const { reading } = checked;
        checked = { ...vet(npc, await consult({ kind: 'fix', why: checked.bad, text: event.text }, world, ruling), ruling, world), ...(reading ? { reading } : {}) };
      }
      if (!checked.bad) return checked;
      return { ...vet(npc, write({ npc, world, ruling, event: { kind: 'fix', why: checked.bad } }), ruling, world), reading: checked.reading };
    } catch (error) {
      trouble = error.message;
      if (trouble === 'not signed in') ai = false;
    }
    const plain = vet(npc, write({ npc, world, ruling, event }), ruling, world);
    return plain.bad ? { ...vet(npc, write({ npc, world, ruling, event: { kind: 'fix', why: plain.bad } }), ruling, world), reading: plain.reading } : plain;
  }
  /** Runs one exchange while nothing else can be pressed. Forgets the answer if you have walked away. */
  async function during(work) {
    if (busy || !npc) return;
    const mine = ++turn;
    busy = true; editing = null; draw();
    try { await work(() => mine === turn && npc); } finally { if (mine === turn) { busy = false; draw(); if (!ended) $('talk-text').focus({ preventScroll: true }); } }
  }
  const speak = async (event, here) => {
    const world = worldOf(), ruling = rulings(npc, world), said = await reply(event, world, ruling);
    if (!here()) return null;
    log('them', said.say);
    return { ...said, world, ruling };
  };
  async function close_(offer, here) {
    const world = worldOf(), done = settle(npc, offer, world);
    if (!done.ok) { npc.offer = null; log('note', `No deal: ${done.why}.`); return; }
    if (member) {
      log('note', `Shared supplies: you gave ${listing(done.offer.want)} and received ${listing(done.offer.give)}.`);
      changed();
      return;
    }
    const forgiven = done.kind === 'favor' && makeAmends(npc);
    log('note', done.kind === 'favor' ? `You gave ${listing(done.offer.want)}${forgiven ? '. That settles things between you' : ''}` : done.kind === 'passage' ? `Safe passage until tomorrow, for ${listing(done.offer.want)}` : `You gave ${listing(done.offer.want)} and got ${listing(done.offer.give)}`);
    changed(); draw();
    await speak({ kind: 'deal', outcome: done.kind, offer: done.offer }, here);
  }
  const accept = () => npc?.offer && during((here) => close_(npc.offer, here));
  const say = (text, topic = '') => {
    text = String(text).replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!text || ended) return undefined;
    return during(async (here) => {
      const reading = readingOf(text);
      if (member || topic) {
        log('you', text);
        if (member && reading === 'threat') { log('them', 'We’re on the same side. Let’s leave it there.'); return; }
        const world = worldOf();
        log('them', smallTalk(npc, world.rapport.points, topic || (/road|travel/.test(text.toLowerCase()) ? 'road' : /past|before|story/.test(text.toLowerCase()) ? 'story' : 'check')));
        if (member && !['chat', 'question'].includes(reading) && !topic) return;
        if (bondWith(npc, 'chat', text)) log('note', 'You got to know each other a little better.');
        changed();
        return;
      }
      if (npc.offer && agreesTo(text)) { log('you', text); await close_(npc.offer, here); return; }
      // it is written into the log only now, so that the AI does not read it twice
      const asked = speak({ kind: 'say', text }, () => { if (!here()) return false; log('you', text); return true; });
      $('talk-log').lastElementChild?.insertAdjacentHTML('beforebegin', `<p class="you">${escapeText(text)}</p>`); bottom();
      const said = await asked;
      if (!said) return;
      const { notes, ends } = consequence(npc, said.reading, said.ruling, said.world, text);
      for (const note of notes) log('note', note);
      if (said.reading === 'threat') bondWith(npc, 'threat', text);
      else if (['chat', 'question'].includes(said.reading) && ['chat', 'question'].includes(reading) &&
        bondWith(npc, 'chat', text)) log('note', 'You got to know each other a little better.');
      if (said.reading !== 'threat') {
        if (said.offer) npc.offer = said.offer;
        if (said.joins) { remember(npc, 'joined', 'You joined the player’s group', said.world.day); joins(npc); log('note', `${npc.name} joined your group`); ended = true; }
      }
      if (ends) ended = true;
      changed();
    });
  };
  const counter = (raw) => during(async (here) => {
    const world = worldOf(), offer = cleanOffer(raw);
    const wrong = offer ? problems(npc, offer, world, { price: false })[0] : 'the offer makes no sense';
    const short = !wrong && shortages(offer, world);
    if (wrong || short.length) { log('note', `No deal: ${wrong || `you are short of ${listing(short)}`}.`); return; }
    log('you', offer.give.length || offer.passage ? `My ${listing(offer.want)} for ${offer.passage ? 'safe passage' : `your ${listing(offer.give)}`}.` : `Take ${listing(offer.want)}. I want nothing for it.`);
    if (fair(npc, offer, world)) { await close_(offer, here); return; }
    npc.offer = asking(npc, { give: offer.give, passage: offer.passage }, world);
    await speak({ kind: 'counter', offer, next: npc.offer }, here);
    changed();
  });
  const decline = () => { if (!npc?.offer || busy) return; npc.offer = null; log('note', 'You turned the offer down'); changed(); draw(); $('talk-text').focus(); };

  // ---- drawing
  const bottom = () => { $('talk-log').scrollTop = 1e6; };
  addEventListener('resize', () => { if (npc) bottom(); });
  function draw() {
    if (!npc) return;
    const world = worldOf(), { offer } = npc, { rapport } = world;
    $('talk-who').innerHTML = `${portrait(npc.look)}<div><h2 id="talk-name">${escapeText(npc.name)}</h2><p>${isChild(npc) ? 'Child' : { trader: 'Trader', guard: 'Guard', survivor: 'Survivor' }[npc.role]}${npc.courage ? ` · ${isChild(npc) ? '' : `${COURAGE[npc.courage].name}, `}${PERSONAS[npc.persona].name.toLowerCase()}` : ''} · ${escapeText(npc.faction ? world.factionName : 'No faction')}</p>
      <p class="talk-standing"><span class="${npc.rep >= 15 ? 'good' : npc.rep <= -15 ? 'bad' : ''}">${standingWith(npc)} (${npc.rep > 0 ? '+' : ''}${npc.rep})</span>${npc.faction ? ` · ${world.factionName}: ${world.relation} (${world.trust > 0 ? '+' : ''}${world.trust})${world.truce ? ' · Safe passage' : ''}` : ''}</p></div>`;
    renderPortraits($('talk-who'));
    if (member) $('talk-who').querySelector('p').textContent = `Community member · ${PERSONAS[npc.persona].name}`;
    const standing = $('talk-who').querySelector('.talk-standing');
    standing.hidden = !!member;
    standing.insertAdjacentHTML('afterend', `<p class="talk-relationship">${rapport.name} (${rapport.points}/100) · ${relationshipActivity(rapport)}</p>`);
    $('talk-log').innerHTML = npc.lines.map(({ who, text }) => `<p class="${who}">${escapeText(text)}</p>`).join('') + (busy ? '<p class="them thinking" aria-label="Thinking">…</p>' : '');
    bottom();
    const card = $('talk-offer');
    card.hidden = !editing && !offer || ended;
    if (editing) card.innerHTML = editor(world);
    else if (offer) {
      const short = shortages(offer, world), column = (title, list, extra = '') => `<div><h3>${title}</h3><ul>${list.map((e) => `<li>${amount(e)}</li>`).join('')}${extra || (list.length ? '' : '<li class="none">Nothing</li>')}</ul></div>`;
      card.innerHTML = `<div class="deal">${column('You give', offer.want)}${column('You get', offer.give, offer.passage ? '<li>Safe passage for a day</li>' : '')}</div>
        ${short.length ? `<p class="short">You are short of ${listing(short)}</p>` : ''}
        <div class="deal-buttons"><button type="button" data-talk="accept" ${short.length || busy ? 'disabled' : ''}>Accept</button><button type="button" data-talk="counter" ${busy ? 'disabled' : ''}>Counter</button><button type="button" data-talk="decline" ${busy ? 'disabled' : ''}>Decline</button></div>`;
    }
    const asks = !member && npc.role === 'survivor' && !npc.stationed && !ended;
    $('talk-chips').hidden = !asks; $('talk-farewell').hidden = !npc.call?.helped; $('talk-join').disabled = $('talk-farewell').disabled = busy;
    $('talk-text').disabled = busy || ended; $('talk-send').disabled = busy || ended; $('talk-trade').disabled = busy || ended;
    $('talk-chat').disabled = busy || ended; $('talk-chat').setAttribute('aria-expanded', topics);
    $('talk-topics').hidden = !topics || ended || !!editing;
    $('talk-topics').querySelectorAll('button').forEach((button) => { button.disabled = busy; });
    $('talk-threat').hidden = !!member || ended; $('talk-threat').disabled = busy;
    $('talk-order').hidden = !member || !canOrderMate(); $('talk-order').disabled = busy;
    if (member) $('talk-order').textContent = member.order === 'follow' ? 'Go back to base' : 'Follow me';
    $('talk-text').placeholder = ended ? 'The conversation is over' : `Say something to ${npc.name}`;
    $('talk-voice').textContent = member ? '' : ai ? trouble ? `AI did not answer (${trouble}), using built-in replies` : 'Replies written by Claude' : trouble ? `AI is ${trouble}, using built-in replies` : 'Built-in replies, no AI connected';
  }
  function editor(world) {
    const rows = (side, holder) => packList(holder).map(({ item, qty }) => `<li><span>${ITEMS[item].many}<small>${qty} ${side === 'want' ? 'yours' : 'theirs'}</small></span><button type="button" data-step="${side}:${item}:-1" aria-label="Less ${ITEMS[item].many}">−</button><b>${editing[side][item] ?? 0}</b><button type="button" data-step="${side}:${item}:1" aria-label="More ${ITEMS[item].many}">+</button></li>`).join('') || '<li class="none">Nothing</li>';
    return `<div class="deal editing"><div><h3>You give</h3><ul>${rows('want', (id) => member && isWeapon(id) ? 0 : world.wallet.count(id))}</ul></div><div><h3>You get</h3><ul>${editing.passage ? '<li>Safe passage for a day</li>' : ''}${rows('give', (id) => spare(npc, id))}</ul></div></div>
      <div class="deal-buttons"><button type="button" data-talk="submit">Make this offer</button><button type="button" data-talk="cancel">Cancel</button></div>`;
  }
  const edit = () => {
    const side = (list = []) => Object.fromEntries(list.map(({ item, qty }) => [item, qty]));
    editing = { give: side(npc.offer?.give), want: side(npc.offer?.want), passage: !!npc.offer?.passage };
    draw();
  };
  $('talk').addEventListener('click', ({ target }) => {
    const { talk, step } = target.closest('button')?.dataset ?? {};
    if (!npc || busy) return;
    if (step) {
      const [side, item, by] = step.split(':'), most = isWeapon(item) ? 1 : side === 'want' ? worldFor(npc).wallet.count(item) : count(npc, item);
      editing[side][item] = Math.max(0, Math.min(most, (editing[side][item] ?? 0) + Number(by)));
      const scroll = [...$('talk-offer').querySelectorAll('ul')].map((list) => list.scrollTop);
      draw();
      $('talk-offer').querySelectorAll('ul').forEach((list, i) => { list.scrollTop = scroll[i]; });
      $('talk-offer').querySelector(`[data-step="${step}"]`)?.focus({ preventScroll: true });
    } else if (talk === 'accept') accept();
    else if (talk === 'decline') decline();
    else if (talk === 'counter') edit();
    else if (talk === 'cancel') { editing = null; draw(); }
    else if (talk === 'submit') {
      const side = (list) => Object.entries(list).filter(([, qty]) => qty).map(([item, qty]) => ({ item, qty }));
      counter({ give: side(editing.give), want: side(editing.want), passage: editing.passage });
    }
  });
  $('talk-join').onclick = () => say('Will you join us?');
  $('talk-farewell').onclick = () => { if (busy || ended || !npc?.call?.helped) return; log('you', 'You are free to go. Stay safe out there.'); log('note', sendOff(npc)); ended = true; changed(); draw(); $('talk-leave').focus(); };
  $('talk-trade').onclick = () => { if (!busy) edit(); };
  $('talk-chat').onclick = () => { topics = !topics; editing = null; draw(); };
  $('talk-threat').onclick = () => { if (!member) say('Hand over your supplies or else.'); };
  $('talk-order').onclick = () => { if (member && canOrderMate()) { orderMate(member); changed(); draw(); } };
  $('talk-topics').onclick = ({ target }) => { const topic = target.closest('[data-topic]')?.dataset.topic; if (topic) say(topicText[topic], topic); };
  $('talk-form').onsubmit = (event) => { event.preventDefault(); const text = $('talk-text').value; if (busy || !text.trim()) return; $('talk-text').value = ''; say(text); };
  // the key that opened the conversation may still be held down
  $('talk-text').onkeydown = (event) => { if (event.repeat && event.key.length === 1 && !$('talk-text').value) event.preventDefault(); };
  function close() {
    if (!npc) return;
    turn++; busy = false; npc.offer = null; npc = member = null;
    closed();
  }
  $('talk-leave').onclick = close;
  return {
    open(who, campmate = false) {
      member = campmate ? who : null;
      npc = member ? { ...who, role: 'survivor', rep: 0, items: member.personalItems ??= {}, lines: [], keeps: [], needs: [], offer: null } : who;
      ended = false; editing = null; busy = false; topics = false;
      if (member) { log('them', smallTalk(npc, worldOf().rapport.points, 'check')); draw(); return; }
      if (npc.lines.length && npc.met) npc.lines = npc.lines.slice(-6);
      const { day } = worldFor(npc);
      if (npc.lines.length && npc.talked !== day) log('note', `Day ${day}`);
      npc.talked = day;
      npc.met ||= worldFor(npc).day;
      $('talk-text').value = '';
      return during((here) => speak({ kind: 'greet' }, here));
    },
    say, accept, decline, counter, close, get npc() { return npc; }, get busy() { return busy; },
  };
}
