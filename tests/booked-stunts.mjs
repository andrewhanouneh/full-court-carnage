// Real host input edges, ordinary movement and collision clocks. Only
// positions, initial possession, synthetic foes and the horn are staged.
import { strict as assert } from 'node:assert';
import { BookedSim, hintFor } from '../src/booked/court.js';
import { holeCenter } from '../src/booked/fan.js';

const SHOOT = 1,
  PASS = 2,
  PLAY = 4,
  TRICK = 8,
  JUMP = 16;
const seats = [0, 1, 2, 3].map((id) => ({ id }));
const modes = { hand: 319, buzzer: 323, wax: 333, stilt: 335, fan: 337 };
const player = (s, id) => s.q.crew[id];
const place = (p, { x, z }) => Object.assign(p, { x, y: 0, z, vx: 0, vy: 0, vz: 0 });
const at = (s, id, where) => place(player(s, id), where);
function game(kind, night = false, memory) {
  const s = new BookedSim(modes[kind] + Number(night), seats, { round: 17, memory });
  assert.equal(s.q.kind, kind);
  assert.equal(s.q.zed, night);
  s.god = true;
  return s;
}
function frames(s, n = 1) {
  for (let i = 0; i < n; i++) s.step();
}
function until(s, test, what, limit = 200) {
  for (let i = 0; i < limit && !s.q.finished && !test(); i++) s.step();
  assert(test(), s.q.mode + ' @ ' + s.q.t.toFixed(2) + 's · ' + what);
}
function input(s, id, buttons, extra) {
  assert(s.input(id, { round: s.q.round, buttons, ...extra }));
}
function press(s, id, buttons, extra) {
  input(s, id, buttons, extra);
  s.step();
}
function possess(s, id, where) {
  const p = player(s, id);
  until(s, () => p.ready <= s.q.t && p.stun <= s.q.t, 'ready for possession');
  if (where) place(p, where);
  assert(s.give(p));
  return p;
}
function won(s) {
  assert(s.q.finished && s.q.winner === 0);
  if (s.q.goal) assert.equal(s.q.done, s.q.goal);
  assert.deepEqual(s.q.winners, [0, 1, 2, 3]);
}
for (const kind of Object.keys(modes))
  for (const night of [true, false]) {
    const s = game(kind, night);
    const q = JSON.parse(JSON.stringify(s.q));
    for (const p of Object.values(q.crew)) {
      const en = hintFor(q, p),
        es = hintFor(q, p, true);
      assert(en && es && en !== es, kind + ' guest instructions');
    }
    if (kind === 'buzzer') continue;
    s.q.time = 0.01;
    frames(s);
    assert(s.q.finished && s.q.winner === (night ? 1 : -1));
    assert.deepEqual(s.q.winners, []);
  }

