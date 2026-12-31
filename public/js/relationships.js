const idOf = (person) => person.socialId ?? person.id;
const key = (a, b) => JSON.stringify([idOf(a), idOf(b)].sort());
const empty = () => ({ chats: 0, travel: 0, fights: 0, warmth: 0, topics: [], day: 0 });
const reserve = (person) => ({ grump: .45, quiet: .7, shy: .7, watchful: .85, caretaker: 1.2, joker: 1.15 }[person.persona] ?? 1);
const pace = (a, b) => (reserve(a) + reserve(b)) / 2;

export function relationship(book, a, b) {
  const record = book[key(a, b)] ?? empty();
  const points = Math.max(0, Math.min(100, Math.floor(record.warmth)));
  const name = points >= 65 ? 'Close friends' : points >= 35 ? 'Friends' : points >= 12 ? 'Familiar' : 'Acquaintances';
  return { ...record, points, name };
}

export function relationshipActivity({ chats, travel, fights }) {
  return `${chats} ${chats === 1 ? 'chat' : 'chats'} · ${Math.floor(travel / 60)} min together · ${fights} shared ${fights === 1 ? 'fight' : 'fights'}`;
}

export function bond(book, a, b, kind, { day, topic, seconds = 0 } = {}) {
  if (!a || !b || idOf(a) === idOf(b)) return false;
  const record = book[key(a, b)] ??= empty(), rate = pace(a, b);
  if (kind === 'chat') {
    const words = topic.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    if (!words) return false;
    if (record.day !== day) { record.day = day; record.topics = []; }
    if (record.topics.length >= 4 || record.topics.includes(words)) return false;
    record.topics.push(words);
    record.chats++;
    record.warmth += 4 * rate;
  } else if (kind === 'travel') {
    record.travel += seconds;
    record.warmth += seconds * rate / 20;
  } else if (kind === 'fight') {
    record.fights++;
    record.warmth += 4 * rate;
  } else if (kind === 'threat') {
    record.warmth -= 18;
  }
  record.warmth = Math.max(0, Math.min(100, record.warmth));
  return true;
}

export function smallTalk(person, points, topic) {
  const close = points >= 35;
  if (person.persona === 'grump') return close ? 'I suppose I do like having you around. Keep that between us.' :
    topic === 'road' ? 'Talk is cheap. Walk a few miles with me and we’ll see.' : 'I’m listening. Never said I wanted a long conversation.';
  if (person.persona === 'quiet' || person.persona === 'shy') return close ? 'I don’t say this much, but I’m glad you’re here.' : 'I’m all right. I’d rather take things slow.';
  if (topic === 'road') return 'Next time we head out, let’s keep together. It’s easier to watch both sides.';
  if (topic === 'story') return person.persona === 'dreamer' ? 'I still think about opening a bakery when this is over.' : 'I miss the little things. A warm meal and somewhere quiet to sleep.';
  return person.persona === 'caretaker' ? 'I’m managing. Have you had any water today?' : close ? 'Better now that we have people we can count on.' : 'Getting by. Thanks for checking in.';
}
