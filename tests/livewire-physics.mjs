import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { living, block, team } from '../src/disasterSpace.js';
import { Collapse } from '../src/collapse.js';
import { Wire, packets, Inbox } from '../src/disasterWire.js';
import { machinePlans, powerMask, energized, allMounts, branch, articulate } from '../src/rigLinks.js';
import { valid, world, wear, mount } from '../src/scrap.js';
import { inspectBalance, garagePhysics } from '../src/rigPhysics.js';
import { copyWing, moveGroup, quarterTurn } from '../src/garageTools.js';
import { DisasterPilots } from '../src/disasterPilots.js';
import { settingsFor } from '../src/botKit.js';
const rig = machinePlans.find((x) => x[1].kit.length === 48)[1];
const wing = {
  kit: [15, 4, 32],
  pose: [
    [95, 0, 106, 0],
    [170, 0, 106, -90],
    [244, 0, 106, 180],
  ],
  links: [
    [-1, 3],
    [0, 1],
    [1, 2],
  ],
  frame: [110, 160, 2],
};
const mirror = copyWing(wing, 0);
assert(valid(mirror));
assert.deepEqual(mirror.pose[4], [-170, 0, 106, 90]);
assert.deepEqual(mirror.links.slice(3), [
  [-1, 3],
  [3, 1],
  [4, 2],
]);
assert.deepEqual(branch(mirror, 3), [3, 4, 5]);
const raised = moveGroup(mirror, 3, true, [0, 0, 79]);
assert.deepEqual(
  raised.pose.map((p) => p[2]),
  [106, 106, 106, 185, 185, 185],
);
assert.equal(copyWing(raised, 3).pose.length, 9);
assert.equal(copyWing(mirror, 0), null);
assert.equal(copyWing(rig, 0), null);
const stack = copyWing(mirror, 3, false);
assert.deepEqual(stack.pose[7], [-170, 0, 190, 90]);
let turned = wing;
for (let n = 0; n < 4; n++) turned = quarterTurn(turned, 0);
for (let i = 0; i < 3; i++) {
  assert.deepEqual(turned.pose[i].slice(0, 3), wing.pose[i].slice(0, 3));
  assert.equal(Math.abs(turned.pose[i][3]), Math.abs(wing.pose[i][3]));
}
assert(!valid(moveGroup(mirror, 0, true, [220, 0, 0])));
assert.equal(inspectBalance(wing).x > 0, true);
assert.equal(Math.abs(inspectBalance(mirror).x) < 0.02, true);
for (let i = 0; i < 48; i++) {
  const d = structuredClone(rig);
  d.kit.fill(4);
  d.links = d.kit.map((_, j) => [-1, Number(i === j)]);
  d.health = d.kit.map(() => 100);
  const mask = powerMask(d, 0, false, 0, false);
  assert.equal(mask, 2 ** i);
  for (let j = 0; j < 48; j++) {
    assert.equal(energized(mask, j), j === i);
    assert(energized(allMounts, j));
  }
}
const all = Array.from({ length: 8 }, (_, i) => i);
let peak = 0,
  n = 0,
  frames = 0;