// That Was a Pass. The receiver can still move while deciding. A pass
// declines the invitation, including when the receiver has no grip yet.
function lob(s, team = 0) {
  const { q } = s,
    a = q.hand;
  until(s, () => q.t >= a.next, 'new lob permitted');
  at(s, 1 - team, { x: 6, z: -5 });
  at(s, 3 - team, { x: 7, z: 5 });
  at(s, team + 2, { x: -1.5, z: 0 });
  possess(s, team, { x: 0, z: 0 });
  press(s, team, TRICK);
  assert.equal(a.phase, 'offer');
  assert.equal(a.flyer, team + 2);
  assert(!a.joined && a.anchor === -1);
  return a;
}
function swing(s, team = 0, rival = false) {
  const a = lob(s, team),
    anchor = rival ? 1 - team : team;
  press(s, anchor, TRICK); // outside anyone's reach
  assert.equal(a.anchor, -1);
  at(s, anchor, a.grip);
  press(s, anchor, TRICK);
  assert.equal(a.anchor, anchor);
  assert(!a.joined && a.phase === 'offer');
  press(s, a.flyer, TRICK);
  assert.equal(a.phase, 'swing');
  assert(a.joined && !a.open);
  return a;
}
{
  const s = game('hand'),
    a = lob(s),
    flyer = player(s, a.flyer);
  const start = flyer.x;
  press(s, flyer.id, 0, { x: 1 });
  frames(s, 18);
  assert(flyer.x > start + 1 && !a.joined);
  press(s, flyer.id, PASS);
  assert.equal(a.phase, 'idle');
  assert.equal(s.owner().id, 0);
  assert(!s.q.remember && !flyer.stun);
  press(s, flyer.id, JUMP);
  assert(flyer.vy > 0);
}
{
  const s = game('hand'),
    a = lob(s),
    flyer = player(s, a.flyer);
  const home = [flyer.x, flyer.z];
  press(s, flyer.id, TRICK);
  assert(a.joined && a.anchor < 0);
  until(s, () => a.phase === 'idle', 'unanswered offer returns the flyer', 220);
  assert.deepEqual([flyer.x, flyer.z], home);
  assert(flyer.immune > s.q.t && s.owner().id === 0);
  assert(!s.q.remember);
}
for (const endpoint of ['anchor', 'flyer']) {
  const s = game('hand'),
    a = swing(s);
  press(s, a[endpoint], TRICK);
  assert.equal(a.phase, 'idle');
  assert.equal(s.owner().id, a.anchor);
  assert.deepEqual(s.q.score, [0, 0]);
}
for (const team of [0, 1]) {
  const s = game('hand'),
    a = swing(s, team);
  until(s, () => a.open, 'tip window');
  press(s, a.flyer, SHOOT);
  assert(s.q.ball.dunk);
  until(s, () => s.q.score[team] === 2, 'clean teammate tip');
}
for (const low of [false, true]) {
  const s = game('hand'),
    { q } = s,
    a = swing(s, 0, true);
  until(s, () => a.open, 'rival reaches the rim');
  press(s, a.anchor, PLAY);
  press(s, a.flyer, low ? PLAY : SHOOT);
  if (!low) {
    assert.equal(player(s, 1).blocks, 1);
    assert.equal(s.owner().id, 1);
    assert.deepEqual(q.score, [0, 0]);
    continue;
  }
  assert.equal(player(s, 1).blocks, 0);
  until(s, () => q.score[0] === 3, 'under the elbow of the rival');
  q.time = 0.01;
  frames(s);
  assert(q.finished && q.remember.a === 1 && q.remember.b === 2);
  assert(!s.input(2, { round: q.round - 1, again: true }));
  input(s, 0, 0, { again: true });
  input(s, 1, 0, { again: true });
  assert(!q.paired && !s.memory.pair);
  input(s, 2, 0, { again: true });
  assert(q.paired && s.memory.pair);
  const replay = game('hand', false, s.memory);
  const warm = replay.q;
  assert(warm.warm > 0 && warm.ball.kind === 'loose' && !replay.memory.pair);
  assert.equal(warm.ball.x, q.remember.x);
  assert.equal(warm.ball.z, q.remember.z);
  possess(replay, 2, { x: 0, z: -11 });
  press(replay, 2, PLAY);
  assert(warm.ball.dunk);
  frames(replay, 32);
  assert.deepEqual(warm.score, [0, 0]);
  assert.equal(warm.time, 100);
  until(replay, () => !warm.warm, 'unscored warm-up ends', 270);
  assert.equal(replay.owner().team, 0);
  warm.time = 0.01;
  frames(replay);
  assert(!game('hand', false, replay.memory).q.warm);
}
// A late offer cannot freeze either player into the first possession. A
// substitution made during the invitation must survive the fresh tip-off.
for (const night of [false, true]) {
  const s = game('hand', night, { at: Date.now(), pair: { a: 0, b: 2, x: 2, z: -8 } });
  frames(s, 243);
  const a = swing(s);
  assert(s.q.warm > 0 && s.q.warm < 0.4);
  s.leave(a.flyer);
  const exit = a.flyer;
  until(s, () => s.q.warm === 0, 'first possession');
  assert.equal(s.q.hand.phase, 'idle');
  assert.equal(s.q.time, 100);
  assert.equal(s.q.hand.passengers, 0);
  assert.equal(s.q.foes.length, 0);
  assert(player(s, exit).bot && !player(s, exit).left);
  assert.equal(s.owner().id, 0);
  assert.deepEqual(s.q.score, [0, 0]);
  for (const p of s.players()) {
    assert(!s.rule.frozen(p) && !p.points && !p.attempts && !p.stun && p.hp === 3);
  }
  assert(s.recording.every((frame) => frame.t >= s.q.t));
}
{
  const s = game('hand', true),
    q = s.q,
    early = swing(s);
  press(s, early.flyer, SHOOT);
  assert.equal(q.done, 0);
  for (let i = 0; !q.finished && i < 14; i++) {
    const a = swing(s);
    until(s, () => a.open || a.phase === 'idle', 'bus passes the grip');
    if (a.phase === 'idle') continue;
    const before = q.done;
    press(s, a.flyer, JUMP);
    assert.equal(q.done, before + 1);
    assert.equal(a.passengers, q.done);
  }
  won(s);
}

