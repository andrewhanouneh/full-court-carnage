import assert from 'node:assert/strict';

import { Simulation } from '../src/disasterSim.js';
import { machinePlans, appendMount, removeMount } from '../src/rigLinks.js';
import { board, crewStation } from '../src/disasterRig.js';
import { team } from '../src/disasterSpace.js';

const ALL = [1, 2, 3, 4, 5, 6, 7];

function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return (n) => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) % n;
  };
}

function harness(setup, initN, tag) {
  assert.ok(Number.isInteger(initN) && initN >= 1 && initN <= 8);
  const g = setup(initN);
  let seats = initN;
  const on = new Set(ALL);
  const movedOff = new Set();
  let seated = new Set();
  let step = 0;

  function verify(op, eject = false) {
    const ctx = `${tag}#${step}:${op}`;
    const c = g.count();
    assert.ok(Number.isInteger(c) && c >= 0 && c <= 8, `${ctx} invalid count ${c}`);
    assert.equal(c, seats, `${ctx} seat count mismatch`);

    const list = g.riders();
    assert.ok(Array.isArray(list), `${ctx} riders must be array`);
    assert.ok(list.length <= c && list.length <= 7, `${ctx} riders exceed capacity`);

    const ids = new Set();
    const slots = new Set();
    for (const r of list) {
      assert.ok(r && typeof r === 'object', `${ctx} invalid rider entry`);
      assert.ok(Number.isInteger(r.id) && r.id >= 1 && r.id <= 7, `${ctx} bad id ${r.id}`);
      assert.ok(on.has(r.id), `${ctx} offline rider ${r.id} aboard`);
      assert.ok(!ids.has(r.id), `${ctx} duplicate rider id ${r.id}`);
      ids.add(r.id);

      assert.ok(Number.isInteger(r.slot) && r.slot >= 0 && r.slot < c, `${ctx} bad slot ${r.slot}`);
      assert.ok(!slots.has(r.slot), `${ctx} duplicate slot ${r.slot}`);
      slots.add(r.slot);

      assert.ok(Number.isFinite(r.x) && Number.isFinite(r.z), `${ctx} non-finite coords`);
    }

    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const d = Math.hypot(list[a].x - list[b].x, list[a].z - list[b].z);
        assert.ok(d > 1e-6, `${ctx} indistinct seat coords for ${list[a].id},${list[b].id}`);
      }
    }

    if (eject) {
      assert.equal(ids.size, seats, `${ctx} post-eject cardinality`);
      for (const id of ids) assert.ok(seated.has(id), `${ctx} unexpected rider ${id} after eject`);
      seated = ids;
    } else {
      assert.equal(ids.size, seated.size, `${ctx} rider cardinality mismatch`);
      for (const id of ids) assert.ok(seated.has(id), `${ctx} rider set mismatch ${id}`);
    }
    return list;
  }

  function tick(op = 'advance', eject = false) {
    ticks++;
    step++;
    g.advance();
    return verify(op, eject);
  }

  function move() {
    for (const i of ALL) {
      if (!on.has(i)) movedOff.add(i);
      else movedOff.delete(i);
    }
    g.move();
    return tick('move');
  }

  verify('init');

  return {
    get seats() {
      return seats;
    },
    get seated() {
      return seated;
    },
    get on() {
      return on;
    },
    tick: () => tick('advance'),
    move,
    board(i) {
      assert.ok(on.has(i), `${tag} test bug: board(${i}) while offline`);
      if (movedOff.has(i)) move();
      if (!seated.has(i) && seated.size < seats) seated.add(i);
      g.board(i);
      return tick(`board(${i})`);
    },
    leave(i) {
      seated.delete(i);
      g.leave(i);
      return tick(`leave(${i})`);
    },
    add() {
      if (seats < 8) seats++;
      g.add();
      return tick('add');
    },
    cut(k) {
      assert.ok(Number.isInteger(k) && k >= 0 && k < seats, `${tag} invalid cut(${k})`);
      seats--;
      const eject = seated.size > seats;
      g.cut(k);
      return tick(`cut(${k})`, eject);
    },
    online(i, flag) {
      if (flag) on.add(i);
      else {
        on.delete(i);
        seated.delete(i);
      }
      g.online(i, flag);
      return tick(`online(${i},${flag})`);
    },
  };
}

