import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BookedSim } from '../src/booked/court.js';
import { Highlights } from '../src/booked/highlights.js';
import { Arena } from '../src/booked/world.js';
import { buttons } from '../src/booked/floor.js';
import { Sideline } from '../src/booked/sideline.js';

const roster = (n, bot) => Array.from({ length: n }, (_, id) => (bot ? { id, profile: id % 8 } : { id }));
test('effect cues fire once across duplicate snapshots and never accumulate behind a paused screen', () => {
  const s = new BookedSim(317, [{ id: 0 }], { lastPlay: true });
  const desk = new Sideline(),
    q = s.q,
    p = q.crew[0],
    calls = [];
  const fake = {
    sfx: (key, opts) => {
      assert(Number.isFinite(opts.pan));
      calls.push(key);
    },
  };
  const draw = (quiet) => desk.update(q, p, fake, quiet);
  draw(false);
  s.flash(p.x, 1, p.z, '#ffe344', 'bank');
  draw(false);
  q.t += 1;
  draw(false);
  assert.deepEqual(calls, ['bounce']);
  s.flash(p.x, 1, p.z, '#ffffff', 'jump');
  draw(true);
  draw(false);
  assert.deepEqual(calls, ['bounce']);
  q.gym.bellUntil = 5;
  draw(false);
  q.t += 1;
  draw(false);
  assert.deepEqual(calls, ['bounce', 'ping']);
});
test('a two-floor replay follows the volunteer, long after the hatch closed', () => {
  const sim = new BookedSim(318, [{ id: 0 }], { lastPlay: true, round: 752 });
  const q = sim.q,
    film = new Highlights();
  for (let i = 0; i < 1450 && !q.finished; i++) {
    const buttons = i === 120 ? 8 : q.gym.drop?.phase === 'choice' ? 4 : 0;
    sim.input(0, { buttons, round: q.round });
    sim.step();
    film.sample(q);
  }
  assert(q.finished);
  assert.deepEqual(q.score, [49, 50]);
  assert.equal(q.gym.seats, 7);
  for (let i = 1; i <= 90; i++) {
    q.after = i / 60;
    film.sample(q);
  }
  const cut = film.cut();
  assert(cut.down && cut.split && cut.n === 1);
  const before = JSON.stringify(q);
  const start = cut.frame(0),
    end = cut.frame(cut.length);
  assert.equal(start.gym.seats, 3);
  assert.equal(end.gym.seats, 7);
  const world = new Arena('gym', false);
  for (let i = 0; i < 60; i++) {
    const frame = cut.frame((cut.length * (i < 30 ? i : 59 - i)) / 29);
    world.frame(frame, i < 30 ? 0 : 1, 390 / 844, 0.016, false, false, false, cut);
    assert.equal(world.down, i < 30);
    assert(world.cam.matrixWorld.elements.every(Number.isFinite));
    assert.equal(world.shot, undefined);
  }
  world.dispose();
  assert.equal(JSON.stringify(q), before);
});
test('replays stay bounded and seek every event in both directions without mutating the round', () => {
  const empty = new Highlights();
  assert.equal(empty.cut(), null);
  for (let mode = 317; mode <= 348; mode++) {
    const sim = new BookedSim(mode, roster(4, true), { round: mode * 13 }),
      q = sim.q;
    const roll = new Highlights();
    for (let frame = 0; frame < 9600 && !q.finished; frame++) {
      sim.step();
      if (!(frame % 4)) roll.sample(q);
    }
    assert(q.finished, mode + ' did not finish');
    roll.sample(q);
    const state = JSON.stringify(q);
    const clip = roll.cut();
    assert(clip.length > 0.1 && clip.length < 6.5);
    assert(roll.buffer.length <= 86 && (roll.best?.frames.length || 0) <= 94);
    const world = new Arena(q.kind, true);
    for (const portion of [0, 0.2, 0.81, 0.98, 0.23, 1]) {
      const frame = clip.frame(clip.length * portion);
      assert.equal(frame.round, q.round);
      world.ready = false;
      world.frame(frame, 0, portion < 0.5 ? 390 / 844 : 16 / 9, 0.016, false, false, false, clip);
      assert(world.cam.matrixWorld.elements.every(Number.isFinite), q.kind);
      for (const c of world.scene.children.filter((v) => v.isInstancedMesh && v.visible))
        assert(c.instanceMatrix.array.subarray(0, c.count * 16).every(Number.isFinite), q.kind + ' invalid replay');
    }
    world.dispose();
    assert.equal(JSON.stringify(q), state);
  }
});
test('in a co-op stunt the bench covers a silent player and still combines with an active one', () => {
  for (const mode of [320, 322, 324, 326, 328, 330, 332, 334, 336, 338]) {
    for (const idle of [true, false]) {
      const s = new BookedSim(mode, [{ id: 0 }], { round: 4622 }),
        q = s.q;
      for (let i = 0; i < 7000 && !q.finished; i++) {
        const c = idle ? {} : s.think(q.crew[0]);
        s.input(0, { x: c.x, z: c.z, buttons: buttons(c), hold: c.hold, round: q.round });
        s.step();
      }
      assert(q.finished, mode + ' timeout');
      assert.equal(q.winners.includes(0), !idle, mode + ' idle ' + idle);
    }
  }
});
test('a shooter disconnect during the frozen windup cannot stop the six-shot clock', () => {
  for (const mode of [323, 324]) {
    const s = new BookedSim(mode, roster(8, false), { round: 730 });
    for (let i = 0; i < 5; i++) s.step();
    const b = s.q.clock,
      shooter = b.shooter;
    assert.equal(b.phase, 'aim');
    s.leave(shooter);
    assert(s.q.crew[shooter].bot);
    for (let i = 0; i < 3200 && !s.q.finished; i++) s.step();
    assert.equal(b.index, 6);
    assert(s.q.finished);
  }
});
test('a human can take the bench shot but cannot reset the clock or steal another human turn', () => {
  const s = new BookedSim(324, [{ id: 0 }, { id: 1 }], { round: 44 }),
    q = s.q;
  const b = q.clock;
  s.input(1, { round: q.round, buttons: 2 });
  s.step();
  assert.equal(b.shooter, 0);
  s.input(0, { round: q.round, buttons: 4 });
  s.step();
  for (let i = 0; i < 400 && b.index === 0; i++) s.step();
  assert(q.crew[b.shooter].bot);
  const due = b.deadline;
  s.input(1, { round: q.round, buttons: 2 });
  s.step();
  assert.equal(b.shooter, 1);
  assert.equal(q.ball.owner, 1);
  assert.equal(b.deadline, due);
});

