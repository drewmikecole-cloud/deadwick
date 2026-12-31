// Who the strangers are and what the game lets them do. No drawing and no AI in here: whatever writes the dialogue
// can only propose; everything below decides, from real inventories, faction rules and memories.
import { GUNS, roll, factionStanding } from './rules.js';
import { TROUBLE } from './encounters.js';
import { CHILD, COURAGE, PERSONAS, isChild, settleNature } from './natures.js';

/** Everything that can change hands. worth is a rough price; needs and personality bend it. */
export const ITEMS = {
  food: { one: 'can of food', many: 'cans of food', worth: 3 },
  snack: { one: 'snack', many: 'snacks', worth: 1.5 }, water: { one: 'bottle of water', many: 'bottles of water', worth: 2 }, bandage: { one: 'bandage', many: 'bandages', worth: 4 },
  medicine: { one: 'pack of medicine', many: 'packs of medicine', worth: 8 },
  ammo: { one: 'box of ammo', many: 'boxes of ammo', worth: 5 },
  supplies: { one: 'bundle of supplies', many: 'bundles of supplies', worth: 4 },
  metal: { one: 'piece of metal', many: 'pieces of metal', worth: 1.5 },
  sticks: { one: 'stick', many: 'sticks', worth: .5 },
  wood: { one: 'log of wood', many: 'logs of wood', worth: 1.2 },
  cloth: { one: 'piece of cloth', many: 'pieces of cloth', worth: 1.2 }, parts: { one: 'electronic part', many: 'electronic parts', worth: 2.5 }, phone: { one: 'dead phone', many: 'dead phones', worth: 2.5 },
  utensils: { one: 'piece of bent cookware', many: 'pieces of bent cookware', worth: 2.5 },
  hardware: { one: 'piece of broken hardware', many: 'pieces of broken hardware', worth: 4 },
  machinery: { one: 'machine part', many: 'machine parts', worth: 5.5 },
  pistol: { one: 'pistol', many: 'pistols', worth: 16 }, shotgun: { one: 'shotgun', many: 'shotguns', worth: 24 },
  rifle: { one: 'rifle', many: 'rifles', worth: 30 }, crossbow: { one: 'crossbow', many: 'crossbows', worth: 26 },
  carbine: { one: 'carbine', many: 'carbines', worth: 28 }, hunting: { one: 'hunting rifle', many: 'hunting rifles', worth: 30 },
  pills: { one: 'pack of painkillers', many: 'packs of painkillers', worth: 3.5 }, firstaid: { one: 'first aid kit', many: 'first aid kits', worth: 11 }, kit: { one: 'repair kit', many: 'repair kits', worth: 10 }, gas: { one: 'gas can', many: 'gas cans', worth: 8 },
  bat: { one: 'baseball bat', many: 'baseball bats', worth: 5 }, machete: { one: 'machete', many: 'machetes', worth: 6 }, crowbar: { one: 'crowbar', many: 'crowbars', worth: 6 },
};
export const TALK = { range: 3, hail: 13, earshot: 14, passageWorth: 9, memories: 14, lines: 16, threatTrust: 12, calledTrust: 18 };
const isItem = (id) => typeof id === 'string' && Object.hasOwn(ITEMS, id);
export const isWeapon = (id) => Object.hasOwn(GUNS, id);
export const amount = ({ item, qty }) => `${qty} ${ITEMS[item][qty === 1 ? 'one' : 'many']}`;
export const listing = (entries) => entries.length ? entries.map(amount).join(', ').replace(/, ([^,]*)$/, ' and $1') : 'nothing';
export const count = (npc, item) => isItem(item) ? npc.items[item] ?? 0 : 0;
/** What they would actually part with: not the gun they stand guard with. */
export const spare = (npc, item) => npc.keeps.includes(item) ? 0 : count(npc, item);
export const packList = (holder) => Object.keys(ITEMS).map((item) => ({ item, qty: holder(item) })).filter(({ qty }) => qty > 0);
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

