import { strict as assert } from 'node:assert';
import { EventEmitter } from 'node:events';
import { BookedSim, hintFor } from '../src/booked/court.js';
import { GymWire } from '../src/booked/bookedBridge.js';
import { PostLink, postLabel } from '../src/postLink.js';

const roster = [0, 1, 2, 3].map((id) => ({ id }));
const shoot = 1,
  play = 4,
  trick = 8;
const place = (p, { x, z }) => Object.assign(p, { x, z, y: 0, vx: 0, vy: 0, vz: 0 });
const press = (s, id, buttons) => assert(s.input(id, { buttons, round: s.q.round }));
const tick = (s, n = 1) => {
  for (let i = 0; i < n; i++) s.step();
};
const at = (s, id, target) => place(s.q.crew[id], target);

for (const mode of [317, 318]) {
  const s = new BookedSim(mode, [{ id: 6 }, { id: 2 }]);
  const first = s.players().map((p) => p.down);
  assert.equal(s.q.time, 140);
  assert.equal(s.q.crew[2].down, mode === 318);
  assert.equal(s.q.crew[6].down, mode === 317);
  assert.equal(s.q.crew[6].team, s.q.crew[2].team);
  assert.equal(s.players().filter((p) => p.bot).length, 2);
  s.q.time = 70.005;
  tick(s);
  assert.deepEqual(
    s.players().map((p) => p.down),
    first.map((x) => !x),
  );
  assert.equal(s.q.gym.quarter, 3);
  assert(!s.owner().down);
  for (const p of s.players()) {
    assert.equal(p.team, p.side);
    const snapshot = JSON.parse(JSON.stringify(s.q));
    const en = hintFor(snapshot, snapshot.crew[p.id]);
    const es = hintFor(snapshot, snapshot.crew[p.id], true);
    assert(en && es && en !== es);
  }
  s.leave(2);
  assert(s.q.crew[2].bot && s.q.crew[2].extra);
}

function offer(s) {
  const g = s.q.gym;
  press(s, 1, trick);
  tick(s);
  assert.equal(g.offer.n, 1);
  assert.equal(g.offer.runner, 1);
  at(s, 0, g.hatches[0]);
  press(s, 0, play);
}
{
  const s = new BookedSim(317, roster);
  const g = s.q.gym;
  offer(s);
  at(s, 2, g.hatches[0]);
  tick(s);
  assert(!g.offer && !g.drop && !g.jammed);
  assert.equal(s.owner().id, 2);
  press(s, 1, trick);
  tick(s);
  assert(!g.offer);
  s.q.time = 113; // Eight seconds remain in Q1, too late for the other side.
  tick(s);
  press(s, 3, trick);
  tick(s);
  assert(!g.offer);
  s.q.time = 105.005;
  tick(s);
  press(s, 1, trick);
  tick(s);
  assert.equal(g.offer.id, 3);
}

for (const pick of [0, shoot, play]) {
  const s = new BookedSim(317, roster);
  const { q } = s,
    g = q.gym;
  offer(s);
  tick(s);
  assert.equal(g.drop.phase, 'dust');
  assert.deepEqual(q.score, [49, 50]);
  const f = s.foe(-4.5, -7);
  at(s, 3, { x: -3, z: -7 });
  press(s, 1, shoot);
  tick(s, 51);
  assert.equal(g.drop.phase, 'choice');
  assert(!q.foes.includes(f) && q.crew[3].vy > 0);
  assert.match(hintFor(q, q.crew[1]), /Lou/);
  press(s, 3, play);
  tick(s);
  assert(g.drop && g.seats === 0);
  press(s, 1, pick);
  tick(s, pick ? 1 : 305);
  assert(!g.drop);
  assert.equal(g.last.pick, pick === play ? 2 : pick);
  assert.equal(g.seats, pick === play ? 4 : 0);
  assert.deepEqual(q.score, [pick === shoot ? 51 : 49, 50]);
  assert.equal(g.jammed, pick !== play);
  press(s, 1, shoot);
  tick(s);
  assert.deepEqual(q.score, [pick === shoot ? 51 : 49, 50]);
  assert.equal(s.owner().team, 1);
}

