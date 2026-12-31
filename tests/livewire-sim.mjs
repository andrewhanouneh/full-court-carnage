import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { Simulation } from '../src/disasterSim.js';
import { DisasterPilots } from '../src/disasterPilots.js';
import { machinePlans } from '../src/rigLinks.js';
import { firstDisaster, lastDisaster } from '../src/disasterData.js';
import { team } from '../src/disasterSpace.js';
import { seats, settingsFor, seeded, isBot } from '../src/botKit.js';

const rand = seeded(8011);
for (let t = 0; t < 1000; t++) {
  let list = [];
  const count = 1 + Math.floor(rand() * 8);
  for (let i = 1; i < count; i++) list.push(rand() < 0.37 ? { id: i, bot: i } : { id: i });
  const cfg = settingsFor({ fill: Math.floor(rand() * 9) });
  const { add, remove } = seats(list, cfg, t);
  const roster = [...list.filter((x) => !remove.includes(x)), ...add];
  assert.equal(new Set(roster.map((x) => x.id)).size, roster.length);
  assert.equal(new Set(roster.filter(isBot).map((x) => x.bot)).size, roster.filter(isBot).length);
  assert(!remove.some((x) => !isBot(x)));
  assert.equal(roster.length, Math.max(cfg.fill - 1, list.filter((x) => !isBot(x)).length));
  assert.deepEqual(seats(roster, cfg, t), { add: [], remove: [] });
}

const straight = process.env.FULL === '1';
const n = Number(process.env.PLAYERS || 4);
const level = Number(process.env.LEVEL || 1);
const tag = Number(process.env.SEED || 1357);
const begin = performance.now();
let modes = 0,
  frags = 0,
  wins = 0,
  rounds = 0;
for (let mode = firstDisaster; mode <= lastDisaster; mode++) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(String(mode))) continue;
  const N = process.env.MATRIX ? [2, 4, 8][mode % 3] : n;
  const ids = Array.from({ length: N }, (_, i) => i);
  const seed = tag + mode;
  const o = new Simulation(mode, ids, { rate: 1 }, null, seed);
  const active = ids.slice(1).map((id) => ({ id, bot: (id + mode) % 8 }));
  const bench = {
    active,
    config: settingsFor({ fill: N, level, tactics: process.env.ORDER || 'mix' }),
    seed,
  };
  o.input(0, {
    join: { kit: machinePlans[0][1], tool: 0, mutation: 3, secret: 0, role: 2 },
    round: o.q.round,
  });
  const ai = new DisasterPilots(bench, o);
  const actions = new Map();
  const send = o.input.bind(o);
  o.input = (id, msg) => {
    if (id !== 0) {
      assert(!('pick' in msg));
      if (!msg.join) {
        assert(Number.isFinite(msg.x ?? 0) && Math.abs(msg.x ?? 0) <= 1);
        assert(Number.isFinite(msg.y ?? 0) && Math.abs(msg.y ?? 0) <= 1);
        actions.set(id, (actions.get(id) || 0) + 1);
      }
    }
    send(id, msg);
  };
  let prev = 0,
    steps = 0;
  const max = straight ? 180000 : 540;
  for (; steps < max && !o.q.finished; steps++) {
    ai.update(o);
    const { q, t } = o;
    if (q.round !== prev) {
      rounds++;
      prev = q.round;
    }
    if (steps % 32 === 0) {
      for (const b of team(q)) {
        assert(Number.isFinite(b.x + b.z + b.vx + b.vz + b.h + b.hp));
        assert(b.signed, 'crew did not mount');
        assert.equal(isBot(b), b.id !== 0);
        assert(!b.left);
      }
      if (process.env.TRACE && steps % 160 === 0) {
        const b = q.crew[1],
          p = o.target(b);
        console.log(
          'step',
          mode,
          Math.round(t),
          q.round,
          q.task,
          q.progress,
          Math.round(b.x),
          Math.round(b.z),
          Math.round(p.x),
          Math.round(p.z),
          b.ride,
          b.ghost,
          b.hp,
          b.tool,
          q.news,
        );
      }
    }
    if (q.intermission && q.crew[0].pick == null) o.input(0, { round: q.round, pick: 1 });
    o.step(0.05);
  }
  const q = o.q,
    ps = [...ai.pilots.values()];
  assert.equal(ps.length, N - 1);
  assert(
    ps.every((s) => s.moves + s.actions + s.shots > 0),
    'idle crew ' + mode,
  );
  assert.equal(actions.size, N - 1);
  frags += q.kills;
  modes++;
  if (q.success) wins++;
  console.log(
    'bench',
    mode,
    N,
    q.round,
    q.success ? 'clear' : q.finished ? 'lost' : 'active',
    q.task || q.index,
    q.progress + ' / ' + q.goal,
    Math.round(o.t),
    ps.reduce((n, s) => n + s.moves, 0),
    ps.reduce((n, s) => n + s.actions, 0),
    q.kills,
    q.news.slice(0, 42),
  );
}
console.log(JSON.stringify({ modes, wins, rounds, frags, seconds: (performance.now() - begin) / 1000 }));
assert(modes > 0);
