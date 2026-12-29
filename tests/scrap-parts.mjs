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
