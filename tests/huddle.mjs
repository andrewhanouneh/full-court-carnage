import assert from 'node:assert/strict';
import { Huddle } from '../src/huddle.js';

const VALID_JOBS = new Set(['runner', 'guard', 'medic', 'screen', 'wait', 'scout']);
const mkPerson = (id, x, z, o = {}) => ({ id, x, z, vx: 0, vz: 0, ghost: false, ride: false, hp: 100, ...o });
const mkBot = (id, role, x, z, o = {}) => ({
  id,
  role,
  x,
  z,
  vx: 0,
  vz: 0,
  ghost: false,
  ride: false,
  hp: 100,
  ...o,
});
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const checkValid = (out, bots, people) => {
  const bIds = new Set(bots.map((b) => b.id));
  const pIds = new Set(people.map((p) => p.id));
  assert.equal(out.size, bIds.size);
  for (const [id, cmd] of out) {
    assert.ok(bIds.has(id) && !pIds.has(id), 'only command bots, never humans');
    assert.ok(VALID_JOBS.has(cmd.job), `invalid job ${cmd.job}`);
    assert.equal(typeof cmd.act, 'boolean');
    assert.ok(Number.isFinite(cmd.x) && Number.isFinite(cmd.z), 'finite coords');
  }
};

// 1. Determinism, input-order invariance & non-mutation
{
  const h1 = new Huddle(1337),
    h2 = new Huddle(1337);
  const people = Object.freeze([Object.freeze(mkPerson('h1', 0, 0)), Object.freeze(mkPerson('h2', 6, 4))]);
  const bots = Object.freeze([0, 1, 2, 3, 4, 5, 6].map((r) => Object.freeze(mkBot(`b${r}`, r, r - 3, -2))));
  const mission = Object.freeze({ x: 24, z: 0, progress: 0.1, reach: 4 });
  const danger = Object.freeze([Object.freeze({ x: 8, z: 1, vx: -1, vz: 0, hp: 50 })]);
  for (let k = 0; k < 5; k++) {
    const t = k * 0.2;
    const r1 = h1.plan(t, people, bots, mission, 'mix', danger);
    const r2 = h2.plan(t, [...people].reverse(), [...bots].reverse(), mission, 'mix', danger);
    checkValid(r1, bots, people);
    assert.deepStrictEqual([...r1.entries()], [...r2.entries()]);
  }
}

// 2. Action budget across directives (mix, attack, cover, rally, hold)
{
  const h = new Huddle(42);
  const bots = [0, 1, 2, 3, 4, 5, 6].map((r) => mkBot(`b${r}`, r, r * 2.5, -5));
  const mission = { x: 25, z: 0, progress: 0, reach: 4 };
  const hFar = [mkPerson('h1', -10, 0)];

  const mixOut = h.plan(0, hFar, bots, mission, 'mix', []);
  const mixActors = [...mixOut.values()].filter((v) => v.act);
  assert.equal(mixActors.length, 1);
  assert.equal(mixActors[0].job, 'runner');

  const atkOut = h.plan(0.2, hFar, bots, mission, 'attack', []);
  assert.equal([...atkOut.values()].filter((v) => v.act).length, bots.length);

  const covOut = h.plan(0.4, hFar, bots, mission, 'cover', []);
  assert.equal([...covOut.values()].filter((v) => v.act).length, 0);

  const rallyPeople = [mkPerson('h1', 10, 0), mkPerson('h2', -20, 0)];
  let rallyOut;
  for (let k = 3; k <= 10; k++) rallyOut = h.plan(k * 0.2, rallyPeople, bots, mission, 'rally', []);
  assert.equal([...rallyOut.values()].filter((v) => v.act).length, 0);
  for (const cmd of rallyOut.values()) assert.ok(dist(cmd, rallyPeople[0]) < 8.5, 'rally near lead human');

  const holdA = h.plan(2.2, rallyPeople, bots, mission, 'hold', []);
  const holdB = h.plan(2.4, rallyPeople, bots, mission, 'hold', []);
  for (const [id, a] of holdA) {
    assert.equal(a.act, false);
    assert.equal(a.job, 'wait');
    assert.ok(dist(a, holdB.get(id)) < 0.05, 'hold keeps position');
  }
}