const NAMES = ['Abel', 'Brook', 'Corin', 'Dov', 'Edda', 'Farrow', 'Greer', 'Hollis', 'Ines', 'Joss', 'Kestrel', 'Lowe', 'Marlo', 'Nessa', 'Orrin', 'Petra', 'Quill', 'Rhoda', 'Silas', 'Tamsin', 'Vesper', 'Wyatt', 'Yara', 'Zeb'];
const TRAITS = {
  nerve: ['jumpy', 'steady'], greed: ['easy about prices', 'sharp with a bargain'], warmth: ['gruff', 'kind'], pride: ['modest', 'proud'], loyalty: ['out for themselves', 'loyal'],
};
const WHY = { food: 'has barely eaten in two days', medicine: 'has a wound that is going bad', ammo: 'is nearly out of rounds', supplies: 'has nothing left to patch their gear with', metal: 'needs to mend a door' };
/** Makes somebody up. The same seed and id always give the same person; given overrides anything. */
export function newNpc(seed, id, { role = 'survivor', faction = null, stationed = false, taken = [], day = 1, childOdds = .4, ...given } = {}) {
  const r = (part) => roll(seed, `${id}:${part}`), pick = (part, list) => list[Math.floor(r(part) * list.length)];
  const nature = Object.fromEntries(Object.keys(TRAITS).map((name) => [name, +r(name).toFixed(2)]));
  if (stationed) nature.loyalty = Math.max(.75, nature.loyalty);
  if (role === 'trader') nature.greed = Math.max(.35, nature.greed);
  const free = NAMES.filter((name) => !taken.includes(name));
  const need = pick('need', role === 'trader' ? ['food', 'food', 'medicine', 'metal'] : role === 'guard' ? ['food', 'medicine', 'supplies'] : ['medicine', 'food', 'ammo']);
  const items = role === 'trader' ? { ammo: 3 + Math.floor(r('ammo') * 3), hardware: 2, supplies: 1 + Math.floor(r('supplies') * 3), [pick('ware', ['pistol', 'crossbow', 'shotgun', 'medicine'])]: 1 }
    : role === 'guard' ? { pistol: 1, ammo: 2 + Math.floor(r('ammo') * 2), food: 1 } : { metal: 2, sticks: 3, [pick('melee', ['bat', 'machete', 'crowbar'])]: 1 };
  if (need !== 'ammo') delete items[need];
  const child = role === 'survivor' && !stationed && id !== 'loner' && r('child') < childOdds;
  if (child) { nature.nerve = .15; nature.pride = .2; nature.greed = .2; for (const item of Object.keys(items)) if (isWeapon(item)) delete items[item]; }
  const npc = {
    id, name: pick('name', free.length ? free : NAMES), role, faction, stationed, nature,
    look: Object.fromEntries([['skin', 4], ['hair', 5], ['outfit', 5], ['garment', 3], ['body', 3], ['face', 3], ['hairStyle', 7], ['gear', 3], ['sex', 2], ['age', 3], ['beard', 3], ['unique', 1e6]].map(([part, n]) => [part, Math.floor(r(part) * n)])),
    rep: 0, items, keeps: role === 'guard' ? ['pistol'] : [], needs: [{ item: need, qty: need === 'medicine' ? 1 : 2, why: WHY[need] }],
    memories: [], lines: [], offer: null, met: 0, seen: day, favorDay: 0, dealDay: 0, awayUntil: 0, gone: false, ...given,
  };
  if (child) npc.look.age = CHILD;
  let n = 0;
  settleNature(npc, () => r('mind' + n++));
  // how they take a threat and how they behave next to the dead come from the same nerve
  if (!child && npc.courage !== 'helpless') npc.courage = npc.nature.nerve > .66 ? 'brave' : npc.nature.nerve > .33 ? 'steady' : 'scared';
  if (stationed && ['helpless', 'scared'].includes(npc.courage)) npc.courage = 'steady';
  return npc;
}
/** The two strongest things about them, in words. */
export function temper(npc) {
  return Object.entries(npc.nature).filter(([name]) => name !== 'loyalty' || npc.faction).sort((a, b) => Math.abs(b[1] - .5) - Math.abs(a[1] - .5)).slice(0, 2).map(([name, v]) => TRAITS[name][v >= .5 ? 1 : 0]).join(' and ');
}
export const standingWith = (npc) => npc.rep >= 45 ? 'Trusts you' : npc.rep >= 15 ? 'Likes you' : npc.rep > -15 ? 'Unsure of you' : npc.rep > -45 ? 'Distrusts you' : 'Hates you';

