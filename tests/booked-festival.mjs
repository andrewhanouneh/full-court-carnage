// Exercise real button edges, collision paths and clocks on the host. Tests
// can stage positions, possession or the horn. No objective hooks, direct
// points or progress writes. Guests read each hint from the JSON snapshot.
import { strict as assert } from 'node:assert';
import { BookedSim, hintFor } from '../src/booked/court.js';
import { hem, napkinStep } from '../src/booked/cloth.js';
import { hood } from '../src/booked/vanGame.js';

const SHOOT = 1,
  PASS = 2,
  PLAY = 4,
  TRICK = 8,
  JUMP = 16;
const seats = [0, 1, 2, 3].map((id) => ({ id }));
const modes = { light: 321, cloth: 325, lens: 327, crowd: 329, van: 331 };
const side = (team) => (team ? 1 : -1);
const crew = (s, id) => s.q.crew[id];
const put = (actor, { x, z }, vx = 0, vz = 0) => Object.assign(actor, { x, z, y: 0, vx, vz, vy: 0 });
function game(kind, night = false, memory) {
  const s = new BookedSim(modes[kind] + Number(night), seats, { round: 17, memory });
  const { q } = s;
  assert.equal(q.kind, kind);
  assert.equal(q.zed, night);
  if (night) assert(q.done === 0 && q.goal > 0);
  s.god = true; // isolate a stunt from unrelated contact damage
  return s;
}
function frames(s, n = 1) {
  for (let i = 0; i < n; i++) s.step();
}
function until(s, predicate, reason, limit = 150) {
  for (let i = 0; i < limit && !predicate() && !s.q.finished; i++) s.step();
  assert(predicate(), s.q.mode + ' @ ' + s.q.t.toFixed(2) + 's · ' + reason);
}
function press(s, id, buttons, extra = {}) {
  assert(s.input(id, { round: s.q.round, buttons, ...extra }));
  s.step();
}
function possession(s, id, at) {
  const p = crew(s, id);
  until(s, () => p.ready <= s.q.t && p.stun <= s.q.t, 'release cooldown');
  if (at) put(p, at);
  assert(s.give(p));
  return p;
}
function wound(s, id) {
  s.god = false;
  s.hurt(crew(s, id), 3);
  s.god = true;
  assert(crew(s, id).ghost);
}
function win(s) {
  assert(s.q.finished && s.q.winner === 0);
  assert.equal(s.q.done, s.q.goal);
  assert.deepEqual(s.q.winners, [0, 1, 2, 3]);
}

for (const kind of Object.keys(modes)) {
  for (const night of [true, false]) {
    const s = game(kind, night);
    frames(s);
    const q = JSON.parse(JSON.stringify(s.q));
    for (const p of Object.values(q.crew)) {
      const en = hintFor(q, p),
        es = hintFor(q, p, true);
      assert(en && es && en !== es, kind + ' needs local guest instructions');
    }
    s.q.time = 0.01;
    frames(s);
    assert(s.q.finished);
    assert.equal(s.q.winner, night ? 1 : -1);
    assert.deepEqual(s.q.winners, []);
  }
}

// The themed controls must leave ordinary pass interception intact. Stage
// an opponent in the lane, with the ball already protected from a steal.
for (const kind of Object.keys(modes))
  for (const team of [0, 1]) {
    const s = game(kind),
      defender = 1 - team;
    possession(s, team, { x: -3, z: 0 });
    put(crew(s, team + 2), { x: 3, z: 0 });
    put(crew(s, defender), { x: -0.45, z: 0 });
    assert(s.input(defender, { round: s.q.round, buttons: PLAY }));
    press(s, team, PASS);
    assert.equal(s.q.ball.kind, 'pass');
    until(s, () => s.owner()?.id === defender, 'interception before reception', 32);
    assert.equal(crew(s, defender).steals, 1);
    assert.equal(crew(s, team).passes, 0);
    assert.deepEqual(s.q.score, [0, 0]);
  }