// 3. Fairness across multiple people
{
  const h = new Huddle(7);
  const people = [mkPerson('h1', 0, 0), mkPerson('h2', 26, 0), mkPerson('h3', 0, 26)];
  const bots = [0, 1, 2, 3, 4, 5].map((r) => mkBot(`b${r}`, r, 10 + r, 10));
  const mission = { x: 40, z: 40, progress: 0, reach: 4 };
  let out;
  for (let k = 0; k < 8; k++) out = h.plan(k * 0.2, people, bots, mission, 'cover', []);
  const counts = [0, 0, 0];
  for (const cmd of out.values()) {
    const ds = people.map((p) => dist(cmd, p));
    counts[ds.indexOf(Math.min(...ds))]++;
  }
  assert.deepStrictEqual(counts, [2, 2, 2], 'distribute bodyguards fairly across all people');
}

// 4. Role diversity, recently revived protection & threat screening cap (1-2)
{
  const h = new Huddle(9);
  const bots = [0, 2, 3, 4, 5, 6, 7].map((r, i) => mkBot(`b${r}`, r, i * 2, -6));
  const mission = { x: 30, z: 0, progress: 0, reach: 4 };
  const danger = [
    { x: 6, z: 2, vx: -2, vz: -0.5, hp: 40 },
    { x: 7, z: -2, vx: -2, vz: 0.5, hp: 40 },
    { x: 10, z: 5, vx: -1, vz: -1, hp: 40 },
    { x: 12, z: -5, vx: -1, vz: 1, hp: 40 },
  ];
  h.plan(
    0,
    [mkPerson('h1', 0, 0, { ghost: true, hp: 0 }), mkPerson('h2', 8, 8)],
    bots,
    mission,
    'mix',
    danger,
  );
  const out = h.plan(
    0.2,
    [mkPerson('h1', 0, 0, { ghost: false, hp: 100 }), mkPerson('h2', 8, 8)],
    bots,
    mission,
    'mix',
    danger,
  );
  const jobs = [...out.values()].map((v) => v.job);
  assert.equal([...out.values()].filter((v) => v.act).length, 1);
  assert.equal(out.get('b6').job, 'runner');
  assert.equal(out.get('b3').job, 'medic');
  assert.equal(jobs.filter((j) => j === 'screen').length, 2, 'intercept at most 2 monsters');
  assert.ok(new Set(jobs).size >= 4, 'maintain role diversity');
}

// 5. Hand-off (bot <-> human), goal clearance, hysteresis & slow-move stability
{
  const h = new Huddle(21);
  const bots = [0, 3, 4, 6].map((r, i) => mkBot(`b${r}`, r, 10 + i, -4));
  const mission = { x: 20, z: 0, progress: 0, reach: 4 };

  const t0 = h.plan(0, [mkPerson('h1', -10, 0)], bots, mission, 'mix', []);
  assert.equal([...t0.values()].filter((v) => v.act).length, 1, 'bot runs when human far');

  const hAdv = [mkPerson('h1', 15, 0, { vx: 2.5, vz: 0 })];
  const t1 = h.plan(0.2, hAdv, bots, mission, 'mix', []);
  assert.equal([...t1.values()].filter((v) => v.act).length, 0, 'yield to advancing human');
  for (const cmd of t1.values()) {
    assert.ok(dist(cmd, mission) >= mission.reach + 1.0, 'leave goal clearance');
    assert.ok(dist(cmd, hAdv[0]) >= 2.0, 'leave space for advancing human');
  }

  let tStall;
  for (let k = 2; k <= 7; k++) tStall = h.plan(k * 0.2, [mkPerson('h1', 15, 0)], bots, mission, 'mix', []);
  assert.equal([...tStall.values()].filter((v) => v.act).length, 1, 'retake runner when stalled');

  const hh = new Huddle(33);
  const pair = [mkBot('r1', 6, 10, 0), mkBot('r2', 6, 10.2, 0)];
  const first = [...hh.plan(0, [], pair, { x: 25, z: 0, progress: 0, reach: 4 }, 'mix', []).entries()].find(
    ([, v]) => v.act,
  )[0];
  for (let k = 1; k <= 7; k++) {
    const jitter = k % 2 ? 0.4 : -0.4;
    const res = hh.plan(
      k * 0.2,
      [],
      [mkBot('r1', 6, 10 + jitter, 0), mkBot('r2', 6, 10.2 - jitter, 0)],
      { x: 25, z: 0, progress: 0, reach: 4 },
      'mix',
      [],
    );
    assert.equal([...res.entries()].find(([, v]) => v.act)[0], first, 'hysteresis prevents runner flapping');
  }

  const hs = new Huddle(44);
  const sb = [mkBot('s1', 4, -2, 0), mkBot('s2', 3, -3, 2), mkBot('s3', 2, -3, -2)];
  let prev = null;
  for (let k = 0; k < 10; k++) {
    const p = [mkPerson('h1', 0, 0, { vx: 0.1 * Math.sin(k * 2), vz: 0.1 * Math.cos(k * 2) })];
    const cur = hs.plan(k * 0.2, p, sb, mission, 'cover', []);
    if (k >= 5)
      for (const [id, c] of cur) assert.ok(dist(c, prev.get(id)) < 0.35, 'stable when moving slowly');
    prev = cur;
  }
}

