// Optional daily field exercises. Four are offered each day (seeded by the day),
// you can shuffle them, tick them off, add a note, or add your own.
import { update, getState, dayKey, allReads } from './store.js';
import { playXP, questXP, badgeXP } from './game.js';
import { okumaXP } from './okuma.js';
import { labXP } from './lab.js';
import { gazeXP } from './gaze.js';

export const EX_CATS = {
  eyes: 'Eyes',
  people: 'People',
  memory: 'Memory',
  places: 'Places',
  reason: 'Reasoning',
  body: 'Hands & body',
  voice: 'Voice & words',
};

export const EXTRAS = [
  { id: 'shoes5', cat: 'people', mins: 5, title: 'Five pairs of shoes', how: 'Look only at the shoes of five strangers. For each, note wear, cleanliness and one guess about their day. Keep the guess separate from what you saw.' },
  { id: 'hands3', cat: 'body', mins: 5, title: 'Three pairs of hands', how: 'Study three people\'s hands: calluses, nails, rings, ink, tan lines, scars. Write what each pair suggests about work or habits.' },
  { id: 'room60', cat: 'memory', mins: 4, title: 'Room in 60 seconds', how: 'Enter a room you don\'t know well, look for 60 s, leave, and list everything you remember. Go back and check what you missed.' },
  { id: 'exits', cat: 'places', mins: 2, title: 'Exits and corners', how: 'In every new place today, find every exit and where you\'d sit to see the whole room. Say them to yourself within 30 s.' },
  { id: 'plates', cat: 'memory', mins: 3, title: 'Three plates, one hour', how: 'Memorise three licence plates you pass. One hour later, write them down without looking.' },
  { id: 'cafe', cat: 'people', mins: 10, title: 'Café story', how: 'Pick one table at a café or on transit. Watch for five minutes and write who they are to each other and why. Mark each clue you used.' },
  { id: 'jacket', cat: 'eyes', mins: 3, title: 'Coat colours', how: 'For the next 20 people you pass, name the coat colour in your head the moment you see them. Speed first, then accuracy.' },
  { id: 'baseline', cat: 'people', mins: 5, title: 'Baseline a friend', how: 'During a relaxed chat, note one person\'s normal: how fast they speak, how much they move their hands, where they look. Only baseline — no reading.' },
  { id: 'nochange', cat: 'eyes', mins: 3, title: 'What changed?', how: 'Photograph a busy street or shelf. Come back in an hour and spot what is different before comparing with the photo.' },
  { id: 'sounds', cat: 'voice', mins: 3, title: 'Sound map', how: 'Close your eyes for two minutes somewhere public. List every sound and where it came from. Try to identify one person only by voice.' },
  { id: 'phone', cat: 'people', mins: 3, title: 'Phone grip', how: 'Notice how five people hold their phones: one hand or two, thumb or finger, case or no case, screen cracks. What could each say about them?' },
  { id: 'walk', cat: 'body', mins: 4, title: 'Gait reading', how: 'Watch three people walk. Note speed, stride, arm swing, where their eyes go. Guess: in a hurry, tired, at ease? Then look for confirming clues.' },
  { id: 'desk', cat: 'places', mins: 5, title: 'Read a desk', how: 'Look at a desk, car interior or bag (yours or with permission). Describe its owner using only what you see. Write three facts and two inferences.' },
  { id: 'nameface', cat: 'memory', mins: 5, title: 'Name + feature', how: 'For each new person you meet today, link their name to one distinctive feature. Recall all names tonight.' },
  { id: 'menu', cat: 'memory', mins: 2, title: 'One-glance list', how: 'Glance at a menu, sign or receipt for 5 seconds. Look away and recall as many items and prices as you can.' },
  { id: 'counter', cat: 'reason', mins: 5, title: 'Argue the other side', how: 'Take one inference you made today. Write the best alternative explanation for the same clues and what would tell them apart.' },
  { id: 'predict3', cat: 'reason', mins: 3, title: 'Three tiny predictions', how: 'Make three small predictions with a % (Will the bus be late? Will she order coffee?). Check them later today.' },
  { id: 'accent', cat: 'voice', mins: 3, title: 'Where are they from?', how: 'Listen to one stranger\'s accent and word choice. Guess region or background, and the cues behind the guess. Only check if it comes up naturally.' },
  { id: 'clothes', cat: 'people', mins: 4, title: 'Wear patterns', how: 'Find wear on clothing: shiny elbows, faded knees, stretched pockets, a sleeve worn on one side. What repeated action made it?' },
  { id: 'colours', cat: 'eyes', mins: 2, title: 'Colour count', how: 'In one minute, count every red object in view. Then switch to blue. Notice how much you missed before you were looking.' },
  { id: 'route', cat: 'memory', mins: 5, title: 'Draw your route', how: 'Tonight, sketch a route you walked today with the shops, signs and landmarks you remember. Check it next time.' },
  { id: 'eyes', cat: 'body', mins: 3, title: 'Watch the feet', how: 'In a conversation, notice where the other person\'s feet point. Toward you, the door, someone else? Does it change when the topic does?' },
  { id: 'tellme', cat: 'voice', mins: 5, title: 'Listen for the change', how: 'In one conversation, notice when someone\'s speed, pitch or detail level changes. Ask yourself what topic triggered it — don\'t conclude it means lying.' },
  { id: 'silent', cat: 'eyes', mins: 5, title: 'Silent video', how: 'Watch 5 minutes of a talk show or interview with the sound off. Write what you think each person feels, then rewatch with sound.' },
  { id: 'car', cat: 'places', mins: 3, title: 'Read a car', how: 'Look at a parked car: stickers, dents, child seat, tidiness, parking permit, mud. Write a 2-line owner profile.' },
  { id: 'table', cat: 'reason', mins: 5, title: 'Fact vs story audit', how: 'Re-read today\'s notes and underline every sentence that is an inference, not a fact. Count them. Aim to keep facts first.' },
  { id: 'detail', cat: 'eyes', mins: 3, title: 'One object, ten facts', how: 'Pick an everyday object (a mug, a key). Write ten observable facts about it in three minutes. No guesses.' },
  { id: 'queue', cat: 'people', mins: 4, title: 'Read the queue', how: 'While waiting in line, rank the people by how impatient they are, using only body cues. What were the cues?' },
  { id: 'recall', cat: 'memory', mins: 4, title: 'Yesterday\'s strangers', how: 'Without notes, describe three strangers you saw yesterday: clothing, age, what they carried. How much is left?' },
  { id: 'smell', cat: 'places', mins: 2, title: 'Other senses', how: 'Walk into a place and name what you smell, the temperature and the light before you look at anything else.' },
  { id: 'watch', cat: 'body', mins: 3, title: 'Which wrist?', how: 'Note which wrist people wear watches on and which hand they use for their phone or pen. Left-handers are often revealed this way.' },
  { id: 'bag', cat: 'people', mins: 4, title: 'What\'s in the bag?', how: 'Pick three people carrying bags. From shape, wear and how they hold it, guess one thing inside each. Note the clue for every guess.' },
  { id: 'glasses', cat: 'people', mins: 3, title: 'Glasses and screens', how: 'Notice who squints, who holds their phone far away, who has marks on the nose from glasses. What does each suggest about their eyesight or work?' },
  { id: 'rush', cat: 'body', mins: 3, title: 'Who is late?', how: 'At a station or crossing, pick the three people most in a hurry. List the cues: pace, checking time, phone, route choice.' },
  { id: 'couple', cat: 'people', mins: 5, title: 'Read a pair', how: 'Watch two people talking. Who leads the conversation? Who mirrors whom? Are they colleagues, friends, family, a couple? Write the clues.' },
  { id: 'handwrite', cat: 'eyes', mins: 4, title: 'Handwriting look', how: 'Look at a handwritten note or sign. Pressure, slant, neatness, pen type. What can you infer and what is only a guess?' },
  { id: 'kitchen', cat: 'places', mins: 4, title: 'Read a kitchen', how: 'In a kitchen (yours or a friend\'s), find three clues about how the owner really eats — not what they would say.' },
  { id: 'shop', cat: 'places', mins: 4, title: 'Shop detective', how: 'In a shop, guess which items sell best from gaps on the shelves, worn floor paths and what is placed at eye level.' },
  { id: 'listen', cat: 'voice', mins: 4, title: 'Count the fillers', how: 'In one conversation, count the "um", "like", "you know". When did they increase? What topic was it?' },
  { id: 'questions', cat: 'voice', mins: 5, title: 'Open questions only', how: 'In one chat, ask only open questions (how, what, tell me about) for five minutes. Notice how much more you learn.' },
  { id: 'reverse', cat: 'reason', mins: 5, title: 'Work backwards', how: 'Pick an ordinary scene (a broken cup, a crowded bin). Write three different stories that could have produced it.' },
  { id: 'prob', cat: 'reason', mins: 3, title: 'Put a number on it', how: 'Make one inference about a stranger today and give it a %. Write down what would raise or lower that %.' },
  { id: 'bias', cat: 'reason', mins: 4, title: 'Catch a first impression', how: 'Notice the first thing you assumed about someone today. Write it, then list three facts that do not fit it.' },
  { id: 'mirror', cat: 'body', mins: 3, title: 'Posture copy', how: 'In a friendly chat, notice whether the other person copies your posture or you copy theirs. Who started it?' },
  { id: 'smile', cat: 'body', mins: 3, title: 'Real or polite smile', how: 'Watch smiles today. Do the eyes crinkle, or only the mouth moves? Note when each kind happens.' },
  { id: 'blink', cat: 'body', mins: 3, title: 'Hands in conversation', how: 'Watch where someone\'s hands go when they talk about something easy vs. something difficult. Pockets, face, objects?' },
  { id: 'kim3', cat: 'memory', mins: 3, title: 'Pocket Kim\'s game', how: 'Empty your pockets or bag onto a table, look for 20 seconds, cover it and list everything. Then check.' },
  { id: 'window', cat: 'memory', mins: 4, title: 'Window memory', how: 'Look out of a window for 30 seconds. Turn away and describe it: cars, people, signs, weather. Turn back and score yourself.' },
  { id: 'faces3', cat: 'memory', mins: 4, title: 'Three faces tonight', how: 'Pick three strangers today and memorise one face each in detail. Tonight, describe each face as if for a sketch artist.' },
  { id: 'colours2', cat: 'eyes', mins: 3, title: 'Shade hunt', how: 'Pick one colour and find five different shades of it around you in two minutes. Name each shade precisely.' },
  { id: 'smallest', cat: 'eyes', mins: 3, title: 'Smallest detail', how: 'In any room, find the smallest detail you can: a chip, a hair, a typo, a scratch. Then find a smaller one.' },
  { id: 'symmetry', cat: 'eyes', mins: 3, title: 'Break the pattern', how: 'Find three things around you that break a pattern: one tile out of line, one book upside down, one odd button.' },
  { id: 'map', cat: 'places', mins: 5, title: 'Blind map', how: 'Draw the floor plan of a place you visited today from memory: doors, windows, furniture. Check it next visit.' },
  { id: 'crowd', cat: 'places', mins: 4, title: 'Crowd census', how: 'In a busy place, estimate the number of people, the share under 30, and the share on phones. Then count to check.' },
  { id: 'timeline', cat: 'reason', mins: 5, title: 'Reconstruct the morning', how: 'Look at a friend\'s or colleague\'s desk or car in the afternoon. Reconstruct their morning from the clues. Ask later if it fits.' },
  { id: 'detail2', cat: 'voice', mins: 4, title: 'Story detail check', how: 'When someone tells you a story, notice where it has rich detail and where it goes vague. Ask one gentle question about the vague part.' },
  { id: 'tone', cat: 'voice', mins: 3, title: 'Words vs. tone', how: 'Notice one moment when someone\'s words and tone did not match ("I\'m fine"). What did the tone say?' },
  { id: 'nature', cat: 'eyes', mins: 5, title: 'Nature tracker', how: 'In a park, find signs of animals or people who are no longer there: footprints, trampled grass, crumbs, worn paths.' },
  { id: 'deduce1', cat: 'reason', mins: 5, title: 'One full deduction', how: 'Write one complete chain about a stranger: Fact → Fact → Fact → Conclusion (with %). Mark the weakest link.' },
  { id: 'teach', cat: 'reason', mins: 5, title: 'Explain one read', how: 'Tell someone (or write) one deduction you made today, step by step from facts to conclusion. Where is the weakest link?' },
];