function testBoundaries(setup) {
  const h = harness(setup, 1, 'bounds');
  h.leave(1);
  h.board(1);
  h.board(1);
  h.board(2);
  h.cut(0);
  h.board(1);
  h.add();
  h.board(2);
  h.leave(2);
  h.leave(2);
  for (let k = 0; k < 9; k++) h.add();
  assert.equal(h.seats, 8);
  for (const i of ALL) h.board(i);
  h.add();
}

function testShiftAndEject(setup) {
  const h = harness(setup, 5, 'shift');
  h.board(1);
  h.board(2);
  h.board(3);
  h.cut(0);
  h.cut(1);
  h.cut(2);
  const dropped = [1, 2, 3].find((i) => !h.seated.has(i));
  assert.ok(dropped !== undefined);
  h.board(dropped);
  h.add();
  h.board(dropped);
  h.cut(0);
  h.cut(0);
  h.cut(0);
  h.add();
  h.add();
  h.board(4);
  h.board(5);
}

function testRapidDamageAndChurn(setup) {
  const h = harness(setup, 8, 'rapid');
  for (const i of ALL) h.board(i);
  for (const k of [0, 3, 0, 4, 1, 0, 1, 0]) h.cut(k);
  assert.equal(h.seats, 0);
  for (const i of ALL) {
    h.add();
    h.board(i);
    h.add();
    h.cut(0);
  }
  assert.equal(h.seated.size, 7);
  for (const i of [1, 3, 5, 7]) h.leave(i);
  h.cut(0);
  h.cut(0);
  h.cut(3);
  h.add();
  h.add();
  h.add();
  for (const i of [1, 3, 5, 7]) h.board(i);
  for (let r = 0; r < 4; r++) {
    h.leave(1);
    h.cut(h.seats - 1);
    h.add();
    h.board(1);
  }
}

function testDisconnects(setup) {
  const h = harness(setup, 4, 'disc');
  for (const i of [1, 2, 3, 4]) h.board(i);
  h.online(2, false);
  h.board(5);
  h.online(2, true);
  h.board(2);
  h.leave(1);
  h.board(2);
  h.online(6, false);
  h.move();
  h.online(6, true);
  h.leave(3);
  h.board(6);
  h.online(4, false);
  h.cut(0);
  h.online(2, false);
  h.online(5, false);
  h.online(6, false);
  h.cut(0);
  h.add();
  h.add();
  h.move();
  for (const i of [2, 4, 5, 6]) h.online(i, true);
  h.move();
  for (const i of [2, 4, 5, 6]) h.board(i);
}

function testAllSevenInMotion(setup) {
  const h = harness(setup, 7, 'motion7');
  for (const i of ALL) h.board(i);
  for (let t = 0; t < 3; t++) {
    h.move();
    h.tick();
  }
  h.add();
  h.move();
  h.cut(0);
  h.move();
  h.cut(3);
  const out = ALL.find((i) => !h.seated.has(i));
  assert.ok(out !== undefined);
  h.move();
  h.add();
  h.move();
  h.board(out);
  for (const i of [2, 4, 6]) h.leave(i);
  h.move();
  for (const i of [2, 4, 6]) h.board(i);
  h.move();
  h.online(1, false);
  h.online(7, false);
  h.move();
  h.cut(0);
  h.move();
  h.add();
  h.online(1, true);
  h.online(7, true);
  h.move();
  h.board(1);
  h.board(7);
  h.move();
}

