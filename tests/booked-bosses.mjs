// Input-level checks against the host court. Set up player positions and score,
// then exercise the actual ball flight, collisions, actions and timeout hooks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BookedSim, hintFor } from '../src/booked/court.js';
import { buttons } from '../src/booked/floor.js';
import { packPlay } from '../src/booked/cinema.js';

const game = (mode, n = 4, options) =>
  new BookedSim(
    mode,
    Array.from({ length: n }, (_, id) => ({ id })),
    options,
  );
const at = (v, x, z) => Object.assign(v, { x, z, y: 0, vx: 0, vy: 0, vz: 0 });
const input = (s, p, c) => assert.ok(s.input(p.id, { ...c, buttons: buttons(c), round: s.q.round }));
const press = (s, p, c) => {
  input(s, p, c);
  s.step();
};
const advance = (s, stop, limit = 12, tick) => {
  for (let i = 0; i < limit * 60 && !stop() && !s.q.finished; i++) {
    tick?.();
    s.step();
  }
  assert.ok(stop(), [s.q.mode, s.q.boss.phase, s.q.boss.free?.phase, s.q.t, s.q.result].join(' '));
};
const phase = (s, name, tick) => advance(s, () => s.q.boss.phase === name, 15, tick);
const free = (s, name) => advance(s, () => s.q.boss.free?.phase === name);
function lane(s, wing) {
  const [p, a, b, d] = s.players();
  at(p, 3, -4);
  at(a, 6, 6);
  at(b, 6, -8);
  at(d, 7, 8);
  at(wing, -4, -4);
  press(s, p, { pass: true, aimX: -1, aimZ: 0 });
  assert.equal(s.q.ball.to, wing.id);
}

test('boss cards support 1, 2, 4 and 8 seats and both languages on a guest snapshot', () => {
  for (let mode = 339; mode <= 348; mode++)
    for (const count of [1, 2, 4, 8]) {
      const s = game(mode, count);
      for (let i = 0; i < 60; i++) s.step();
      const guest = JSON.parse(JSON.stringify(s.q));
      assert.equal(s.players().filter((p) => !p.bot).length, count);
      assert.equal(s.players().length, Math.max(count, 4));
      for (const p of Object.values(guest.crew)) {
        const en = hintFor(guest, p),
          es = hintFor(guest, p, true);
        assert.ok(en && es && en !== es);
      }
      assert.equal(s.input(0, { round: s.q.round + 1, buttons: 31 }), false);
    }
});

test('a cutter dunks the intercepted heart while the receiver holds the real ball', () => {
  const s = game(340),
    { q } = s,
    b = q.boss;
  const [, wing, cutter] = s.players();
  const guard = b.heart.guard;
  lane(s, wing);
  advance(s, () => b.heart.mode === 'air');
  at(cutter, b.heart.x, b.heart.z);
  press(s, cutter, { act: true });
  assert.equal(b.heart.owner, cutter.id);
  advance(s, () => s.owner() === wing);
  at(cutter, 0, -11);
  press(s, cutter, { jump: true });
  assert.equal(s.owner(), wing);
  phase(s, 'reset');
  phase(s, 'live');
  assert.deepEqual(q.score, [2, 0]);
  assert.equal(cutter.points, 2);
  assert.ok(b.starters[guard].benched);
  assert.notEqual(b.heart.guard, guard);
});

test('a wing three at the horn wins 12–10, a stuffed shot stays 9–10 and leaves no winning film', () => {
  for (const open of [true, false]) {
    const s = game(339),
      { q } = s;
    const [passer, , wing] = s.players();
    if (open) {
      lane(s, wing);
      advance(s, () => s.owner() === wing);
      assert.equal(q.boss.heart.mode, 'air');
    } else at(passer, 4, -4);
    q.score = [9, 10];
    q.time = 0.1;
    press(s, open ? wing : passer, { shoot: true });
    assert.equal(q.ball.kind, 'shot');
    advance(s, () => q.finished);
    assert.deepEqual(q.score, open ? [12, 10] : [9, 10]);
    assert.equal(q.winner, open ? 0 : 1);
    assert.equal(!!s.memory.play, open);
    if (open) assert.equal(game(342, 2, { memory: s.memory }).q.boss.house, false);
  }
});

