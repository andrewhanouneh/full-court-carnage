// court-routes.test.js
// Synthetic verification suite for CourtRoutes (computer-controlled AI pilot).

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { CourtRoutes } from '../src/courtRoutes.js';

function segmentClear(a, b, canStand, step = 0.25) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(2, Math.ceil(dist / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!canStand(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

function walkPilot(routes, start, goal, canStand, { stepSize = 0.9, maxSteps = 120, arrive = 0.45 } = {}) {
  let pos = { x: start.x, z: start.z };
  const trail = [{ x: pos.x, z: pos.z }];
  let totalDist = 0;
  for (let s = 0; s < maxSteps; s++) {
    if (Math.hypot(goal.x - pos.x, goal.z - pos.z) <= arrive) break;
    const wp = routes.steer(pos, goal);
    assert.equal(typeof wp.x, 'number');
    assert.equal(typeof wp.z, 'number');
    assert.ok(Number.isFinite(wp.x) && Number.isFinite(wp.z), 'waypoint must be finite');
    assert.ok(canStand(wp.x, wp.z), `waypoint (${wp.x}, ${wp.z}) must be walkable`);
    if (canStand(pos.x, pos.z)) {
      assert.ok(segmentClear(pos, wp, canStand, 0.28), 'waypoint must be line-walkable from pos');
    }
    const d = Math.hypot(wp.x - pos.x, wp.z - pos.z);
    if (d <= 1e-6) break;
    const move = Math.min(stepSize, d);
    pos = {
      x: pos.x + ((wp.x - pos.x) / d) * move,
      z: pos.z + ((wp.z - pos.z) / d) * move,
    };
    totalDist += move;
    trail.push({ x: pos.x, z: pos.z });
  }
  return { pos, trail, totalDist };
}

// 1. Unobstructed straight path & reference isolation
{
  const canStand = () => true;
  const routes = new CourtRoutes(-20, 20, -20, 20, canStand, 1.1);
  const pos = { x: -8.3, z: -4.2 };
  const goal = { x: 11.7, z: 9.4 };
  const wp = routes.steer(pos, goal);
  assert.deepStrictEqual(wp, { x: 11.7, z: 9.4 });
  assert.notStrictEqual(wp, goal, 'must not return caller goal reference');
  wp.x = 999;
  const wp2 = routes.steer(pos, goal);
  assert.deepStrictEqual(wp2, { x: 11.7, z: 9.4 }, 'internal state must not alias returned object');
}

// 2. U-detour around a deep pocket barrier
{
  const canStand = (x, z) => {
    const backWall = x >= 2 && x <= 4 && z >= -6 && z <= 6;
    const topWing = x >= -6 && x <= 4 && z >= 4.5 && z <= 6;
    const botWing = x >= -6 && x <= 4 && z >= -6 && z <= -4.5;
    return !(backWall || topWing || botWing);
  };
  const routes = new CourtRoutes(-15, 15, -15, 15, canStand, 1.0);
  const start = { x: 0, z: 0 };
  const goal = { x: 10, z: 0 };

  const first = routes.steer(start, goal);
  assert.ok(first.x < start.x, `pilot must initially back out of U pocket, got x=${first.x}`);
  const run = walkPilot(routes, start, goal, canStand, { maxSteps: 90 });
  assert.ok(Math.hypot(run.pos.x - goal.x, run.pos.z - goal.z) <= 0.45, 'pilot must reach goal around U');
  assert.ok(
    run.trail.some((p) => p.x < -6),
    'pilot must exit open rear of U',
  );
}

// 3. Dynamic arena opening after invalidate() + walkability caching
{
  let doorOpen = false;
  let probes = 0;
  const canStand = (x, z) => {
    probes++;
    const centerPillar = x >= -1 && x <= 1 && z >= -1 && z <= 1;
    if (centerPillar) return false;
    const breach = doorOpen && z >= 1.8 && z <= 4.6;
    const wall = x >= -1 && x <= 1 && z >= -15 && z <= 10 && !breach;
    return !wall;
  };
  const routes = new CourtRoutes(-15, 15, -15, 15, canStand, 1.0);
  const start = { x: -8, z: 0 };
  const goal = { x: 8, z: 0 };

  const closedRun = walkPilot(routes, start, goal, canStand, { maxSteps: 90 });
  assert.ok(Math.hypot(closedRun.pos.x - goal.x, closedRun.pos.z - goal.z) <= 0.45);
  assert.ok(Math.max(...closedRun.trail.map((p) => p.z)) > 10, 'must take outer detour while sealed');

  const beforeRepeat = probes;
  const wpRepeat = routes.steer(start, goal);
  const repeatCalls = probes - beforeRepeat;
  assert.ok(wpRepeat.z > 0 && repeatCalls < 80, `repeat steer should reuse cached grid (got ${repeatCalls})`);

  // Break open wall and invalidate graph
  doorOpen = true;
  routes.invalidate();

  const openRun = walkPilot(routes, start, goal, canStand, { maxSteps: 90 });
  assert.ok(Math.hypot(openRun.pos.x - goal.x, openRun.pos.z - goal.z) <= 0.45);
  assert.ok(Math.max(...openRun.trail.map((p) => p.z)) < 6.5, 'must route through newly opened breach');
  assert.ok(openRun.totalDist < closedRun.totalDist - 8, 'breach path must be substantially shorter');
}

// 4. Diagonal narrow gap: strictly no corner cutting
{
  const makePinch = (sealBottom) => (x, z) => {
    const wallA = x >= 4.8 && x <= 6.2 && z >= (sealBottom ? 0 : 2.0) && z <= 6.2;
    const wallB = x >= 5.8 && x <= 7.2 && z >= 5.8 && z <= 12.0;
    return !(wallA || wallB);
  };

  // 4a: Detour exists around bottom; pilot must not squeeze diagonally through (6, 6)
  const canStandDetour = makePinch(false);
  assert.equal(canStandDetour(5.5, 6.5), true);
  assert.equal(canStandDetour(6.5, 5.5), true);
  assert.equal(canStandDetour(5.5, 5.5), false);
  assert.equal(canStandDetour(6.5, 6.5), false);

  const detourRoutes = new CourtRoutes(0, 12, 0, 12, canStandDetour, 1.0);
  const runDetour = walkPilot(detourRoutes, { x: 4.5, z: 7.5 }, { x: 7.5, z: 4.5 }, canStandDetour, {
    maxSteps: 60,
  });
  assert.ok(
    Math.hypot(runDetour.pos.x - 7.5, runDetour.pos.z - 4.5) <= 0.45,
    'must reach goal via legal detour',
  );
  assert.ok(
    Math.min(...runDetour.trail.map((p) => p.z)) < 2.0,
    'must route around bottom, not cut diagonal pinch',
  );

  // 4b: Sealed diagonal pinch separates components completely
  const canStandSealed = makePinch(true);
  const sealedRoutes = new CourtRoutes(0, 12, 0, 12, canStandSealed, 1.0);
  const runSealed = walkPilot(sealedRoutes, { x: 4.5, z: 7.5 }, { x: 7.5, z: 4.5 }, canStandSealed, {
    maxSteps: 30,
  });
  assert.ok(
    runSealed.trail.every((p) => p.x < 6.0),
    'pilot must never cross sealed diagonal pinch',
  );
}

// 5. Start/end just inside obstacles & target outside map
{
  const canStand = (x, z) => {
    const midBlock = x >= -3 && x <= 3 && z >= -3 && z <= 3;
    const cornerBlock = x >= 18 && z >= 18;
    return !(midBlock || cornerBlock);
  };
  const routes = new CourtRoutes(-20, 20, -20, 20, canStand, 1.0);

  // Start just inside obstacle
  const wpExit = routes.steer({ x: -2.6, z: 0 }, { x: 8, z: 0 });
  assert.ok(canStand(wpExit.x, wpExit.z), 'must exit obstacle onto closest walkable cell');
  const recovered = walkPilot(routes, wpExit, { x: 8, z: 0 }, canStand, { maxSteps: 40 });
  assert.ok(Math.hypot(recovered.pos.x - 8, recovered.pos.z - 0) <= 0.45);

  // Goal just inside obstacle
  const wpNear = routes.steer({ x: -10, z: 0 }, { x: -2.6, z: 0 });
  assert.ok(canStand(wpNear.x, wpNear.z), 'must snap obstructed goal to closest reachable cell');
  assert.ok(wpNear.x < -3, 'snapped goal must remain on near walkable side');

  // Target far outside map (with clamped corner itself inside a border block)
  const outGoal = { x: 85, z: 90 };
  const wpOut = routes.steer({ x: 0, z: -10 }, outGoal);
  assert.ok(
    wpOut.x >= -20 && wpOut.x <= 20 && wpOut.z >= -20 && wpOut.z <= 20,
    'waypoint must stay in bounds',
  );
  assert.ok(canStand(wpOut.x, wpOut.z), 'out-of-map target must steer to walkable in-bounds cell');
  const outRun = walkPilot(routes, { x: 0, z: -10 }, outGoal, canStand, { maxSteps: 60 });
  assert.ok(outRun.pos.x > 16 && outRun.pos.z > 16, 'pilot should approach closest reachable border cell');
}

// 6. Unreachable component fallback + cached component fast-path
{
  let probes = 0;
  const canStand = (x, _z) => {
    probes++;
    return !(x >= -1.2 && x <= 1.2);
  };
  const routes = new CourtRoutes(-20, 20, -20, 20, canStand, 1.0);
  const run1 = walkPilot(routes, { x: -10, z: -6 }, { x: 12, z: 8 }, canStand, { maxSteps: 40 });
  assert.ok(
    run1.trail.every((p) => p.x < -1.2),
    'must never cross solid dividing wall',
  );
  assert.ok(Math.hypot(run1.pos.x - -1.5, run1.pos.z - 8) < 1.5, 'must settle at closest reachable cell');

  const beforeSecond = probes;
  const wpSecond = routes.steer({ x: -14, z: 4 }, { x: 15, z: -5 });
  assert.ok(wpSecond.x < -1.2 && canStand(wpSecond.x, wpSecond.z));
  assert.ok(probes - beforeSecond < 120, 'second unreachable query should leverage cached component');
}

// 7. Full -100..100 arena: 30,000 cell cap, 7 AI pilots performance & determinism
{
  const arenaCanStand = (x, z) => {
    // Irregular octagonal court floor
    if (Math.abs(x) + Math.abs(z) > 165) return false;
    // Four symmetrical court stanchions / pillars
    if (Math.abs(Math.abs(x) - 35) <= 4 && Math.abs(Math.abs(z) - 28) <= 4) return false;
    // Midcourt zombie barricade with two doorways at z in [-55..-45] and [45..55]
    if (Math.abs(x) <= 2.5 && Math.abs(z) <= 85 && !(Math.abs(Math.abs(z) - 50) <= 5)) return false;
    // Sealed locker room bunker in NE corner (unreachable component)
    const bunkerWest = x >= 70 && x <= 74 && z >= 70;
    const bunkerSouth = z >= 70 && z <= 74 && x >= 70;
    if (bunkerWest || bunkerSouth) return false;
    return true;
  };

  // Verify 30,000 cell cap when spacing=1.1 on 200x200 (naive 182x182 = 33,124 > 30,000)
  const probedCells = new Set();
  const capProbe = (x, z) => {
    probedCells.add(`${Math.round(x * 1000)},${Math.round(z * 1000)}`);
    return arenaCanStand(x, z);
  };
  const capRoutes = new CourtRoutes(-100, 100, -100, 100, capProbe, 1.1);
  // Trigger a full component scan targeting the sealed bunker
  const capWp = capRoutes.steer({ x: -60, z: -20 }, { x: 85, z: 85 });
  assert.ok(arenaCanStand(capWp.x, capWp.z));
  assert.ok(probedCells.size <= 30000, `grid cell cap exceeded: probed ${probedCells.size} cells`);

  // Seven computer-controlled AI pilots sharing one CourtRoutes instance
  const runSevenPilots = () => {
    const routes = new CourtRoutes(-100, 100, -100, 100, arenaCanStand, 1.1);
    const pilots = [
      { pos: { x: -70, z: -60 }, goal: { x: 65, z: 50 } },
      { pos: { x: -50, z: 10 }, goal: { x: 55, z: -15 } },
      { pos: { x: 60, z: -70 }, goal: { x: -65, z: 65 } },
      { pos: { x: -20, z: -80 }, goal: { x: -20, z: 80 } },
      { pos: { x: 40, z: 20 }, goal: { x: 85, z: 85 } }, // unreachable sealed bunker
      { pos: { x: -85, z: 45 }, goal: { x: 140, z: -120 } }, // target outside map
      { pos: { x: 25, z: -40 }, goal: { x: 50, z: -40 } }, // unobstructed straight shot
    ];
    const trace = [];
    const t0 = performance.now();
    for (let tick = 0; tick < 60; tick++) {
      for (let i = 0; i < pilots.length; i++) {
        const p = pilots[i];
        const wp = routes.steer(p.pos, p.goal);
        assert.ok(wp.x >= -100 && wp.x <= 100 && wp.z >= -100 && wp.z <= 100);
        assert.ok(arenaCanStand(wp.x, wp.z), `pilot ${i} tick ${tick} received blocked waypoint`);
        trace.push(wp.x, wp.z);
        const d = Math.hypot(wp.x - p.pos.x, wp.z - p.pos.z);
        if (d > 1e-6) {
          const step = Math.min(1.2, d);
          p.pos = {
            x: p.pos.x + ((wp.x - p.pos.x) / d) * step,
            z: p.pos.z + ((wp.z - p.pos.z) / d) * step,
          };
        }
      }
    }
    const elapsedMs = performance.now() - t0;
    return { trace, elapsedMs };
  };

  const runA = runSevenPilots();
  const runB = runSevenPilots();
  assert.deepStrictEqual(runA.trace, runB.trace, 'planner must be strictly deterministic');
  assert.ok(
    runA.elapsedMs < 1000,
    `7 pilots x 60 ticks exceeded latency budget: ${runA.elapsedMs.toFixed(1)}ms`,
  );
}

console.log('All CourtRoutes synthetic tests passed.');
