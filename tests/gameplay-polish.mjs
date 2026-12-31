import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  STORY_SLIDES,
  QUARTER_STORIES,
  PORTRAITS,
  portraitFor,
  bubbeTalk,
  HOUSE_RULES,
  draftHouseRules,
  BOSS_PHASES,
  SCHOOL_TARGETS,
  SCHOOL_COACH,
} from '../src/story.js';
import { SFX_NAMES, _dev } from '../src/audio.js';
import { LINES } from '../src/lines.js';

// 1. Story slides, quarter beats, boss phases, Clown School reactions
assert.equal(STORY_SLIDES.length, 3, 'Expected 3 story briefing slides');
for (const s of STORY_SLIDES) {
  assert.ok(s.tag && s.title && s.body && s.art.includes('<svg'), 'Slide missing fields');
  assert.ok(!s.title.includes('\u2014') && !s.body.includes('\u2014'), 'No em dashes allowed');
}
for (const k of [0, 1, 2, 3, 'ot']) {
  const q = QUARTER_STORIES[k];
  assert.ok(q && q.tag && q.sub && q.jumbo && q.booth, `Missing quarter story ${k}`);
  assert.ok(!q.sub.includes('\u2014') && !q.booth.includes('\u2014'), `Em dash in quarter story ${k}`);
}
assert.equal(SCHOOL_TARGETS.length, 12);
assert.equal(SCHOOL_COACH.length, 12);
assert.ok(BOSS_PHASES[2] && BOSS_PHASES[3]);

// 2. Portraits
for (const who of ['Chip', 'Barb', 'Coach Bubbe', 'Morty', 'Giggles']) {
  assert.ok(PORTRAITS[who]?.includes('<svg'), `Missing portrait for ${who}`);
  assert.equal(portraitFor(who), PORTRAITS[who]);
}
assert.equal(portraitFor('Unknown Speaker'), PORTRAITS.Chip);

// 3. Coach Bubbe / Morty reactive halftime talks
assert.equal(bubbeTalk({}, [2, 10], 0).who, 'Coach Bubbe');
assert.equal(bubbeTalk({ dunks: 3 }, [10, 10], 1).who, 'Morty');
assert.ok(bubbeTalk({ att: 10, makes: 2 }, [10, 10], 1).line.includes('letters'));
assert.ok(bubbeTalk({ heads: 7 }, [10, 10], 1).line.includes('honkers'));
assert.equal(bubbeTalk({}, [20, 4], 1).who, 'Morty');

// 4. House Rules draft uniqueness and exhaustion
assert.equal(HOUSE_RULES.length, 10);
const ids = new Set(HOUSE_RULES.map((r) => r.id));
assert.equal(ids.size, 10, 'Duplicate house rule IDs');
const d1 = draftHouseRules(new Set(), 3);
assert.equal(d1.length, 3);
assert.equal(new Set(d1.map((r) => r.id)).size, 3);
const d2 = draftHouseRules(new Set(HOUSE_RULES.slice(0, 8).map((r) => r.id)), 3);
assert.equal(d2.length, 2, 'Should cap at remaining unowned perks');

// 5. New commentary keys and zero em dashes in lines
for (const k of ['clownBucket', 'shove', 'buzzerBeater', 'clutch', 'laneClear']) {
  assert.ok(Array.isArray(LINES[k]) && LINES[k].length >= 2, `Missing LINES.${k}`);
  for (const l of LINES[k]) assert.ok(!l.includes('\u2014'), `Em dash in LINES.${k}`);
}

// 6. New audio SFX exist and synthesize finite non-empty buffers
const newSfx = ['ping', 'shove', 'pa_chip', 'pa_barb', 'pa_bubbe', 'clutch_tick'];
for (const name of newSfx) {
  assert.ok(SFX_NAMES.includes(name), `Missing SFX ${name}`);
  const data = _dev.norm(_dev.FX[name](_dev.rng(42), 0));
  assert.ok(data.length > 1000, `Empty audio buffer for ${name}`);
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    assert.ok(Number.isFinite(data[i]), `Non-finite audio sample in ${name}`);
    peak = Math.max(peak, Math.abs(data[i]));
  }
  assert.ok(peak > 0.1, `Silent audio buffer for ${name}`);
}

// 7. Check built outputs preserve required DOM IDs and zero em dashes in new UI
const expectedIds = [
  'bPlay', 'bZombies', 'bOnline', 'edOpen', 'mdOpen', 'leagueOpen', 'worldOpen', 'bModes',
  'bCareer', 'bTheatre', 'bStory', 'bSettings', 'gores', 'diffs', 'keys', 'bHonk',
  'story', 'stArt', 'stTitle', 'stBody', 'bStNext', 'bStPlay', 'bStBack',
  'floatNums', 'clutchBadge', 'wheel', 'capFace', 'mArc', 'mArcFill', 'mArcGreen',
  'shopCoach', 'shopPerks',
];
for (const path of ['dist/full-court-carnage.html', 'dist/web/index.html', 'dist/demo/index.html']) {
  const html = readFileSync(path, 'utf8');
  for (const id of expectedIds) {
    assert.ok(html.includes(`id="${id}"`), `${path} missing #${id}`);
  }
}

// 8. Check no em dashes added in story.js, polish.js, lines.js
for (const file of ['src/story.js', 'src/polish.js', 'src/lines.js']) {
  const txt = readFileSync(file, 'utf8');
  assert.ok(!txt.includes('\u2014'), `Found em dash in ${file}`);
}

// 9. Preserve TYPES order in clowns.js (first 15 network keys)
const clownsSrc = readFileSync('src/clowns.js', 'utf8');
const expectedTypes = ['grunt', 'wheelie', 'juggler', 'stilts', 'mime', 'floaty', 'brute', 'walker', 'runner', 'crawler', 'bloater', 'boss', 'barrel', 'coat', 'half'];
let prev = -1;
for (const t of expectedTypes) {
  const idx = clownsSrc.indexOf(`  ${t}: {`);
  assert.ok(idx > prev, `TYPES key ${t} missing or out of order`);
  prev = idx;
}

console.log('gameplay-polish.mjs PASSED (9/9 check groups)');
