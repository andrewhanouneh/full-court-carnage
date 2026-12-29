// Exercise the exact state diffs sent through the ordered game channels. One
// slow guest skips sends. Another loses its local timeline until a keyframe.
import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { Wire, packets, Inbox } from '../src/disasterWire.js';
import { machinePlans } from '../src/rigLinks.js';
import { roomConfig } from '../src/disasterData.js';
const json = (d) => JSON.parse(JSON.stringify(d));
const ids = Array.from({ length: 8 }, (_, i) => i);
const peers = ids.slice(1).map(() => ({}));
let snapshots = 0,
  delta = 0,
  max = 0,
  full = 0,
  size = 0;
for (const mode of [254, 258, 262, 276, 286, 290, 294, 310, 316]) {
  const c = { league: { mode, forecast: 11, pattern: 3, arm: 1 } };
  const publicRoom = roomConfig(c);
  assert.deepEqual(publicRoom.league, { mode, arm: 1 });
  assert.equal(c.league.pattern, 3);
  const host = new Wire(),
    clients = peers.map(() => new Wire()),
    inboxes = peers.map(() => new Inbox());
  const sim = new Simulation(mode, ids, { rate: 2 }, null, 22001);
  for (const id of ids)
    sim.input(id, {
      join: {
        kit: machinePlans[id][1],
        role: id,
        secret: 11 - id,
        pattern: id % 4,
        tool: (id * 3) % 18,
        mutation: id,
      },
      round: sim.q.round,
    });
  sim.g.god = true;
  for (let frame = 1; frame <= 90; frame++) {
    for (const id of ids)
      sim.input(id, {
        x: Math.cos(frame / 13 + id),
        y: Math.sin(frame / 13 + id),
        buttons: frame % 14 ? 0 : 8,
        fire: frame % 3 !== 1,
      });
    sim.step(0.05);
    sim.step(0.05);
    if (frame === 24) {
      sim.q.extra = { vanish: true, items: [0, {}, [1, 2, 3]], a: null, b: true };
    }
    if (frame === 25) sim.q.extra = { a: [false, null, 0, ''], items: [0, 1], b: 0 };
    if (frame === 26) delete sim.q.extra;
    if (frame === 48 && mode === 254) {
      sim.finish(true);
      sim.start();
    }
    if (frame === 54 && mode === 262) sim.q.game.private = sim.t;
    const encode = host.encode({ planet: sim.q, map: 1 });
    for (const [i, peer] of peers.entries()) {
      if (i === 1 && frame % 8 === 0) continue;
      const msg = encode(peer);
      const serial = JSON.stringify(msg);
      if (i === 0) {
        max = Math.max(max, serial.length);
        if (msg.delta) {
          delta++;
          size += serial.length;
        } else full++;
      }
      if (i === 2 && frame === 16) continue;
      if (frame === 1 || frame % 40 === 1 || (mode === 254 && frame === 48) || (i === 1 && frame % 8 === 1))
        assert(!msg.delta);
      const parts = packets({ t: 's', tour: msg });
      let state;
      for (const [index, p] of parts.entries()) {
        assert(Buffer.byteLength(JSON.stringify(p)) < 16300);
        state = inboxes[i].accept(json(p));
        if (index < parts.length - 1) assert.equal(state, null);
      }
      assert(state);
      const result = clients[i].decode(state.tour);
      if (i === 2 && frame > 16 && frame < 41) {
        assert.equal(result, null);
        continue;
      }
      assert(result);
      if (i === 0 || frame % 9 === 1 || frame === 90) assert.deepEqual(result.planet, host.prev);
      if (mode === 262 && sim.q.game.private > sim.t) {
        assert(
          !serial.includes('"forecast"') && !serial.includes('"secret"') && !serial.includes('"pattern"'),
        );
      }
      snapshots++;
    }
  }
}
assert(delta > 700 && full > 9);
console.log(
  'Checked',
  snapshots,
  'peer updates. Full',
  full,
  'patches',
  delta,
  'peak',
  max,
  'bytes. Mean delta',
  Math.ceil(size / delta),
);

const channel = new Inbox();
for (const data of ['x'.repeat(15800), '🦆'.repeat(9703), '中\\\"\n'.repeat(3001)]) {
  const state = { t: 's', tour: { disasterSeq: 27, planet: { data } } };
  const batch = packets(state);
  assert(batch.length > 1);
  assert.equal(channel.accept(batch[1]), null);
  for (const [j, a] of batch.entries()) {
    assert(Buffer.byteLength(JSON.stringify(a)) < 16300);
    const result = channel.accept(json(a));
    if (j === batch.length - 1) assert.deepEqual(result, state);
    else assert.equal(result, null);
  }
}
console.log('UTF-8, split envelopes, missed frames and checkpoint resync passed.');
const ending = {
  t: 'tour',
  kind: 'end',
  winners: ids,
  finalShow: { edition: 1, crew: Array(8).fill({ gun: 'WHY'.repeat(1542) }) },
};
let result;
for (const fr of packets(ending)) {
  assert(Buffer.byteLength(JSON.stringify(fr)) < 16300);
  result = channel.accept(json(fr));
}
assert.deepEqual(result, ending);
console.log('Eight-player closing reel round trip passed.');

// Cut a duck exactly across a nominal fragment boundary and force downsizing.
for (const prefix of [12544, 12545, 12546, 12547, 12548, 12549, 12550]) {
  const state = {
    t: 's',
    tour: { disasterSeq: 31, planet: { data: 'a'.repeat(prefix) + '🦆'.repeat(11300) } },
  };
  for (const p of packets(state)) {
    assert(!/[\ud800-\udbff]$/.test(p.body));
    assert(!/^[\udc00-\udfff]/.test(p.body));
    assert(Buffer.byteLength(JSON.stringify(p)) < 15800);
    result = channel.accept(json(p));
  }
  assert.deepEqual(result, state);
}
const cascade = {
  ...ending,
  finalShow: {
    ...ending.finalShow,
    city: { records: [1, 2] },
    fx: Array(2000).fill({ color: 'mint'.repeat(93) }),
  },
};
const closeBatch = packets(cascade);
assert(closeBatch.length < 48);
for (const fr of closeBatch) result = channel.accept(json(fr));
assert.equal(cascade.finalShow.fx.length, 2000);
assert.deepEqual(result.winners, ids);
assert.deepEqual(result.finalShow.city, cascade.finalShow.city);
assert.deepEqual(result.finalShow.crew, cascade.finalShow.crew);
assert.deepEqual(result.finalShow.fx, []);
console.log('Fragment boundaries and an oversized cosmetic finale passed.');