function testDeterministicStress(setup) {
  const runs = [
    [101, 1, 140],
    [202, 3, 140],
    [303, 7, 140],
    [404, 8, 140],
  ];
  for (const [seed, initN, steps] of runs) {
    const next = makeRng(seed);
    const h = harness(setup, initN, `fuzz_${seed}_n${initN}`);
    for (let s = 0; s < steps; s++) {
      const op = next(100);
      const onlineIds = ALL.filter((i) => h.on.has(i));
      if (op < 26 && onlineIds.length) {
        h.board(onlineIds[next(onlineIds.length)]);
      } else if (op < 42 && onlineIds.length) {
        h.leave(onlineIds[next(onlineIds.length)]);
      } else if (op < 56) {
        h.add();
      } else if (op < 74 && h.seats > 0) {
        const mode = next(3);
        const k = mode === 0 ? 0 : mode === 1 ? h.seats - 1 : next(h.seats);
        h.cut(k);
        if (next(5) === 0 && h.seats > 0) h.cut(next(h.seats));
        if (next(6) === 0 && h.seats > 0) h.cut(0);
      } else if (op < 85) {
        h.move();
      } else if (op < 95) {
        const id = next(7) + 1;
        h.online(id, !h.on.has(id));
      } else {
        h.tick();
      }
    }
    for (const i of ALL) if (!h.on.has(i)) h.online(i, true);
    while (h.seats < 7) h.add();
    h.move();
    for (const i of ALL) if (!h.seated.has(i)) h.board(i);
    assert.equal(h.seated.size, 7);
    h.move();
  }
}

function exercise(setup) {
  testBoundaries(setup);
  testShiftAndEject(setup);
  testRapidDamageAndChurn(setup);
  testDisconnects(setup);
  testAllSevenInMotion(setup);
  testDeterministicStress(setup);
}

// Drive real ride and seat logic in isolation. Structural removals deliberately
// compact mount indices, just as cutting branches in the field editor does.
let ticks = 0;
function setup(n) {
  const s = new Simulation(294, [0, ...ALL], {}, null, 441),
    q = s.q;
  for (const b of team(q)) {
    s.join(b, { kit: machinePlans[b.id ? 1 : 7][1] });
    b.ride = b.id === 0;
  }
  const u = q.crew[0],
    r = u.rig;
  const positions = r.pose.filter((_, i) => r.kit[i] === 25);
  const slots = () => r.kit.flatMap((k, i) => (k === 25 ? [i] : []));
  function cut(k) {
    const i = slots()[k];
    removeMount(r, i);
    r.health.splice(i, 1);
  }
  while (slots().length > n) cut(n);
  function nearby(b) {
    b.x = u.x + 0.3;
    b.z = u.z + 0.4;
    b.ride = false;
  }
  return {
    count: () => slots().length,
    riders: () =>
      team(q)
        .filter((b) => b.seat === u.id)
        .map(({ id, x, z, seatMount }) => ({ id, x, z, slot: slots().indexOf(seatMount) })),
    board(i) {
      const b = q.crew[i];
      if (b.seat != null) return;
      nearby(b);
      board(s, b);
    },
    leave(i) {
      const b = q.crew[i];
      if (b.seat != null) board(s, b);
    },
    online(i, on) {
      const b = q.crew[i];
      b.left = !on;
      b.seat = null;
      if (on) nearby(b);
    },
    move() {
      u.x = Math.sin(s.t * 2) * 16;
      u.z = Math.cos(s.t * 3) * 14;
      r.heading += 0.65;
      for (const b of team(q)) if (b !== u && b.seat == null) nearby(b);
    },
    cut,
    add() {
      const p = positions.find(
        (pos) =>
          !r.pose.includes(pos) && !slots().some((i) => r.pose[i][0] === pos[0] && r.pose[i][1] === pos[1]),
      );
      if (p) {
        appendMount(r, 25, p);
        r.health.push(100);
      }
    },
    advance() {
      s.t += 0.025;
      for (const b of team(q)) if (b.seat != null) crewStation(s, b, {}, 0, 0.025);
    },
  };
}
exercise(setup);
console.log(
  'Crew stations passed',
  ticks,
  'host ticks, compaction, simultaneous riders, reconnect, rapid damage',
);