// Call Your Bank. The mark is public. Both teams can cash the rival's
// mark, but only after the actual moving-lamp contact and rim crossing.
function markAndShoot(team, useRival = false) {
  const s = game('light'),
    q = s.q,
    lamp = q.light.lamps[team];
  possession(s, team, { x: 0, z: 6 * side(team) });
  if (useRival) put(crew(s, 1 - team), lamp);
  const marker = useRival ? 1 - team : team;
  press(s, marker, TRICK);
  assert.equal(lamp.marked, marker);
  if (useRival) put(crew(s, marker), { x: 7, z: 0 });
  frames(s, 15);
  press(s, team, PLAY);
  assert.equal(q.ball.lamp, team);
  assert(q.ball.bank && !q.ball.hitBoard);
  return s;
}
for (const team of [0, 1]) {
  const s = markAndShoot(team, true),
    q = s.q,
    b = q.ball;
  const lamp = q.light.lamps[team],
    base = b.points;
  q.time = 0.01;
  until(s, () => b.hitBoard, 'swinging lamp');
  assert(!q.finished && !q.time);
  assert.equal(lamp.marked, -1);
  assert.equal(b.points, base + 1);
  assert.deepEqual(q.score, [0, 0]);
  until(s, () => q.finished, 'buzzer shot');
  assert.equal(q.winner, team);
  assert.equal(q.score[team], base + 1);
  assert.deepEqual(q.winners, [team, team + 2]);
}
for (const cut of [false, true]) {
  const s = markAndShoot(0),
    q = s.q,
    b = q.ball;
  const lamp = q.light.lamps[0],
    defender = crew(s, 1);
  if (cut) {
    put(defender, lamp);
    press(s, 1, TRICK);
    assert(lamp.off > q.t && lamp.marked < 0);
  } else {
    put(defender, b.board);
    for (let i = 0; i < 70 && q.ball === b; i++) press(s, 1, 0, { hold: true });
    assert.equal(defender.blocks, 1);
  }
  until(s, () => q.ball !== b, 'denied bank');
  assert.deepEqual(q.score, [0, 0]);
  assert(lamp.hit < 0);
}
{
  const s = game('light', true);
  const { q } = s,
    a = q.light;
  const target = a.trapped;
  assert(target >= 0);
  frames(s, 725);
  assert.equal(a.trapped, -1);
  assert.equal(q.done, 0);
  assert(crew(s, target).vy > 0);
  for (let n = 1; n <= q.goal; n++) {
    until(s, () => a.trapped >= 0, 'next snag', 320);
    const caught = a.trapped,
      carrier = s.owner();
    assert(carrier && carrier.id !== caught);
    press(s, caught, TRICK);
    press(s, carrier.id, PLAY);
    assert(q.ball.bank && q.ball.lamp === 0);
    until(s, () => q.done === n, 'contact frees the player');
    assert(a.trapped === -1 && !crew(s, caught).ghost && crew(s, caught).hp === 3);
  }
  win(s);
}

// Tablecloth. A shifted pocket pays only if the ball crosses its aperture
// after it locks. A grounded defender can pin the hem during the pull.
for (const team of [0, 1])
  for (const pin of [true, false]) {
    const s = game('cloth'),
      q = s.q,
      end = q.cloth.ends[team];
    possession(s, team, { x: 0, z: 6 * side(team) });
    press(s, team, TRICK);
    const b = q.ball;
    assert.equal(b.wide, napkinStep * (team ? -1 : 1));
    frames(s, 12);
    press(s, team + 2, TRICK);
    assert.equal(end.x, 0);
    assert.equal(end.to, b.wide);
    if (pin) put(crew(s, 1 - team), hem(end));
    frames(s, 35);
    assert.equal(end.x, pin ? 0 : b.wide);
    assert.deepEqual(q.score, [0, 0]);
    until(s, () => q.ball !== b, 'soup crosses the pocket');
    assert.equal(q.score[team], pin ? 0 : b.points);
  }