export function remember(npc, kind, text, day, more = {}) {
  npc.memories.push({ kind, text, day, ...more });
  // small deals are forgotten first; threats and favors last
  while (npc.memories.length > TALK.memories) npc.memories.splice(Math.max(0, npc.memories.findIndex(({ kind: k }) => k === 'deal')), 1);
}
const shift = (npc, by) => { npc.rep = Math.round(clamp(npc.rep + by, -100, 100)); };
const grudge = (npc) => npc.memories.find(({ kind, forgiven }) => (kind === 'threat' || kind === 'hurt') && !forgiven);
export const favor = (npc) => npc.memories.findLast(({ kind }) => kind === 'favor');

/** A new day: people eat, get hungry again, and traders find new stock. */
export function wake(npc, day) {
  if (day <= npc.seen) return;
  npc.seen = day;
  if (!npc.needs.length) npc.needs.push(count(npc, 'food') ? { item: 'medicine', qty: 1, why: WHY.medicine } : { item: 'food', qty: 2, why: WHY.food });
  if (npc.role === 'trader') for (const [item, stock] of [['ammo', 3], ['hardware', 2], ['supplies', 2]]) npc.items[item] = Math.max(count(npc, item), stock);
}

// ---- what things are worth to them
const needOf = (npc, item) => npc.needs.find((need) => need.item === item);
export function gain(npc, { item, qty }) {
  const wanted = Math.min(qty, needOf(npc, item)?.qty ?? 0), { worth } = ITEMS[item];
  return wanted * worth * 2.2 + (qty - wanted) * worth * (npc.role === 'trader' ? 1 : .8);
}
export const cost = (npc, { item, qty }) => ITEMS[item].worth * qty * (needOf(npc, item) ? 2.2 : 1);
export const margin = (npc, world) => clamp(1 + npc.nature.greed * .35 - (npc.rep + (world?.rapport?.points ?? 0) * .4) / 250, .75, 1.7);
const passagePrice = (npc, world) => TALK.passageWorth * (1 + Math.max(0, -world.trust) / 100) * (grudge(npc) ? 2 : 1);
const total = (entries, f) => entries.reduce((sum, entry) => sum + f(entry), 0);
export function fair(npc, { give, want, passage }, world) {
  return !!world.community || total(want, (e) => gain(npc, e)) + .01 >= (total(give, (e) => cost(npc, e)) + (passage ? passagePrice(npc, world) : 0)) * margin(npc, world);
}
/** The least they would ask for these goods, starting from what they need and you carry. */
export function asking(npc, { give = [], passage = false }, world) {
  const want = {}, offer = () => ({ give, want: Object.entries(want).map(([item, qty]) => ({ item, qty })), passage });
  const giving = new Set(give.map(({ item }) => item));
  const goods = Object.keys(ITEMS).filter((item) => !isWeapon(item) && !giving.has(item) && world.wallet.count(item) > 0)
    .sort((a, b) => (needOf(npc, b) ? 1 : 0) - (needOf(npc, a) ? 1 : 0) || ITEMS[b].worth - ITEMS[a].worth);
  for (const item of goods) for (let n = 0; n < world.wallet.count(item) && !fair(npc, offer(), world); n++) want[item] = (want[item] ?? 0) + 1;
  if (fair(npc, offer(), world)) return offer();
  // you cannot afford it: say what it would take
  const item = npc.needs.find((need) => !giving.has(need.item))?.item ?? (giving.has('food') ? 'hardware' : 'food');
  for (const key of Object.keys(want)) delete want[key];
  for (let n = 1; n < 40 && !fair(npc, offer(), world); n++) want[item] = n;
  return offer();
}

