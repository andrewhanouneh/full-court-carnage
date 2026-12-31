import { strict as assert } from 'node:assert';
import * as T from 'three';
import { Terrain } from '../src/disasterStage.js';
import { Simulation } from '../src/disasterSim.js';
import { paintFloor } from '../src/surface.js';

function pattern(q) {
  const commands = [];
  let level = 0;
  const call = (...args) => {
    assert(args.every(Number.isFinite));
    commands.push(args);
  };
  const ctx = { save: () => level++, restore: () => level-- };
  for (const k of [
    'arc',
    'beginPath',
    'bezierCurveTo',
    'closePath',
    'fill',
    'fillRect',
    'lineTo',
    'moveTo',
    'rect',
    'rotate',
    'scale',
    'stroke',
    'translate',
  ])
    ctx[k] = call;
  paintFloor(ctx, 512, 512, q.map, q.size.x, q.size.z);
  assert.equal(level, 0);
  assert(commands.length > 2800);
  return JSON.stringify(commands.slice(0, 36));
}
let wakes = 0,
  curves = 0;
const printed = new Set();
for (let map = 0; map < 12; map++) {
  const scene = new T.Scene();
  const q = new Simulation(254, [0], { world: map + 1 }, null, 901).q;
  assert.equal(q.map, map);
  const lines = pattern(q);
  assert.equal(pattern(q), lines);
  printed.add(lines);
  const land = new Terrain(scene, q, map % 2);
  const b = q.crew[0];
  assert(b.rig);
  b.ride = true;
  b.rig.heading = 0.1;
  const layer = land.tracks;
  function run(water, time) {
    q.tide = water ? 10 : 0;
    for (let i = 0; i <= 32; i++) {
      Object.assign(b, {
        x: -3.2 + 0.2 * i,
        z: Math.sin(i * 0.14),
        h: 0,
        vx: 8,
        vz: Math.cos(i * 0.14) * 5.6,
      });
      land.update(q, time + i * 0.025);
    }
    assert(layer.mesh.visible, 'No tracks on ' + [map, water]);
    assert.equal(layer.mesh.geometry.drawRange.count, layer.n * 1.5);
    assert(layer.n > 0 && layer.n <= layer.position.count);
    const v = layer.position;
    for (let i = 0; i < layer.n; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i);
      assert(Number.isFinite(x + y + z));
      if (water) {
        assert(Math.abs(y - q.tide - 0.028) < 0.002);
        wakes++;
      } else if (map === 3) {
        assert(Math.hypot(x, y, z) > 10);
        curves++;
      }
    }
    b.ride = false;
    land.update(q, time + 12);
    assert(!layer.mesh.visible);
    b.ride = true;
  }
  run(false, 0);
  if (map !== 3) run(true, 16);
  land.dispose();
  assert.equal(scene.children.length, 0);
}
assert.equal(printed.size, 12);
assert(curves && wakes);
console.log(
  'Twelve reproducible surfaces, ground contact and clean disposal',
  curves,
  'globe vertices',
  wakes,
  'water vertices',
);
