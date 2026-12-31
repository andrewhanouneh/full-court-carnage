import assert from 'node:assert/strict';
import { indexCostume } from '../src/costumeIndex.js';
import { CourtBudget } from '../src/courtBudget.js';

function fixture(count) {
  const fields = {};
  for (const key of ['position', 'normal', 'color', 'mt']) {
    const size = key === 'mt' ? 1 : 3;
    const a = (fields[key] = new Float32Array(new ArrayBuffer(16 + count * size * 4), 12, count * size));
    for (let i = 0; i < a.length; i++) a[i] = ((17 * i) % (size * 23)) / 7;
  }
  return fields;
}
function check(input) {
  const prior = structuredClone(input),
    compact = indexCostume(input);
  assert.deepEqual(input, prior);
  assert(compact.index instanceof Uint16Array);
  assert.equal(compact.index.length, input.mt.length);
  for (const [key, a] of Object.entries(input)) {
    const data = compact[key],
      w = key === 'mt' ? 1 : 3;
    const original = new Uint32Array(a.buffer, a.byteOffset, a.length);
    const packed = new Uint32Array(data.buffer, data.byteOffset, data.length);
    for (let i = 0; i < compact.index.length; i++)
      for (let j = 0; j < w; j++) {
        assert.equal(packed[compact.index[i] * w + j], original[i * w + j]);
      }
  }
  return compact;
}
const input = fixture(660);
for (const a of Object.values(input)) a.fill(0);
input.mt[1] = 1;
input.position[6] = -0;
input.normal[11] = 1;
input.color[14] = 1;
input.color[17] = 2;
// Identical coordinate with different normal, seams and colors including
// signed zero, views with offsets and hash collisions.
const mesh = check(input);
assert.deepEqual([...mesh.index.slice(0, 7)], [0, 1, 2, 3, 4, 5, 0]);
assert.equal(mesh.mt.length, 6);
check(fixture(65535));
const distinct = fixture(900);
for (let i = 0; i < 900; i++) distinct.position[i * 3] = i;
for (const skip of [
  fixture(237),
  fixture(242),
  fixture(65538),
  distinct,
  { ...input, uv: input.mt },
  { ...input, normal: new Float32Array(8) },
  { ...input, color: new Uint8Array(input.color) },
]) {
  assert.equal(indexCostume(skip), null);
}
console.log('Triangle order and all player attributes survived indexing, including seams and collisions');

const governor = new CourtBudget();
const target = (samples) => ({
  samples,
  releases: 0,
  dispose() {
    this.releases++;
  },
});
const g = {
  r: { shadowMap: { enabled: true } },
  comp: { renderTarget1: target(4), renderTarget2: target(4) },
  bloom: { enabled: true },
  pr: 1.25,
  sizes: 0,
  resize() {
    this.sizes++;
  },
};
for (const dt of [0.1, 0.1, 0.013, 0.017, 0.016]) assert(!governor.sample(dt));
assert(!governor.reduced);
for (const dt of [0.1, 0.099]) assert(!governor.sample(dt));
assert(governor.sample(0.1));
governor.apply(g);
assert(governor.reduced);
assert.equal(g.comp.renderTarget1.samples, 0);
assert.equal(g.r.shadowMap.enabled, false);
assert.equal(g.bloom.enabled, false);
assert.equal(g.pr, 0.65);
for (let i = 0; i < 230; i++) assert(!governor.sample(0.016));
for (let i = 0; i < 100; i++) assert(!governor.sample(0.04));
assert(governor.reduced);
let changed = 0;
for (let i = 0; i < 350; i++)
  if (governor.sample(0.016)) {
    changed++;
    governor.apply(g);
  }
assert.equal(changed, 1);
assert(!governor.reduced);
assert.equal(g.comp.renderTarget1.samples, 4);
assert.equal(g.comp.renderTarget2.samples, 4);
assert.equal(g.comp.renderTarget2.releases, 2);
assert(g.r.shadowMap.enabled && g.bloom.enabled);
assert.equal(g.sizes, 1);
console.log('Graphics back off on sustained stalls, restore once and ignore transient spikes');