export const EXTRA_XP = 8;

function seedOf(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

export function extrasFor(s, week, n) {
  const k = dayKey(week, n);
  const rec = (s.extras || {})[k] || {};
  if (rec.pick) return rec.pick.map((id) => byId(s, id)).filter(Boolean);
  const pool = EXTRAS.slice();
  let h = seedOf(k + ':' + (rec.shuffle || 0));
  const out = [];
  const usedCats = new Set();
  while (out.length < 4 && pool.length) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const i = h % pool.length;
    const e = pool[i];
    if (usedCats.has(e.cat) && pool.some((p) => !usedCats.has(p.cat))) continue;
    usedCats.add(e.cat);
    out.push(e);
    pool.splice(i, 1);
  }
  return out;
}

export function customExtras(s) {
  return (s.settings && s.settings.customExtras) || [];
}

function byId(s, id) {
  return EXTRAS.find((e) => e.id === id) || customExtras(s).find((e) => e.id === id);
}

export function exRec(s, week, n) {
  return (s.extras || {})[dayKey(week, n)] || {};
}

export function shuffleExtras(week, n) {
  update((s) => {
    s.extras = s.extras || {};
    const k = dayKey(week, n);
    const r = s.extras[k] || {};
    // keep the ones already done; replace the rest
    const cur = extrasFor(s, week, n);
    const done = cur.filter((e) => (r.done || {})[e.id]);
    const sh = (r.shuffle || 0) + 1;
    const tmp = { ...s, extras: { ...s.extras, [k]: { shuffle: sh } } };
    const fresh = extrasFor(tmp, week, n).filter((e) => !done.some((d) => d.id === e.id));
    s.extras[k] = { ...r, shuffle: sh, pick: [...done, ...fresh].slice(0, Math.max(4, done.length)).map((e) => e.id) };
  });
}