// One Hole Only. A hard pass must actually reach the paper. An
// interception leaves it intact, and the hole belongs to one end only.
function punch(s, team) {
  const q = s.q,
    end = q.fan.ends[team];
  possess(s, team, { x: 0, z: team ? 1 : -1 });
  at(s, team + 2, { x: 3, z: team ? 5 : -5 });
  press(s, team, PASS);
  const pass = q.ball;
  assert(pass.hard && !end.hole);
  until(s, () => end.hole, 'hard pass reaches the fan');
  assert(!pass.hard && !q.fan.ends[1 - team].hole);
  until(s, () => !!s.owner(), 'teammate catches the deflection');
  assert.equal(s.owner().id, pass.handoff);
}
function thread(s, team) {
  const q = s.q,
    end = q.fan.ends[team],
    before = q.score[team];
  possess(s, team, { x: 1, z: team ? 4 : -4 });
  press(s, team, PLAY);
  const b = q.ball,
    base = b.points;
  assert(b.thread && !b.pierced);
  assert.deepEqual(b.board, holeCenter(end));
  until(s, () => b.pierced, 'through the paper');
  assert.equal(q.score[team], before);
  until(s, () => q.score[team] > before || q.finished, 'through the rim');
  assert.equal(q.score[team], before + base + 1);
}
for (const team of [0, 1]) {
  const s = game('fan'),
    q = s.q,
    end = q.fan.ends[team];
  const rival = 1 - team;
  possess(s, team, { x: 0, z: team ? 1 : -1 });
  at(s, rival, { x: 0, z: team ? 3.8 : -3.8 });
  input(s, rival, PLAY);
  press(s, team, PASS);
  until(s, () => s.owner()?.id === rival, 'intercepted hard pass');
  assert(!end.hole && player(s, rival).steals === 1);
  at(s, rival, { x: -7, z: 0 });
  frames(s, 28);
  possess(s, team, { x: 0, z: team ? 8.8 : -8.8 });
  press(s, team, SHOOT);
  until(s, () => q.ball.kind === 'loose', 'solid paper rejects a low shot');
  assert(!end.hole && q.score[team] === 0);
  punch(s, team);
  const rip = end.rip;
  thread(s, team);
  thread(s, team);
  assert(end.hole && end.rip === rip);
}
for (const late of [false, true]) {
  const s = game('fan'),
    q = s.q,
    end = q.fan.ends[0];
  const target = possess(s, 1, end);
  at(s, 3, { x: 5, z: end.z });
  at(s, 2, { x: -1.3, z: end.z });
  press(s, 0, TRICK);
  assert.deepEqual(end.up, [1]);
  frames(s, late ? 71 : 14);
  press(s, 0, TRICK);
  assert.equal(!!target.blown, !late);
  frames(s, 22);
  assert.equal(q.score[0], 0);
  frames(s, 14);
  assert.equal(q.score[0], late ? 0 : 1);
  if (!late) assert(!s.owner() && !target.blown);
}
{
  const s = game('fan', true),
    { q } = s,
    a = q.fan;
  punch(s, 0);
  for (let i = 0; i < 5; i++) thread(s, 0);
  assert(a.shots === 4 && q.done === 4 && !q.finished);
  const end = a.ends[0];
  until(s, () => player(s, 2).ready <= q.t, 'second player ready');
  while (q.foes.length < 4) s.foe(0, end.z);
  q.foes.forEach((f, i) => place(f, { x: i < 4 ? i - 1.5 : 6, z: end.z }));
  press(s, 2, TRICK);
  assert.equal(end.up.length, 4);
  frames(s, 16);
  press(s, 2, TRICK);
  until(s, () => q.finished, 'four launched zombies clear the rim');
  assert.equal(a.dunks, 4);
  won(s);
}

