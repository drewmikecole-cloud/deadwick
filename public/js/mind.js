// The built-in reply writer, for when no AI is connected (the public site has nowhere to keep a key). It reads free
// text with word lists, so it is plainer than the AI, but it returns the same kind of reply and gets no extra powers.
import { TROUBLE } from './encounters.js';
import { isChild, line } from './natures.js';
import { ITEMS, amount, asking, cleanOffer, count, fair, favor, isWeapon, listing, packList, problems, spare } from './npc.js';

const WORDS = {
  food: 'food|canned food|cans? of food|meals?|rations?|cans', medicine: 'medicines?|packs? of medicine|meds|medkits?|antibiotics|pills?', ammo: 'ammo|ammunition|boxes? of ammo|bullets?|rounds?|shells?|bolts?',
  snack: 'snacks?', water: '(?:bottles? of )?water', bandage: 'bandages?', cloth: 'cloth|fabric', parts: 'electronic parts?|electronics', phone: '(?:dead )?phones?',
  supplies: 'suppl(?:y|ies)', metal: 'metal|scrap metal|scrap', sticks: 'sticks?', wood: 'wood|logs?|timber', utensils: 'utensils?|cookware|pots?|pans?', hardware: 'hardware', machinery: 'machinery|machine parts?|parts',
  pistol: 'pistols?|handguns?', shotgun: 'shotguns?', rifle: 'rifles?', hunting: 'hunting rifles?', carbine: 'carbines?', pills: 'painkillers?', firstaid: 'first aid(?: kits?)?', kit: 'repair kits?', gas: 'gas(?: cans?)?|gasoline|fuel', crossbow: 'crossbows?', bat: '(?:baseball )?bats?', machete: 'machetes?', crowbar: 'crowbars?',
};
const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3, some: 1, your: 1, my: 1, the: 1 };
const FINDERS = Object.entries(WORDS).map(([item, words]) => [item, new RegExp(`(?:\\b(\\d{1,2}|${Object.keys(NUMBERS).join('|')})\\s+(?:of\\s+)?(?:(?:more|spare|extra|good|your|my|broken|bent)\\s+)*)?\\b(?:pieces? of |bundles? of )?(?:${words})\\b`, 'gi')]);
/** The things named in some text, with how many of each. "all your ammo" means whatever holder has. */
export function itemsIn(text, holder = () => 1) {
  const found = [];
  for (const [item, finder] of FINDERS) for (const match of text.matchAll(finder)) {
    if (item === 'metal' && /scrap at/.test(text)) continue;
    if (item === 'rifle' && /hunting $/i.test(text.slice(0, match.index))) continue; // no lookbehind: older iPhones cannot read it
    const said = match[1]?.toLowerCase(), all = new RegExp(`\\ball (?:of )?(?:your|my|the)?\\s*${match[0].replace(/^(your|my|the)\s+/i, '')}`, 'i').test(text);
    found.push({ item, qty: all ? Math.max(1, holder(item)) : said ? Number(said) || NUMBERS[said] : 1, at: match.index });
  }
  const seen = new Set();
  return found.sort((a, b) => a.at - b.at).filter(({ item }) => !seen.has(item) && seen.add(item)).map(({ item, qty }) => ({ item, qty }));
}
const PEACE = /\b(?:won'?t|will not|not going to|never|don'?t (?:want|plan|mean) to|didn'?t mean to|no need to|not here to)\s+(?:\w+\s+){0,2}(?:hurt|kill|shoot|threaten|rob|harm|attack)/i;
const THREAT = /\b(?:i(?:'ll| will|'m going to| am going to|'m gonna)|we(?:'ll| will)|gonna|going to)\s+(?:\w+\s+){0,3}(?:kill|shoot|hurt|gut|cut you|break|smash|end you|beat|burn|make you|take it|bury|waste)\b|\bor (?:else|i(?:'ll| will)|you(?:'ll| will)? (?:die|bleed|regret)|die)\b|\b(?:kill you|shoot you|hurt you|dead (?:man|meat|woman)|last (?:warning|chance)|(?:you(?:'ll| will)) (?:regret|be sorry|pay)|hands up|this is a (?:robbery|stick ?up)|don'?t make me|hand (?:it|them|everything|over)|your money or|threaten)\b/i;
export function readingOf(text) {
  const t = text.toLowerCase().replace(/[’]/g, "'");
  if (!PEACE.test(t) && THREAT.test(t)) return 'threat';
  if (/\b(sorry|apologi[sz]e|apolog(?:y|ies)|forgive|my bad|regret (?:what|that|threatening)|i was wrong|make (?:it )?up (?:to|for)|didn'?t mean)\b/.test(t)) return 'apology';
  if (/\b(safe passage|passage|let (?:me|us) (?:through|pass|by)|pass through|cross (?:your|the)|get (?:past|through)|walk through|truce|cease ?fire|stop shooting|don'?t shoot)\b/.test(t)) return 'passage';
  if (/\b(join (?:me|us|my|our|the group|up)|come with (?:me|us)|travel with|recruit|be part of|want to join|will you join|stay with us|room for you|we could use you|live with us)\b/.test(t)) return 'recruit';
  const goods = itemsIn(t);
  if (goods.length && /\b(take (?:this|my|these|it|a|some|\d)|have (?:this|my|these)|(?:here'?s|here is|here are|here,?) (?:a|an|some|my|\d|\w+ )|for free|a gift|as a gift|no charge|for nothing|on me|i(?:'ll| can| will|'d like to| want to) give you|let me give you|keep it)\b/.test(t) && !/\b(for your|in exchange|in return|trade|swap|for (?:\d+|a|an|one|two|three|some) (?!free|nothing))\b/.test(t)) return 'gift';
  if (/\b(factions?|lanterns|exchange post|milepost|ash collectors|collectors|who (?:else|controls|runs|holds)|other groups?|around here|nearby|earn .*trust|trust (?:me|us)|safe to go)\b/.test(t)) return 'question';
  if (goods.length || /\b(trade|barter|swap|sell|buy|deal|offer|price|how much|cost|what(?:'ve| have)? (?:you|ya|do you)? ?(?:got|have|selling)|got anything|your (?:stock|wares|goods|inventory))\b/.test(t)) return 'barter';
  if (/\b(bye|goodbye|see you|later|farewell|i'?m (?:off|leaving)|take care)\b/.test(t)) return 'goodbye';
  return /\?|^(who|what|where|when|why|how|do|are|is|can|have|did|remember)\b/.test(t) ? 'question' : 'chat';
}
/** Which side each item is on: { give (from them), want (from you) }. */
export function tradeIn(text, npc, wallet) {
  const t = text.toLowerCase().replace(/[’]/g, "'"), theirs = (part) => itemsIn(part, (id) => spare(npc, id)), mine = (part) => itemsIn(part, wallet.count);
  const parts = t.split(/\bin exchange for\b|\bin return for\b|\bfor\b/).filter((part) => part.trim());
  if (parts.length > 1) {
    const [left, right] = [parts[0], parts.slice(1).join(' ')];
    if (!itemsIn(left).length) return /\b(give me|offer|pay)\b/.test(left) ? { give: [], want: mine(right), open: true } : { give: theirs(right), want: [] };
    const asks = /\b(want|need|buy|get|give me|sell|your|have your|can i have|could i have|how much)\b/.test(left) && !/\b(i(?:'ll| will|'d| can| would|'ve| have)? ?(?:give|trade|offer|swap|pay)|my|take)\b/.test(left);
    return asks ? { give: theirs(left), want: mine(right) } : { give: theirs(right), want: mine(left) };
  }
  if (/\b(i(?:'ll| will| can)? (?:give|offer|trade|have|got|sell)|i'?ve got|take my|want my|do you (?:want|need)|interested in)\b/.test(t)) return { give: [], want: mine(t), open: true };
  return { give: theirs(t), want: [] };
}
export const agreesTo = (text) => /^\W*(?:ok(?:ay)?|yes|yeah|yep|sure|fine|deal|done|agreed|accept|i accept|you got it|sounds good|it'?s a deal|ok(?:ay)?,? deal|yes,? deal)(?:\W+(?:deal|then|it'?s a deal|i accept|thanks|thank you))?\W*$/i.test(text.trim());

const pick = (npc, list) => list[(npc.lines.length + npc.name.length) % list.length];
const first = (text) => text[0].toUpperCase() + text.slice(1);
const offered = ({ give, want, passage }) => passage ? `${first(listing(want))}, and nobody bothers you for a day.` : give.length ? `${first(listing(want))} for ${listing(give)}.` : `${first(listing(want))}? For me?`;
/** What stands out most about you, for a hello. */
function recalls(npc, day) {
  const strong = [...npc.memories].reverse().find(({ kind, forgiven }) => ['hurt', 'threat', 'saw', 'favor'].includes(kind) && !forgiven) ?? npc.memories.at(-1);
  if (!strong) return null;
  const ago = day === strong.day ? 'earlier today' : day - strong.day === 1 ? 'yesterday' : `${day - strong.day} days ago`;
  return { ...strong, ago };
}
export function write({ npc, world, ruling, event }) {
  const kind = npc.nature.warmth >= .5, need = npc.needs[0], none = { type: 'none' }, text = event.text ?? '';
  const says = (say, reading = 'chat', action = none) => ({ say, reading, action });
  const offer = (o) => ({ type: 'offer', give: o.give, want: o.want, passage: !!o.passage });
  const needing = need ? `I need ${listing([need])}.` : '';
  if (event.kind === 'greet') {
    if (npc.call && !npc.call.helped) return says(`${TROUBLE[npc.call.kind].plea} Please, I need ${TROUBLE[npc.call.kind].need}.`);
    if (npc.call?.helped) return says(kind ? "You came. I can't believe somebody came. What happens now?" : 'I owe you one. So, what now?');
    const past = recalls(npc, world.day);
    if (past) return says({
      hurt: 'You shot at me. Give me one reason not to run.', threat: `I remember you. You threatened me ${past.ago}. Keep your hands where I can see them.`, saw: `I saw what you did ${past.ago}. Watch how you talk to me.`,
      favor: `You're the one who helped me ${past.ago}. I haven't forgotten.`, deal: `You again. That was a fair trade ${past.ago}. What now?`, apology: 'Hello again. We are square, you and I.',
    }[past.kind] ?? 'You again.');
    if (isChild(npc)) return says(`Are you one of the good ones? I'm ${npc.name}. I can't find anybody.`);
    if (npc.role === 'trader') return says(kind ? `Welcome. ${npc.name}'s the name, trading's the game.${need ? ` Fair warning, ${needing.toLowerCase().replace(/^i /, 'I ')}` : ''}` : `Buying or looking? ${needing}`);
    if (npc.role === 'guard') {
      if (npc.faction === 'collectors') return says(pick(npc, [
        `Shut your mouth and step back. This is ${world.factionName} turf. Everything inside that perimeter belongs to us — including your teeth if I feel like it.`,
        `Look who stumbled into our yard. Drop your stuff and beg, or I'll chain you next to the biters by the gate.`,
        `You're standing on ${world.factionName} blood. Give us a reason not to crack your skull and drag you into the cage.`,
      ]));
      return says(`Close enough. This is ${world.factionName} ground. State your business.`);
    }
    return says(npc.nature.nerve < .5 ? "Whoa, easy. I'm on my own and I don't want trouble." : `You're not one of the dead, so that's a start. I'm ${npc.name}.`);
  }
  if (event.kind === 'deal') return says(event.outcome === 'favor' ? pick(npc, ["You're just giving me this? I won't forget it.", 'Nobody gives things away anymore. Thank you. I mean it.']) : event.outcome === 'passage' ? "Go on, then. You've got a day. My people won't touch you." : pick(npc, ['Done. Pleasure.', 'Fair is fair. Good trade.', "That'll do nicely."]));
  if (event.kind === 'fix') return says(`Hold on. ${/only|has no/.test(event.why) ? "I can't offer what I haven't got." : /part with/.test(event.why) ? "No, that one stays with me." : /carry one/.test(event.why) ? "You've already got one of those." : /too little/.test(event.why) ? "No, I'd be robbing myself." : "That won't work."} ${packLine(npc)}`);
  if (event.kind === 'counter') return event.next ? says(`Not enough for me. ${offered(event.next)} That I could live with.`) : says('No. Not at that price.');

  const reading = readingOf(text);
  const brutal = npc.faction === 'collectors';
  if (reading === 'threat') return says({ betrayed: 'I trusted you. Look at you now.', calls: brutal ? `Ha! Hear that, boys? This worm thinks they can bark at us. Gut 'em!` : `Hear that, everyone? ${world.nearby[0] ?? 'Friends'}! We've got a problem here.`, caves: `Alright, alright! Take ${ruling.threat.take ? amount(ruling.threat.take) : 'it'} and go.`, flees: "I'm gone. Stay away from me!", stands: brutal ? `Oh, that's adorable. Keep running your mouth and I'll feed your fingers to the chained ones outside.` : npc.nature.pride > .5 ? "You and whose army? I've buried worse than you." : "I'm not moving. Think hard about what you do next." }[ruling.threat.result], 'threat');
  if (reading === 'apology') return says(brutal ? 'Apology? Save it for the dirt. If you want to stay breathing, start paying tribute when we knock.' : { nothing: 'Sorry for what? We have no quarrel.', partly: `Words are cheap. ${need ? `${first(listing([need]))} would say it better.` : 'Show me instead.'}`, accepted: kind ? "Alright. Takes something to say that. We start over." : "Fine. Don't make me regret it." }[ruling.apology.result], 'apology');
  if (reading === 'passage') {
    const { result, offer: toll } = ruling.passage;
    return result === 'toll' ? says(`Nobody walks through for free. ${offered(toll)}`, 'passage', offer(toll)) : says({ none: "Not my ground. I can't promise you anything.", already: 'You already have my word. Keep moving.', free: "You're a friend here. Walk where you like." }[result], 'passage');
  }
  if (reading === 'recruit') {
    const { agrees, why, hint } = ruling.join, helped = favor(npc);
    if (agrees) return says(helped ? 'You helped me when you had no reason to. I remember that. Yes, I\'m with you.' : "Better than being out here alone. Alright, I'm in.", 'recruit', { type: 'join' });
    return says(/loyal/.test(why) ? `I stand with ${world.factionName}. That won't change. But bring us ${need ? listing([need]) : 'supplies'}, no strings, and they'd start to trust you.` : /in trouble/.test(why) ? `Get me out of this first. I need ${TROUBLE[npc.call.kind].need}.` : /threatened/.test(why) ? "After what you said to me? Apologize first, then we'll see." : /bed/.test(why) ? "I would, but you've nowhere for me to sleep. Fix that and ask again." : `I barely know you. ${need ? `But ${listing([need])} would go a long way right now.` : 'Give it time.'}`, 'recruit');
  }
  if (reading === 'gift') {
    const want = itemsIn(text, world.wallet.count).slice(0, 4);
    return want.length ? says(`${first(listing(want))}, for nothing? ${needHit(npc, want) ? 'You have no idea how much I need that.' : 'What\'s the catch?'}`, 'gift', offer({ give: [], want })) : says('Give me what, exactly?', 'gift');
  }
  if (reading === 'barter') return haggle({ npc, world, text, says, offer, needing });
  if (reading === 'goodbye') return says(kind ? 'Stay alive out there.' : 'Go on, then.', 'goodbye');
  const t = text.toLowerCase();
  if (/\b(remember|we met|know me)\b/.test(t)) { const past = recalls(npc, world.day); return says(past ? past.kind === 'favor' ? `Of course. You helped me ${past.ago}. That counts for something.` : past.kind === 'threat' ? past.forgiven ? 'I do. We settled it.' : `I remember every word of what you said ${past.ago}.` : `We did business ${past.ago}. I remember.` : "Can't say I do. Should I?", 'question'); }
  if (/\b(faction|lantern|milepost|exchange|collector|who (?:else|controls|runs|holds)|group|around here|nearby|trust|safe to go)\b/.test(t)) {
    const about = world.facts.find(({ name }) => t.includes(name.toLowerCase().split(' ').at(-1).replace(/s$/, '')));
    if (/trust/.test(t) && npc.faction) return says(`Bring us ${need ? listing([need]) : 'something we need'} and ask nothing back. Or send aid over the radio. That's how you earn it.`, 'question');
    if (about) return says(`${about.name}? ${about.about} They're ${about.where}. Last I heard, they see you as ${about.standing.toLowerCase()}.`, 'question');
    return says(world.facts.map(({ name, where }) => `${name} are ${where}`).join('. ') + '.', 'question');
  }
  if (/\b(need|hungry|hurt|wrong|help you|okay|ok|how are you)\b/.test(t)) return says(need ? `Truth is, I'm somebody who ${need.why}. ${first(listing([need]))} would fix that.` : "I'm getting by. Better than most.", 'question');
  if (/\b(who are you|your name|about you|your story)\b/.test(t)) return says(`${npc.name}. ${npc.faction ? `I'm with ${world.factionName}.` : "I don't answer to anyone."} ${need ? `And right now I'm short of ${ITEMS[need.item].many}.` : ''}`.trim(), 'question');
  if (/\b(hi|hello|hey|morning|evening|yo)\b/.test(t)) return says(kind ? 'Hello yourself. What do you need?' : 'Yeah. What?');
  if (/\b(thanks|thank you|cheers)\b/.test(t)) return says(kind ? 'Any time.' : "Don't mention it.");
  const own = npc.lines.length % 3 !== 2 && line(npc, 'idle');
  if (own) return says(own);
  return says(pick(npc, [`Hm. ${needing || 'Is there something you want?'}`, 'I hear you. So what do you actually want from me?', "Can't argue with that. Trade, talk, or move along."]));
}
const needHit = (npc, list) => list.some(({ item }) => npc.needs.some((need) => need.item === item));
const packLine = (npc) => { const pack = packList((id) => spare(npc, id)); return pack.length ? `I've got ${listing(pack.slice(0, 4))}.` : "I've got nothing to trade."; };
function haggle({ npc, world, text, says, offer, needing }) {
  const { give, want, open } = tradeIn(text, npc, world.wallet);
  if (!give.length && !want.length) return says(`${packLine(npc)} ${needing}`.trim(), 'barter');
  const missing = give.find(({ item }) => !count(npc, item));
  if (missing) return says(`I don't have ${isWeapon(missing.item) ? `a ${ITEMS[missing.item].one}` : `any ${ITEMS[missing.item].many}`}. ${packLine(npc)}`, 'barter');
  const kept = give.find(({ item }) => !spare(npc, item));
  if (kept) return says(`The ${ITEMS[kept.item].one} stays with me. ${packLine(npc)}`, 'barter');
  const real = give.map(({ item, qty }) => ({ item, qty: Math.min(qty, spare(npc, item)) }));
  if (open) { // you named what you have; they pick something that evens it out
    const pack = packList((id) => spare(npc, id)).sort((a, b) => ITEMS[a.item].worth - ITEMS[b.item].worth);
    const swap = pack.map(({ item, qty }) => { let n = 0; while (n < qty && fair(npc, { give: [{ item, qty: n + 1 }], want }, world)) n++; return { give: n ? [{ item, qty: n }] : [], want }; }).filter((o) => o.give.length && !problems(npc, o, world).length).at(-1);
    return swap ? says(offered(swap), 'barter', offer(swap)) : says(`${first(listing(want))} won't buy much here. ${needing}`, 'barter');
  }
  const wish = cleanOffer({ give: real, want }), blocked = problems(npc, { ...wish, want: wish.want.length ? wish.want : [{ item: 'food', qty: 99 }] }, world, { price: false })[0];
  if (blocked) return says(/carry one/.test(blocked) ? "You've already got one of those. Can't carry two." : "That's no trade at all.", 'barter');
  if (want.length && fair(npc, wish, world)) return says(`${offered(wish)} I can do that.`, 'barter', offer(wish));
  const ask = asking(npc, { give: real }, world);
  return says(`${want.length ? 'Not for that. ' : ''}${offered(ask)}`, 'barter', offer(ask));
}
