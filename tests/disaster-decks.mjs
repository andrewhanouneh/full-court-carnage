import assert from 'node:assert/strict';
import { walkDeck, decks } from '../src/disasterDeck.js';
import { Simulation } from '../src/disasterSim.js';
import { machinePlans } from '../src/rigLinks.js';
import { body } from '../src/disasterSpace.js';
import { wear, world } from '../src/scrap.js';

const near = (v, k) => assert.ok(Math.abs(v - k) < 1e-6, v + ' should equal ' + k);
const roof = (id = 0, yaw = 0) => ({
  ...body(),
  id,
  heading: yaw,
  halfWidth: 1.6,
  halfLength: 2.3,
  height: 2,
});
for (const dt of [0.016, 0.02, 0.04, 0.05]) {
  const b = { ...body(), id: 4 };
  const carrier = roof(),
    spare = roof(1);
  const list = [roof(4), spare, carrier];
  const step = (jump = false) => walkDeck(b, list, dt, jump);
  assert(!step());
  b.h = 1.6;
  b.v = 5;
  assert(!step());
  b.h = 0.5;
  b.v = -5;
  assert(!step());
  b.h = 1.95;
  b.v = -6;
  assert(step());
  assert.equal(b.deck.id, 0);
  near(b.h, 2);
  near(b.v, 0);
  carrier.x = 0.4;
  carrier.h = dt;
  assert(step());
  near(b.x, 0.4);
  near(b.h, 2 + dt);
  b.z += 0.9;
  assert(step());
  carrier.heading = Math.PI / 2;
  assert(step());
  near(b.x, 1.3);
  near(b.z, 0);
  carrier.heading = Math.PI - 0.01;
  assert(step());
  carrier.heading = -Math.PI + 0.01;
  assert(step());
  near(b.z, -0.9 * Math.cos(0.01));
  const prev = [b.x, b.z, b.h];
  for (let i = 0; i < 400; i++) assert(step());
  assert.deepEqual([b.x, b.z, b.h], prev);
  carrier.x += 40 * dt;
  b.vx = 2;
  assert(!step(true));
  near(b.vx, 20);
  near(b.v, 8.5);
  assert.equal(b.deck, null);
  const u = { ...body(0, 1.96), id: 3, h: 2.95, v: -6 };
  const high = roof(2);
  high.height = 3;
  assert(walkDeck(u, [high], dt, false));
  assert.equal(u.deck.id, 2);
  u.z += 0.5;
  assert(!walkDeck(u, [high], dt, false));
  assert.equal(u.deck, null);
  u.z = 0;
  u.v = -5;
  u.h = 2.96;
  assert(walkDeck(u, [high], dt, false));
  high.z += 15;
  assert(!walkDeck(u, [high], dt, false));
  near(u.z, 0);
  near(u.vz, 0);
  u.z = 15;
  u.v = -4;
  u.h = 2.98;
  assert(walkDeck(u, [high], dt, false));
  assert(!walkDeck(u, [], dt, false));
}

for (const mode of [293, 294]) {
  const s = new Simulation(mode, [0, 1, 2], { world: 1 }, null, 340);
  const q = s.q,
    [a, b, c] = Object.values(q.crew);
  for (const v of [a, b, c]) {
    s.join(v, { kit: machinePlans[4][1], mutation: v === b ? 4 : 2 });
    Object.assign(v, body(0, 0), { ride: v === a, shield: 20, park: null });
  }
  q.mobs = [];
  q.pickups = [];
  q.props = [];
  // Land on a moving flight deck and launch with a real jump command.
  b.h = c.h = 2;
  b.v = c.v = -5;
  for (let i = 0; i < 8; i++) s.step(0.025);
  assert.equal(b.deck?.owner, 0);
  assert.equal(c.deck, undefined, 'non-gravity player');
  assert.equal(b.deck.id, 1);
  // The carrier now leans and settles on its springs. Check the moving
  // deck in its own frame, including the 27cm platform.
  assert(Math.abs(b.h-a.h-1.29)<.02)
  near(b.h,world(a,0).h+.27)
  const localX=b.deck.lx, localZ=b.deck.lz
  for (let i = 0; i < 10; i++) {
    s.input(0, { x: 0.9, y: 0 });
    s.step(0.025);
  }
  assert.ok(a.x > 0.15);
  const at=world(a,0)
  near(b.x-at.x,Math.cos(at.angle)*localX+Math.sin(at.angle)*localZ)
  near(b.z-at.z,Math.cos(at.angle)*localZ-Math.sin(at.angle)*localX)
  near(b.h,at.h+.27)
  s.input(1, { buttons: 8 });
  s.step(0.025);
  assert.ok(!b.deck && b.v >= 8.5 && b.vx > 0);
  Object.assign(b, body(a.x, a.z), { v: -5, h: a.h + 1.23 });
  decks(s, 0.025);
  assert.equal(b.deck.id, 1);
  wear(s, a, 0, 200);
  decks(s, 0.025);
  assert.ok(!b.deck);
}
console.log(
  'Deck physics passed • four tick rates, stable edges, launch, wrap, teleport, driver and module loss, standard and Zombies',
);
