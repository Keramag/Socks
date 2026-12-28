// node tests/guest-questions.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../public/guest-questions.js', import.meta.url), 'utf8');
const { sharedTopics, angles } = runInNewContext(script + '\nguestQuestions');

// Each route must independently support the same observation. The opening
// questions should probe different details even with a single shared topic.
const observations = {
  bell: {
    tara: [[/bread/i, /six/i], /wave/i, /around six/i, /paper sack/i],
    light: [[/eye/i, /seven/i], /on/i, /seven/i, /curtains/i],
  },
  ortiz: {
    tara: [[/might be Tara/i, /where/i], /silhouette/i, /front curtains/i, /face/i],
    light: [[/go over/i, /in for the night/i], /dark by nine/i],
  },
  park: {
    tara: [[/where/i, /bike/i], /kitchen window/i, /borrow my bike/i, /morning/i],
    light: [[/eight/i, /trace/i], /strip of light/i, /fence/i, /just after eight/i, /(?:can’t|couldn’t) see the bulb/i],
  },
  shaw: {
    tara: [[/half past nine/i, /nobody/i], /nobody/i, /street/i, /got back/i],
    light: [[/door/i, /engine/i], /numbers/i, /headlights/i, /cut the engine/i],
  },
  vance: {
    tara: [[/carrying/i, /see you/i], /around six/i, /groceries/i, /(?:didn’t even wave|no wave)/i],
    light: [[/trash/i, /bulb/i], /on at dusk/i, /(?:pitch black later|later it was dark)/i],
  },
};
const guests = Object.keys(observations);
const topics = ['tara', 'light'];
const histories = [['tara', 'near'], ['tara', 'rattled'], ['light', 'sound'], ['light', 'bulb']];
const answered = id => ({ id, question: '?', answer: 'Heard' });
const catalog = new Map();
for (const [branch, followUp] of histories) {
  // Match desk.js's note shape without relying on wording or optional warmups.
  const notes = new Map(guests.map(id => [id, topics.map(answered)]));
  notes.set('vance', [{ answer: 'Opening' }, answered(branch), answered(followUp), { answer: 'Exit' }]);
  const before = structuredClone(notes);
  for (const speaker of guests) {
    for (const other of guests) {
      const expected = speaker === other ? [] : [speaker, other].includes('vance') ? [branch] : topics;
      assert.deepEqual([...sharedTopics(notes, speaker, other)], expected);
      for (const topic of [...topics, followUp]) {
        const choices = angles(notes, speaker, other, topic);
        if (!expected.includes(topic)) {
          assert.equal(choices.length, 0);
          continue;
        }
        const key = `${speaker}.${topic}`;
        if (catalog.has(key)) assert.deepEqual(choices, catalog.get(key), key);
        else catalog.set(key, choices);
      }
    }
  }
  assert.deepEqual(notes, before);
}

const ids = new Set();
function unique(id) {
  assert.ok(!ids.has(id), `Duplicate id ${id}`);
  ids.add(id);
}
for (const speaker of guests) {
  for (const topic of topics) {
    const key = `${speaker}.${topic}`;
    const choices = catalog.get(key);
    const [openings, ...facts] = observations[speaker][topic];
    assert.equal(choices.length, openings.length, key);
    const lines = new Set();
    unique(`${key}.clarified`);
    for (const [i, choice] of choices.entries()) {
      assert.match(choice.question, openings[i], key);
      assert.equal(choice.replyId, undefined);
      assert.equal(choice.followUp.replyId, `${key}.clarified`);
      for (const fact of facts) assert.match(choice.followUp.answer, fact, key);
      for (const turn of [choice, choice.followUp]) {
        unique(turn.id);
        assert.ok(turn.id.startsWith(key + '.'));
        assert.match(turn.question, /\S.*\?$/);
        assert.match(turn.answer, /\S/);
        lines.add(turn.question);
        lines.add(turn.answer);
      }
    }
    assert.equal(lines.size, choices.length * 4, `Repeated dialogue in ${key}`);
    if (speaker === 'vance') {
      const text = [...lines].join(' ');
      assert.doesNotMatch(text, /shadow|hedge|walk|rattled|head down|car door|wind|loose|clock in/i);
      assert.doesNotMatch(text, topic === 'tara' ? /dusk|bulb|porch|trash/i : /groceries|wave|six/i);
    }
  }
}

const partial = new Map([['bell', [answered('tara'), { id: 'light' }]], ['park', topics.map(answered)]]);
assert.deepEqual([...sharedTopics(partial, 'park', 'bell')], ['tara']);
assert.equal(angles(partial, 'bell', 'park', 'light').length, 0);
assert.equal(angles(partial, 'park', 'bell', 'light').length, 0);
assert.equal(angles(partial, 'park', 'shaw', 'tara').length, 0);
assert.equal(angles(partial, 'park', 'bell').length, 0);
assert.equal(angles(new Map(), 'park', 'bell', 'tara').length, 0);
console.log('Passed both guest openings on every shared topic across all four Vance histories');