function rescue(s, id, index, advance) {
  const g = s.q.gym;
  at(s, id, g.route[index]);
  press(s, id, play);
  advance(1);
  assert.equal(g.route[index].guide, id);
  at(s, id, g.bus);
  advance(145);
  assert(g.route[index].aboard);
}
function bank(s, advance) {
  const { q } = s;
  at(s, 0, { x: 0, z: -7.2 });
  at(s, 2, { x: 6, z: -3 });
  s.give(q.crew[0]);
  press(s, 0, play);
  advance(1);
  const b = q.ball;
  assert(b.bank && !b.hitBoard);
  advance(62);
  assert(b.hitBoard);
}

{
  const s = new BookedSim(317, roster);
  const { q } = s,
    g = q.gym;
  s.god = true;
  const advance = (n) => tick(s, n);
  rescue(s, 1, 0, advance);
  rescue(s, 3, 1, advance);
  assert.equal(g.seats, 3);
  bank(s, advance);
  assert.equal(g.seats, 7);
  assert.deepEqual(q.score, [51, 50]);
  assert(g.bellUntil > q.t && q.foes.length);
  assert(q.foes.every((z) => z.target?.x === g.window.x && z.target.until === g.bellUntil));
  const previous = g.bellUntil;
  bank(s, advance);
  assert.equal(g.bellUntil, previous);
  q.time = 0.01;
  tick(s);
  assert(q.finished && g.busWon && g.upWinner === 0);
  assert.deepEqual(q.winners, [0, 1, 3]);
}
{
  const s = new BookedSim(318, roster);
  tick(s, 140);
  const p = s.q.crew[0];
  s.hurt(p, 3);
  assert(p.ghost);
  tick(s, 245);
  assert(!p.ghost && p.hp === 3);
  s.q.time = 0.01;
  tick(s);
  assert(!s.q.gym.busWon && s.q.gym.upWinner === 1);
  assert.deepEqual(s.q.winners, [3]);
}

// Recorded bot decisions must reproduce on a fresh host with the same seed.
// Let them play both jobs through all four quarters with the swarm active.
function autoplay(mode) {
  const s = new BookedSim(
    mode,
    roster.map(({ id }) => ({ id, profile: id })),
    { round: 1 },
  );
  const trace = [];
  for (let i = 0; i < 8420 && !s.q.finished; i++) {
    s.step();
    const g = s.q.gym;
    if (g.last?.at === s.q.t) trace.push(g.last.pick);
    assert(s.q.foes.length <= 8);
  }
  assert(s.q.finished && s.q.gym.busWon);
  assert(trace.includes(1) && trace.includes(2));
  return [trace, s.q.score, s.q.gym.wonBy, s.q.gym.spent];
}
for (const mode of [317, 318]) assert.deepEqual(autoplay(mode), autoplay(mode));