// Emergency Bridge. An airborne player cannot brace the cart. Spilled
// decoys bounce, but only carrying the actual ball across can launch a dunk.
function cart(s, plant) {
  const q = s.q,
    a = q.stilt;
  until(s, () => a.phase === 'ready', 'cart resets', 630);
  until(s, () => player(s, 0).ready <= q.t, 'cart pusher ready');
  for (const p of s.players()) place(p, { x: p.id % 2 ? 5 : -5, z: 5 - p.id * 2 });
  press(s, 0, TRICK);
  assert.equal(a.phase, 'run');
  press(s, 1, PLAY | JUMP);
  assert(!a.plant);
  if (plant) {
    press(s, 2, PLAY);
    assert(a.plant && a.foot === 2);
  }
  until(s, () => a.phase === 'fall', 'cart hits the walker');
  assert.equal(a.balls.length, 14);
  assert(!a.balls.includes(q.ball));
  until(s, () => a.phase === (plant ? 'bridge' : 'heap'), 'walker lands');
}
function cross(s, team) {
  const { q } = s,
    a = q.stilt;
  const p = possess(s, team, { x: 1.72, z: 0 });
  frames(s);
  assert(!(p.bridge > q.t));
  press(s, team, 0, { x: -1 });
  until(s, () => p.bridge > q.t, 'carrier walks onto the bridge', 25);
  assert(p.y > 0.96 && p.immune > q.t);
  press(s, team, PLAY);
  const b = q.ball;
  assert(b.dunk && b.stunt && !a.used[team]);
  until(s, () => a.used[team], 'real ball through the rim');
  assert(!p.bridge);
}
{
  const s = game('stilt');
  cart(s, false);
  assert.deepEqual(s.q.score, [0, 0]);
  until(s, () => s.q.stilt.phase === 'ready', 'unbraced heap clears', 250);
  assert(!s.q.stilt.balls.length);
  cart(s, true);
  for (const team of [0, 1]) cross(s, team);
  assert.deepEqual(s.q.score, [3, 3]);
}
{
  const s = game('stilt', true),
    q = s.q;
  for (let n = 1; n <= q.goal; n++) {
    cart(s, true);
    const f = s.foe(0, 0);
    frames(s);
    assert(f.stun > q.t);
    cross(s, 0);
    assert.equal(q.done, n);
    if (!q.finished) {
      const p = possess(s, 0, { x: 0, z: 0 });
      frames(s, 2);
      assert(!(p.bridge > q.t));
      press(s, 0, PLAY);
      assert(!q.ball.stunt);
      until(s, () => q.ball.kind !== 'shot', 'ordinary bank');
      assert.equal(q.done, n);
    }
  }
  won(s);
}

