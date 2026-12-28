import { Madness } from '../src/madness.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import { footprint, layouts } from '../src/footprint.js';
import { buildBreakaway } from '../src/breakaway.js';
import { terrain } from '../src/terrain.js';
const V = T.Vector3,
  noop = () => {};
const areas = new Set();
export function stage(i, source) {
  const group = new T.Group(),
    events = [];
  const surface = terrain({ group }, i);
  surface.plan = footprint(i);
  surface.tick(0);
  const player = { pos: new V(), vel: new V(), hp: 100, ground: true };
  const g = {
    arena: { terrain: surface },
    save: {},
    gk: 1,
    fx: { ring: noop, burst: noop, sparks: noop },
    sfxAt: noop,
    audio: { sfx: noop },
    player,
    clowns: [],
    ball: { pos: new V(), state: 'held' },
    damage: noop,
  };
  const m = {
    stage: group,
    map: i,
    g,
    host: !source,
    t: 0,
    list: [[0, player]],
    s: { map: i, loot: [], players: { 1: {} } },
    emit: (type, data) => events.push([type, data]),
    events,
    blast: noop,
  };
  m.wild = buildBreakaway(m);
  return m;
}
for (let i = 0; i < 12; i++) {
  const m = stage(i),
    w = m.wild,
    plan = m.g.arena.terrain.plan,
    p = m.g.player,
    guest = stage(i, m);
  const area = plan.points.reduce((sum, [x, z], j) => {
    const [a, b] = plan.points[(j + 1) % plan.points.length];
    return sum + x * b - z * a;
  }, 0);
  areas.add(area);
  console.log(layouts[i], Math.abs(Math.round(area / 2)), w.blocks.length);
  const valid = (pos) =>
    pos.z >= plan.start - 0.001 &&
    pos.z <= plan.end + 0.001 &&
    Math.abs(pos.x) <= plan.span(pos.z, pos.x).w + 0.001;
  for (const b of w.blocks) if (!valid(b)) throw Error('block ' + i + ' ' + b.x + ',' + b.z);
  for (const pad of w.springs) {
    assert(valid(pad));
    p.pos.copy(pad.root.position);
    p.pos.y = m.g.arena.terrain.height(pad.x, pad.z);
    p.ground = true;
    p.vel.set(0, 0, 0);
    w.tick(0.02);
    assert.ok(p.vel.y ** 2 / 38 + p.pos.y > pad.height, 'lift ' + i);
    assert(w.support(pad.x, pad.z, pad.height) > 0);
    assert.equal(w.support(pad.x, pad.z, 0), 0);
  }
  for (let n = 0; n < 720; n++) {
    const pos = new V(Math.sin(n * 9) * 55, 0, Math.cos(n * 13) * 50);
    const v = pos.clone();
    plan.confine(pos, v);
    if (!valid(pos)) throw Error('boundary ' + i + ' ' + pos.toArray());
  }
  const b = w.blocks[0],
    pos = b.root.position.clone();
  assert.equal(w.support(b.x, b.z, b.y + 0.25), b.y + 0.18);
  w.strike(pos.clone().add(new V(0, -2, 0)), new V(0, 1, 0), 4, 45);
  assert.ok(b.fault.visible);
  w.explode(pos, 2, 160);
  assert(!w.alive(b));
  assert.equal(w.support(b.x, b.z, b.y + 0.25), 0);
  // Exercise a guest tick before the first host packet, followed by a real snapshot.
  guest.id = 1;
  guest.wild.tick(0.02);
  const sync = () =>
    Madness.prototype.receive.call(guest, JSON.parse(JSON.stringify(Madness.prototype.sync.call(m))));
  sync();
  guest.wild.tick(0.02);
  assert(!guest.wild.blocks[0].root.visible);
  const pad = w.springs.find((o) => Math.abs(o.x) > 14 || Math.abs(o.z) > 20);
  if ([0, 5, 6].includes(i)) assert(pad, 'extended route');
  const remote = guest.g.player;
  remote.id = 1;
  const span = w.blocks.find((o) => o.kind === 'span' && w.alive(o));
  remote.pos.copy(span.root.position);
  remote.pos.y += 0.18;
  m.t = 4;
  const request = (msg) => Madness.prototype.request.call(m, JSON.parse(JSON.stringify(msg)), remote);
  request({ op: 'groundbreak', map: (i + 1) % 12 });
  assert(w.alive(span));
  request({ op: 'groundbreak', map: i });
  assert(!w.alive(span));
  sync();
  guest.wild.tick(0.02);
  assert(!guest.wild.blocks[span.id].root.visible);
  const wall = w.blocks.find((x) => x.kind === 'glass'),
    a = wall.root.position.clone(),
    v = new V(-4, 0, 0);
  a.x += 0.26;
  assert.equal(w.ball(a, v, 0.17, a.clone()), 4);
  assert(v.x > 0);
  const trap = w.traps[0];
  m.t = 8;
  p.pos.copy(trap.plate.position);
  w.tick(0.02);
  assert.equal(m.s.fuses[0], 8);
  assert(trap.beam.visible);
  sync();
  guest.t = 8;
  guest.wild.tick(0.02);
  assert(guest.wild.traps[0].beam.visible);
  m.t = 9.6;
  w.tick(0.02);
  assert(trap.wave.visible);
  p.pos.copy(trap.wave.position);
  w.tick(0.02);
  w.tick(0.02);
  assert.equal(m.events.filter((e) => e[0] === 'impact').length, 1);
  m.stage.updateMatrixWorld(true);
  m.stage.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  w.dispose();
  guest.wild.dispose();
}
assert.equal(areas.size, 12);
