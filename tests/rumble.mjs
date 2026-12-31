// rumble.test.mjs — run with: node rumble.test.mjs
import assert from 'node:assert/strict';
import { Rumble } from '../src/rumble.js';

const prop = (id, x, z, overrides = {}) => ({
  id,
  x,
  z,
  h: 2,
  life: 10,
  locked: false,
  base: false,
  site: null,
  ...overrides,
});

const runSteps = (rumble, props, start, end, step) => {
  const falls = [];
  let maxMarkers = 0;
  for (let i = 0, n = Math.round((end - start) / step); i <= n; i++) {
    const t = +(start + i * step).toFixed(4);
    const out = rumble.update(t, props);
    maxMarkers = Math.max(maxMarkers, out.markers.length);
    for (let k = 1; k < out.markers.length; k++) {
      assert.ok(out.markers[k - 1].at <= out.markers[k].at, 'markers ordered by time');
    }
    falls.push(...out.falls);
  }
  return { falls, maxMarkers };
};

// 1. No damage / zero mutation & missing source prop allowed
{
  const props = Object.freeze([
    Object.freeze(prop('p1', 2, 0)),
    Object.freeze(prop('p2', 4, 0)),
    Object.freeze(prop('p3', 6, 0)),
    Object.freeze(prop('p4', 8, 0)),
    Object.freeze(prop('p5', 10, 0)),
  ]);
  const snap = structuredClone(props);
  const hit = Object.freeze({ id: 'broken-already', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 });
  const r = new Rumble(1);
  assert.equal(r.kick(0, hit, props), true);
  const { falls } = runSteps(r, props, 0.05, 2.5, 0.05);
  assert.ok(falls.length >= 3, 'chain resolves forward dominoes');
  assert.ok(
    falls.some((f) => f.depth >= 2),
    'propagates beyond depth 1',
  );
  assert.deepStrictEqual(props, snap, 'never mutates props or deals damage');
}

// 2. Marker time lead (many substeps + fast-forward jumps never skip warnings)
{
  const props = [prop('a', 2, 0), prop('b', 4, 0), prop('c', 6, 0), prop('d', 8, 0)];
  const r1 = new Rumble(7);
  r1.kick(0, { id: 'src', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 }, props);
  const firstSeen = new Map();
  let totalFalls = 0;
  for (let i = 1; i <= 250; i++) {
    const t = +(i * 0.01).toFixed(2);
    const { markers, falls } = r1.update(t, props);
    for (const m of markers) {
      if (!firstSeen.has(m.id)) {
        assert.ok(m.at - t >= 0.249, `marker ${m.id} has dodge lead time`);
        firstSeen.set(m.id, t);
      }
    }
    for (const f of falls) {
      assert.ok(firstSeen.has(f.id), `fall ${f.id} was telegraphed first`);
      assert.ok(t - firstSeen.get(f.id) >= 0.249, `fall ${f.id} respected dodge lead`);
      totalFalls++;
    }
  }
  assert.ok(totalFalls >= 3);

  // Fast-forward large time jumps still telegraph every wave before resolution
  const r2 = new Rumble(7);
  r2.kick(0, { id: 'src', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 }, props);
  const u1 = r2.update(5.0, props);
  assert.equal(u1.falls.length, 0, 'no unwarned fast-forward fall on first jump');
  assert.ok(u1.markers.length > 0 && u1.markers.every((m) => m.at >= 5.25));
  const u2 = r2.update(10.0, props);
  assert.ok(u2.falls.length > 0, 'telegraphed wave 1 resolves');
  assert.ok(u2.markers.length > 0 && u2.markers.every((m) => m.at >= 10.25), 'wave 2 warned before falling');
  const u3 = r2.update(15.0, props);
  assert.ok(u3.falls.length > 0, 'telegraphed wave 2 resolves');
}