test('ghost sleeve at the horn and a real clean tip finish 11–10', () => {
  const s = game(340),
    { q } = s,
    [p, ghost] = s.players();
  s.hurt(ghost, 3);
  at(ghost, 0, -11.55);
  q.score = [9, 10];
  press(s, p, { trick: true });
  q.time = 0.2;
  press(s, p, { pass: true });
  assert.equal(q.boss.arm.id, ghost.id);
  advance(
    s,
    () => q.finished,
    4,
    () => input(s, ghost, { hold: true }),
  );
  assert.deepEqual(q.score, [11, 10]);
});

test('a tied horn goes to one live possession and an empty overtime cannot loop', () => {
  const s = game(339);
  s.q.time = 0;
  s.step();
  assert.ok(s.q.boss.extra);
  advance(s, () => s.q.finished, 13);
  assert.equal(s.q.score[0] + s.q.score[1], 2);
});

test('the replay edits exactly one keyframe, rebounds off the washer and lets a player finish', () => {
  const play = packPlay(
    [
      { x: 0, z: 4, y: 1, t: 0, kind: 'pass', seat: 3 },
      { x: 4, z: 0, y: 2, t: 2, kind: 'catch', seat: 1 },
      { x: 1, z: -8, y: 4, t: 5.99, kind: 'shoot', seat: 1 },
      { x: 0, z: -12, y: 3, t: 6, kind: 'dunk', seat: 1 },
    ],
    6,
    9,
    14,
  );
  const s = game(341, 4, { memory: { at: Date.now(), play } });
  const { q } = s,
    b = q.boss,
    [p, other] = s.players();
  const original = structuredClone(b.arrows);
  phase(s, 'scrub');
  at(p, 0, -12);
  phase(s, 'aim', () => input(s, p, { hold: true }));
  press(s, other, { act: true });
  assert.equal(b.edit, p.id);
  press(s, p, { act: true });
  assert.ok(b.direct && b.duration >= 6.5);
  assert.deepEqual(b.arrows.slice(0, -1), original.slice(0, -1));
  phase(s, 'impact');
  assert.ok(Math.hypot(b.door.x - q.ball.x, b.door.z - q.ball.z) < 0.01);
  phase(s, 'break');
  assert.equal(q.ball.kind, 'loose');
  at(p, b.door.x * 0.86, b.door.z * 0.9);
  advance(s, () => s.owner() === p);
  press(s, p, { shoot: true });
  phase(s, 'reset');
  assert.deepEqual(q.score, [2, 0]);
  phase(s, 'preview');
  assert.deepEqual(b.arrows, original);
  assert.equal(q.wave, 2);
});

test('a planted opponent can take the first charge and the fifth foul leaves a hole in the wall', () => {
  const s = game(343),
    { q } = s,
    [caller, rival] = s.players();
  for (let i = 1; i <= 5; i++) {
    const { x, z } = q.boss.ref;
    const sign = z < 0 ? 1 : -1;
    at(caller, x, z + sign * 6);
    at(rival, x, z + sign * 2.5);
    s.give(caller);
    press(s, caller, { act: true });
    phase(s, 'foul', () => {
      input(s, rival, { hold: true });
      input(s, caller, { hold: true });
    });
    assert.deepEqual(q.score, [0, i]);
    if (i < 5) phase(s, 'patrol');
  }
  phase(s, 'eject');
  advance(s, () => q.finished);
  assert.ok(Math.abs(q.boss.wall.x) >= q.w);
  assert.equal(q.winner, 1);
});

test('a missed assist opens a paw boost and the mascot waits for the actual high five', () => {
  const s = game(348),
    { q } = s,
    b = q.boss,
    [p] = s.players();
  advance(s, () => b.crown.mode === 'air');
  at(p, b.mark.x, b.mark.z);
  phase(s, 'carry', () => input(s, p, { hold: true }));
  assert.equal(b.crown.owner, p.id);
  press(s, p, { pass: true });
  phase(s, 'lob');
  assert.ok(b.mascot.crown);
  phase(s, 'lift');
  at(p, b.mascot.x, b.mascot.z);
  press(s, p, { act: true });
  phase(s, 'slam', () => input(s, p, { hold: true }));
  phase(s, 'five');
  for (let frame = 0; frame < 240; frame++) s.step();
  assert.equal(q.time, 0);
  assert.ok(!q.finished);
  at(p, b.mascot.x, b.mascot.z);
  press(s, p, { act: true });
  advance(s, () => q.finished);
  assert.deepEqual(q.score, [2, 0]);
  assert.equal(q.winner, 0);
});

