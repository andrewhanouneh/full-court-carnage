// Run as an esbuild Node bundle alongside the other packet tests.
import assert from 'node:assert/strict';
import { Show, resetShow } from '../src/infinity.js';
import { events } from '../src/infinityData.js';
import { titan } from '../src/infinityTitans.js';
import { Group } from 'three';
assert.equal(events.length, 41);
for (let i = 0; i < 10; i++) {
  const model = titan(new Group(), i);
  for (let k = 0; k < 20; k++) {
    model.tick(k * 0.2, k / 19);
    model.root.updateMatrixWorld();
    model.root.traverse((node) => assert(node.matrixWorld.elements.every(Number.isFinite)));
  }
}
for (let n = 0; n < 150; n++) {
  const mode = 213 + (n % 41);
  const m = {
    id: 0,
    t: 0,
    s: {},
    apoc: { mode, c: { stage: (n % 15) + 1, titan: 1 + Math.floor(n / 15) } },
    list: [[0], [1], [2], [3]],
    host: true,
    z: events[n % 41][1] === 'zombies',
    end() {
      this.finished = true;
    },
  };
  const game = Object.assign(Object.create(Show.prototype), { m, g: {}, mode, inputs: {} });
  resetShow(m);
  game.q.seed = n + 1;
  game.start();
  const q = game.q,
    b = q.crew[0];
  assert.equal(q.map, n % 15);
  for (let i = 0; i < 3; i++) game.smash(q.props[13], b);
  assert.equal(q.bounty, 1);
  for (let i = 0; i < 10; i++) {
    b.role = i;
    b.use = 0;
    b.ghost = true;
    game.haunt(b);
    game.fuse(b, i);
  }
  game.revive(b);
  assert.equal(b.power.length, 4);
  for (let i = 0; i < 16; i++) {
    b.fire = 0;
    b.tool = i;
    game.fire(b);
  }
  for (let i = 0; i < 480 && !m.finished; i++) {
    m.t += 0.05;
    for (const [id] of m.list)
      game.receive(id, {
        x: Math.sin(i * 0.05 + id),
        y: Math.cos(i * 0.03 + id),
        fire: i % 7 === 0,
        buttons: i % 13 === 0 ? 9 : 0,
      });
    game.advance(0.05);
    if (i % 60 === 0)
      JSON.stringify(q, (k, v) => {
        if (typeof v === 'number') assert(Number.isFinite(v), k);
        return v;
      });
  }
}
console.log(
  'All 150 world/boss pairs, animated transforms, 16 guns, 10 roles, 10 powers, 4 pilots and destruction passed',
);

// A crowded landing pad is a single action, never one score per client.
function court(stage, mode = 239) {
  const m = {
    id: 0,
    t: 0,
    s: {},
    apoc: { mode, c: { stage } },
    list: Array.from({ length: 8 }, (_, id) => [id]),
    host: true,
    z: mode === 240,
    end() {
      this.finished = true;
    },
  };
  const o = Object.assign(Object.create(Show.prototype), { m, g: { god: true }, mode, inputs: {} });
  resetShow(m);
  o.q.seed = stage;
  o.start();
  for (let i = 2; i < 8; i++) o.q.crew[i].bot = i;
  return o;
}
for (const mode of [239, 240]) {
  for (let stage = 1; stage <= 15; stage++) {
    const o = court(stage, mode);
    const { q, m } = o;
    const pads = new Set();
    q.boom = q.next = 500;
    for (let turn = 0; turn < 4; turn++) {
      const team = Object.values(q.crew);
      assert.equal(q.done, turn);
      pads.add(JSON.stringify(q.pad));
      assert(Math.hypot(q.pad.x, q.pad.z) < Math.min(q.size.x, q.size.z));
      for (const b of team) Object.assign(b, q.pad, { h: 0, v: 0, vx: 0, vz: 0 });
      m.t = q.rim.ready - 0.1;
      for (const b of team) o.use(b);
      assert.equal(q.toss, null);
      m.t += 0.8;
      for (const b of team.slice(2)) o.use(b);
      assert.equal(q.toss, null, 'humans get priority');
      const pilot = team[turn % 2];
      pilot.h = 0.8;
      const points = pilot.points;
      o.use(pilot);
      for (const b of team) o.use(b);
      assert.equal(q.toss.pilot, pilot.id);
      assert(q.toss.passenger > 1);
      const rider = team[q.toss.passenger];
      m.t += 0.775;
      o.advance(0.04);
      assert(q.rim.flash > m.t);
      assert(Math.hypot(rider.x, rider.z) < 0.001);
      assert(Math.abs(rider.h - 3.25) < 0.001);
      assert.equal(q.done, turn);
      const landing = { x: -q.pad.x, z: -q.pad.z };
      m.t += 0.8;
      o.advance(0.04);
      assert.equal(q.toss, null);
      assert.equal(q.done, turn + 1);
      assert.equal(rider.h, 0);
      assert.equal(rider.x, landing.x);
      assert.equal(rider.z, landing.z);
      assert.equal(pilot.points, points + 125);
    }
    assert.equal(pads.size, 4);
    assert(q.cleared && m.finished);
  }
}
for (const drop of ['stunt double', 'left', 'ghost', 'rider left', 'bot']) {
  const o = court(4);
  const { q, m } = o;
  const pilot = q.crew[2];
  const ally = q.crew[7];
  if (drop === 'stunt double') for (const b of Object.values(q.crew)) delete b.bot;
  m.t = q.rim.ready + 2.1;
  for (const b of Object.values(q.crew)) Object.assign(b, q.pad);
  o.use(pilot);
  assert.equal(q.toss.passenger, drop === 'stunt double' ? -1 : ally.id);
  if (drop === 'left' || drop === 'rider left')
    m.list = m.list.filter(([id]) => id !== (drop === 'left' ? pilot.id : ally.id));
  if (drop === 'ghost') Object.assign(pilot, { ghost: true, back: 20 });
  m.t += 1.6;
  o.advance(0.04);
  assert.equal(q.toss, null);
  assert.equal(q.done, drop === 'left' || drop === 'ghost' ? 0 : 1);
}
console.log(
  'Four distinct flight goals in 15 arenas on both routes, priority, safe seats and dropouts passed',
);