// 3. Forward preference, low backflow, range <= 6, low-speed suppression, branching & decay
{
  const fwd = [prop('f1', 2, 0), prop('f2', 4, 0), prop('f3', 6, 0)];
  const back = [prop('b1', -2, 0), prop('b2', -4, 0), prop('b3', -6, 0)];
  const far = [prop('far', 6.5, 0)];
  const hit = { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 0.9 };

  const rf = new Rumble(3);
  rf.kick(0, hit, fwd);
  const rb = new Rumble(3);
  rb.kick(0, hit, back);
  const rx = new Rumble(3);
  rx.kick(0, hit, far);
  assert.ok(runSteps(rf, fwd, 0.05, 2, 0.05).falls.length >= 2);
  assert.equal(runSteps(rb, back, 0.05, 2, 0.05).falls.length, 0, 'suppresses backflow');
  assert.equal(runSteps(rx, far, 0.05, 2, 0.05).falls.length, 0, 'ignores >6 units');

  const rSlow = new Rumble(3);
  assert.equal(rSlow.kick(0, { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 0.1 }, fwd), false);
  assert.equal(rSlow.kick(0.5, { id: 's', x: 0, z: 0, dx: 0, dz: 0, force: 0.95 }, fwd), false);

  const tree = [
    prop('t0', 2, 0),
    prop('t1', 4, 1.2),
    prop('t2', 4, -1.2),
    prop('t3', 6, 2.2),
    prop('t4', 6, -2.2),
  ];
  const rt = new Rumble(5);
  rt.kick(0, { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 }, tree);
  const { falls } = runSteps(rt, tree, 0.05, 2.5, 0.05);
  const ids = new Set(falls.map((f) => f.id));
  assert.ok(ids.has('t1') && ids.has('t2'), 'branches across multiple paths');
  const d1 = falls.find((f) => f.id === 't0');
  const deeper = falls.filter((f) => f.depth >= 2);
  assert.ok(deeper.length > 0 && deeper.every((f) => f.scale < d1.scale), 'energy & scale decay');
}

// 4. Protected, intact, vanished & moved cancellation
{
  const blocked = [
    prop('dead', 2, 0, { life: 0 }),
    prop('locked', 2, 0.5, { locked: true }),
    prop('base', 2, -0.5, { base: true }),
    prop('siteA', 2, 1, { site: 'plaza' }),
    prop('site0', 2, -1, { site: 0 }),
  ];
  const r = new Rumble(9);
  assert.equal(r.kick(0, { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 1 }, blocked), false);

  const checkCancel = (initial, mutated) => {
    const rc = new Rumble(9);
    assert.equal(rc.kick(0, { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 }, initial), true);
    assert.equal(rc.update(0.05, initial).markers.length, 2);
    const after = rc.update(0.1, mutated);
    assert.equal(after.markers.length, 0);
    assert.equal(after.falls.length, 0);
    assert.equal(runSteps(rc, mutated, 0.2, 1.2, 0.1).falls.length, 0);
  };
  const pair = [prop('m1', 2, 0.3), prop('m2', 2, -0.3)];
  checkCancel(pair, [prop('m1', 2.4, 0.3)]); // m1 moved, m2 vanished
  checkCancel(pair, [prop('m1', 2, 0.3, { locked: true }), prop('m2', 2, -0.3, { site: 'keep' })]);
  checkCancel(pair, [prop('m1', 2, 0.3, { base: true }), prop('m2', 2, -0.3, { life: 0 })]);
}