function feed(s, x, reverse = false) {
  const end = s.q.cloth.ends[0],
    sign = reverse ? -1 : 1;
  const f = s.foe(x, end.z + sign * 0.12);
  f.vz = -11 * sign;
  frames(s, 2);
  return f;
}
{
  const s = game('cloth', true);
  const { q } = s,
    a = q.cloth,
    end = a.ends[0];
  feed(s, 1.5);
  feed(s, 0, true);
  assert.equal(q.done, 0);
  press(s, 2, TRICK);
  until(s, () => end.lock - q.t < 2 / 60, 'almost locked');
  feed(s, end.to);
  assert.equal(end.epoch, 1);
  assert.equal(q.done, 0, 'moving the opening over a zombie cannot wash it');
}
{
  const s = game('cloth', true);
  const { q } = s,
    a = q.cloth;
  const f = feed(s, 0);
  assert.equal(q.done, 1);
  assert.equal(a.loads.length, 1);
  assert(f.hiding > q.t && !f.plate);
  until(s, () => q.t > f.hiding - 0.15, 'return warning', 250);
  put(crew(s, 0), a.hatch);
  s.god = false;
  until(s, () => f.plate, 'plate at hatch');
  s.god = true;
  assert(crew(s, 0).hp === 2 && f.vy > 0);
  assert.equal(q.done, 1, 'hatch exit cannot count a second wash');
  assert.equal(a.loads.length, 0);
  for (let i = 2; i <= q.goal; i++) {
    feed(s, 0);
    assert.equal(q.done, i);
  }
  win(s);
}

// Everybody Squeeze In. Bricks prime the shutter. A tap, walking away,
// or a blocked shot cannot substitute for holding the control.
function brick(s, id = 0) {
  const a = s.q.lens,
    n = a.pleats;
  possession(s, id, { x: 0.4, z: 0 });
  press(s, id, TRICK);
  const shot = s.q.ball;
  assert.equal(shot.kind, 'shot');
  until(s, () => a.mode === 'stretch', 'clean miss opens one pleat');
  assert.equal(a.bulbs, n + 1);
  assert.equal(a.pleats, n + 1);
  until(s, () => a.mode === 'open', 'stretch completes');
  assert.equal(s.q.l, 7.5 + a.pleats * 3);
}
function shutter(s, id, jump) {
  const { q } = s,
    a = q.lens,
    power = a.bulbs;
  put(crew(s, id), a.shutter[0]);
  press(s, id, PLAY, { hold: true });
  frames(s, 23);
  assert.equal(a.mode, 'brace');
  press(s, id, 0);
  frames(s, 24);
  if (jump) press(s, id, JUMP);
  until(s, () => a.mode === 'squeeze', 'shutter releases');
  assert.equal(a.charge, power);
  assert.equal(a.bulbs, 0);
  if (jump) assert(crew(s, id).slide > q.t && crew(s, id).vy > 0);
  else assert.equal(crew(s, id).slide, 0);
  until(s, () => a.mode === 'open', 'short court restored');
  assert.equal(q.l, 7.5);
}
for (const team of [0, 1]) {
  const s = game('lens'),
    q = s.q,
    a = q.lens;
  const ally = team + 2;
  brick(s, team);
  assert.deepEqual(q.score, [0, 0]);
  put(crew(s, ally), a.shutter[0]);
  press(s, ally, PLAY);
  frames(s, 6);
  assert(!a.press && a.working < 0);
  press(s, ally, 0, { hold: true });
  frames(s, 8);
  assert(a.press > 0 && a.press < 1);
  put(crew(s, ally), { x: 0, z: 0 });
  frames(s, 10);
  assert.equal(a.press, 0);
  shutter(s, ally, team === 0);
  possession(s, team, { x: 1, z: side(team) });
  press(s, team, SHOOT);
  until(s, () => q.score[team] > 0, 'short court swish');
}
{
  const s = game('lens');
  possession(s, 0, { x: 0, z: 1 });
  put(crew(s, 1), { x: 0, z: 0.1 });
  assert(s.input(1, { round: s.q.round, buttons: PLAY }));
  press(s, 0, TRICK);
  frames(s, 70);
  assert.equal(crew(s, 1).blocks, 1);
  assert.equal(s.q.lens.pleats, 0);
}
{
  const s = game('lens', true);
  const { q } = s,
    a = q.lens;
  brick(s);
  shutter(s, 2, false);
  until(s, () => q.t > a.photo, 'photo window closes', 400);
  possession(s, 0, { x: 0, z: 0 });
  press(s, 0, SHOOT);
  until(s, () => q.score[0] > 0, 'late swish');
  assert.equal(q.done, 0);
  for (let n = 1; n <= q.goal; n++) {
    for (let i = 0; i < n; i++) brick(s);
    let f;
    if (n === 3) {
      wound(s, 1);
      wound(s, 3);
      f = s.foe(7, 11);
    }
    shutter(s, 2, true);
    if (n === 3) {
      assert(!q.foes.includes(f));
      assert(s.players().every((p) => !p.ghost));
    }
    possession(s, 0, { x: 0, z: 0 });
    press(s, 0, SHOOT);
    until(s, () => q.done === n, 'one photograph per charged flash');
  }
  win(s);
}

