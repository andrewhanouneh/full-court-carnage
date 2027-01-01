import assert from 'node:assert/strict';
import { Scene, Matrix4, Box3 } from 'three';
import { Kit } from '../src/booked/kit.js';
import { scenery } from '../src/booked/bookedStage.js';
import { plays } from '../src/booked/program.js';
import { starter } from '../src/booked/roster.js';
import { walker } from '../src/booked/deadball.js';
import { nightShift } from '../src/booked/gymcrew.js';
import { van } from '../src/booked/limo.js';
import { referee } from '../src/booked/whistle.js';
import { mascot } from '../src/booked/mascot.js';
import { washer } from '../src/booked/laundry.js';
import { bus } from '../src/booked/bus.js';
import { grandstand } from '../src/booked/seats.js';
import { polisher, cart } from '../src/booked/duster.js';
import { walker as stilt } from '../src/booked/bridge.js';
import { handFan } from '../src/booked/fold.js';
import { footlight } from '../src/booked/spot.js';
import { velvet } from '../src/booked/curtain.js';

const fixtures = [
  [starter, [0, 1], 'idle run stagger block shoot brace pass slam dribble ghost cheer applaud'],
  [walker, [1, 2, 3, 4, 5], 'idle stagger run guard swat slide throw catch cheer'],
  [nightShift, ['lou', 'guard', 'band', 'cook'], 'wave run grab cheer ring'],
  [van],
  [mascot, [1], 'lost catch lob lift five cheer'],
  [referee, [1], 'patrol windup charge foul eject'],
  [washer],
  [bus],
  [grandstand, ['#452fa1']],
  [polisher],
  [cart],
  [stilt, ['#3d6fd7']],
  [handFan],
  [footlight],
  [velvet],
];
const temp = new Matrix4(),
  bb = new Box3();
let poses = 0,
  peak = 0;
function audit(k, name, measure) {
  const out = new Box3();
  let count = 0;
  k.flush();
  for (const { mesh } of k.tables.values()) {
    count += mesh.count;
    assert(mesh.count <= mesh.instanceMatrix.count);
    if (measure) mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, temp);
      for (const v of temp.elements) assert(Number.isFinite(v) && Math.abs(v) < 200, name + ' ' + v);
      if (measure) out.union(bb.copy(mesh.geometry.boundingBox).applyMatrix4(temp));
    }
  }
  assert(count > 1 && count < 1500, name + ' count ' + count);
  if (measure && process.env.RIG_BOUNDS)
    console.log(name, count, [...out.min, ...out.max].map((d) => d.toFixed(2)).join(' '));
  peak = Math.max(peak, count);
  poses++;
  return out;
}
for (const [build, args = [0], phases = 'idle'] of fixtures) {
  for (const v of args) {
    const scene = new Scene(),
      k = new Kit(scene);
    const variants = build === starter ? 8 : 1;
    for (let i = 0; i < variants; i++) {
      const rig = build(k, k.root, v, i),
        name = build.name + '-' + v + '-' + i;
      const always = rig.root.children.length;
      for (const phase of phases.split(' '))
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          const flag = f > 0.45;
          const props = {
            phase,
            fraction: f,
            speed: 9 * f,
            drive: 8 * f,
            stride: f * 5,
            crown: flag,
            stilt: f,
            look: f * 2 - 1,
            fouls: Math.round(f * 5),
            plate: flag,
            hands: flag,
            spin: 18 * f,
            active: flag,
            swap: f,
            full: flag,
            load: f,
            hit: f,
            marked: flag,
            out: f > 0.9,
            open: f,
            tip: f,
            hole: flag,
            drop: Math.min(1, f * 2),
            roll: Math.max(0, f * 2 - 1),
            gust: f,
            lean: f * 2 - 1,
            rise: f,
            plant: 1,
            step: f * 9,
            panic: f,
            fall: f,
            seats: Math.round(7 * f),
            kick: f,
            wound: Math.round(f * 3),
            spare: flag,
            wreck: flag,
            eject: f,
            wash: f,
          };
          rig.pose(9 * f, props);
          const box = audit(k, name, (f === 0 && phase === phases.split(' ')[0]) || (f === 1 && build === stilt));
          if ((build === starter || build === walker) && f === 0 && phase === 'idle') {
            assert(box.min.y > -0.3 && box.min.y < 0.28, name + ' suspended');
            assert(box.max.y > 1.44 && box.max.y < 3.22, name + ' player height');
          }
          assert.equal(rig.root.children.length, always);
        }
      rig.root.removeFromParent();
    }
    k.dispose();
    assert.equal(scene.children.length, 0);
  }
}
for (const [key] of plays)
  for (const down of key === 'gym' ? [false, true] : [false]) {
    const scene = new Scene(),
      k = new Kit(scene),
      court = scenery(k, k.root, key, down);
    for (let i = 0; i < 25; i++) {
      const t = i * 0.23,
        w = key === 'cloth' ? 10 : 9,
        l = key === 'lens' ? 7.5 + i * 0.375 : key === 'cloth' ? 13 : 14;
      const x = key === 'crowd' ? Math.sin(t) * 5.65 : key === 'cloth' ? Math.sign(Math.cos(t)) * 6.68 : 0;
      const z = key === 'crowd' ? -12.35 + 21.4 * Math.sin((Math.PI * i) / 24) : 1.65 - l;
      court.pose(t, {
        w,
        l,
        rims: [
          { x, z },
          { x: -x, z: l - 1.65 },
        ],
      });
      audit(k, key, i === 0);
    }
    k.dispose();
    assert.equal(scene.children.length, 0);
  }
console.log(poses + ' articulated and scenic poses. Largest isolated batch ' + peak + ' pieces.');
