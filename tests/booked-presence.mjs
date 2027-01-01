import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BookGame } from '../src/booked/game.js';
import { BookedSim } from '../src/booked/court.js';
import { Highlights } from '../src/booked/highlights.js';
import { Presence } from '../src/disasterPresence.js';

function guest() {
  const sim = new BookedSim(317, [{ id: 0 }, { id: 1 }], { lastPlay: true });
  const o = Object.create(BookGame.prototype);
  const events = [],
    results = [];
  o.m = { s: { planet: sim.q }, id: 1, host: false, event: (e) => events.push(e) };
  o.g = {
    state: 'play',
    paused: false,
    resume() {
      this.paused = false;
    },
    gameOver(won) {
      results.push(won);
      this.state = 'over';
      o.live = false;
    },
  };
  o.live = true;
  o.highlights = new Highlights();
  return { sim, o, events, results };
}
function horn(s) {
  s.input(0, { round: s.q.round, buttons: 4 });
  for (let i = 0; i < 600 && !s.q.finished; i++) s.step();
  assert(s.q.finished);
  assert.deepEqual(s.q.score, [51, 50]);
  assert.equal(s.q.gym.seats, 7);
}
test('a guest without a confirmed result cannot resolve a shot when the host leaves', () => {
  const { sim, o, events, results } = guest();
  sim.input(0, { round: sim.q.round, buttons: 4 });
  for (let i = 0; i < 9; i++) sim.step();
  assert.equal(o.keepFinal(), false);
  assert(!o.hostLeft);
  assert.deepEqual(sim.q.score, [49, 50]);
  assert(!events.length && !results.length);
});
test('an acknowledged horn survives a closed room without replaying the score or awards', () => {
  for (const hasEnd of [false, true]) {
    const { sim, o, events, results } = guest();
    horn(sim);
    const q = o.q,
      at = q.t;
    if (hasEnd) o.m.winner = q.result;
    o.g.paused = true;
    q.remember = { a: 0, b: 1 };
    assert(o.keepFinal());
    assert(!o.g.paused && !q.remember);
    for (let i = 0; i < 380; i++) o.tick(1 / 60);
    assert.equal(o.g.state, 'over');
    assert.deepEqual(results, [true]);
    assert.equal(q.t, at);
    assert.equal(q.gym.seats, 7);
    assert.deepEqual(q.score, [51, 50]);
    assert.equal(events.length, Number(!hasEnd));
    if (!hasEnd) assert.deepEqual(events[0].winners, q.winners);
    assert(o.highlights.cut());
  }
});
test('host exit preserves an open recap and never reopens a dismissed one', () => {
  const { sim, o, events, results } = guest();
  horn(sim);
  o.g.state = 'over';
  o.live = false;
  let kept = 0;
  o.closedRoom = () => kept++;
  const prev = globalThis.document;
  try {
    globalThis.document = { body: { dataset: { screen: 'lobby' } } };
    assert(!o.keepFinal());
    document.body.dataset.screen = 'over';
    assert(o.keepFinal());
    assert.equal(kept, 1);
    assert.equal(o.hostLeft, true);
    assert(!events.length && !results.length);
  } finally {
    if (prev) globalThis.document = prev;
    else delete globalThis.document;
  }
});

function opening(host, mode) {
  const sent = [],
    conn = { open: true };
  const friend = { conn };
  const net = {
    host,
    on: true,
    playing: true,
    up: conn,
    mates: new Map([[1, friend]]),
    g: { state: 'play', tourConfig: { league: { mode } }, mad: { orbit: { q: { booked: mode >= 317 } } } },
    cast(x) {
      sent.push(x);
    },
    send(x) {
      sent.push(x);
    },
  };
  const p = new Presence(net);
  p.launch(mode, 100);
  return { p, net, sent, seat: host ? friend : p, conn };
}
test('both floors can finish their initial GPU work, with an absolute limit and a per-seat early exit', () => {
  for (const host of [true, false]) {
    for (const mode of [317, 318, 348]) {
      const { p, seat, sent } = opening(host, mode);
      for (let i = 0; i < 3; i++) p.painted();
      assert(!sent.length);
      assert(!p.stale(seat, 60099));
      assert(p.stale(seat, 60100));
      for (let i = 0; i < 3; i++) p.painted();
      assert.deepEqual(sent, [{ t: 'present', painted: true }]);
      seat.pendingUntil = 0;
      assert(p.stale(seat, 12100));
    }
    const { p, seat, sent } = opening(host, 316);
    p.painted();
    assert.equal(sent.length, 1);
    assert(p.stale(seat, 35100));
  }
});
test('only a confirmed horn with an open channel permits a bounded replay stall', () => {
  for (const host of [true, false]) {
    const { p, seat, net, conn } = opening(host, 318);
    seat.pendingUntil = 0;
    assert(p.stale(seat, 12100));
    net.g.mad.orbit.q.finished = true;
    for (const state of ['play', 'over']) {
      net.g.state = state;
      assert(!p.stale(seat, 26610));
      if (host) assert(!p.seatExpired(seat, 26610));
      assert(p.stale(seat, 36100));
      conn.open = false;
      assert(p.stale(seat, 12100));
      conn.open = true;
    }
    net.g.state = 'menu';
    assert(p.stale(seat, 12100));
  }
});
