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