export function toggleExtra(week, n, id) {
  update((s) => {
    s.extras = s.extras || {};
    const k = dayKey(week, n);
    const r = s.extras[k] || {};
    const pick = r.pick || extrasFor(s, week, n).map((e) => e.id);
    const done = { ...(r.done || {}) };
    if (done[id]) delete done[id]; else done[id] = new Date().toISOString();
    s.extras[k] = { ...r, pick: pick.includes(id) ? pick : [...pick, id], done };
  });
}

export function noteExtra(week, n, id, text) {
  update((s) => {
    s.extras = s.extras || {};
    const k = dayKey(week, n);
    const r = s.extras[k] || {};
    s.extras[k] = { ...r, pick: r.pick || extrasFor(s, week, n).map((e) => e.id), notes: { ...(r.notes || {}), [id]: text } };
  });
}

export function addToToday(week, n, id) {
  update((s) => {
    s.extras = s.extras || {};
    const k = dayKey(week, n);
    const r = s.extras[k] || {};
    const pick = r.pick || extrasFor(s, week, n).map((e) => e.id);
    if (!pick.includes(id)) s.extras[k] = { ...r, pick: [...pick, id] };
  });
}

export function addCustomExtra(title, how) {
  const id = 'c' + Date.now().toString(36);
  update((s) => {
    s.settings.customExtras = [...customExtras(s), { id, cat: 'mine', mins: 5, title, how: how || '' }];
  });
  return id;
}

