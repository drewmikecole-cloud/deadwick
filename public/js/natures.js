// Who fights, who hides and who needs looking after, and what they are like. No drawing in here, so it can be tested.
import { clear, push } from './rules.js';

/** notice: how far away the dead begin to matter. charge: how far they go to meet them. force and pace: how hard and how fast they hit. */
export const COURAGE = {
  brave: { name: 'Brave', detail: 'Charges the dead and hits harder to protect you', notice: 13, charge: 11, force: 1.3, pace: .8, quits: .12, speed: 5.4 },
  steady: { name: 'Steady', detail: 'Holds their ground and fights what comes close', notice: 9, charge: 4.5, force: 1, pace: 1, quits: .3, speed: 4.8 },
  scared: { name: 'Scared', detail: 'Runs and hides. Only fights when cornered', notice: 9, charge: 0, force: .55, pace: 1.4, quits: 1, speed: 4.9 },
  helpless: { name: 'Defenseless', detail: 'Cannot fight. Hides behind you and needs protecting', notice: 9, charge: 0, force: 0, pace: 1, quits: 1, speed: 4.1 },
};
export const CHILD = 3; // look.age
export const ALLY = { reach: 1.75, harm: .45, bite: .1, heal: 3, calmAfter: 6, tend: 4, cover: 9, safe: 14, giveUp: 22, shotRange: 15, away: 90 };

/** quirk: what it does, besides how they talk. */
export const PERSONAS = {
  joker: { name: 'Joker', detail: 'Steadies the nerves of scared people nearby', lines: { idle: ['I had a joke about zombies. It died.', "On the bright side, no more rent.", 'If we live, drinks are on you.'], fight: ['Knock knock!', 'You should see the other corpse!'], fear: ["Not funny! Not funny!", 'I take back every joke!'], hurt: ['Ow! That was my good side!'], safe: ['And the crowd goes quiet.'] } },
  grump: { name: 'Grump', detail: 'Takes a fifth less damage', lines: { idle: ['My knees hurt. Everything hurts.', "We're walking again. Wonderful.", 'I liked people better before. Barely.'], fight: ['Get off my lawn!', "I'm too old for this."], fear: ['I told you this was a bad idea!', 'Not dying today. Too annoyed.'], hurt: ['Oh, now you have done it!'], safe: ['Finally. Some quiet.'] } },
  hothead: { name: 'Hothead', detail: 'Strikes a quarter faster and never backs off early', lines: { idle: ["I'm bored. Where are they?", 'Next one is mine.'], fight: ['Come on, then!', 'Is that all you have got?', 'Stay down!'], fear: ['This is not running. This is planning!', "I'll get them next time!"], hurt: ['Big mistake!'], safe: ['Who else wants some?'] } },
  caretaker: { name: 'Caretaker', detail: 'Patches up companions close by when it is quiet', lines: { idle: ['Has everybody had water today?', 'Let me look at that cut later.', 'We look after each other. That is the rule.'], fight: ['Leave them alone!', 'Get behind me!'], fear: ['Everybody stay close!', 'Please, let us just go!'], hurt: ["I'm fine. Check the others."], safe: ['Is anyone hurt?'] } },
  watchful: { name: 'Watchful', detail: 'Spots the dead from much further away', lines: { idle: ['Something moved by that window.', 'Too quiet. I do not like it.', 'I am counting exits.'], fight: ['Contact!', 'Eyes on it. Moving in.'], fear: ['Too many! Too many!', 'We need to move!'], hurt: ['Did not see that one!'], safe: ['Clear. For now.'], warn: ['Behind you!', 'Heads up, they are coming!'] } },
  quiet: { name: 'Quiet', detail: 'The dead tend to go for somebody else', lines: { idle: ['...', 'Hm.', 'Nice evening.'], fight: ['Mine.'], fear: ['No. No, no.'], hurt: ['Ngh.'], safe: ['Done.'] } },
  dreamer: { name: 'Dreamer', detail: 'Learns fast: gets better with every zombie they put down', lines: { idle: ['When this is over I am opening a bakery.', 'Look at that sky. Still beautiful.', 'We will tell stories about this.'], fight: ['For the bakery!', 'Not today!'], fear: ['This is not how my story ends!', 'I want to go home!'], hurt: ['I am okay! I am okay!'], safe: ['See? We can do this.'] } },
  curious: { name: 'Curious', child: true, detail: 'Finds a can of food every day', lines: { idle: ['What is that? Can I touch it?', 'Do zombies sleep?', 'I found a shiny rock!'], fear: ['Help! Help me!', "I don't like this!"], hurt: ['Ow! It got me!'], safe: ['Is it gone?', 'You were so cool!'] } },
  shy: { name: 'Shy', child: true, detail: 'Keeps low: the dead tend to go for somebody else', lines: { idle: ['Can I hold on to your sleeve?', 'Are we there yet?', 'I miss my dog.'], fear: ["Don't let it get me!", 'I want to go!'], hurt: ['It hurts!'], safe: ['Can we go home now?'] } },
  bold: { name: 'Big talker', child: true, detail: 'Cheers you on: brave and steady people nearby hit harder', lines: { idle: ["I'm not even scared.", 'When I grow up I get a bat too.', 'I could beat ten of them. Maybe nine.'], fear: ['Okay, maybe a little scared!', 'Get it, get it, get it!'], hurt: ['Ouch! No fair!'], safe: ['We won! Did you see?'] } },
};
const any = (list, random = Math.random) => list[Math.floor(random() * list.length)];
export const isChild = (one) => one?.look?.age === CHILD;
/** What somebody of that age tends to be like. Older people are often past fighting. */
export function newNature(age = 0, random = Math.random) {
  if (age === CHILD) return { courage: 'helpless', persona: any(Object.keys(PERSONAS).filter((id) => PERSONAS[id].child), random) };
  const r = random(), odds = age === 2 ? [.14, .4, .58] : [.32, .72, .94]; // up to: brave, steady, scared; the rest are helpless
  return { courage: r < odds[0] ? 'brave' : r < odds[1] ? 'steady' : r < odds[2] ? 'scared' : 'helpless', persona: any(Object.keys(PERSONAS).filter((id) => !PERSONAS[id].child), random) };
}
/** Makes sure a nature is there and fits the age, for old saves and changed minds. */
export function settleNature(member, random) {
  const child = isChild(member);
  if (!COURAGE[member.courage] || !PERSONAS[member.persona] || !!PERSONAS[member.persona].child !== child) Object.assign(member, newNature(member.look?.age, random));
  if (child) member.courage = 'helpless';
  if (member.courage !== 'helpless') return member;
  if (child) { member.own = {}; member.gun = null; }
  return member;
}