// Two in-memory channels, with separate host simulations, clocks, rosters
// and scoreboards. Copy each envelope before it leaves the sending room.
function host(code, mode, seats, lastPlay = false) {
  const n = {
    host: true,
    on: true,
    code,
    peer: {},
    bench: {},
    mates: new Map(),
    g: { tourConfig: { league: { mode, lastPlay } } },
    cast: (m) => assert.equal(m.t, 'mail'),
    start() {
      if (!this.post.permit()) return;
      assert(!this.playing);
      this.playing = true;
      this.sim = new BookedSim(mode, seats, { post: this.post, lastPlay });
    },
  };
  n.post = new PostLink(n, 'gym-');
  return n;
}
function rooms(first, second, seats = roster, clock = null, lag = 0, slow = '') {
  const a = host('ACDEF', first, seats, first === clock),
    b = host('XYZZY', second, seats, second === clock);
  const mail = [],
    sent = [];
  // Delay each direction independently, preserving the order of a reliable
  // channel even when a later message would have arrived first.
  const lanes = [[], []];
  let now = 0,
    serial = 0;
  const flush = () => {
    let n = 0;
    while (mail.length) {
      assert(++n < 100);
      mail.shift()();
    }
  };
  b.peer.connect = (name, options) => {
    assert.equal(name, 'gym-' + a.code);
    assert(options.label === postLabel && options.reliable);
    const one = new EventEmitter(),
      two = new EventEmitter();
    for (const [out, other, code] of [
      [one, two, a.code],
      [two, one, b.code],
    ]) {
      out.peer = 'gym-' + code;
      out.open = true;
      out.send = (m) => {
        assert(out.open);
        const wire = JSON.stringify(m);
        assert(!/crew|owner|identity|room|profile|runner|name|code|pose/.test(wire));
        if (m.op === 'gym') {
          assert(wire.length < 100);
          sent.push(JSON.parse(wire));
        }
        const deliver = () => {
          if (other.open) other.emit('data', JSON.parse(wire));
        };
        if (lag && m.op === 'gym') {
          const due = now + Math.round(lag * (0.45 + (++serial % 8) * 0.14));
          lanes[out === one ? 0 : 1].push({ due, deliver });
        } else mail.push(deliver);
      };
      out.close = () => {
        out.open = false;
        mail.push(() => {
          other.open = false;
          other.emit('close');
        });
      };
    }
    a.post.accept(two);
    mail.push(() => one.emit('open'));
    return one;
  };
  a.post.open();
  b.post.call(a.code);
  flush();
  if (first === second || second < 317) {
    assert.equal(a.post.message, 'floor');
    assert(!a.playing && !b.playing);
    return;
  }
  assert.equal(a.post.phase, 'offered');
  assert.equal(b.post.phase, 'calling');
  a.start();
  b.start();
  assert(!a.playing && !b.playing);
  a.post.agree();
  flush();
  const basement = first === 318 ? a : b;
  assert.equal(basement.post.remote.lastPlay, clock === 317);
  b.start();
  flush();
  assert(!a.playing && !b.playing);
  a.start();
  flush();
  assert(a.playing && b.playing);
  const [up, down] = first === 317 ? [a.sim, b.sim] : [b.sim, a.sim];
  const advance = (n = 1) => {
    for (let i = 0; i < n; i++) {
      now++;
      for (const lane of lanes) while (lane.length && lane[0].due <= now) lane.shift().deliver();
      if (slow !== 'up' || now % 4) up.step();
      if (slow !== 'down' || now % 4) down.step();
      flush();
    }
  };
  assert(up.players().every((p) => !p.down));
  assert(down.players().every((p) => p.down));
  assert.equal(up.q.gym.link, 'waiting');
  advance(lag ? 10 + 3 * lag : 6);
  assert.equal(up.q.gym.link, 'live');
  assert.equal(down.q.gym.link, 'live');
  assert(!a.post.point() && !b.post.point());
  return { up, down, sent, advance, flush };
}
rooms(317, 317);
rooms(318, 318);
rooms(317, 254);
for (const mode of [317, 318]) {
  // The upstairs host chooses the clock. Downstairs sees it before Ready.
  const { up, down } = rooms(318, 317, roster, mode);
  for (const game of [up, down]) {
    assert.equal(game.q.lastPlay, mode === 317);
    assert.equal(game.q.gym.quarter, mode === 317 ? 4 : 1);
    assert.equal(game.q.gym.seats, mode === 317 ? 3 : 0);
  }
  up.rule.dispose();
  down.rule.dispose();
}
{
  const n = host('ACDEF', 317, roster, true);
  n.post.open();
  n.g.tourConfig.league.lastPlay = false;
  n.post.change();
  assert.equal(n.post.phase, 'closed');
  assert.equal(n.post.message, 'change');
}

