import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BookedSim, hintFor, sanitizeMemory } from '../src/booked/court.js';
import { setupHatch } from '../src/booked/bookedGym.js';
import { card, scheduled } from '../src/booked/program.js';
import { leagueCfg, modes } from '../src/leagueData.js';

const open = (mode, extra = {}) => new BookedSim(mode, [{ id: 0 }], { round: 752, lastPlay: true, ...extra });
const play = (s, n, buttons = 0, x = 0, z = 0) => {
  for (let i = 0; i < n && !s.q.finished; i++) {
    assert.ok(s.input(0, { round: s.q.round, buttons: i === 0 ? buttons : 0, x, z }));
    s.step();
  }
};
test('all sixteen pairs survive the actual league options validator', () => {
  assert.equal(scheduled.length, 32);
  for (let mode = 317; mode <= 348; mode++) {
    for (const es of [false, true]) {
      const v = card(mode, es);
      assert(v.title && v.hint && v.label);
      assert.equal(v.zed, mode % 2 === 0);
      assert.equal(modes[mode][1], v.zed ? 'zombies' : 'match');
    }
    const supported = [317, 318, 339, 340].includes(mode);
    const cfg = leagueCfg({ mode, lastPlay: true });
    assert.equal(cfg.mode, mode);
    assert.equal(!!cfg.lastPlay, supported);
    assert.equal(open(mode).q.lastPlay, supported);
    assert.equal(!!leagueCfg({ mode, lastPlay: 1 }).lastPlay, false);
    assert.equal(!!leagueCfg({ mode, lastPlay: 'true' }).lastPlay, false);
  }
  assert(!card(349));
  assert(!card(316));
  assert.equal(leagueCfg({ mode: 349 }), null);
});
test('upstairs bank wins both games, a clean bucket only wins one', () => {
  for (const press of [1, 4]) {
    const s = open(317),
      q = s.q;
    assert.deepEqual(q.score, [49, 50]);
    assert.equal(q.time, 22);
    assert.equal(q.gym.seats, 3);
    assert.equal(q.gym.quarter, 4);
    play(s, 32);
    play(s, 135, press);
    assert(q.finished);
    assert.deepEqual(q.score, [51, 50]);
    assert.equal(q.gym.seats, press === 4 ? 7 : 3);
    assert(q.winners.includes(0));
    assert.equal(q.winners.includes(1), press === 4);
    const final = JSON.stringify(q);
    s.step();
    assert.equal(JSON.stringify(q), final);
  }
});
test('a human on the basement pad has time to request the basket and owns the decision', () => {
  for (const level of [0, 1, 2])
    for (const press of [1, 4]) {
      const s = open(318, { level }),
        { q } = s;
      assert(q.crew[0].down);
      assert.equal(q.ball.owner, 1);
      // Leave time to read the HUD. No scripted catcher, teleports or score edits.
      play(s, 180);
      assert(!q.finished);
      assert.equal(q.ball.owner, 1);
      assert.equal(q.gym.seats, 3);
      assert(hintFor(q, q.crew[0]).includes('Trick'));
      play(s, 1, 8);
      assert.equal(q.gym.offer.runner, 0);
      for (let i = 0; i < 140 && q.gym.drop?.phase !== 'choice'; i++) play(s, 1);
      assert.equal(q.gym.drop?.phase, 'choice');
      assert.equal(q.gym.drop.runner, 0);
      for (const id of [0, 1]) assert(hintFor(q, q.crew[id]).includes('Lou'));
      play(s, 14);
      play(s, 18, press);
      assert(q.finished);
      assert.deepEqual(q.score, [press === 4 ? 49 : 51, 50]);
      assert.equal(q.gym.seats, press === 4 ? 7 : 3);
      assert.equal(q.winners.includes(0), press === 4);
      assert.equal(q.winners.includes(1), press === 1);
    }
});
test('reverse the choice from upstairs with an ordinary movement and Play', () => {
  const s = open(317);
  play(s, 35, 0, -1);
  play(s, 1, 4);
  assert.equal(s.q.gym.drop?.phase, 'dust');
  play(s, 210);
  assert.equal(s.q.gym.seats, 7);
  assert.deepEqual(s.q.score, [49, 50]);
});
test('a defender who gets both feet set before the slam can deny a hatch', () => {
  const s = open(317);
  play(s, 39, 0, -1);
  play(s, 12);
  play(s, 1, 4);
  assert(!s.q.gym.drop);
  assert.equal(s.owner()?.team, 1);
  assert.deepEqual(s.q.score, [49, 50]);
});
test('two friends line up first, see the same live number, then beat the cover with one call', () => {
  for (const mode of [317, 318])
    for (const level of [0, 1, 2])
      for (const pick of [1, 4]) {
        const s = new BookedSim(mode, [{ id: 0 }, { id: 1 }], { lastPlay: true, round: 314, level });
        const q = s.q,
          runner = mode === 317 ? 1 : 0,
          top = 1 - runner;
        const frame = (ticks, move = 0, below = 0, above = 0) => {
          for (let i = 0; i < ticks && !q.finished; i++) {
            assert(s.input(top, { round: q.round, x: move, buttons: i ? 0 : above }));
            assert(s.input(runner, { round: q.round, buttons: i ? 0 : below }));
            s.step();
          }
        };
        frame(90);
        assert.match(hintFor(q, q.crew[top], true), /Ve a 1/);
        assert.match(hintFor(q, q.crew[runner]), /Wait for your teammate/);
        assert.equal(setupHatch(q, q.crew[2]), undefined);
        frame(35, -1);
        frame(57);
        const replica = JSON.parse(JSON.stringify(q));
        assert.equal(q.gym.spent, 0);
        assert.equal(q.gym.offer, null);
        assert.match(hintFor(replica, replica.crew[top], true), /En 1 · Espera la señal/);
        assert.match(hintFor(replica, replica.crew[runner]), /Trick now · Ready at 1/);
        const enemy = Object.values(replica.crew).find((v) => !v.down && v.team);
        Object.assign(enemy, { x: -4.5, z: -7, y: 0, vx: 0, vz: 0 });
        assert.match(hintFor(replica, replica.crew[runner]), /Hatch covered/);
        assert.match(hintFor(replica, replica.crew[top], true), /Defensa plantada/);
        enemy.y = 0.3;
        assert.equal(setupHatch(replica, replica.crew[top]).ready, true);
        replica.gym.link = 'live';
        assert.equal(setupHatch(replica, replica.crew[top]), undefined);
        frame(16, 0, 8);
        assert.match(hintFor(q, q.crew[top]), /Play now · Slam at 1/);
        assert.equal(q.gym.offer.runner, runner);
        frame(67, 0, 0, 4);
        assert.equal(q.gym.drop?.phase, 'choice');
        frame(36, 0, pick);
        assert(q.finished);
        assert.deepEqual(q.score, [pick === 4 ? 49 : 51, 50]);
        assert.equal(q.gym.seats, pick === 4 ? 7 : 3);
      }
});
test('the last-shot cue disappears if a friend backs off or leaves', () => {
  const s = new BookedSim(318, [{ id: 0 }, { id: 1 }], { lastPlay: true, round: 314 });
  const q = s.q;
  play(s, 30, 0, 1);
  assert.equal(setupHatch(q, q.crew[1]), undefined);
  play(s, 30, 0, -1);
  assert.equal(setupHatch(q, q.crew[1]).n, 1);
  s.leave(1);
  assert.equal(setupHatch(q, q.crew[0]), undefined);
  assert.match(hintFor(q, q.crew[0]), /Trick/);
});
test('9 to 10, the fake opens the wing three. Tip worth two, late block worth nothing', () => {
  for (const mode of [339, 340]) {
    const s = open(mode);
    assert.deepEqual(s.q.score, [9, 10]);
    play(s, 31);
    play(s, 1, 8);
    play(s, 18, 0, 0, -1);
    play(s, 1);
    play(s, 180, 1);
    assert(s.q.finished);
    assert.deepEqual(s.q.score, [12, 10]);
    assert.equal(s.q.winner, 0);
    const early = open(mode);
    play(early, 31);
    play(early, 190, 1);
    assert(early.q.finished);
    assert.deepEqual(early.q.score, [9, 12]);
  }
  const ghost = open(340);
  play(ghost, 31);
  play(ghost, 17, 8);
  play(ghost, 230, 2);
  assert(ghost.q.finished);
  assert.deepEqual(ghost.q.score, [11, 10]);
  const horn = open(340);
  play(horn, 730);
  assert(horn.q.finished);
  assert.deepEqual(horn.q.score, [9, 10]);
});
test('warm-up needs both players from the play and stays unscored', () => {
  const roster = [0, 1, 2, 3].map((id) => ({ id }));
  const s = new BookedSim(319, roster);
  const q = s.q;
  q.remember = { a: 0, b: 1, x: 0, z: 3 };
  s.finish(1, 'Full time');
  const yes = { round: q.round, again: true };
  s.input(0, yes);
  s.input(2, yes);
  s.input(1, { ...yes, round: -4 });
  assert(!s.memory.pair);
  s.input(1, yes);
  assert(q.paired);
  const r = new BookedSim(319, roster, { memory: s.memory });
  assert(r.q.warm > 0);
  r.score(0, 3, r.q.crew[0]);
  assert.deepEqual(r.q.score, [0, 0]);
  assert.equal(r.memory.pair, null);
  play(r, 270);
  assert.equal(r.q.warm, 0);
  assert.equal(sanitizeMemory(s.memory, Date.now() + 13 * 3600000).pair, null);
});