// ---- offers. give: from them to you; want: from you to them
/** Takes anything at all and returns a clean offer, or null if it is not even shaped like one. */
export function cleanOffer(raw) {
  const side = (list) => {
    if (!Array.isArray(list) || list.length > 12) return null;
    const sums = new Map();
    for (const entry of list) {
      if (!entry || !isItem(entry.item) || !Number.isInteger(entry.qty) || entry.qty < 1 || entry.qty > 99) return null;
      sums.set(entry.item, (sums.get(entry.item) ?? 0) + entry.qty);
    }
    return [...sums].map(([item, qty]) => ({ item, qty }));
  };
  const give = side(raw?.give ?? []), want = side(raw?.want ?? []);
  return give && want ? { give, want, passage: raw.passage === true } : null;
}
/** Everything wrong with an offer as things stand right now. Empty when it could go through. */
export function problems(npc, offer, world, { price = true } = {}) {
  const wrong = [], { give, want, passage } = offer;
  if (!give.length && !want.length && !passage) wrong.push('the offer is empty');
  if (world.community && (passage || [...give, ...want].some(({ item }) => isWeapon(item)))) wrong.push('only supplies can be shared here');
  for (const { item, qty } of give) {
    if (count(npc, item) < qty) wrong.push(`${npc.name} has ${count(npc, item) ? `only ${amount({ item, qty: count(npc, item) })}` : `no ${ITEMS[item].one}`}`);
    else if (spare(npc, item) < qty) wrong.push(`${npc.name} will not part with the ${ITEMS[item].one}`);
    else if (isWeapon(item) && (qty > 1 || world.wallet.count(item))) wrong.push(`the player can only carry one ${ITEMS[item].one}`);
  }
  if (give.some((a) => want.some((b) => a.item === b.item))) wrong.push('the same item is on both sides');
  if (passage && !npc.faction) wrong.push(`${npc.name} has no territory to let anyone through`);
  if (passage && world.truce) wrong.push('the player already has safe passage');
  if (price && !wrong.length && !fair(npc, offer, world)) wrong.push('it is worth too little to them');
  return wrong;
}
export const shortages = ({ want }, { wallet }) => want.filter(({ item, qty }) => wallet.count(item) < qty || isWeapon(item) && wallet.last?.(item)).map(({ item, qty }) => ({ item, qty: Math.max(1, qty - wallet.count(item)) }));
/** Carries out an agreed offer. Checks everything again, and moves nothing unless all of it can move. */
export function settle(npc, raw, world) {
  const offer = cleanOffer(raw);
  if (!offer) return { ok: false, why: 'the offer makes no sense' };
  const [why] = problems(npc, offer, world);
  if (why) return { ok: false, why };
  if (shortages(offer, world).length) return { ok: false, why: `you are short of ${listing(shortages(offer, world))}` };
  const { give, want, passage } = offer, worth = total(want, (e) => gain(npc, e)), helped = want.filter(({ item }) => needOf(npc, item));
  for (const { item, qty } of want) {
    world.wallet.add(item, -qty);
    npc.items[item] = count(npc, item) + qty;
    const need = needOf(npc, item);
    if (need) need.qty -= qty;
  }
  npc.needs = npc.needs.filter(({ qty }) => qty > 0);
  for (const { item, qty } of give) {
    npc.items[item] -= qty;
    if (!npc.items[item]) delete npc.items[item];
    world.wallet.add(item, qty);
  }
  npc.offer = null;
  if (world.community) return { ok: true, kind: 'share', offer };
  if (passage) world.passage();
  if (!give.length && !passage) {
    shift(npc, Math.min(40, worth * 1.6));
    remember(npc, 'favor', `The player gave you ${listing(want)} and asked for nothing${helped.length ? ', when you badly needed it' : ''}`, world.day);
    if (npc.faction && npc.favorDay !== world.day) { npc.favorDay = world.day; world.addTrust(Math.min(15, Math.round(worth * 1.2))); }
    return { ok: true, kind: 'favor', offer };
  }
  shift(npc, helped.length ? 8 : 4);
  remember(npc, 'deal', passage ? `You let the player pass for ${listing(want)}` : `You traded ${listing(give)} for ${listing(want)}`, world.day);
  if (npc.faction && npc.dealDay !== world.day) { npc.dealDay = world.day; world.addTrust(3); }
  return { ok: true, kind: passage ? 'passage' : 'deal', offer };
}