test('the one-shot rescue pauses all four co-op bosses without damaging them', () => {
  for (const mode of [340, 342, 344, 348]) {
    const s = game(mode),
      { q } = s,
      b = q.boss;
    const [runner, tipper, teammate] = s.players();
    s.foe(-4, -5);
    for (const p of s.players().slice(1)) s.hurt(p, 3);
    s.step();
    assert.equal(b.free.phase, 'line');
    assert.equal(q.foes.length, 0);
    const clock = q.time;
    free(s, 'shoot');
    assert.ok(b.free.hands);
    free(s, 'scramble');
    at(tipper, b.free.mark.x, b.free.mark.z);
    press(s, tipper, { act: true });
    assert.equal(b.free.phase, 'tip');
    free(s, 'break');
    assert.equal(s.owner(), runner);
    assert.ok(!tipper.ghost && tipper.hp === 1 && teammate.ghost);
    at(runner, 0, -11.4);
    press(s, runner, { act: true });
    free(s, 'result');
    assert.equal(b.free.success, true);
    advance(s, () => !b.free);
    assert.ok(Math.abs(q.time - clock) < 0.02);
    assert.deepEqual(q.score, [0, 0]);
    assert.ok(
      s
        .players()
        .slice(1)
        .every((p) => !p.ghost && p.hp === 1),
    );
    for (const p of s.players().slice(1)) {
      p.immune = 0;
      s.hurt(p, 3);
    }
    s.step();
    assert.ok(!b.free && b.saved);
  }
});

test('missing the tipped catch gives the dead the rebound and no revival', () => {
  const s = game(346),
    { q } = s,
    [runner, ghost] = s.players();
  free(s, 'scramble');
  at(ghost, q.boss.free.mark.x, q.boss.free.mark.z);
  press(s, ghost, { jump: true });
  assert.equal(q.boss.free.phase, 'tip');
  at(runner, -8, 11);
  free(s, 'result');
  assert.ok(ghost.ghost && !q.boss.free.success);
  assert.deepEqual(q.score, [0, 2]);
  free(s, 'line');
  assert.ok(runner.ghost && !ghost.ghost);
});

test('the rival can win both rebounds in different roles', () => {
  const s = game(345),
    { q } = s,
    b = q.boss;
  for (const id of [1, 3]) {
    free(s, 'scramble');
    const runner = q.crew[id];
    assert.ok(!runner.ghost);
    at(runner, b.free.mark.x, b.free.mark.z);
    press(s, runner, { hold: true });
    assert.equal(s.owner(), runner);
    at(runner, 0, 11.1);
    press(s, runner, { act: true });
    free(s, 'result');
    if (id === 1) free(s, 'line');
  }
  advance(s, () => q.finished);
  assert.deepEqual(q.score, [0, 4]);
  assert.equal(q.winner, 1);
});

test('all ten cards play to completion with four or eight bots including replacement seats', () => {
  for (let mode = 339; mode <= 348; mode++)
    for (const size of [4, 8]) {
      const s = game(mode, size),
        { q } = s;
      if (size === 4) s.leave(0);
      else s.leave(7);
      for (const p of s.players()) if (!p.bot) s.substitute(p.id, (p.id + mode) % 8);
      const phases = new Set();
      advance(
        s,
        () => q.finished,
        160,
        () => {
          phases.add(q.boss.free?.phase || q.boss.phase);
          if (q.t % 1 < 1 / 60) {
            for (const p of [q.ball, ...s.players(), ...q.foes])
              for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) assert.ok(Number.isFinite(p[key]));
          }
        },
      );
      assert.ok(q.t >= 6 && phases.size >= 2);
      assert.ok(q.result && q.outES && q.score.every(Number.isInteger));
      const score = q.score.slice();
      s.step();
      assert.deepEqual(q.score, score);
    }
});
