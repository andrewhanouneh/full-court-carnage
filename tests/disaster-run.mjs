// Accelerated objective checks. Move an invulnerable pilot to each landmark.
// No game code is replaced. Separate browser drives cover real-time controls.
import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { disasterFor, lastDisaster } from '../src/disasterData.js';
import { civilization } from '../src/disasterSave.js';
import { machinePlans } from '../src/rigLinks.js';

let count = 0;
for (let mode = 254; mode <= lastDisaster; mode++) {
  const spec = disasterFor(mode);
  const s = new Simulation(mode, [0], { rate: 1 }, null, 3381);
  s.g.god = true;
  s.join(s.q.crew[0], { kit: machinePlans[4][1], tool: 7, secret: 5 });
  let previous = 0,
    chapter = 0,
    step = 0;
  for (; step < 72000 && !s.q.finished; step++) {
    const q = s.q,
      b = q.crew[0],
      boss = q.boss;
    if (q.round !== previous) {
      if (previous) assert.equal(q.chapter, chapter + 1);
      count++;
      previous = q.round;
      chapter = q.chapter;
    }
    if (q.intermission) {
      s.step(0.1);
      continue;
    }
    const goal = s.target(b);
    assert([goal.x, goal.z, goal.reach].every(Number.isFinite), spec.title);
    const here = q.type === 'party' && q.index === 8 ? q.game.hub : b;
    here.x = goal.x;
    here.z = goal.z;
    here.vx = 0;
    here.vz = 0;
    if (b.edit) {
      s.input(0, { x: 1, y: 0, buttons: step % 4 === 0 ? 1 : 0 });
      s.step(0.1);
      continue;
    }
    let k = step % 4 === 0 ? 1 : 0;
    if (boss.hp > 0 && step % 3 === 0) {
      if (!boss.form) s.hit(boss, b, 62);
      for (const a of q.mobs) if (a.sausage) s.hit(a, b, 60);
    }
    if (q.task === 'past' && !boss.hp) {
      for (const a of q.mobs) if (a.past) s.hit(a, b, 60);
    }
    if (['defend', 'convoy'].includes(q.task)) for (const a of q.mobs) s.hit(a, b, 62);
    if (
      q.task === 'farm' ||
      (q.task === 'launchpad' && q.progress === 3) ||
      (q.task === 'test' && q.progress === 3)
    )
      b.h = 2;
    if (q.task === 'test' && q.progress === 1) b.vx = 16;
    if (q.task === 'city') {
      b.x = -15 + q.progress * 6;
      b.z = 8;
    }
    if (q.type === 'party' && q.index === 2) b.vz = 12;
    if (q.type === 'party' && q.index === 7 && !b.disguise) k = 1;
    if (b.ride === false && q.spawnMounted && step % 4 === 1) k = 32;
    s.input(0, { buttons: k, fire: q.task === 'test' && q.progress === 1 });
    s.step(0.1);
  }
  const q = s.q;
  if (!q.finished || !q.success) {
    console.error(
      'Blocked',
      mode,
      s.t,
      q.title,
      q.task,
      q.chapter,
      q.progress,
      q.goal,
      q.crew[0].goal,
      q.news,
    );
    process.exitCode = 1;
  } else {
    assert(q.winners.includes(0));
    const copy = civilization(JSON.parse(JSON.stringify(q.city)));
    if (q.saveIndex >= 0) {
      assert.equal(copy.records[q.saveIndex], 0);
      assert.equal(copy.loops[q.saveIndex], 1);
    }
    console.log('clear', mode, step, 'steps', q.round, 'stages');
  }
}
console.log(count, 'stages including party and boss contracts');