// Velvet Curling. Only a recent slide, a live curtain and actual contact
// can steal the ball. A jump at the right moment clears the roller.
function polish(s, id) {
  const q = s.q,
    a = q.wax;
  until(s, () => a.stage === 'park', 'polisher returns');
  press(s, id, TRICK);
  assert.equal(a.stage, 'polish');
  until(s, () => q.t >= a.since + 0.99, 'polisher crosses center');
  assert(a.trail.length > 4 && Math.abs(a.z) < 0.3);
  return a;
}
for (const team of [0, 1])
  for (const jump of [false, true]) {
    const s = game('wax'),
      q = s.q;
    const a = polish(s, team),
      victim = 1 - team;
    const target = possess(s, victim, a);
    const dry = player(s, 3 - team);
    place(dry, { x: -a.x, z: 0 });
    at(s, team, a.pull);
    frames(s);
    assert(target.waxed > q.t && !(dry.waxed > q.t));
    press(s, team, TRICK);
    assert.equal(a.stage, 'drop');
    assert(player(s, team).vy > 10 && player(s, team).block > q.t);
    frames(s, 19);
    if (jump) press(s, victim, JUMP);
    frames(s, 62);
    assert.equal(a.caught.length, jump ? 0 : 1);
    assert.equal(player(s, team).steals, jump ? 0 : 1);
    if (jump) assert.equal(s.owner(), target);
    else assert.equal(a.caught[0].n, victim);
  }
{
  const s = game('wax');
  press(s, 0, TRICK);
  frames(s, 10);
  press(s, 2, TRICK);
  assert.equal(s.q.wax.stage, 'polish');
  until(s, () => s.q.wax.stage === 'drop', 'automatic curtain drop', 470);
  assert.equal(s.q.wax.puller, 0);
}
{
  const s = game('wax', true),
    q = s.q;
  for (let round = 1; round <= 2; round++) {
    const a = polish(s, 0);
    assert(q.foes.length >= 7);
    q.foes.forEach((f, i) =>
      place(f, {
        x: i < 6 ? a.x + (i - 2.5) * 0.24 : 7,
        z: i < 6 ? a.z : 5,
      }),
    );
    frames(s);
    assert(q.foes.slice(0, 6).every((f) => f.waxed > q.t));
    press(s, 0, TRICK);
    frames(s, 20);
    assert.equal(q.done, (round - 1) * 6);
    until(s, () => a.stack === 6, 'six sliding zombies in velvet');
    assert.equal(a.caught.filter((v) => v.monster).length, 6);
    assert.equal(q.done, round * 6);
    assert.equal(q.score[0], round * 6);
  }
  won(s);
}

