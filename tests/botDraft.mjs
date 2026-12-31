import assert from 'node:assert/strict';
import { Bench } from '../src/botBench.js';
import { isBot, profiles, seeded, teamCount } from '../src/botKit.js';
import { badge } from '../src/botDraft.js';

class Mate {
  constructor(g, id, card) {
    Object.assign(this, { id, card, name: card.n });
  }
  hide() {
    this.hidden = true;
  }
}
const fresh = () => {
  const n = {
    id: 0,
    on: true,
    host: true,
    playing: false,
    mates: new Map(),
    designs: new Map(),
    g: {},
    roster() {
      this.bench.settle();
    },
  };
  n.bench = new Bench(n, Mate);
  return n;
};
const join = (n) => {
  n.bench.beforeGuest();
  let id = 1;
  while (n.mates.has(id)) id++;
  assert(id <= 7);
  const guest = new Mate(n.g, id, { n: 'Guest ' + id });
  n.mates.set(id, guest);
  n.roster();
  return guest;
};
const check = (n, people) => {
  const list = n.bench.active;
  assert(list.length <= 7);
  assert.deepEqual(teamCount(n), {
    people: people.size + 1,
    bots: Math.max(0, n.bench.config.fill - 1 - people.size),
  });
  assert.equal(new Set(list.map((m) => m.bot)).size, list.length);
  for (const m of people) assert.equal(n.mates.get(m.id), m);
  for (const [id, m] of n.mates) {
    assert.equal(m.id, id);
    assert(!m.hidden);
    if (isBot(m)) assert.equal(m.name, 'BOT ' + profiles[m.bot][0]);
    else assert(people.has(m));
  }
};
assert.equal(new Set(profiles.map((_, i) => badge(i))).size, 8);
for (let seed = 0; seed < 8; seed++)
  for (let wanted = 0; wanted < 8; wanted++) {
    const n = fresh(),
      b = n.bench,
      people = new Set();
    b.seed = seed;
    b.configure({ fill: 8 });
    const first = n.mates.get(1);
    assert(b.draft(first, wanted));
    assert.equal(n.mates.get(1).bot, wanted);
    for (let i = 1; i <= 7; i++) {
      const guest = join(n);
      people.add(guest);
      check(n, people);
      assert.equal(guest.id, i);
      assert.equal(
        b.active.some((m) => m.bot === wanted),
        i !== 7,
      );
      assert.equal(b.draft(first, 3), false, 'A stale view cannot evict a person');
      assert.equal(b.draft(guest, 3), false);
    }
    b.configure({ fill: 2 });
    check(n, people);
  }
const next = seeded(643);
for (let j = 0; j < 100; j++) {
  const n = fresh(),
    b = n.bench,
    people = new Set();
  b.seed = j;
  b.configure({ fill: 8 });
  for (let i = 0; i < 90; i++) {
    const r = next();
    if (r < 0.12 && people.size < 7) people.add(join(n));
    else if (r < 0.27 && people.size) {
      const p = Array.from(people)[Math.floor(next() * people.size)];
      people.delete(p);
      n.mates.delete(p.id);
      n.roster();
    } else if (r < 0.46) b.configure({ fill: 2 + Math.floor(next() * 7) });
    else if (r < 0.49) b.configure({}, true);
    else if (b.active.length) {
      const p = b.active[Math.floor(next() * b.active.length)];
      for (const invalid of [true, -1, 8, NaN, '2', 0.71, null, undefined])
        assert.equal(b.draft(p, invalid), false);
      n.playing = true;
      assert.equal(b.draft(p, 2), false);
      n.playing = false;
      n.host = false;
      assert.equal(b.draft(p, 2), false);
      n.host = true;
      const who = Math.floor(next() * 8);
      assert(b.draft(p, who));
      assert.equal(n.mates.get(p.id).bot, who);
    }
    check(n, people);
  }
}
// Expose the prior short-rematch bug without timers. The guest clock
// advances 100 ms, far less than the three second cooldown.
{
  const n = fresh(),
    b = n.bench,
    sent = [];
  n.host = false;
  n.id = 1;
  n.send = (m) => sent.push(m);
  n.g = { state: 'play', t: 1, mode: 'zombies' };
  b.add(2, 3);
  b.kickoff();
  assert(b.call());
  assert(!b.call());
  n.g.t = 1.1;
  b.kickoff();
  assert(b.call());
  assert(!b.call());
  assert.deepEqual(sent, [{ t: 'rally' }, { t: 'rally' }]);
}
console.log('PASS all 64 opening picks, human priority, stale dialogs, 9000 roster changes');
