// Run as an esbuild Node bundle alongside the other packet tests.
import assert from 'node:assert/strict';
import { Show, resetShow } from '../src/infinity.js';
import { events } from '../src/infinityData.js';
import { titan } from '../src/infinityTitans.js';
import { ringContact } from '../src/ringContact.js';
import { sweepSeat } from '../src/bossRopes.js';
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
    z: mode === 240 || mode === 226,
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

// The radius and the runner both move. The earliest intersection can be
// between two outside samples, a tangent, or exactly the end of this step.
assert.deepEqual(ringContact(1, 1, 0.4, 5, 5, 0.9, 2, 4), { t: 0, h: 0.4 });
assert.deepEqual(ringContact(-10, 3, 0, 10, 3, 1, 5, 5), { t: 0.3, h: 0.3 });
assert.deepEqual(ringContact(1, 8, 0.2, 11, 8, 1, 7, 13), { t: 0.5, h: 0.6 });
assert.deepEqual(ringContact(-10, 5, 0.1, 0, 5, 0.6, 5, 5), { t: 1, h: 0.6 });
assert.equal(ringContact(-10, 5.000001, 0.1, 10, 5.000001, 0.6, 5, 5), null);
assert.equal(ringContact(2, 5, 0, 10, 5, 1, 5, 5), null);
assert.equal(ringContact(-3, -4, 0, 0, 0, 1, 2, 7).t, 0.3);
assert.equal(ringContact(-3, -6, 0, 1, 2, 1, 0, 0).t, 0.75);
for (const eps of [-1e-11, 0, 1e-11]) {
  const hit = ringContact(240, 0, 0, 160, 0, 1, 160, 240 + eps);
  assert(Math.abs(hit.t - 80 / (160 + eps)) < 1e-13);
}
const full = ringContact(-10, 4, 0.2, 10, 4, 1.2, 2, 8);
for (const u of [0.01, 0.2, 0.5, 0.8, 0.99]) {
  const x = 20 * u - 10,
    r = 2 + 6 * u;
  const a = ringContact(-10, 4, 0.2, x, 4, 0.2 + u, 2, r);
  const b = a || ringContact(x, 4, 0.2 + u, 10, 4, 1.2, r, 8);
  assert(Math.abs((a ? a.t * u : u + b.t * (1 - u)) - full.t) < 1e-12);
  assert(Math.abs(b.h - full.h) < 1e-12);
}

for (const mode of [225, 226]) {
  for (let stage = 1; stage <= 15; stage++) {
    const o = court(stage, mode);
    const { q, m } = o;
    o.g.god = false;
    q.next = q.boom = 500;
    const pilot = q.crew[0],
      guest = q.crew[1],
      boss = q.boss;
    const max = boss.max;
    for (let wave = 1; wave <= 2; wave++) {
      o.hit(boss, pilot, 1e6);
      const r = q.ropes;
      assert.equal(boss.phase, wave);
      assert.equal(r.lanes.length, wave);
      Object.assign(guest, { x: r.x, z: r.z, vx: 0, vz: 0 });
      for (let i = 0; i < 15; i++) o.physics(guest, 0.04);
      assert(Math.hypot(guest.x - r.x, guest.z - r.z) > 3);
      assert(Math.abs(guest.x) <= q.size.x && Math.abs(guest.z) <= q.size.z);
      for (const p of Object.values(q.crew)) o.hit(boss, p, 1e6);
      assert.equal(boss.hp, Math.ceil((max * (3 - wave)) / 3));
      for (const lane of r.lanes) {
        const start = lane.launch + r.duration * 0.25;
        const x = r.x + r.reach * 0.25;
        Object.assign(pilot, { x, z: r.z, h: 0, shield: 0, hp: 100 });
        Object.assign(guest, { x, z: r.z, h: 0.6, hp: 78 });
        const score = guest.points;
        o.spawn(guest);
        const mob = q.mobs.at(-1);
        Object.assign(mob, { x, z: r.z, hp: 50 });
        m.t = start + 0.02;
        for (let i = 0; i < 2; i++) {
          sweepSeat(o, pilot, x, r.z, 0, 0.04);
          sweepSeat(o, guest, x, r.z, 0.6, 0.04);
        }
        assert.equal(lane.touched & 3, 3);
        assert.equal(lane.skipped & 3, 2);
        assert.equal(pilot.hp, 84);
        assert.equal(guest.hp, 86);
        assert.equal(mob.hp, m.z ? 0 : 50);
        assert.equal(guest.points, score + 75 + (m.z ? 20 : 0));
        q.mobs = [];
      }
      m.t = r.end + 0.1;
      o.advance(0.04);
      assert.equal(q.ropes, null);
    }
    assert.equal(guest.hops, 3);
    o.hit(boss, pilot, 1e6);
    assert(q.cleared && q.won === 1);
  }
}
console.log(
  'Double Dutch swept contacts, one reward per jump and three armor phases in 15 arenas on both routes',
);

// A downed pilot cannot score off a rope. Check both real restart paths,
// including a ghost who does nothing and a player holding the action.
for (const mode of [225, 226]) {
  for (let role = 0; role < 10; role++) {
    for (const active of [false, true]) {
      const o = court(9, mode);
      const { q, m } = o;
      const p = q.crew[1];
      p.role = role;
      o.g.god = false;
      m.t = p.shield + 0.1;
      o.hurt(p, 1000);
      assert(p.ghost && p.hp === 0 && p.back === m.t + 16);
      o.hit(q.boss, q.crew[2], 1e6);
      const r = q.ropes;
      const score = p.points;
      m.t = r.first + 0.04;
      sweepSeat(o, p, r.x, r.z, 2, 0.08);
      assert.equal(p.points, score);
      assert.equal(r.lanes[0].touched & 2, 0);
      if (active) {
        for (let i = 1; i <= 4; i++) {
          o.pilot(p, { fire: true }, 0.032);
          assert.equal(p.soul, i);
          assert.equal(p.ghost, i < 4);
          if (i < 4) {
            o.pilot(p, { fire: true }, 0.032);
            assert.equal(p.soul, i);
          }
          m.t += 0.96;
        }
        assert(m.t < p.back);
      } else {
        m.t = p.back - 0.001;
        o.pilot(p, {}, 0.001);
        assert(p.ghost);
        m.t = p.back;
        o.pilot(p, {}, 0.001);
        assert.equal(p.soul, 0);
      }
      assert(!p.ghost && p.hp === 85 && p.revives === 1);
    }
  }
}
console.log('PASS ghost rope immunity, four haunts and timed revival for all roles on both routes');
