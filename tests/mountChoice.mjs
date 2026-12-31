import assert from 'node:assert/strict';
import { bestMount } from '../src/mountChoice.js';

const MASS = Object.freeze([0, 10, 20, 30, 40]);
const rig = (kit, pose, health = kit.map(() => 100), links) => ({
  kit,
  health,
  pose,
  ...(links ? { links } : {}),
});

function testDefaultsAndPurity() {
  assert.equal(bestMount(null, 1, MASS), 0);
  assert.equal(bestMount({}, 1, MASS), 0);
  assert.equal(bestMount({ kit: [] }, 1, MASS), 0);

  const frozen = Object.freeze({
    kit: Object.freeze([1, 0]),
    health: Object.freeze([10, 100]),
    pose: Object.freeze([Object.freeze([0, 0, 20, 0]), Object.freeze([80, 0, 40, 90])]),
    links: Object.freeze([Object.freeze([-1, 0]), Object.freeze([0, 1])]),
  });
  assert.equal(bestMount(frozen, 2, MASS), 1);
}

function testPrioritiesAndBranches() {
  assert.equal(
    bestMount(
      rig(
        [1, 0],
        [
          [0, 0, 20, 0],
          [180, 0, 120, 0],
        ],
        [0, 100],
      ),
      2,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [2, 1],
        [
          [0, 0, 20, 0],
          [150, 0, 100, 0],
        ],
        [5, 100],
      ),
      2,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [2, 2],
        [
          [0, 0, 20, 0],
          [150, 0, 100, 0],
        ],
        [90, 15],
      ),
      2,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [1, 1],
        [
          [0, 0, 20, 0],
          [200, 0, 120, 0],
        ],
        [20, 19],
      ),
      2,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [1, 1],
        [
          [200, 0, 120, 0],
          [0, 0, 20, 0],
        ],
        [80, 100],
      ),
      2,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [1, 1, 3],
        [
          [-50, 0, 20, 0],
          [50, 0, 20, 0],
          [0, 0, 20, 0],
        ],
        [100, 100, 100],
        [
          [-1, 0],
          [-1, 0],
          [0, 1],
        ],
      ),
      3,
      MASS,
    ),
    1,
  );
  assert.equal(
    bestMount(
      rig(
        [1, 1, 1],
        [
          [0, 0, 20, 0],
          [200, 0, 20, 0],
          [-200, 0, 20, 0],
        ],
        [100, 100, 100],
        [
          [-1, 0],
          [-1, 0],
          [0, 1],
        ],
      ),
      3,
      MASS,
    ),
    0,
  );
  assert.equal(
    bestMount(
      rig(
        [0, 0],
        [
          [-60, 0, 20, 0],
          [60, 0, 20, 0],
        ],
      ),
      2,
      MASS,
    ),
    0,
  );
}

function testCounterweightChoice() {
  const r = rig(
    [3, 0, 0, 0],
    [
      [-100, 0, 20, 0],
      [-100, 0, 20, 0],
      [0, 0, 20, 0],
      [100, 0, 20, 0],
    ],
  );
  assert.equal(bestMount(r, 3, MASS), 3);
}

function testWeightMovingRear() {
  const openRear = rig(
    [4, 0, 0, 0],
    [
      [0, 120, 30, 0],
      [0, 120, 30, 0],
      [0, 20, 30, 0],
      [0, -100, 30, 0],
    ],
  );
  assert.equal(bestMount(openRear, 3, MASS), 3);

  const swapRear = rig(
    [4, 1, 1],
    [
      [0, 100, 20, 0],
      [0, 0, 20, 0],
      [0, -100, 20, 0],
    ],
  );
  assert.equal(bestMount(swapRear, 3, MASS), 2);
}

function testAlreadyBalanced() {
  const r = rig(
    [2, 2, 0, 0, 0],
    [
      [-80, 0, 20, 0],
      [80, 0, 20, 0],
      [-80, 40, 20, 0],
      [0, 0, 20, 0],
      [80, -40, 20, 0],
    ],
  );
  assert.equal(bestMount(r, 2, MASS), 3);
}

function testFarEdges() {
  const r = rig(
    [2, 0, 0, 0, 0],
    [
      [0, 0, 20, 0],
      [-250, 0, 10, 0],
      [250, 0, 10, 0],
      [0, 260, 10, 0],
      [10, 0, 20, 0],
    ],
  );
  assert.equal(bestMount(r, 2, MASS), 4);
}

function testUpper() {
  const r = rig(
    [2, 0, 0],
    [
      [0, 0, 20, 0],
      [0, 0, 160, 0],
      [0, 0, 20, 0],
    ],
  );
  assert.equal(bestMount(r, 2, MASS), 2);
}

function testNearEmpty() {
  const onePart = rig(
    [2, 0, 0, 0, 0],
    [
      [-60, 40, 20, 0],
      [-60, 40, 80, 0],
      [0, 0, 20, 0],
      [60, -40, 20, 0],
      [120, -80, 20, 0],
    ],
  );
  assert.equal(bestMount(onePart, 2, MASS), 3);

  const allEmpty = rig(
    [0, 0, 0],
    [
      [-80, 0, 20, 0],
      [0, 0, 90, 0],
      [0, 0, 20, 0],
    ],
  );
  assert.equal(bestMount(allEmpty, 2, MASS), 2);
}

function testFortyEightEntries() {
  const kit = Array(48).fill(1);
  const health = Array(48).fill(100);
  const pose = Array.from({ length: 48 }, (_, i) => {
    if (i === 0 || i === 47) return [0, 0, 10, 0];
    return i % 2 === 1 ? [40 + i, 20, 60, 0] : [-(40 + i - 1), -20, 60, 0];
  });
  const links = Array.from({ length: 48 }, (_, i) => (i === 47 ? [0, 1] : [-1, 0]));

  assert.equal(bestMount({ kit, health, pose, links }, 3, MASS), 47);

  const damaged = health.slice();
  damaged[35] = 15;
  assert.equal(bestMount({ kit, health: damaged, pose, links }, 3, MASS), 35);

  const oneEmpty = kit.slice();
  oneEmpty[47] = 0;
  assert.equal(bestMount({ kit: oneEmpty, health: damaged, pose, links }, 3, MASS), 47);
}

for (const fn of [
  testDefaultsAndPurity,
  testPrioritiesAndBranches,
  testCounterweightChoice,
  testWeightMovingRear,
  testAlreadyBalanced,
  testFarEdges,
  testUpper,
  testNearEmpty,
  testFortyEightEntries,
]) {
  fn();
}
console.log('Mount recommendations passed 9 groups including balance, damage, attachment and capacity');
