// Focused host-side rules tests. End-to-end peer, rendering and ordinary
// playthrough coverage live in the companion scripts.
import assert from 'node:assert/strict';
import { salvage, collectTax, arrange, impound, shadow, ignite, kitchen } from '../src/disasterOvertime.js';
import { Simulation } from '../src/disasterSim.js';
import { hurt, haunt, fuse } from '../src/disasterCombat.js';
import { construct, civicTick } from '../src/disasterStory.js';
import {
  civilization,
  snapshotCity,
  cityFile,
  exportCity,
  importCity,
  loadCity,
  saveCity,
  swapCity,
} from '../src/disasterSave.js';
import { layout, cleanField, fieldTick } from '../src/disasterGrounds.js';
import { team, body, dist, mark, block } from '../src/disasterSpace.js';
import { director } from '../src/disasterHorde.js';
import { board, service, crewStation, launch, bind } from '../src/disasterRig.js';
import { partyExtras, install, fortFor } from '../src/disasterRules.js';
import { machinePlans, powerMask, articulate } from '../src/rigLinks.js';
import { wear, valid } from '../src/scrap.js';

const database = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k) => database.get(k) ?? null,
    setItem: (k, v) => database.set(k, v),
  },
});
const plans = machinePlans.map((a) => a[1]);
const room = (mode, count = 1, rig = 4, options = {}, city = null) => {
  const o = new Simulation(
    mode,
    Array.from({ length: count }, (_, i) => i),
    options,
    city,
    6173,
  );
  for (const b of team(o.q))
    o.input(b.id, {
      join: { kit: plans[rig], tool: 0, role: b.id, mutation: 1, pattern: b.id % 4, secret: b.id },
      round: o.q.round,
    });
  return o;
};
const place = (b, x, z) => Object.assign(b, body(x, z));
function tick(o, n = 1) {
  for (let j = 0; j < n; j++) o.step(0.025);
}
const test = (title, fn) => {
  fn();
  console.log('PASS', title);
};

