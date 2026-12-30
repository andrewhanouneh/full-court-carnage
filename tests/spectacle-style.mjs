import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STYLE_TIERS, StyleMeter } from '../src/style.js';
import { computeGrade, makeHeadline, renderTabloidHtml } from '../src/tabloid.js';
import { BANTER } from '../src/story.js';
import { SFX_NAMES, _dev } from '../src/audio.js';

// 1. StyleMeter tiers, freshness bonus, spam penalty, damage drop, smooth decay
assert.equal(STYLE_TIERS.length, 7);
const m = new StyleMeter();
assert.equal(m.current().rank, 'D');
assert.equal(m.current().showtime, false);

// Variety freshness check: fresh tag grants 1.5x; repeated tag drops to 1.0x then 0.45x
const a1 = m.add('HEADSHOT', 100, 'HEADSHOT');
assert.equal(a1.fresh, true);
assert.equal(a1.gain, 150);
const a2 = m.add('HEADSHOT', 100, 'HEADSHOT');
assert.equal(a2.fresh, false);
assert.equal(a2.gain, 100);
const a3 = m.add('HEADSHOT', 100, 'HEADSHOT');
assert.equal(a3.gain, 45);

// Push all the way to SSS WHYMANIA!
const tags = ['DUNK', 'THREE', 'ANKLE', 'SKEET', 'OOP', 'CLOWNBUCKET', 'STOMP', 'SLAM', 'BOSS'];
let promotedToSSS = false;
for (const tg of tags) {
  const r = m.add(tg, 150, tg);
  if (r.idx === 6 && r.promoted) promotedToSSS = true;
}
assert.ok(promotedToSSS, 'Should reach SSS rank');
assert.equal(m.current().rank, 'SSS');
assert.equal(m.current().showtime, true);
assert.equal(m.current().peakRank, 'SSS');

// Damage drops score & tier
const before = m.score;
m.onHit();
assert.ok(m.score < before);

// Smooth decay after grace period
m.tick(4.0);
const afterGrace = m.score;
m.tick(2.0);
assert.ok(m.score < afterGrace, 'Score should decay after grace period');

// 2. Tabloid grade, headlines, HTML rendering & zero em dashes
const gSplus = computeGrade(true, [42, 10], { dunks: 4, threes: 4, heads: 12 }, 6);
assert.equal(gSplus.letter, 'S+');
const gLoss = computeGrade(false, [2, 20], {}, 0);
assert.equal(gLoss.letter, 'D');

const cases = [
  { win: true, mode: 'match', score: [38, 12], stats: { dunks: 4 }, peakRank: 'SSS', peakName: 'WHYMANIA!' },
  { win: true, mode: 'match', score: [28, 10], stats: { dunks: 3 } },
  { win: true, mode: 'match', score: [30, 14], stats: { threes: 4 } },
  { win: true, mode: 'match', score: [20, 10], stats: { heads: 10 } },
  { win: false, mode: 'match', score: [8, 22], stats: {} },
  { win: true, mode: 'zombies', round: 7, stats: { kills: 55 } },
  { win: false, mode: 'zombies', round: 3, stats: { kills: 18 } },
  { win: true, mode: 'school' },
];
for (const c of cases) {
  const h = makeHeadline(c);
  assert.ok(h.head && h.sub);
  assert.ok(!h.head.includes('\u2014') && !h.sub.includes('\u2014'), 'Em dash in headline');
}
const html = renderTabloidHtml({
  grade: gSplus,
  headline: makeHeadline({ win: true, score: [42, 10], peakRank: 'SSS', peakName: 'WHYMANIA!' }),
  peakRank: 'SSS',
  peakName: 'WHYMANIA!',
  perks: ['bank_blaze', 'gravity_dunk'],
});
assert.ok(html.includes('THE DAILY HONK') && html.includes('S+') && html.includes('Bank Shot Blaze'));

// 3. Two-beat banter pairs
const banterKeys = ['dunk', 'poster', 'three', 'clownBucket', 'alleyOop', 'styleS', 'styleSSS', 'boss', 'clutch', 'buzzerBeater'];
for (const k of banterKeys) {
  assert.ok(Array.isArray(BANTER[k]) && BANTER[k].length === 2, `BANTER.${k} must have 2 lines`);
  for (const l of BANTER[k]) {
    assert.ok(l.includes(': ') && !l.includes('\u2014'), `Invalid banter line in ${k}`);
  }
}

// 4. Five new SFX synthesize finite, non-silent buffers
for (const name of ['pyro', 'rank_up', 'showtime', 'stamp', 'oop']) {
  assert.ok(SFX_NAMES.includes(name), `Missing SFX ${name}`);
  const buf = _dev.norm(_dev.FX[name](_dev.rng(77), 0));
  assert.ok(buf.length > 2000, `Too short SFX ${name}`);
  let peak = 0;
  for (let i = 0; i < buf.length; i++) {
    assert.ok(Number.isFinite(buf[i]), `NaN/Inf in ${name}`);
    peak = Math.max(peak, Math.abs(buf[i]));
  }
  assert.ok(peak > 0.1, `Silent SFX ${name}`);
}

// 5. Built HTML bundles include new IDs
for (const p of ['dist/full-court-carnage.html', 'dist/web/index.html', 'dist/demo/index.html']) {
  const txt = readFileSync(p, 'utf8');
  for (const id of ['styleBox', 'stLetter', 'stName', 'stBar', 'stLog', 'ovPaper', 'bCard']) {
    assert.ok(txt.includes(`id="${id}"`), `${p} missing #${id}`);
  }
}

// 6. Zero em dashes in new modules and new site strip
for (const f of ['src/style.js', 'src/arenaFx.js', 'src/tabloid.js']) {
  assert.ok(!readFileSync(f, 'utf8').includes('\u2014'), `Em dash found in ${f}`);
}
const site = readFileSync('site/index.html', 'utf8');
for (const key of ['newBadge', 'new1', 'new2', 'new3', 'new4', 'new5']) {
  assert.ok(site.includes(`data-i18n="${key}"`), `site/index.html missing EN key ${key}`);
  assert.ok(site.includes(`${key}:'`), `site/index.html missing ES key ${key}`);
}

console.log('spectacle-style.mjs PASSED (6/6 check groups)');
