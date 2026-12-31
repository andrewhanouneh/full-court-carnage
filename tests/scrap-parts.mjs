import assert from 'node:assert/strict';
import { Group } from 'three';
import { parts, presets, valid, tuning, mount, absorb, weld, drive } from '../src/scrap.js';
import { cart } from '../src/scrapArt.js';
for (const [, k] of presets) assert(valid(k));
for (const k of [null, [], Array(8), Array(8).fill(3), [1, 1, 1, 1, 1, 1, 1, -1], [0, 0, 0, 0, 0, 0, 0, 11]])
  assert(!valid(k));
for (let i = 0; i < 8; i++)
  for (let k = 0; k < parts.length; k++) {
    const kit = Array(8).fill(0);
    kit[i] = k;
    const model = cart(new Group(), kit, '#ffa311');
    const b = {};
    mount(b, kit);
    model.tick(b.rig, 0.5, true, false);
    model.root.updateMatrixWorld();
    model.root.traverse((obj) => assert(obj.matrixWorld.elements.every(Number.isFinite)));
  }
const kit = [2, 0, 0, 7, 1, 3, 1, 7],
  s = tuning(kit);
assert.equal(s.jet, 4);
assert.equal(s.wings, 2);
assert.equal(s.ram, 2);
const b = { x: 0, z: 0, vx: 0, vz: 0, h: 0, v: 0, hp: 100, coins: 35 };
mount(b, kit);
const o = {
  t: 2,
  note() {},
  physics() {},
  q: { scrap: [], serial: 0, crew: { 0: b }, props: [], mobs: [], pad: { x: 10, z: 5 } },
};
assert.equal(absorb(o, b, 20), 5);
assert.equal(b.rig.health[5], 60);
b.rig.slot = 5;
weld(o, b);
assert.equal(b.coins, 30);
assert.equal(b.rig.health[5], 100);
absorb(o, b, 50);
assert.equal(b.rig.kit[5], 0);
assert.equal(o.q.scrap.length, 1);
o.t = 4;
drive(o, b, { x: 1 }, 8, 0.05, 16);
assert.equal(b.rig.cargo, 3);
assert.equal(o.q.scrap.length, 0);
assert(b.rig.boost > o.t);
weld(o, b);
assert.deepEqual(b.rig.kit, kit);
assert.equal(b.rig.cargo, 0);
console.log(
  '88 part placements, malformed builds, weight, thrust, armor, repairs, breakage and salvage passed',
);

const full = {
  frame: [120, 140, 1],
  kit: Array.from({ length: 48 }, (_, i) => 1 + (i % 13)),
  pose: Array.from({ length: 48 }, (_, i) => [((i % 6) - 3) * 105, (Math.floor(i / 6)%4 - 2) * 105, 95+(i>=24?80:0), (i%24) * 6]),
};
for (const d of [...presets.map((p) => p[1]).filter((p) => p.pose), full]) {
  assert(valid(d));
  const model = cart(new Group(), d.kit, 'red', d);
  mount(b, d);
  model.tick(b.rig, 1, true, false);
  model.root.updateMatrixWorld();
  model.root.traverse((n) => assert(n.matrixWorld.elements.every(Number.isFinite)));
  for (let i = 1; i <= d.kit.length; i++) {
    drive({ ...o, q: { ...o.q, boss: { hp: 0 } } }, b, {}, 4, 0.02, 16);
    assert.equal(b.rig.slot, i % d.kit.length);
  }
}
for (const p of [[0, 0, 0, 0], [0, 361, 100, 0], [Infinity, 0, 100, 0], [0, 0, 100, 181], full.pose[1], null])
  assert(!valid({ ...full, pose: [p, ...full.pose.slice(1)] }));
assert(!valid({ ...full, frame: [0, 100, 5] }));
assert(!valid({ ...full, kit: [...full.kit, 1], pose: [...full.pose, [0, 0, 250, 0]] }));
const d = {
  kit: [11, 12, 13],
  frame: [120, 160, 2],
  pose: [
    [300, 0, 95, 0],
    [0, 0, 95, 0],
    [0, 130, 100, 90],
  ],
};
mount(b, d);
b.rig.heading = 0;
b.vx = b.vz = 0;
const buddy = { ghost: true, x: 2, z: 0 };
const mob = (x) => ({ x, z: 1.1, h: 0, hp: 100 });
const victims = [mob(2), mob(9), mob(-9)];
Object.assign(o, {
  hit(z, b, d) {
    z.hp -= d;
  },
  ray() {},
  revive(u) {
    u.ghost = false;
  },
});
Object.assign(o.q, { boss: { hp: 0 }, mobs: victims, crew: { 0: b, 1: buddy } });
drive(o, b, {}, 0, 0.01, 16);
assert(!buddy.ghost);
assert.deepEqual(
  victims.map((z) => z.hp),
  [76, 65, 100],
);
assert.equal(b.rig.health[0], 98);
o.t += 2;
o.q.race = true;
o.q.gates = [];
buddy.ghost = true;
mount(b, d);
b.rig.heading = 0;
drive(o, b, {}, 0, 0.01, 16);
assert(buddy.ghost);
console.log(
  '48 mounts, transformations, cycling, malformed designs, saw, directional mortar and co-op defib passed',
);
