import assert from 'node:assert/strict';
import { Highlights } from '../src/disasterHighlights.js';

const mk = (t, q = { t }) => Object.freeze({ t: +t.toFixed(4), q: Object.freeze(q) });
const sig = (rank, id = 1, kind = 'k', round = 1, title = `r${rank}`) =>
  Object.freeze({ rank, title, id, kind, round });
const retained = (h) =>
  new Set([...h._pre, ...(h._pending ? h._pending.frames : []), ...h._saved.flatMap((c) => c.frames)]).size;

// 1. Signal at reset (t=0), zero mutation / q identity, stable clips() before +1.2s, reset clears refs
const h = new Highlights();
const f0 = mk(0, { x: 1 }),
  s0 = sig(7, 1, 'open', 0, 'at-zero');
h.push(f0, s0);
const snap = h.clips();
assert.equal(snap.length, 1);
assert.strictEqual(snap[0].frames[0], f0);
assert.strictEqual(snap[0].frames[0].q, f0.q);
h.push(mk(0.5), null);
assert.equal(snap[0].frames.length, 1);
assert.equal(h.clips()[0].frames.length, 2);
h.reset();
assert.deepEqual(h.clips(), []);
assert.equal(retained(h), 0);
h.push(f0, s0);
assert.strictEqual(h.clips()[0].frames[0], f0);

// 2. Sparse tick rate (0.5fps)
h.reset();
for (const t of [0, 2, 4, 6, 8]) h.push(mk(t), t === 4 ? sig(6) : null);
assert.deepEqual(
  h.clips()[0].frames.map((f) => f.t),
  [2, 4],
);

// 3. Overlap coalescing (prefer stronger) & disjoint adjacent moments
h.reset();
for (let i = 0; i <= 155; i++) {
  const s =
    i === 100
      ? sig(4, 1, 'a', 1, 'weak')
      : i === 106
        ? sig(9, 2, 'b', 1, 'strong')
        : i === 110
          ? sig(3, 3, 'c', 1, 'spam')
          : i === 122
            ? sig(5, 4, 'd', 1, 'close')
            : i === 135
              ? sig(8, 5, 'e', 1, 'distinct')
              : null;
  h.push(mk(i * 0.1), s);
}
const ov = h.clips();
assert.deepEqual(
  ov.map((c) => c.title),
  ['strong', 'distinct'],
);
assert.ok(ov[1].frames[0].t > ov[0].frames.at(-1).t);

// 4. cut() finalizes pending early & drops prebuffer across level boundary
h.reset();
for (let i = 0; i <= 23; i++) h.push(mk(i * 0.1), i === 20 ? sig(8, 1, 'a', 1, 'lv1') : null);
h.cut();
for (let i = 24; i <= 40; i++) h.push(mk(i * 0.1), i === 26 ? sig(7, 2, 'b', 2, 'lv2') : null);
const cutC = h.clips();
assert.deepEqual(
  cutC.map((c) => c.title),
  ['lv1', 'lv2'],
);
assert.equal(cutC[0].frames.at(-1).t, 2.3);
assert.equal(cutC[1].frames[0].t, 2.4);

// 5. Variety in players & kinds while keeping at least one highest-ranked clip
h.reset();
[
  sig(9, 1, 'a', 1, 'hi'),
  sig(8, 1, 'a', 2, 'd1'),
  sig(8, 1, 'a', 3, 'd2'),
  sig(6, 2, 'b', 4, 'v1'),
  sig(6, 3, 'c', 5, 'v2'),
].forEach((s, i) => {
  h.push(mk(i * 10), s);
  h.cut();
});
assert.deepEqual(
  h.clips().map((c) => c.title),
  ['hi', 'v1', 'v2'],
);

// 6. Weak spam across 100 levels & strict <=125 frame cap
h.reset();
for (let lv = 1, t = 0; lv <= 100; lv++) {
  for (let f = 0; f < 40; f++, t += 0.1) {
    const s =
      f === 25
        ? lv <= 3
          ? sig(10 - lv, lv, `k${lv}`, lv, `top${lv}`)
          : sig((lv % 3) + 1, lv, `w${lv}`, lv)
        : null;
    h.push(mk(t), s);
    assert.ok(retained(h) <= 125);
  }
  h.cut();
}
assert.deepEqual(
  h.clips().map((c) => c.title),
  ['top1', 'top2', 'top3'],
);

// 7. Rapid 200fps burst stays <=125 unique retained frames with live pending clip
h.reset();
for (let i = 0; i < 1200; i++) {
  if (i === 300 || i === 600 || i === 900) h.cut();
  const s =
    i === 100
      ? sig(8, 1, 'a', 1)
      : i === 400
        ? sig(9, 2, 'b', 2)
        : i === 700
          ? sig(7, 3, 'c', 3)
          : i === 1000
            ? sig(10, 4, 'd', 4)
            : null;
  h.push(mk(i * 0.005), s);
  assert.ok(retained(h) <= 125);
}
const rapid = h.clips();
assert.equal(rapid.length, 3);
assert.ok(rapid.every((c) => c.frames.length > 0) && rapid.some((c) => c.rank === 10));

assert.equal(new Set(rapid.flatMap((c) => c.frames)).size, rapid.flatMap((c) => c.frames).length);
console.log('Highlight timing, player variety, 100 levels and fast-clock cap passed');