test('a later game never extends the lifetime of an old play or wreck', () => {
  const s = open(317);
  play(s, 34);
  play(s, 119, 4);
  assert(s.memory.play);
  const old = s.memory.at;
  const next = { ...s.memory, at: old + 36000000, crashedAt: old, wreck: { x: 4, z: 5, wound: 2, face: 0 } };
  assert(sanitizeMemory(next, old + 36000000).play);
  assert(sanitizeMemory(next, old + 36000000).wreck);
  const expired = sanitizeMemory(next, old + 13 * 3600000);
  assert.equal(expired.play, null);
  assert.equal(expired.wreck, null);
});

test('the night shift gives a solo runner an escort at both starts and follows a Pass call', () => {
  for (const mode of [317, 318])
    for (const level of [0, 1, 2])
      for (const call of [false, true]) {
        const s = new BookedSim(mode, [{ id: 0 }], { level, round: 2027 }),
          q = s.q,
          g = q.gym;
        s.step();
        assert.equal(q.foes.length, 4);
        for (let i = 1; i < (mode === 317 ? 4320 : 360); i++) s.step();
        assert.equal(q.crew[0].down, true);
        assert.equal(g.route[0].guide, -1);
        assert(!g.route[0].aboard && g.route[1].aboard);
        if (call) {
          s.input(0, { round: q.round, buttons: 2 });
          s.step();
          assert(g.helpUntil > q.t);
        }
        for (let i = 0; i < 1200; i++) s.step();
        assert.equal(g.route[0].aboard, call, [mode, level, call].join(' '));
        if (!call) {
          for (let i = 0; i < 8500 && !q.finished; i++) s.step();
          assert(q.finished && !q.winners.includes(0));
        }
      }
});