// The 0.9-Second Season. Aim time is free. Hold in a direction to select
// only one lane, then let the actual five-second deadline force a release.
function aimWide(s) {
  const b = s.q.clock;
  for (let i = 0; i < 56; i++) press(s, b.shooter, 0, { z: 1 });
  assert.equal(b.aim, 0.95);
}
function nextTurn(s) {
  const b = s.q.clock,
    previous = b.index;
  until(s, () => b.phase === 'settle', 'settle one possession', 330);
  until(s, () => s.q.finished || b.index === previous + 1, 'rotate the shooter');
}
{
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  press(s, b.shooter, 0, { x: 1 });
  frames(s, 290);
  assert.equal(b.phase, 'aim');
  assert.equal(b.lane, 2);
  assert.equal(q.time, 0.9);
  until(s, () => b.phase === 'live', 'automatic launch', 12);
  assert(b.start >= 5 && b.start < 5.03);
  assert.equal(b.taken[0], 4);
  assert(q.time < 0.9 && q.ball.kind === 'shot');
}
{
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  aimWide(s);
  press(s, b.shooter, TRICK);
  until(s, () => b.phase === 'settle', 'off-center front-rim miss');
  assert.deepEqual(b.tab, [false, true]);
  assert(!b.spill && !b.goal);
  assert.deepEqual(q.score, [0, 0]);
}
{
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  press(s, b.shooter, TRICK);
  at(s, 1, q.ball);
  press(s, 1, PLAY);
  assert.equal(b.phase, 'settle');
  assert.deepEqual(b.tab, [true, true]);
  assert.deepEqual(q.score, [0, 0]);
}
{
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  press(s, b.shooter, TRICK);
  until(s, () => !b.tab[0], 'glass contact');
  assert(q.time > 1 && q.time < 1.4 && b.tab[1]);
  until(s, () => b.spill, 'front rim contact');
  assert.deepEqual(b.tab, [false, false]);
  assert(q.time > 2 && q.time < 2.1);
  assert.equal(q.ball.kind, 'loose');
  at(s, 2, { x: 0, z: -11.1 });
  press(s, 2, JUMP);
  frames(s, 8);
  press(s, 2, PLAY);
  assert(q.ball.dunk && q.ball.from === 2);
  until(s, () => b.phase === 'settle', 'teammate tip');
  assert.deepEqual(q.score, [1, 0]);
  assert(b.made === 1 && q.time < 2);
  assert.deepEqual(b.tab, [false, false]);
}
{
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  press(s, b.shooter, PLAY);
  at(s, 1, { x: 0, z: -8 });
  press(s, 1, JUMP);
  press(s, 1, PLAY);
  assert(player(s, 1).block > q.t);
  q.time = 0.01;
  frames(s);
  assert(b.horn && !q.time && !player(s, 1).block && q.ball.kind === 'shot');
  at(s, 1, q.ball);
  press(s, 1, PLAY);
  assert.equal(b.phase, 'live');
  until(s, () => b.phase === 'settle', 'untouchable airborne bank');
  assert.deepEqual(q.score, [1, 0]);
  assert.deepEqual(b.tab, [true, true]);
}
for (const winner of [-1, 0, 1]) {
  const s = game('buzzer'),
    q = s.q,
    b = q.clock;
  const spots = [new Set(), new Set()];
  for (let i = 0; i < 6; i++) {
    assert.equal(b.team, i % 2);
    assert.equal(player(s, b.shooter).team, b.team);
    assert.equal(b.phase, 'aim');
    assert.deepEqual(b.tab, [true, true]);
    assert(!spots[b.team].has(b.lane));
    spots[b.team].add(b.lane);
    if (winner >= 0 && b.team !== winner) aimWide(s);
    press(s, b.shooter, SHOOT);
    nextTurn(s);
  }
  assert.deepEqual(b.taken, [7, 7]);
  assert.equal(q.winner, winner);
  assert.equal(b.parade, winner === -1);
  assert.deepEqual(q.score, [winner === 1 ? 0 : 3, winner === 0 ? 0 : 3]);
  assert(q.finished);
}
// Later stragglers are farther from the bus. They need both tabs.
// A basket on its own cannot hold the door, even when all six go in.
for (const target of [0, 4, 6]) {
  const s = game('buzzer', true),
    q = s.q,
    b = q.clock;
  for (let i = 0; i < 6; i++) {
    const action = !target ? SHOOT : i < 4 || target === 4 ? PLAY : TRICK;
    press(s, b.shooter, action);
    nextTurn(s);
    assert.equal(b.aboard, Math.min(i + 1, target));
  }
  assert.deepEqual(q.score, [target, 6 - target]);
  assert.equal(b.parade, false);
  if (target === 0) {
    assert(q.finished && q.winner === 1 && b.made === 6);
    assert.deepEqual(q.winners, []);
  } else won(s);
}
console.log(
  'Stunts passed hand consent and rematch, fan, bridge, curtain, six-shot clocks and all five Zombies jobs.',
);
