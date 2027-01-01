import assert from 'node:assert/strict';
import { Arena } from '../src/booked/world.js';
import { BookedSim, hintFor } from '../src/booked/court.js';
import { leagueCfg, modes } from '../src/leagueData.js';
import { FIRST, card, scheduled } from '../src/booked/program.js';
import { Wire, packets } from '../src/disasterWire.js';

let count = 0,
  largest = 0,
  pack = 0,
  calls = 0;
assert.deepEqual(scheduled, modes.slice(FIRST, FIRST + 32));
for (let n = 0; n < scheduled.length; n++) {
  const mode = FIRST + n,
    spec = card(mode),
    es = !!(n % 2),
    seed = 71 + n * 37;
  assert.equal(leagueCfg({ mode }).mode, mode);
  const players = Array.from({ length: n % 4 === 0 ? 4 : 8 }, (_, id) => ({ id, profile: (id + n) % 8 }));
  const sim = new BookedSim(mode, players, { round: seed }),
    q = sim.q;
  const arena = new Arena(q.kind, es);
  const a = new Wire(),
    b = new Wire(),
    peer = {};
  for (let i = 0; i < 13200 && !q.finished; i++) {
    sim.step();
    if (i % 103 !== 0 && !q.finished) continue;
    const data = a.encode({ planet: q })(peer);
    const received = b.decode(JSON.parse(JSON.stringify(data)));
    const snap = received.planet;
    const packet = packets({ t: 'state', tour: data });
    for (const msg of packet) {
      const bytes = Buffer.byteLength(JSON.stringify(msg));
      assert(bytes < 15800);
      pack = Math.max(pack, bytes);
    }
    assert.equal(snap.kind, spec.kind);
    assert.equal(snap.crew[0].id, 0);
    for (const lang of [false, true]) assert(hintFor(snap, snap.crew[0], lang));
    const display = arena.frame(snap, 0, i % 2 === 0 ? 390 / 844 : 1440 / 900, 0.05, !!(i % 3), !(i % 5), true);
    assert(display);
    const pos = arena.screen(display.crew[0], 1);
    assert(pos.every(Number.isFinite), mode + ' projection ' + i);
    let total = 0;
    for (const child of arena.scene.children)
      if (child.isInstancedMesh) {
        total += child.count;
        const { array } = child.instanceMatrix;
        for (let j = 0; j < child.count * 16; j++)
          if (!Number.isFinite(array[j]))
            throw new Error([mode, i, child.geometry.type, j, JSON.stringify(q.boss || q[q.kind] || {})].join(' '));
      }
    count++;
    largest = Math.max(largest, total);
    calls = Math.max(calls, arena.scene.children.filter((m) => m.visible && m.isInstancedMesh).length);
    assert(total > 150 && total < 4500, mode + ' object count ' + total);
  }
  assert(q.finished, mode + ' timed out');
  if (q.gym) q.gym.seats = mode === 317 ? 7 : 3;
  for (const [aspect, calm] of [
    [390 / 844, true],
    [1440 / 900, false],
    [844 / 390, false],
  ]) {
    q.after = 3.27;
    arena.frame(q, 0, aspect, 0.05, false, calm, true);
    assert(!arena.stage.visible);
    assert.equal(!!arena.shot.lou, mode === 317);
    assert.equal(arena.shot.players.length, players.length);
    for (const actor of arena.shot.players) {
      const [x, y] = arena.screen(actor.actor.root.position, 1.53);
      assert(x > 0.05 && x < 0.95 && y > 0.1 && y < 0.8, 'missing player ' + mode + ' ' + x + ' ' + y);
    }
    for (const child of arena.scene.children)
      if (child.isInstancedMesh && child.visible) {
        assert(child.instanceMatrix.array.subarray(0, child.count * 16).every(Number.isFinite), mode + ' photo pose');
      }
    assert(arena.scene.children.some((c) => c.isInstancedMesh && c.count > 100));
  }
  arena.dispose();
  assert.equal(arena.scene.children.length, 0);
}
console.log(
  count + ' guest poses / 32 events. Peak ' + largest + ' parts, ' + calls + ' batches, ' + pack + ' packet bytes.',
);