// ---- what they will do if you threaten them, ask them along, say sorry or want through. Settled before a word is written
export function rulings(npc, world) {
  const angry = grudge(npc), threats = npc.memories.filter(({ kind }) => kind === 'threat').length, kindness = favor(npc);
  const theirs = 1 + npc.nature.nerve * 3 + npc.nature.pride + world.allies * 1.3 + (packList((id) => count(npc, id)).some(({ item }) => isWeapon(item) && !GUNS[item].melee) ? 1 : 0) + threats * .4;
  const yours = 1 + world.squad * 1.2 + world.firepower + (npc.memories.some(({ kind }) => kind === 'hurt') ? 1.5 : 0);
  let threat;
  const loot = packList((id) => isWeapon(id) ? 0 : spare(npc, id)).sort((a, b) => ITEMS[a.item].worth - ITEMS[b.item].worth).at(-1);
  if (npc.rep >= 40) threat = { result: 'betrayed', why: 'they trusted the player and are hurt by this' };
  else if (npc.faction && world.allies > 0 && theirs >= yours - 1.5) threat = { result: 'calls', why: 'friends are close enough to call' };
  else if (yours > theirs + .8 && !npc.stationed) threat = loot && npc.nature.pride < .75 ? { result: 'caves', take: { item: loot.item, qty: 1 }, why: 'they are outmatched and hand something over' } : { result: 'flees', why: 'they are outmatched and run' };
  else if (npc.nature.nerve < .4 && !npc.stationed) threat = { result: 'flees', why: 'they are easily scared' };
  else threat = { result: 'stands', why: npc.stationed ? 'they hold their post' : 'they do not scare easily' };

  const apology = !angry ? { result: 'nothing', why: 'there is nothing to be sorry for' }
    : npc.nature.pride > .65 && npc.nature.warmth < .5 ? { result: 'partly', why: 'words are cheap to them; a gift would mean more' } : { result: 'accepted', why: 'they are willing to let it go' };
  const hint = npc.needs[0] ? `${listing([npc.needs[0]])}, given freely` : 'fair deals and time';
  const join = npc.stationed || npc.faction && npc.nature.loyalty > .6 ? { agrees: false, why: `they are loyal to ${world.factionName}`, hint: `Their faction would trust the player more for ${hint}, or for aid sent over the radio` }
    : npc.call && !npc.call.helped && ['siege', 'trapped'].includes(npc.call.kind) ? { agrees: false, why: 'they are in trouble and need help first', hint: `They need this first: ${TROUBLE[npc.call.kind].need}` }
    : angry ? { agrees: false, why: 'the player threatened them and has not made up for it', hint: 'An apology first' }
      : !world.room ? { agrees: false, why: 'the player has no bed free for them', hint: 'Upgrade the base to make room for more people' }
          : { agrees: true, why: kindness ? `they remember: ${kindness.text} (day ${kindness.day})` : 'they would rather not be alone out here' };
  const passage = !npc.faction ? { result: 'none', why: 'they hold no territory' } : world.truce ? { result: 'already', why: 'the player already has safe passage' }
    : factionStanding(world.trust) === 'Friendly' || factionStanding(world.trust) === 'Allied' ? { result: 'free', why: 'the player is a friend here and may pass anyway' } : { result: 'toll', offer: asking(npc, { passage: true }, world), why: 'nobody passes for free' };
  return { threat, apology, join, passage };
}

/** What follows from what you said. ruling is what rulings() decided before the reply was written. */
export function consequence(npc, reading, ruling, world, text = '') {
  if (reading === 'threat') {
    const { result, take } = ruling.threat, quote = text.replace(/\s+/g, ' ').trim().slice(0, 90), notes = [];
    shift(npc, result === 'betrayed' ? -50 : -30);
    remember(npc, 'threat', `The player threatened you${quote ? `: "${quote}"` : ''}. ${{ betrayed: 'You had trusted them', calls: 'You called your people', caves: 'You gave in', flees: 'You ran', stands: 'You did not back down' }[result]}`, world.day);
    npc.offer = null;
    if (world.truce) { world.breakTruce(); notes.push('Safe passage is off'); }
    if (npc.faction) { const by = result === 'calls' ? TALK.calledTrust : TALK.threatTrust; world.addTrust(-by); notes.push(`${world.factionName} trust −${by}`); }
    if (result === 'caves' && spare(npc, take.item) >= take.qty) {
      npc.items[take.item] -= take.qty; if (!npc.items[take.item]) delete npc.items[take.item];
      world.wallet.add(take.item, take.qty);
      notes.push(`Took ${amount(take)}`);
    }
    if (result === 'flees') { world.away(); notes.push(`${npc.name} ran off`); }
    for (const other of world.witnesses) {
      const same = other.faction && other.faction === npc.faction;
      shift(other, same ? -20 : -10);
      remember(other, 'saw', `You saw the player threaten ${npc.name}${same ? ', one of yours' : ''}`, world.day);
      notes.push(`${other.name} saw it`);
    }
    return { notes, ends: result === 'flees' };
  }
  if (reading === 'apology') {
    const angry = grudge(npc);
    if (!angry) return { notes: [] };
    if (ruling.apology.result === 'partly') {
      if (!angry.sorry) { angry.sorry = true; shift(npc, 5); remember(npc, 'apology', 'The player said sorry. You want more than words', world.day); }
      return { notes: [`${npc.name} wants more than words`] };
    }
    angry.forgiven = true;
    shift(npc, 14 + Math.round(npc.nature.warmth * 12));
    remember(npc, 'apology', 'The player apologized and you let it go', world.day);
    if (npc.faction) world.addTrust(4);
    return { notes: [`${npc.name} accepts your apology`] };
  }
  return { notes: [] };
}
/** After a gift, a grudge that only wanted more than words is settled. */
export function makeAmends(npc) { const angry = grudge(npc); if (angry?.sorry) angry.forgiven = true; return !!angry?.sorry; }
export function witnessHurt(npc, day) { shift(npc, -60); npc.offer = null; remember(npc, 'hurt', 'The player attacked you', day); }

