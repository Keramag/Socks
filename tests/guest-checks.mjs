// node tests/guest-checks.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../public/guest-checks.js', import.meta.url), 'utf8');
const { guestChecks, guestCheckFor } = runInNewContext(script + '\n({ guestChecks, guestCheckFor })');

// Both halves of a check must fit their own witness and topic.
const observations = {
  bell: { tara: /wav|six|for me/i, light: /seven|porch light/i },
  ortiz: { tara: /silhouette|curtains|height/i, light: /by nine/i },
  park: { tara: /window|bike/i, light: /fence|just after eight/i },
  shaw: { tara: /street|alley/i, light: /numbers|headlights/i },
  vance: { tara: /wav|groceries|six/i, light: /dusk/i },
};
const guests = Object.keys(observations);
const topics = ['tara', 'light'];
const vancePaths = [
  ['light', 'sound'], ['light', 'bulb'],
  ['tara', 'near'], ['tara', 'rattled'],
];
const answered = id => ({ id, answer: 'heard' });
const reached = new Set();
const pairs = new Set();

for (const source of guests) {
  for (const target of guests) {
    if (source === target) continue;
    pairs.add([source, target].sort().join('.'));
    const paths = [source, target].includes('vance') ? vancePaths : [[]];
    for (const [branch, followUp] of paths) {
      // desk.js imports only the chosen Vance branch, between lines without IDs.
      const notes = new Map([source, target].map(id => [id, id === 'vance'
        ? [{ answer: 'opening' }, answered(branch), answered(followUp), { answer: 'exit' }]
        : topics.map(answered)]));
      for (const topic of topics) {
        const id = `${source}.${target}.${topic}`;
        const replyId = `${source}.${topic}.clarified`;
        const other = topic === 'tara' ? 'light' : 'tara';
        const replies = new Set();
        const check = () => guestCheckFor(source, target, topic, notes, replies);
        assert.equal(check(), undefined, `premature: ${id}`);
        replies.add(`${target}.${topic}.clarified`);
        replies.add(`${source}.${other}.clarified`);
        assert.equal(check(), undefined, `wrong speaker or topic: ${id}`);
        replies.clear();
        replies.add(replyId);
        if (branch && branch !== topic) {
          assert.equal(check(), undefined, `unheard Vance topic: ${id}, ${followUp}`);
          continue;
        }

        const turn = check();
        assert.ok(turn, `missing: ${id}, ${followUp ?? 'both topics'}`);
        assert.equal(turn, guestChecks.get(id));
        assert.equal(turn.id, id);
        assert.equal(turn.source, source);
        assert.equal(turn.target, target);
        assert.equal(turn.topic, topic);
        assert.equal(turn.replyId, replyId);
        assert.match(turn.question, new RegExp(`\\b${source}\\b`, 'i'));
        assert.match(turn.question, observations[source][topic], id);
        assert.match(turn.answer, observations[target][topic], id);
        assert.match(turn.question, /\?$/);
        const text = turn.question + turn.answer;
        assert.doesNotMatch(text,
          /shadow|hedge|rattled|head down|walking fast|car door|wind\b|loose|double shift|locked/i);
        if (branch) {
          assert.doesNotMatch(text, branch === 'tara' ? /dusk|bulb|porch|trash/i : /groceries|wave|six/i);
        }
        reached.add(id);

        for (const guest of [source, target]) {
          const original = notes.get(guest);
          notes.set(guest, [answered(other), { id: topic }]);
          assert.equal(check(), undefined, `unanswered ${guest}: ${id}`);
          notes.delete(guest);
          assert.equal(check(), undefined, `missing ${guest}: ${id}`);
          notes.set(guest, original);
        }
        replies.clear();
        assert.equal(check(), undefined, `stale reply: ${id}`);
      }
    }
  }
}

assert.equal(pairs.size, 10);
assert.equal(reached.size, 40);
assert.deepEqual(new Set(guestChecks.keys()), reached);
console.log('Passed ten guest pairs, both directions, both topics and all four Vance paths');