// 6. No clumping even from identical stacked starts across all directives
{
  const stackedBots = [0, 1, 2, 3, 4, 5, 6].map((r) => mkBot(`b${r}`, r, 0, 0));
  const mission = { x: 20, z: 0, progress: 0, reach: 4 };
  for (const dir of ['mix', 'cover', 'rally', 'attack', 'hold']) {
    const h = new Huddle(55);
    const out = h.plan(0, [mkPerson('h1', 0, 0)], stackedBots, mission, dir, []);
    const pts = [...out.values()];
    const minReq = dir === 'hold' ? 1.45 : dir === 'attack' ? 1.75 : 1.95;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        assert.ok(dist(pts[i], pts[j]) >= minReq, `clumping in ${dir}: ${dist(pts[i], pts[j])}`);
      }
    }
  }
}

// 7. Connected player changes, ghost/disconnect seat release & malformed input resilience
{
  const h = new Huddle(77);
  const bots = [6, 4, 3, 2, 0].map((r, i) => mkBot(`b${i}`, r, i * 2, 0));
  const mission = { x: 30, z: 0, progress: 0, reach: 4 };

  const a = h.plan(0, [mkPerson('h1', 0, 0)], bots, mission, 'mix', []);
  assert.equal(a.get('b0').act, true);

  const bGhost = bots.map((b) => (b.id === 'b0' ? { ...b, ghost: true } : b));
  const b = h.plan(0.2, [mkPerson('h1', 0, 0)], bGhost, mission, 'mix', []);
  assert.equal(b.get('b0').act, false);
  assert.equal(b.get('b0').job, 'wait');
  assert.equal([...b.values()].filter((v) => v.act).length, 1, 'runner seat released on ghost');

  const remaining = bots.slice(1);
  const c = h.plan(0.4, [mkPerson('h1', 0, 0)], remaining, mission, 'mix', []);
  assert.equal(c.has('b0'), false);
  assert.equal([...c.values()].filter((v) => v.act).length, 1, 'runner seat released on disconnect');

  const twoHumans = [mkPerson('h1', 0, 0), mkPerson('h2', 0, 24)];
  let d;
  for (let k = 3; k <= 10; k++) d = h.plan(k * 0.2, twoHumans, remaining, mission, 'cover', []);
  const nearH2 = [...d.values()].filter((v) => dist(v, twoHumans[1]) < dist(v, twoHumans[0])).length;
  assert.ok(nearH2 >= 2, 'rebalance when new human connects');

  const noHumans = h.plan(2.4, [], remaining, mission, 'mix', []);
  checkValid(noHumans, remaining, []);
  assert.equal(h.plan(2.6, [], [], mission, 'mix', []).size, 0);

  const bad = h.plan(
    NaN,
    [mkPerson('h1', NaN, Infinity, { vx: NaN, hp: NaN })],
    [mkBot('b1', 99, Infinity, -Infinity)],
    { x: NaN, z: null, progress: Infinity, reach: -3 },
    'unknown',
    [{ x: NaN, z: 1 }],
  );
  checkValid(bad, [{ id: 'b1' }], [{ id: 'h1' }]);
}

console.log('All Huddle tests passed.');