// Standing Ovation. A led shot follows the moving board. The rival can
// raise a row, but a teammate still receives a pass underneath it.
for (const team of [0, 1]) {
  const s = game('crowd'),
    q = s.q,
    row = q.crowd.teams[team];
  const start = { x: 0, z: side(team) * 6 };
  frames(s);
  possession(s, team, start);
  press(s, 1 - team, TRICK);
  assert(row.up > q.t);
  press(s, team, PLAY);
  const denied = q.ball;
  assert(denied.led && denied.bank);
  until(s, () => q.ball !== denied, 'standing section blocks the led shot');
  assert.deepEqual(q.score, [0, 0]);
  assert.match(q.note.en, /Section/);
  until(s, () => q.t > row.up, 'seats settle');
  press(s, 1 - team, TRICK);
  assert(row.up < q.t);
  possession(s, team, start);
  press(s, team, PLAY);
  const led = q.ball;
  until(s, () => q.score[team] > 0, 'lead the rails');
  assert(led.hitBoard && row.leanAt > led.start);
  until(s, () => q.t > row.ready, 'confetti rearmed', 260);
  possession(s, team, start);
  put(crew(s, team + 2), { x: 5.2, z: start.z });
  press(s, 1 - team, TRICK);
  press(s, team, PASS);
  const pass = q.ball;
  assert(pass.low && pass.y < 1);
  until(s, () => s.owner()?.id === team + 2, 'pass under the fans');
  assert(crew(s, team + 2).combo > q.t + 1.5);
}
{
  const s = game('crowd', true),
    q = s.q,
    a = q.crowd;
  function escape() {
    possession(s, 0, { x: 0, z: -5.7 });
    press(s, 0, PLAY);
    const shot = q.ball;
    assert(shot.led);
    until(s, () => q.ball !== shot, 'escaping rim');
  }
  escape();
  assert(q.score[0] > 0 && q.done === 0);
  put(crew(s, 1), { x: 0, z: 0 });
  press(s, 1, TRICK);
  assert(a.ride < 0);
  for (let n = 1; n <= q.goal; n++) {
    until(s, () => q.t >= a.ready, 'switch rearmed', 580);
    const rim = s.hoop(0);
    const passenger = s.foe(rim.x, rim.z);
    const far = s.foe(rim.x > 0 ? -8 : 8, rim.z);
    if (n === 1) {
      put(crew(s, 3), rim);
      wound(s, 3);
    }
    put(crew(s, 1), a.switch[n % 2]);
    press(s, 1, TRICK);
    assert(a.ride > 0 && passenger.rail === a.ride);
    assert(far.rail !== a.ride && !crew(s, 3).ghost);
    assert.equal(q.done, n - 1);
    escape();
    assert.equal(q.done, n);
    if (n === 1) {
      const ride = a.ride;
      press(s, 1, TRICK);
      assert.equal(a.ride, ride);
      escape();
      assert.equal(q.done, 1, 'one escape per ride');
    }
  }
  win(s);
}