test('All 12 schematics, parent damage, repair and powered joints', () => {
  for (const plan of plans) {
    assert(valid(plan));
    const o = room(293),
      b = o.q.crew[0];
    bind(b, plan);
    const r = b.rig;
    for (const active of [true, false]) {
      r.active = active;
      r.mask = powerMask(r, 0, true, 10, true);
      assert.equal(articulate(r, 1.3).length, r.kit.length);
    }
    const slot = r.kit.findIndex(Boolean);
    r.health[slot] = 21;
    service(o, b);
    assert.equal(r.health[slot], 100);
  }
  const o = room(293, 1, 4),
    b = o.q.crew[0];
  const r = b.rig;
  wear(o, b, 0, 100);
  for (const i of [0, 2, 3, 4, 5, 6, 7]) assert.equal(r.kit[i], 0);
  assert.equal(r.kit[1], 25);
  assert.ok(o.q.scrap.length >= 7);
  bind(b, plans[4]);
  launch(o, b);
  assert.equal(o.q.pods.length, 1);
  assert.ok(o.q.pods[0].plan.kit.includes(6));
  bind(b, plans[2]);
  wear(o, b, b.rig.kit.indexOf(7), 100);
  assert.ok(b.rig.spiral > 0);
});
test('Crew stations are distinct, drive the same machine and eject on loss', () => {
  const o = room(294, 8, 7),
    [captain, ...passengers] = team(o.q);
  place(captain, 0, 0);
  for (const b of passengers) b.ride = false;
  for (const b of passengers) {
    place(b, 1, 1);
    b.ride = false;
    board(o, b);
    assert.equal(b.seat, captain.id);
  }
  const mounts = new Set(passengers.map((b) => b.seatMount));
  assert.equal(mounts.size, 7);
  crewStation(o, passengers[0], { x: 1, y: 0 }, 16, 0.02);
  assert(captain.rig.active);
  const last = passengers.at(-1);
  crewStation(o, last, { fire: true, x: 1, y: 0 }, 0, 0.02);
  assert.equal(last.shots, 1);
  for (let j = 0; j < captain.rig.kit.length; j++) if (captain.rig.kit[j] === 25) wear(o, captain, j, 110);
  tick(o);
  assert(passengers.every((b) => b.seat === null));
});
test('Winch hook and slingshot, dive and surface', () => {
  const o = room(293, 1, 6, { world: 1 }),
    b = o.q.crew[0];
  place(b, 7, 10);
  o.input(0, { cmd: 3, buttons: 8 });
  tick(o, 3);
  assert(b.rig.anchor?.id);
  const hook = b.rig.anchor;
  o.input(0, { x: 0, y: 1 });
  tick(o, 12);
  assert(b.rig.anchor.length < 9);
  o.input(0, { buttons: 8 });
  tick(o);
  assert.equal(b.rig.anchor, null);
  assert(b.rush > o.t && b.v > 0);
  const sea = room(293, 1, 3, { world: 8 }),
    u = sea.q.crew[0];
  tick(sea, 42);
  assert(u.h > 0.5);
  sea.input(0, { cmd: 3 });
  tick(sea, 52);
  assert(u.under > sea.t && u.breath < 100 && u.h < 0.1);
  sea.input(0, { cmd: 3 });
  tick(sea, 44);
  assert(u.h > 0.4 && u.breath > 96);
});
test('All 18 weapons have distinct gameplay consequences', () => {
  for (let tool = 0; tool < 18; tool++) {
    const o = room(294),
      q = o.q,
      b = q.crew[0];
    q.props = [];
    q.mobs = [];
    q.hazards = [];
    place(b, 0, 0);
    b.face = 0;
    b.tool = tool;
    const a = block(o, body(0, 4), 0, 4);
    block(o, body(1, 6), 2, 4);
    const z = o.spawn(1, body(0, 3), true),
      v = o.spawn(12, body(3, 3), true);
    z.hp = z.max = v.hp = 900;
    o.shoot(b);
    assert.equal(b.shots, 1);
    assert(
      [
        q.stunts.length > 0,
        q.traffic.length === 3,
        b.vacuum > 0,
        z.stall > 0 || z.v !== 0 || !!z.pin,
        !a.life,
        q.surge !== undefined,
        z.stall > 0,
        z.hp < 900,
        q.hazards.some((h) => h.kind === 1),
        z.debt === 1,
        v.hp === 0 && z.hybrid === v.kind,
        a.glowing,
        z.friend > 0,
        z.ring > 0,
        q.helpers[0]?.kind === 0,
        z.v > 0,
        q.helpers[0]?.kind === 2,
        q.events > 0,
      ][tool],
      'Weapon ' + tool,
    );
    tick(o, 48);
    assert(Number.isFinite(b.x + b.z + b.v));
  }
});
test('Fusion recipes, pocket deployment and death protection', () => {
  const o = room(293),
    q = o.q,
    b = q.crew[0];
  q.props = [];
  place(b, 0, 0);
  b.face = 0;
  for (let k = 0; k < 14; k++) {
    fuse(o, b, k);
    assert(b.power.includes(k));
    assert(b.power.length <= 4);
  }
  b.tool = 16;
  b.power = [7, 11];
  block(o, body(0, 3), 7, 2);
  o.shoot(b);
  assert.equal(b.stored.kind, 7);
  b.fire = 0;
  o.shoot(b);
  assert(!b.stored);
  assert.equal(q.helpers.filter((h) => h.kind === 2 && h.skin === 7).length, 4);
  b.ride = false;
  b.power = [6, 10, 4];
  b.momentum = 19;
  b.vx = 21;
  o.input(0, { x: 1 });
  tick(o);
  assert(b.meteor > 0);
  b.power = [13, 12];
  b.shield = 0;
  hurt(o, b, 400);
  assert.equal(b.hp, 65);
  b.shield = 0;
  hurt(o, b, 400);
  assert(b.shards);
  assert.equal(b.hp, 1);
});
test('Eight playable afterlives and earned revival', () => {
  for (let k = 0; k < 8; k++) {
    const o = room(296, 2),
      q = o.q,
      [b, ally] = team(q);
    b.shield = 0;
    b.ride = false;
    b.role = k;
    hurt(o, b, 1000);
    assert(b.ghost);
    o.spawn(0, body(b.x + 3, b.z), true);
    o.t = 1;
    haunt(o, b, 1);
    assert.equal(b.soul, 1, 'Role ' + k);
    b.soul = 4;
    haunt(o, b, 0);
    assert(!b.ghost && b.revives === 1 && b.hp > 0);
  }
});
test('Adaptation tracks all six play styles and the War outbreak', () => {
  for (let i = 0; i < 6; i++) {
    const o = room(292, 2);
    o.q.evolve = 0;
    o.t = 2;
    o.q.usage[i] = 210;
    director(o, 0.04);
    assert.equal(o.q.adaptation, i);
    const z = o.spawn(7, body(10, 0));
    assert.equal(z.variant, i);
    if (i === 0) assert(z.armor > 0);
    if (i === 2) assert(z.underground > o.t);
    if (i === 5) assert(o.q.mobs.some((x) => x.siege));
  }
  assert.equal(room(254).q.mobs.length, 0);
  assert(room(254, 1, 0, {}, { records: [2] }).q.mobs.length);
});

