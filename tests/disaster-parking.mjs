// Parking runs through the real driver, handbrake, traffic and scoring loop.
import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { machinePlans } from '../src/rigLinks.js';

function setup(n = 1) {
  const s = new Simulation(
    276,
    Array.from({ length: n }, (_, i) => i),
    {},
    null,
    123,
  );
  const q = s.q,
    crew = Object.values(q.crew);
  for (const b of crew) {
    s.join(b, { kit: machinePlans[4][1], mutation: 5 });
    Object.assign(b, { x: 0, z: 0, ride: true });
  }
  const tick = (dt = 1 / 30) => s.step(dt);
  return {
    s,
    crew,
    get parking() {
      return q.game.parking;
    },
    tick,
    input: (id, data) => s.input(id, data),
    read: (id) => crew[id].meter,
  };
}
function place(b, p, dx = 0, dz = 0, vx = 0, vz = 0) {
  Object.assign(b, { x: p.x + dx, z: p.z + dz, vx, vz });
}
function run(sim, dt, seconds, before, after) {
  for (let i = 0; i < Math.ceil(seconds / dt - 1e-6); i++) {
    before?.(i);
    sim.tick(dt);
    after?.((i + 1) * dt);
  }
}
for (const dt of [1 / 60, 1 / 30, 0.04]) {
  // Simultaneous contenders at slightly different points inside one stripe.
  const sim = setup(3),
    start = sim.parking;
  const line = () => sim.crew.forEach((b, i) => place(b, start, 1.8 * (i - 1), i === 1 ? 1.25 : -1));
  run(sim, dt, 1.26, line, (t) => {
    if (t < 1.26 - 1e-9) assert.equal(sim.s.q.progress, 0, 'awarded early');
  });
  const scores = sim.crew.map((b) => b.meter);
  assert.equal(
    scores.reduce((a, b) => a + b),
    1,
    'only one point per spot',
  );
  assert.ok(
    sim.crew.every((b) => !b.stopped),
    'old progress carried forward',
  );
  assert.notDeepEqual(sim.parking, start);
  run(sim, dt, 1.5, line);
  assert.deepEqual(
    sim.crew.map((b) => b.meter),
    scores,
    'old stripe is now closed',
  );
  const other = setup(3);
  for (const i of [1, 2, 1]) {
    const spot = other.parking;
    run(other, dt, 1.37, () => place(other.crew[i], spot));
    assert.notDeepEqual(other.parking, spot);
  }
  assert.deepEqual(
    other.crew.map((b) => b.meter),
    [0, 2, 1],
  );

  // Leaving the radius, getting out, dying, or being knocked away all cancel a hold.
  for (const event of ['outside', 'dismount', 'ghost', 'impact', 'relocation']) {
    const c = setup(),
      b = c.crew[0],
      p = c.parking;
    run(c, dt, 0.85, () => place(b, p, 2.8));
    assert.ok(b.stopped > 0.8);
    place(b, p, event === 'outside' ? 3.36 : 0, 0, event === 'impact' ? 8 : 0);
    if (event === 'ghost') b.ghost = true;
    if (event === 'dismount') b.ride = false;
    if (event === 'relocation') c.s.q.game.clock = c.s.t;
    c.tick(dt);
    assert.ok(!b.stopped, event + ' should interrupt the hold');
    b.ride = true;
    b.ghost = false;
    const back = c.parking;
    run(c, dt, 0.8, () => place(b, back));
    assert.equal(c.read(0), 0, event + ' cannot keep previous credit');
    run(c, dt, 0.55, () => place(b, back));
    assert.equal(c.read(0), 1, event + ' can start a fresh hold');
  }
  const car = setup(),
    b = car.crew[0],
    spot = car.parking;
  run(car, dt, 1.4, () => place(b, spot, 0, 0, 3.2));
  assert.equal(car.read(0), 0, 'rolling through');
  run(car, dt, 1.4, () => place(b, spot, 0, 0, 1.2, 0.9));
  assert.equal(car.read(0), 1, 'drifting below threshold');
  const slow = setup(),
    d = slow.crew[0],
    zone = slow.parking;
  place(d, zone, 0, 0, 3.2);
  run(slow, dt, 2.4, () => {
    d.x = zone.x;
    d.z = zone.z;
  });
  assert.equal(slow.read(0), 1, 'coasting in neutral should eventually stop');
  const brake = setup(),
    u = brake.crew[0],
    target = brake.parking;
  run(brake, dt, 1.35, (i) => {
    place(u, target, 0.5, 0.5, i % 5 ? 0 : 3.6, -0.8);
    brake.input(0, { buttons: i < 3 ? 1 : 0, x: 0, y: 1 });
  });
  assert.equal(brake.read(0), 1, 'handbrake absorbs small impacts while holding');
  assert.ok(Math.abs(u.brake - (dt + 1.6)) < 1e-6, 'repeated taps during cooldown do not extend the brake');
}
console.log('Parking passed • 60, 30, 25 Hz • ties, exit, ghosts, collisions, handbrake, relocation');