// We'll Tow It Monday. Crash a real drive, charge only on makes, and
// use the ball's actual hood contact to find the airborne finisher.
function crash(s, toward = -1) {
  const { q } = s,
    a = q.van,
    p = crew(s, 1);
  put(p, { x: 3, z: 5 });
  press(s, 1, TRICK);
  assert.equal(a.driver, -1);
  put(p, a);
  press(s, 1, TRICK);
  assert.equal(a.driver, 1);
  for (let i = 0; i < 240 && !a.wreck; i++) press(s, 1, 0, { x: 0.28, z: toward });
  assert(a.wreck && a.driver === -1 && a.crash > 0);
  assert(Math.abs(a.x) <= q.w && Math.abs(a.z) <= q.l);
  assert(p.vy > 0 && a.spin > 0);
  frames(s, 45);
}
function wind(s, team) {
  const { q } = s,
    a = q.van;
  for (let n = 1; n <= 3; n++) {
    possession(s, team, { x: -1, z: side(team) * 7 });
    press(s, team, SHOOT);
    assert.equal(a.wound, n - 1);
    until(s, () => a.wound === n, 'wind the damaged spring');
  }
}
for (const team of [0, 1]) {
  const s = game('van'),
    q = s.q,
    a = q.van;
  crash(s, side(team));
  wind(s, team);
  const before = q.score[team];
  possession(s, team, { x: 0, z: 0 });
  put(crew(s, team + 2), hood(a));
  press(s, team, TRICK);
  const lob = q.ball;
  assert(lob.hood && !lob.hitBoard && a.wound === 3);
  until(s, () => lob.hitBoard, 'bank at hood');
  assert.equal(lob.oop, team + 2);
  assert.equal(a.wound, 0);
  until(s, () => s.owner()?.id === team + 2, 'physical lob catch');
  assert(crew(s, team + 2).y > 0.52);
  press(s, team + 2, PLAY);
  assert(q.ball.dunk && q.ball.points === 4);
  until(s, () => q.score[team] > before, 'hood dunk');
  assert.equal(q.score[team], before + 4);
  q.time = 0.01;
  frames(s);
  assert(s.memory.wreck);
  const replay = game('van', false, s.memory);
  assert(replay.q.van.replay && replay.q.van.wreck);
  assert.equal(replay.q.van.wound, a.wound);
  assert.equal(replay.q.van.x, a.x);
  replay.q.time = 0.01;
  frames(replay);
  const fresh = game('van', false, replay.memory);
  assert(!fresh.q.van.replay && !fresh.q.van.wreck);
}
{
  const s = game('van'),
    a = s.q.van;
  crash(s);
  wind(s, 0);
  possession(s, 0, { x: 0, z: 0 });
  const rival = crew(s, 1);
  until(s, () => rival.ready <= s.q.t, 'rival ready');
  put(rival, hood(a));
  press(s, 1, TRICK);
  assert(a.wound === 0 && a.ride === 1 && rival.vy === 13);
  assert.equal(s.owner().id, 0);
}
{
  const s = game('van', true),
    q = s.q,
    a = q.van;
  crash(s);
  function honk() {
    until(s, () => q.t >= a.next, 'horn rearmed', 420);
    put(crew(s, 0), a);
    press(s, 0, TRICK);
    assert(a.tire && !a.spare);
    assert(q.foes.some((f) => f.target?.until > q.t));
  }
  function kick(n) {
    const h = hood(a);
    for (const [i, f] of q.foes.entries()) put(f, i < n ? h : { x: 7, z: 10 });
    put(crew(s, 2), a.tire);
    press(s, 2, PLAY);
    assert(a.tire.kicked > 0);
    const before = q.done;
    frames(s, 20);
    assert.equal(q.done, before);
    until(s, () => !a.tire, 'spare reaches latch');
    assert.equal(q.done, before + n);
  }
  honk();
  put(crew(s, 2), { x: -7, z: 8 });
  press(s, 2, PLAY);
  assert(!a.tire.kicked);
  until(s, () => a.spare && !a.tire, 'unclaimed spare returns', 380);
  assert.equal(q.done, 0);
  honk();
  kick(0);
  assert.equal(a.flung, 0);
  honk();
  kick(4);
  const launched = q.foes.filter((f) => f.fly);
  assert.equal(launched.length, 4);
  frames(s, 78);
  assert(launched.every((f) => !q.foes.includes(f)));
  honk();
  kick(4);
  assert.equal(a.flung, 8);
  win(s);
}
console.log('Festival passed both teams, all five Zombies jobs, physical counters, timers and one-rematch wrecks.');