test('Furniture theft, team delivery and three-wreck elimination', () => {
  const o = room(264, 4),
    q = o.q,
    [a, b] = team(q);
  assert.equal(q.game.bases.length, 4);
  install(o, b, { k: 4 });
  o.t = 1;
  const fort = fortFor(q, b);
  assert.notDeepEqual(fort, fortFor(q, a));
  place(a, fort.x, fort.z);
  a.fire = 2;
  partyExtras(o, 0.04);
  assert(a.held >= 0);
  assert.equal(q.game.modules.length, 0);
  const mine = fortFor(q, a);
  place(a, mine.x, mine.z);
  o.use(a);
  assert.equal(q.game.modules[0].owner, a.id);
  assert.equal(a.meter, 1);
  assert.equal(room(265, 4).q.game.bases.length, 1);
  const r = room(280, 2),
    [winner, loser] = team(r.q);
  for (let i = 0; i < 3; i++) {
    loser.ride = false;
    loser.shield = 0;
    hurt(r, loser, 500, winner);
    assert(loser.ghost);
    assert.equal(loser.lives, 2 - i);
    loser.soul = 4;
    haunt(r, loser, 0);
  }
  assert(loser.ghost && loser.out);
  tick(r);
  assert.deepEqual(r.q.winners, [winner.id]);
});
test('An eight-way superstorm stays secret until release', () => {
  const o = room(263, 8),
    q = o.q;
  assert.equal(q.game.actual.length, 0);
  assert(!Object.values(q.crew).some((b) => 'secret' in b));
  assert.equal(q.events, 0);
  q.game.private = 0.05;
  tick(o, 4);
  assert.equal(q.game.actual.length, 8);
  assert.equal(new Set(q.game.actual.map((a) => a.id)).size, 8);
  assert(q.events >= 8);
  assert(q.game.fired);
});
test('Elections and live lots, repairs, local saves and visiting arenas', () => {
  const o = room(291, 2),
    q = o.q,
    [a, b] = team(q);
  assert(construct(o, a, 0, body(6, 9)));
  assert(construct(o, b, 6, body(-12, 9)));
  const p = q.props.find((x) => x.site === 0);
  assert.equal(q.city.sites.length, 2);
  o.smash(p, a);
  assert(q.city.sites[0][4] < 100);
  assert(construct(o, a, 0, { ...p }));
  assert.equal(q.city.sites[0][4], 100);
  a.candidate = b.candidate = 1;
  b.law = 4;
  o.t = 16;
  civicTick(o);
  assert.equal(q.city.mayor, 1);
  assert.equal(q.city.law, 4);
  q.city.field = layout(1);
  q.city.trophyRig = plans[7];
  q.city.records[6] = 47;
  saveCity(0, false, snapshotCity(q));
  assert.equal(loadCity(0).sites.length, 2);
  const exportText = exportCity(loadCity(0));
  assert(importCity(1, exportText));
  const imported = loadCity(1);
  assert.deepEqual(imported.rivals, q.city.sites);
  assert.deepEqual(imported.rivalRig, plans[7]);
  assert.equal(imported.mayor, 0);
  assert.equal(imported.records[6], 0);
  assert(!importCity(1, 'TOWN1-invalid!'));
  assert(!importCity(1, 'TOWN1-' + btoa(JSON.stringify([[[44, 0, 0, 50, 30, 0]], null]))));
  assert(!cleanField({ map: 0, tiles: '110' }));
  assert(!cleanField({ map: 12, tiles: layout(2).tiles }));
  assert.deepEqual(loadCity(1), imported);
  const rival = room(292, 1, 1, { world: 14 }, imported);
  assert.equal(rival.q.custom, 2);
  assert.equal(rival.q.map, 1);
  const my = room(296, 1, 0, { world: 13 }, q.city);
  const gates = my.q.field.filter((a) => a.k === 8);
  assert.equal(gates.length, 4);
  const player = my.q.crew[0];
  place(player, gates[0].x, gates[0].z);
  fieldTick(my, 0.04);
  assert.equal(dist(player, gates[1]), 0);
  fieldTick(my, 0.04);
  assert.equal(dist(player, gates[1]), 0);
  assert(!swapCity(0));
  saveCity(0, true, imported);
  assert(swapCity(0));
  assert.deepEqual(loadCity(0), imported);
  assert.equal(loadCity(0, true).records[6], 47);
  assert(database.get(cityFile(0) + '-backup'));
  assert(swapCity(0));
  assert.equal(loadCity(0).records[6], 47);
});
test('Road Trip retains real modifications, dents and fuel without changing the host snapshot', () => {
  const o = room(287, 2, 3),
    q = o.q,
    b = q.crew[1];
  q.fuel = 56;
  b.rig.health[2] = 17;
  b.rig.pose[3][2] += 10;
  assert(valid(b.rig));
  const current = snapshotCity(q);
  assert.equal(current.road[1].hp[2], 17);
  assert(!q.city.road[1]);
  assert.equal(current.fuel, 56);
  current.records[3] = 1;
  const next = room(287, 2, 4, {}, civilization(current));
  assert.equal(next.q.crew[1].rig.health[2], 17);
  assert.deepEqual(next.q.crew[1].rig.pose, b.rig.pose);
  assert.equal(next.q.fuel, 56);
});
test('War checkpoints invade the rival, fight the original city, then unlock nine heroes', () => {
  const data = loadCity(1);
  data.records[0] = 13;
  data.archive = [[9, -3, -12, 3, 40, 0]];
  data.blueprint = plans[3];
  const o = room(254, 4, 0, {}, data);
  const { q } = o;
  assert(q.teamGame && q.race);
  assert.equal(q.task, 'invade');
  assert.equal(q.props.filter((p) => p.enemyCity).length, 2);
  o.score(q.crew[1], q.goal);
  tick(o);
  assert(q.intermission > 0);
  assert.equal(q.city.records[0], 14);
  assert.deepEqual(q.winners, [1, 3]);
  tick(o, 242);
  assert.equal(o.q.task, 'past');
  assert(o.q.props.find((p) => p.enemyCity && p.kind === 29));
  assert(o.q.mobs.some((z) => z.past));
  o.score(o.q.crew[0], o.q.goal);
  tick(o);
  assert.equal(o.q.city.loops[0], 1);
  for (let hero = 1; hero <= 9; hero++) {
    const city = civilization(o.q.city);
    city.titles = 1 << (hero - 1);
    const s = new Simulation(291, [0], {}, city, 832);
    const b = s.q.crew[0];
    s.join(b, { hero, kit: plans[1] });
    assert.equal(b.hero, hero);
    s.special(b);
    assert(b.ult > 0);
  }
});
test('One hundred distinct day bulletins, including flying whales and the moon siege', () => {
  const names = new Set();
  for (let day = 1; day <= 100; day++) {
    const o = room(290, 1, 0, {}, { records: [0, 0, 0, 0, 0, 0, day - 1] });
    const q = o.q;
    names.add(q.calendar.name);
    assert.equal(q.day, day);
    if (day === 48) assert(q.mobs.some((z) => z.species === 2 && z.heavy));
    if (day === 100) assert.equal(q.boss.finale, 'moon');
  }
  assert.equal(names.size, 100);
});
test('Checkpoint voting covers guests, changes of mind, no-shows, disconnects and round boundaries', () => {
  for (const mode of [254, 255, 286, 287, 288, 289, 290]) {
    const s = room(mode, 4),
      q = s.q;
    s.score(q.crew[0], q.goal);
    tick(s);
    assert.ok(q.intermission > 0);
    assert.equal(new Set(q.poll).size, 3);
    assert.ok(q.poll.every((i) => i >= 0 && i < 12 && i !== q.disaster));
    const send = (id, pick, round = q.round) => s.input(id, { pick, round });
    send(0, 0);
    send(1, 0);
    send(2, 2);
    send(3, 1);
    send(2, 1);
    send(3, 1);
    send(1, 2, q.round - 1);
    send(3, 3);
    send(3, -1);
    send(3, 1.1);
    q.crew[1].left = true;
    assert.deepEqual(
      team(q).map((u) => u.pick),
      [0, 1, 1],
    );
    tick(s, 242);
    const next = s.q;
    assert.equal(next.forecast.id, q.poll[1]);
    assert.equal(next.round, 2);
    assert.ok(Object.values(next.crew).every((b) => b.pick === undefined));
    send(0, 2);
    assert.equal(next.crew[0].pick, undefined);
    tick(s, 180);
    assert.equal(next.forecast, null);
    assert.equal(next.disaster, q.poll[1]);
    assert.ok(next.events >= 1);
  }
  const s = room(254, 1);
  s.score(s.q.crew[0], s.q.goal);
  tick(s, 243);
  assert.equal(s.q.forecast, undefined);
});
test('The director escalates coordinated play and feeds struggling crews', () => {
  for (const n of [0, 1, 3, 4]) {
    const s = room(255, 4),
      q = s.q,
      first = q.voteAt;
    for (let i = 0; i < n; i++) q.crew[i].builds++;
    s.t = 11.01;
    director(s, 0.01);
    assert.ok(Math.abs(q.voteAt - (n < 3 ? first : s.t + 6)) < 1e-6);
    assert.equal(q.morale > s.t, n >= 3);
    const early = q.voteAt;
    director(s, 0.01);
    assert.equal(q.voteAt, early);
  }
  const s = room(255, 4),
    q = s.q;
  for (const u of team(q)) {
    u.hp = 23;
    u.ko = 4;
  }
  s.t = 11.02;
  director(s, 0.02);
  assert.equal(q.morale, 0);
  assert.equal(q.voteAt, 21);
  assert.ok(team(q).every((u) => u.hp === 42));
});
test('Mechanics strip the actual machine, rebuild with stolen gear and drop parts on defeat', () => {
  const s = room(294),
    q = s.q,
    b = q.crew[0];
  q.mobs = [];
  place(b, 0, 0);
  board(s, b);
  place(b, 15, 17);
  const thief = s.spawn(1, b),
    hp = b.rig.health.slice();
  salvage(s, thief, b);
  assert.deepEqual(b.rig.health, hp, 'owner is on foot far from rig');
  place(thief, b.park.x, b.park.z);
  salvage(s, thief, b);
  assert.notDeepEqual(b.rig.health, hp);
  assert.equal(thief.rebuilt, undefined);
  salvage(s, thief, b);
  assert.ok(thief.car && thief.armor > 0);
  const stolen = thief.rebuilt[0];
  assert.ok(!q.scrap.some((a) => a.k === stolen), 'part cannot exist on both the road and the thief');
  q.scrap.length = 0;
  q.scrap.push({ ...body(thief.x, thief.z), k: 6, at: 0 });
  salvage(s, thief, b);
  assert.equal(thief.rebuilt.at(-1), 6);
  s.t += 1.2;
  shadow(s, thief, b, 0.03);
  assert.equal(q.hazards.length, 1);
  s.hit(thief, b, 1000);
  assert.deepEqual(
    q.scrap.map((a) => a.k),
    [stolen, 6],
  );
});
test('Accountants collect fees only on the registered tool, settle on defeat and charge for lateness', () => {
  const s = room(294),
    q = s.q,
    b = q.crew[0];
  q.mobs = [];
  const tax = s.spawn(2, b);
  b.tool = 8;
  collectTax(s, tax, b);
  const wallet = b.coins;
  assert.equal(wallet, 46);
  s.t = 1;
  b.tool = 14;
  s.shoot(b);
  assert.equal(b.coins, wallet);
  b.tool = 8;
  s.t = 2.6;
  s.shoot(b);
  assert.equal(b.coins, wallet - 3);
  assert.equal(b.bill.rounds, 1);
  s.t = 6.1;
  kitchen(s);
  assert.equal(b.bill, null);
  assert.equal(b.coins, wallet - 4);
  collectTax(s, tax, b);
  const refund = tax.tax,
    before = b.coins;
  s.hit(tax, b, 1000);
  kitchen(s);
  assert.equal(b.coins, before + refund + 3);
  assert.equal(b.bill, null);
});
test('Unattended lots move together with the stored city. The tow truck releases the valet', () => {
  const s = room(292, 2, 7),
    q = s.q,
    [b, v] = team(q);
  q.mobs = [];
  q.props = q.props.filter((p) => p.site == null);
  q.city.sites = [];
  place(b, 0, 0);
  place(v, 0, 0);
  construct(s, b, 0, { x: 14, z: 0 }, true);
  construct(s, b, 1, { x: -14, z: 0 }, true);
  const old = q.city.sites.map((a) => a[1]);
  arrange(s, { x: 14, z: 1 });
  assert.deepEqual(
    q.city.sites.map((a) => a[1]),
    old.reverse(),
  );
  b.ride = true;
  b.park = null;
  v.ride = false;
  board(s, v);
  assert.equal(v.seat, 0);
  const tow = s.spawn(12, b);
  impound(s, tow, b);
  assert.equal(v.seat, null);
  assert.ok(!b.ride && b.park);
  assert.equal(tow.tow, b.id);
  for (let i = 0; i < 30; i++) shadow(s, tow, b, 0.033);
  assert.ok(dist(b.park, b) > 3);
  board(s, b);
  assert.ok(b.ride && !b.park);
  shadow(s, tow, b, 0.01);
  assert.equal(tow.tow, null);
});
test('Copycat traces movement and anticipates fire. Evolution and water temper burning kitchens', () => {
  const s = room(294),
    q = s.q,
    b = q.crew[0];
  q.mobs = [];
  place(b, 0, 0);
  b.vx = 5;
  const echo = s.spawn(13, { x: -5, z: 0 });
  echo.copy = b.id;
  s.history[b.id] = [
    { x: 1, z: 0, h: 1, fire: true, tool: 8 },
    { x: 2, z: 0, h: 1 },
  ];
  shadow(s, echo, b, 0.04);
  assert.ok(echo.x > -5 && echo.v > 0);
  assert.equal(q.hazards.length, 1);
  shadow(s, echo, b, 0.04);
  assert.equal(q.hazards.length, 1);
  const normal = s.spawn(0, b),
    immune = s.spawn(0, b);
  immune.variant = 4;
  q.tide = 0;
  ignite(s, b, b, 4);
  kitchen(s);
  assert.ok(q.usage[4] > 0);
  assert.equal(normal.max - normal.hp, 13);
  assert.equal(immune.max - immune.hp, 1);
  q.tide = 3;
  kitchen(s);
  assert.equal(q.fires.length, 0);
});
test('Starting perks trigger, wall runners can drop, and ramming builds bounded momentum', () => {
  for (const mutation of [2, 3, 4, 9, 10, 11]) {
    const s = new Simulation(293, [0], { world: 1 }, null, 549),
      q = s.q,
      b = q.crew[0];
    s.join(b, { kit: plans[0], mutation });
    b.ride = false;
    assert.equal(b.power[0], mutation);
    if (mutation === 2) {
      assert.equal(b.legs, 1);
      fuse(s, b, 10);
      assert.equal(b.legs, 2);
    }
    if (mutation === 3) {
      const p = block(s, b, 0, 1);
      s.smash(p, b);
      assert.equal(p.life, 0);
      tick(s, 43);
      assert.equal(p.life, 1);
      s.smash(p, b);
      tick(s, 8);
      assert.equal(p.life, 0);
    }
    if (mutation === 4) {
      place(b, q.size.x - 1, 2);
      tick(s, 35);
      assert.equal(b.wall, 4);
      s.input(0, { x: -1 });
      tick(s, 12);
      assert.equal(b.wall, 4);
      assert.ok(b.h > 6);
      s.input(0, { buttons: 8 });
      tick(s, 19);
      assert.equal(b.wall, 0);
      assert.ok(b.h < 3);
    }
    if (mutation === 9) assert.equal(q.helpers.filter((h) => h.kind === 1).length, 3);
    if (mutation === 10) {
      place(b, 0, 0);
      b.vx = 8;
      const z = s.spawn(0, { x: 1, z: 0 });
      s.input(0, { x: 1 });
      tick(s);
      assert.ok(b.momentum > 3);
      assert.ok(z.hp < z.max);
      const after = z.hp;
      place(z, 1, 0);
      tick(s);
      assert.equal(z.hp, after);
    }
    if (mutation === 11) assert.ok(b.disguise > 0);
  }
});
console.log('RULES PASSED');