const READINGS = ['chat', 'question', 'barter', 'gift', 'recruit', 'passage', 'threat', 'apology', 'goodbye'];
/** Checks a reply from any writer, and says which of its proposals the game will honour. */
export function vet(npc, reply, ruling, world) {
  const say = typeof reply?.say === 'string' ? reply.say.replace(/\s+/g, ' ').trim().slice(0, 320) : '';
  if (!say) return { bad: 'there was no reply' };
  const reading = READINGS.includes(reply.reading) ? reply.reading : 'chat', type = reply.action?.type ?? 'none';
  if (type === 'offer') {
    const offer = cleanOffer(reply.action);
    if (!offer) return { bad: 'the offer names things that do not exist or odd amounts', say, reading };
    // giving something for nothing is the player's idea, so its price never needs checking
    const [why] = problems(npc, offer, world, { price: offer.give.length > 0 || offer.passage });
    return why ? { bad: why, say, reading, offer } : { say, reading, offer };
  }
  if (type === 'join') return ruling.join.agrees && reading !== 'threat' ? { say, reading, joins: true } : { bad: ruling.join.agrees ? 'nobody joins under threat' : ruling.join.why, say, reading };
  return { say, reading };
}

/** All a writer may know, as plain data. */
export function scene(npc, world, ruling) {
  const holds = (holder) => Object.fromEntries(packList(holder).map(({ item, qty }) => [item, qty]));
  return {
    you: { name: npc.name, role: npc.role, faction: npc.faction ? world.factionName : 'none, on your own', age: isChild(npc) ? 'child, about ten' : ['young adult', 'middle-aged', 'older'][npc.look?.age ?? 0], temper: temper(npc), courage: COURAGE[npc.courage]?.name, personality: PERSONAS[npc.persona]?.name, nature: npc.nature, pack: holds((id) => spare(npc, id)), keepsForSelf: npc.keeps, needs: npc.needs.map(({ item, qty, why }) => ({ item, qty, why })), feelsAboutPlayer: `${standingWith(npc)} (${npc.rep})` },
    situation: !npc.call ? 'nothing special' : npc.call.helped ? 'The player has just got you out of trouble. You are grateful and wondering what to do next.' : `You are in trouble. ${TROUBLE[npc.call.kind].plea} What would help: ${TROUBLE[npc.call.kind].need}.`,
    memories: npc.memories.map(({ day, text, forgiven }) => `Day ${day}: ${text}${forgiven ? ' (forgiven)' : ''}`),
    player: { name: world.player, pack: holds(world.wallet.count), companionsNearby: world.squad, weapon: world.weapon },
    now: { day: world.day, time: world.clock, factionTrustInPlayer: npc.faction ? `${factionStanding(world.trust)} (${world.trust})` : 'does not apply', nearby: world.nearby },
    factions: world.facts,
    openOffer: npc.offer,
    prices: Object.fromEntries(Object.keys(ITEMS).filter((id) => spare(npc, id) || world.wallet.count(id)).map((id) => [id, { oneYouGive: +(cost(npc, { item: id, qty: 1 }) * margin(npc, world)).toFixed(1), oneYouGet: +gain(npc, { item: id, qty: 1 }).toFixed(1) }])),
    rulings: ruling,
  };
}
