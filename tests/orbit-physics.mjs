import assert from 'node:assert/strict';
import { R, places, vec, travel, build, globeSave, resume, economy } from '../src/orbitWorld.js';
const b = { n: [0, 0, 1], f: [1, 0, 0], v: 0, h: 0 };
for (let i = 0; i < 720; i++) {
  travel(b, 0, (Math.PI * R) / 360, 0.01);
  assert(Math.abs(vec(b.n).length() - 1) < 1e-8);
  assert(Math.abs(vec(b.n).dot(vec(b.f))) < 1e-8);
}
assert(vec(b.n).distanceTo(places[0]) < 1e-8);
b.v = 11;
travel(b, 0, 0, 0.05);
assert(b.h > 0);
for (let i = 0; i < 100; i++) travel(b, 0.02, 0.4, 0.05);
assert.equal(b.h, 0);
const c = globeSave();
assert(build(c, 1, 1, 1));
assert(!build(c, 1, 2, 1));
economy(c);
assert(c.towns[1].stock < 14);
const d = resume(c, c.stamp + 1e10);
assert.equal(d.day, 181);
assert(d.towns.filter((x) => x.side === 2).length > 2);
assert.equal(globeSave({ ...c, gold: -1 }).gold, 0);
console.log('Full orbit, jump, economy, rival and offline limit OK');