const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Somewhere close that the danger cannot see, or null. */
export function cover(member, danger, solids) {
  let best = null, least = Infinity;
  for (const r of [3, 5.5, 8]) for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2, spot = push({ x: member.x + Math.cos(a) * r, z: member.z + Math.sin(a) * r }, .42, solids), d = away(member, spot);
    if (d >= least || away(spot, danger) < away(member, danger) + .5 || clear(danger.x, danger.z, spot.x, spot.z, solids, .05) || !clear(member.x, member.z, spot.x, spot.z, solids)) continue;
    best = spot; least = d;
  }
  return best;
}
/**
 * What a companion does about the dead right now: { act: 'fight' | 'hide' | 'shelter' | 'cower' | 'none', foe, goal }.
 * foes: the living dead they could reach or be reached by. leader: you. calm: somebody is steadying nerves nearby.
 */
export function decide(member, foes, leader, solids, { calm = false } = {}) {
  const nature = COURAGE[member.courage], persona = member.persona, notice = nature.notice * (persona === 'watchful' ? 1.5 : 1) * (calm && member.courage === 'scared' ? .6 : 1);
  let foe = null, near = notice;
  for (const z of foes) { const d = away(member, z); if (d < near) { near = d; foe = z; } }
  // the brave also go for whatever is closing in on you
  if (member.courage === 'brave' && !(near < 3)) for (const z of foes) if (away(leader, z) < 7 && away(member, z) < nature.notice) { foe = z; near = away(member, z); break; }
  if (!foe) return { act: 'none' };
  const worn = member.health / member.most <= (persona === 'hothead' ? .05 : nature.quits);
  if (nature.charge && !worn) return near <= nature.charge || away(leader, foe) < nature.charge ? { act: 'fight', foe, goal: foe } : { act: 'none', foe };
  if (nature.force && near < 1.7) return { act: 'fight', foe, goal: foe }; // cornered
  if (nature.force) { // run, and get out of sight
    const kept = member.hide && away(member.hide, foe) > 2.5 && !clear(foe.x, foe.z, member.hide.x, member.hide.z, solids, .05) ? member.hide : cover(member, foe, solids);
    if (kept) return away(member, kept) < .5 ? { act: 'cower', foe, goal: kept } : { act: 'hide', foe, goal: kept };
  }
  const d = away(leader, foe) || 1, behind = push({ x: leader.x + (leader.x - foe.x) / d * 1.7, z: leader.z + (leader.z - foe.z) / d * 1.7 }, .34, solids);
  return away(member, behind) < .7 ? { act: 'cower', foe, goal: behind } : { act: 'shelter', foe, goal: behind };
}
/** Who one of the dead goes for: whoever is nearest, though quiet people are easily missed and fighters stand out. */
export function preyOf(z, leader, companions, solids) {
  let prey = null, least = away(z, leader);
  for (const member of companions) {
    const d = away(z, member) * (['quiet', 'shy'].includes(member.persona) ? 1.6 : 1) * (member.act === 'fight' ? .8 : member.act === 'cower' ? 1.15 : 1);
    if (d < least && d < 9 && clear(z.x, z.z, member.x, member.z, solids, .1)) { least = d; prey = member; }
  }
  return prey;
}
export const line = (member, kind, random = Math.random) => { const said = PERSONAS[member.persona]?.lines[kind]; return said ? any(said, random) : null; };