test('the crew never clears a co-op boss on its own while the first player is reading', () => {
  for (const mode of [340, 342, 344, 348]) {
    const s = new BookedSim(mode, [{ id: 0 }], { round: 14413, level: 1 });
    for (let i = 0; i < 15000 && !s.q.finished; i++) {
      if (i % 4 === 0) s.input(0, { round: s.q.round, buttons: 0, x: 0, z: 0 });
      s.step();
    }
    assert(s.q.finished && !s.q.winners.includes(0), 'idle ' + mode);
  }
});
test('following the chalk and whistle cues beats both bosses through controls alone', () => {
  for (const mode of [342, 344]) {
    const s = new BookedSim(mode, [{ id: 0 }], { round: 14413, level: 1 });
    const { q } = s,
      p = q.crew[0],
      b = q.boss;
    for (let frame = 0; frame < 7500 && !q.finished; frame++) {
      if (frame % 4 === 0) {
        const c = {},
          i = frame / 4,
          ball = q.ball;
        const distance = (a) => Math.hypot(a.x - p.x, a.z - p.z);
        const move = (a, r = 0.8) => {
          const d = distance(a);
          if (d <= r) return true;
          c.x = (a.x - p.x) / d;
          c.z = (a.z - p.z) / d;
          return false;
        };
        if (p.ghost) {
          const buddy = Object.values(q.crew).find((v) => !v.ghost);
          if (buddy) move(buddy);
          c.act = i % 20 === 0;
        } else if (b.ref) {
          if (b.phase === 'patrol') {
            if (ball.owner === 0) c.act = i % 10 === 0;
            else {
              move(ball, 1.3);
              c.pass = i % 30 === 0;
              c.shoot = i % 25 === 0;
            }
          } else if (['windup', 'bank', 'charge'].includes(b.phase)) {
            c.hold = true;
          }
        } else if (b.phase === 'scrub' || b.phase === 'preview') {
          const target = b.arrows.slice(1).sort((a, r) => distance(a) - distance(r))[0];
          if (move(target, 1.72) && b.phase === 'scrub') c.hold = true;
          if (!c.hold && i % 23 === 0) c.shoot = true;
        } else if (b.phase === 'aim' && b.edit === 0) c.act = i % 15 === 0;
        else if (['copy', 'impact'].includes(b.phase)) move({ x: b.door.x * 0.68, z: b.door.z * 0.73 }, 1);
        else if (b.phase === 'break') {
          if (ball.owner === 0) {
            if (move({ x: 0, z: -11.2 }, 1.52)) c.act = i % 10 === 0;
          } else {
            move(ball);
            c.shoot = i % 25 === 0;
          }
        }
        s.input(0, { round: q.round, buttons: buttons(c), hold: !!c.hold, x: c.x, z: c.z });
      }
      s.step();
    }
    assert(q.finished && q.winners.includes(0) && p.points > 0, 'played ' + mode);
    assert.equal(q.score[0], mode === 342 ? 4 : 5);
  }
});