export function removeCustomExtra(id) {
  update((s) => { s.settings.customExtras = customExtras(s).filter((e) => e.id !== id); });
}

export function extrasDoneCount(s) {
  return Object.values(s.extras || {}).reduce((a, r) => a + Object.keys(r.done || {}).length, 0);
}

// ---------- XP & ranks ----------
export const RANKS = [
  [0, 'Recruit', 'I'],
  [100, 'Constable', 'II'],
  [300, 'Sergeant', 'III'],
  [700, 'Inspector', 'IV'],
  [1500, 'Chief Inspector', 'V'],
  [3000, 'Detective', 'VI'],
  [6000, 'Consulting Detective', 'VII'],
];

export function xpBreakdown(s) {
  let core = 0, special = 0;
  Object.values(s.days || {}).forEach((d) => {
    core += Object.values(d.core || {}).filter(Boolean).length;
    if (d.special && d.special.done) special++;
  });
  const extras = extrasDoneCount(s);
  const gym = Object.values(s.gym || {}).reduce((a, l) => a + l.length, 0);
  const reads = allReads(s).length;
  const caught = (s.paintings || []).reduce((a, p) => a + (p.caught || []).length, 0);
  const quests = Object.values(s.quests || {}).reduce((a, l) => a + l.length, 0);
  const badges = Object.keys(s.badges || {}).length;
  const parts = [
    ['Daily core tasks', core, core * 10, '×10'],
    ['Special tasks', special, special * 20, '×20'],
    ['Optional extras', extras, extras * EXTRA_XP, `×${EXTRA_XP}`],
    ['Gym games', gym, playXP(s), '5 + 2 per ★'],
    ['Quests & chests', quests, questXP(s), ''],
    ['Badges', badges, badgeXP(s), '×25'],
    ['Reading people: cards learned', okumaXP(s).learned, okumaXP(s).learned * 2, '×2'],
    ['Reading people: right answers', okumaXP(s).right, okumaXP(s).right * 2, '×2'],
    ['Resolved reads', reads, reads * 3, '×3'],
    ['Museum details caught', caught, caught * 2, '×2'],
    ['Saha: doğru okumalar', labXP(s).right, labXP(s).right * 3, '×3'],
    ['Bakış egzersizleri', gazeXP(s).right, gazeXP(s).xp, '×2'],
    ['Vaka dosyaları: yıldızlar', labXP(s).stars, labXP(s).stars * 15, '×15'],
  ];
  return { parts, total: parts.reduce((a, p) => a + p[2], 0) };
}

export function rankOf(xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const cur = RANKS[i], next = RANKS[i + 1];
  return { i, name: cur[1], icon: cur[2], floor: cur[0], next: next ? next[0] : null, nextName: next ? next[1] : null,
    frac: next ? (xp - cur[0]) / (next[0] - cur[0]) : 1 };
}

export function getXP() { return xpBreakdown(getState()).total; }