for (const mode of [254, 255, 268, 283, 315, 316]) {
  const o = new Simulation(mode, all, { rate: 1 }, null, 377 + mode);
  const decoder = new Wire(),
    host = new Wire(),
    link = {},
    inbox = new Inbox();
  for (const id of all) {
    o.input(id, { join: { kit: rig, tool: id }, round: o.q.round });
    const b = o.q.crew[id];
    if (b.rig?.kit?.length !== 48) mount(b, rig);
    b.signed = true;
    b.ride = true;
  }
  for (let i = 0; i < 160; i++) {
    const q = o.q;
    for (const b of team(q))
      o.input(b.id, {
        x: Math.cos(b.id + i * 0.02),
        y: Math.sin(b.id + i * 0.02),
        fire: i % 3 === 0,
        round: q.round,
        buttons: i % 14 === 0 ? 8 : 0,
      });
    o.step(0.025);
    for (const b of living(q)) {
      assert.equal(b.rig.kit.length, 48);
      for (const p of [0, 33, 47]) {
        const v = world(b, p);
        assert(Number.isFinite(v.x + v.z + v.h));
      }
    }
    if (i % 3 !== 0) continue;
    const write = host.encode({ planet: q });
    if (i === 39) continue;
    let state;
    const batch = packets({ t: 's', tour: write(link) });
    peak = Math.max(peak, batch.length);
    assert(batch.length <= 48);
    for (const m of batch) {
      n++;
      const size = Buffer.byteLength(JSON.stringify(m));
      assert(size < 15800);
      state = inbox.accept(m);
    }
    assert(state);
    frames++;
    const next = decoder.decode(state.tour);
    assert(next);
    for (const b of team(q)) {
      const r = next.planet.crew[b.id].rig;
      assert.equal(r.mask, b.rig.mask);
      assert.deepEqual(r.kit, b.rig.kit);
      assert.deepEqual(r.pose, b.rig.pose);
    }
  }
}
{
  const o = new Simulation(255, [0, 1], {}, null, 111);
  const b = o.q.crew[1];
  mount(b, wing);
  o.q.scrap = [];
  wear(o, b, 0, 1000);
  assert.deepEqual(b.rig.kit, [0, 0, 0]);
  const bits = o.q.scrap.slice();
  assert.equal(bits.length, 3);
  assert(bits.every((a) => a.loose));
  const before = bits.map((a) => a.x);
  for (let i = 0; i < 240; i++) {
    o.t += 0.025;
    garagePhysics(o, 0.025);
  }
  assert(bits.every((a) => !a.loose && a.at <= o.t));
  assert(bits.some((a, i) => Math.abs(a.x - before[i]) > 0.2));
}
for (const mode of [254, 255]) {
  const o = new Simulation(mode, [0, 1], {}, null, 111);
  const q = o.q;
  q.props = [];
  const src = block(o, { x: -10, z: 0 }, 0, 1);
  const tower = block(o, { x: -5, z: 0 }, 0, 2);
  const top = block(o, { x: -5, z: 0 }, 0, 2, { base: tower.id, h: 2.35 });
  const shed = block(o, { x: 0, z: 0 }, 1, 4);
  const safe = [{ site: 0 }, { sealed: true }, { locked: true }, { platform: true }].map((extra, i) =>
    block(o, { x: -9 + i, z: 0.1 }, 4, 1, extra),
  );
  o.collapse = new Collapse(q);
  const late = block(o, { x: -8, z: 0 }, 1, 1);
  const b = q.crew[0];
  b.x = -12;
  b.z = 0;
  const u = q.crew[1];
  u.x = -2.7;
  u.z = 0;
  u.h = 0;
  u.v = 0;
  const z = { hp: 300, x: -3, z: 0, h: 0, v: 0, vx: 0, vz: 0 };
  q.mobs = [z];
  o.smash(src, b);
  o.collapse.update(o);
  assert.equal(q.collapseMarks[0].id, tower.id);
  assert(q.collapseMarks[0].at >= o.t + 0.5);
  o.t += 0.24;
  o.collapse.update(o);
  assert.equal(tower.life, 2);
  for (let i = 0; i < 120; i++) {
    o.t += 0.025;
    o.collapse.update(o);
  }
  assert.deepEqual(q.collapseMarks, []);
  assert([late, ...safe].every((p) => p.life === 1));
  assert.equal(tower.life, 0);
  assert.equal(shed.life, 0);
  assert.equal(top.base, 0);
  assert(u.v > 0 && z.hp < 300);
  assert.equal(b.chain, 2);
}
console.log(
  'PASS geometry, suspension, 48 independent switches, branch ejection, chain warnings, co-op and Zombies',
  { n, frames, peak },
);