// 5. Cooldown (.15s), per-event cap (<=8), overlapping play, no repeated visits & shared budget
{
  const lane = (prefix, z0) =>
    Array.from({ length: 12 }, (_, i) => prop(`${prefix}${i}`, 1.5 + (i % 6) * 1.4, z0 + (i >= 6 ? 1 : 0)));
  const single = lane('s', 0);
  const rs = new Rumble(11);
  rs.kick(0, { id: 'k', x: 0, z: 0.5, dx: 1, dz: 0, force: 1 }, single);
  const resSingle = runSteps(rs, single, 0.05, 3, 0.05);
  assert.ok(
    resSingle.falls.length <= 8 && resSingle.falls.length >= 4,
    'capped at 8 secondary props per event',
  );

  // Overlapping kicks across 3 lanes + cooldown enforcement
  const multi = [...lane('a', 0), ...lane('b', 20), ...lane('c', 40)];
  const ro = new Rumble(11);
  assert.equal(ro.kick(0, { id: 'ka', x: 0, z: 0.5, dx: 1, dz: 0, force: 1 }, multi), true);
  assert.equal(
    ro.kick(0.05, { id: 'kb', x: 0, z: 20.5, dx: 1, dz: 0, force: 1 }, multi),
    false,
    'cooldown blocks <0.15s',
  );
  assert.equal(
    ro.kick(0.15, { id: 'kb', x: 0, z: 20.5, dx: 1, dz: 0, force: 1 }, multi),
    true,
    'accepts at 0.15s',
  );
  assert.equal(
    ro.kick(0.3, { id: 'kc', x: 0, z: 40.5, dx: 1, dz: 0, force: 1 }, multi),
    true,
    '3rd overlapping kick',
  );
  const resMulti = runSteps(ro, multi, 0.35, 3, 0.05);
  assert.ok(resMulti.maxMarkers <= 12, 'markers capped at 12');
  assert.ok(resMulti.falls.length < 24, 'shared propagation budget limits overlapping events');
  assert.equal(new Set(resMulti.falls.map((f) => f.id)).size, resMulti.falls.length, 'no repeated visits');

  // Overlapping kicks on same cluster never fall a prop twice
  const rSame = new Rumble(11);
  rSame.kick(0, { id: 'k1', x: 0, z: 0.5, dx: 1, dz: 0, force: 1 }, single);
  rSame.update(0.05, single);
  rSame.kick(0.2, { id: 'k2', x: 0, z: 0.5, dx: 1, dz: 0, force: 1 }, single);
  const resSame = runSteps(rSame, single, 0.25, 2.5, 0.05);
  assert.equal(
    new Set(resSame.falls.map((f) => f.id)).size,
    resSame.falls.length,
    'no double falls on overlap',
  );
}

// 6. Determinism under prop reordering & seed sensitivity
{
  const base = Array.from({ length: 18 }, (_, i) =>
    prop(`d${i}`, 1.5 + (i % 6) * 1.6, ((i / 6) | 0) * 1.5 - 1.5),
  );
  const rotate = (arr, k) => arr.slice(k % arr.length).concat(arr.slice(0, k % arr.length));
  const rA = new Rumble(42),
    rB = new Rumble(42),
    rC = new Rumble(99);
  const hit = { id: 's', x: 0, z: 0, dx: 1, dz: 0, force: 0.95 };
  rA.kick(0, hit, base);
  rB.kick(0, hit, [...base].reverse());
  rC.kick(0, hit, base);
  const histA = [],
    histB = [],
    histC = [];
  for (let i = 1; i <= 50; i++) {
    const t = +(i * 0.05).toFixed(2);
    histA.push(rA.update(t, base));
    histB.push(rB.update(t, rotate(base, i * 5)));
    histC.push(rC.update(t, base));
  }
  assert.deepStrictEqual(histA, histB, 'bit-identical under prop reordering');
  assert.notDeepStrictEqual(histA, histC, 'different seed varies deterministic wobble');
}

// 7. Resource limits (>160 props & sustained bursts)
{
  const big = Array.from({ length: 220 }, (_, i) =>
    prop(`g${String(i).padStart(3, '0')}`, (i % 22) * 1.5, ((i / 22) | 0) * 1.5),
  );
  const r = new Rumble('party-seed');
  let maxMarkers = 0;
  for (let i = 0; i < 60; i++) {
    const t = +(i * 0.2).toFixed(2);
    r.kick(t, { id: `hit-${i}`, x: (i % 10) * 2, z: (i % 5) * 2, dx: 1, dz: 0.2, force: 0.95 }, big);
    const out = r.update(+(t + 0.05).toFixed(2), big);
    maxMarkers = Math.max(maxMarkers, out.markers.length);
    for (const f of out.falls) {
      assert.ok(Number.isFinite(f.scale) && f.scale > 0 && f.depth >= 1 && f.depth <= 4);
    }
  }
  assert.ok(maxMarkers <= 12, 'never exceeds 12 active markers under burst load');
}

console.log('All Rumble tests passed.');