function drop({ up, down, advance }) {
  const g = up.q.gym;
  press(down, 0, trick);
  advance(4);
  assert(g.offer && down.q.gym.offer);
  assert.equal(down.q.gym.offer.runner, 0);
  assert.equal(g.offer.runner, -1);
  at(up, 0, g.hatches[0]);
  press(up, 0, play);
  advance(55);
  assert.equal(g.drop.phase, 'choice');
  assert.equal(down.q.gym.drop.phase, 'choice');
}
for (const mode of [317, 318]) {
  const pair = rooms(mode, mode === 317 ? 318 : 317);
  const { up, down, advance, sent } = pair;
  const pick = mode === 317 ? shoot : play;
  drop(pair);
  press(down, 0, pick);
  advance(1);
  assert.equal(down.q.gym.drop.phase, 'wait');
  assert.deepEqual(down.q.score, [49, 50]);
  advance(6);
  for (const s of [up, down]) {
    assert(!s.q.gym.drop);
    assert.equal(s.q.gym.seats, pick === play ? 4 : 0);
    assert.deepEqual(s.q.score, [pick === shoot ? 51 : 49, 50]);
  }
  // Duplicate wire packet and duplicate decision with a fresh serial.
  const choice = sent.find((m) => m.kind === 'choice');
  up.rule.post.receive(choice);
  up.rule.post.receive({ ...choice, n: choice.n + 1 });
  advance(3);
  assert.equal(sent.filter((m) => m.kind === 'result').length, 1);
  assert.deepEqual(up.q.score, down.q.score);
  down.rule.post.close();
  advance(4);
  for (const s of [up, down]) {
    assert.equal(s.q.gym.link, 'apart');
    for (const team of [0, 1]) {
      assert(s.players().some((p) => p.down && p.team === team));
      assert(s.players().some((p) => !p.down && p.team === team));
    }
    assert(!s.q.finished && s.q.time < 139);
    assert.deepEqual(s.q.score, [pick === shoot ? 51 : 49, 50]);
  }
}
{
  const pair = rooms(317, 318);
  const { up, down, advance } = pair;
  down.god = true;
  rescue(down, 0, 0, advance);
  rescue(down, 1, 1, advance);
  advance(20);
  assert.equal(up.q.gym.seats, 3);
  bank(up, advance);
  advance(20);
  assert.equal(down.q.gym.seats, 7);
  assert(down.q.gym.bellUntil > down.q.t);
  up.q.time = 0.03;
  advance(6);
  for (const s of [up, down]) {
    assert(s.q.finished && s.q.gym.busWon);
    assert.deepEqual(s.q.score, [51, 50]);
  }
  assert.deepEqual(up.q.winners, [0, 2]);
  assert.deepEqual(down.q.winners, [0, 1, 2, 3]);
  up.rule.dispose();
  down.rule.dispose();
}
{
  const pair = rooms(318, 317, [{ id: 0 }, { id: 1 }]);
  const { up, down, advance } = pair;
  up.rule.post.contest.seen -= 25000;
  advance(3);
  for (const s of [up, down]) {
    assert.equal(s.q.gym.link, 'apart');
    assert(s.players().every((p) => p.bot === (s === up ? p.down : !p.down)));
  }
}
{
  const wire = new GymWire(317);
  const read = (kind, data, n = 1) => wire.read({ op: 'gym', kind, data, n });
  assert(!read('offer', [1, 3]));
  assert(!read('offer', [9, 1]));
  assert(!read('choice', [1, 0]));
  assert(!read('choice', [1, 1.5]));
  assert(!read('choice', [1, 1, 2]));
  assert(!read('clock', [0, 0, 0, 1, 0]));
  assert(!read('bus', [8]));
  assert(read('offer', [1, 1]));
  assert(!read('offer', [1, 1]));
  for (let i = 2; i <= 96; i++) assert(read('bus', [0], i));
  assert(!read('bus', [0], 97));
  assert(wire.overflow);
}
{
  const s = new BookedSim(
    317,
    Array.from({ length: 6 }, (_, id) => ({ id })),
  );
  for (const team of [0, 1]) {
    const side = s.players().filter((p) => p.team === team);
    assert.equal(side.length, 3);
    assert.equal(side.filter((p) => p.down).length, 1);
  }
}
{
  const pair = rooms(317, 318);
  const { up, down, advance, flush } = pair;
  up.score(0, 2, up.owner());
  up.q.time = 0.01;
  advance();
  up.rule.dispose();
  flush();
  advance();
  assert(down.q.finished && down.q.gym.upWinner === 0);
  assert.deepEqual(down.q.score, [51, 50]);
  assert(down.players().every((p) => p.down));
}
{
  // If neither team has a spare seat, everyone still keeps the job
  // they chose, on either side of halftime. The cover is never a peer.
  const seats = Array.from({ length: 8 }, (_, id) => ({ id }));
  const { up, down, advance } = rooms(317, 318, seats);
  up.rule.post.close();
  advance(4);
  const check = () => {
    for (const s of [up, down]) {
      const crew = s.players(),
        helpers = crew.filter((v) => v.bot);
      assert.equal(crew.length, 10);
      assert.deepEqual(
        helpers.map((v) => v.team),
        [0, 1],
      );
      assert(helpers.every((v) => v.extra && v.id >= 8 && v.down === (s === up)));
      assert(!s.input(8, { round: s.q.round, x: 1 }));
      assert(crew.filter((v) => !v.bot).every((v) => v.down === (s === down)));
    }
  };
  check();
  advance(4240);
  assert.equal(up.q.gym.quarter, 3);
  check();
}
{
  // A close while a choice is in flight cannot create a phantom score.
  const pair = rooms(318, 317);
  const { up, down, advance, flush } = pair;
  drop(pair);
  press(down, 0, shoot);
  advance();
  down.rule.dispose();
  flush();
  advance(5);
  for (const s of [up, down]) {
    assert.deepEqual(s.q.score, [49, 50]);
    assert(!s.q.gym.drop && s.q.gym.link === 'apart' && !s.q.finished);
    assert(s.owner() && !s.owner().down);
  }
}
{
  const seats = roster.map(({ id }) => ({ id, profile: id }));
  const pair = rooms(317, 318, seats);
  const { up, down, advance } = pair;
  advance(8460);
  assert(up.q.finished && down.q.finished);
  assert.deepEqual(up.q.score, down.q.score);
  assert.equal(up.q.gym.seats, down.q.gym.seats);
  assert(up.q.gym.busWon && down.q.gym.busWon);
  assert.equal(up.q.gym.link, 'live');
  assert.equal(down.q.gym.link, 'live');
  up.rule.dispose();
  down.rule.dispose();
}
function delayedFinal(first, action, lag, slow) {
  const { up, down, advance, sent } = rooms(first, first === 317 ? 318 : 317, roster, 317, lag, slow);
  const g = up.q.gym,
    basement = down.q.gym;
  const wait = (until, label, n = 210) => {
    for (let i = 0; i < n && !until(); i++) advance();
    assert(until(), [first, action, lag, slow, label].join(' '));
  };
  try {
    assert.equal(g.seats, 3);
    assert.equal(basement.seats, 3);
    if (action === 'bank') press(up, 0, play);
    else {
      press(down, 0, trick);
      wait(() => g.offer && basement.offer, 'offer');
      at(up, 0, g.hatches[0]);
      press(up, 0, play);
      wait(() => basement.drop?.phase === 'choice', 'choice');
      advance(21);
      press(down, 0, action === 'mop' ? play : shoot);
    }
    wait(() => up.q.finished && down.q.finished, 'horn', 1800);
    assert.deepEqual(up.q.score, down.q.score);
    assert.equal(g.seats, basement.seats);
    assert.equal(g.seats, action === 'dunk' ? 3 : 7);
    assert.deepEqual(up.q.score, [action === 'mop' ? 49 : 51, 50]);
    assert.equal(sent.filter((m) => m.kind === 'result').length, action === 'bank' ? 0 : 1);
  } finally {
    up.rule.dispose();
    down.rule.dispose();
  }
}
// One room can run up to 25% slower. The upstairs horn owns both outcomes.
for (const lag of [1, 4, 8, 15, 24, 36])
  for (const slow of ['', 'up', 'down'])
    for (const first of [317, 318])
      for (const action of ['mop', 'dunk', 'bank']) delayedFinal(first, action, lag, slow);
console.log(
  'Gym passed both floor assignments, full bot rematches, rescues, hatch decisions, two-host consent, fallback and 108 delayed finals.',
);
