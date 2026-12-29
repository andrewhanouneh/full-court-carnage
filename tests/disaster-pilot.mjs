// Play every objective against the live rules with movement, weapon and action inputs.
// No writing to the world, damage grants, teleport, timer edits or invulnerability.
import { Simulation } from '../src/disasterSim.js';
import { presets } from '../src/scrap.js';
import { machinePlans } from '../src/rigLinks.js';
import { disasterFor, lastDisaster } from '../src/disasterData.js';
import { dist } from '../src/disasterSpace.js';
import assert from 'node:assert/strict';
const axis = (d, s) => (Math.abs(d) < s ? 0 : Math.sign(d));
let wins = 0,
  tries = 0,
  rounds = 0;
for (let mode = Number(process.env.START || 254); mode <= Number(process.env.END || lastDisaster); mode++) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(String(mode))) continue;
  tries++;
  const s = new Simulation(
    mode,
    [0],
    { rate: Number(process.env.RATE || 1) },
    null,
    Number(process.env.SEED || 14565),
  );
  s.join(s.q.crew[0], {
    kit: process.env.STOCK ? presets[0][1] : machinePlans[+(process.env.RIG || 4)][1],
    tool: +(process.env.TOOL || 4),
    mutation: 0,
    secret: 6,
    role: 2,
  });
  let chapter = 0,
    costume = 0,
    stage = 0;
  for (let frame = 0; frame < 500000 && !s.q.finished; frame++) {
    const q = s.q,
      b = q.crew[0],
      boss = q.boss;
    if (q.round !== stage) {
      stage = q.round;
      rounds++;
    }
    if (q.intermission) {
      if (process.env.VOTE && b.pick == null)
        s.input(0, { pick: (q.chapter + +process.env.VOTE) % 3, round: q.round });
      s.step(0.05);
      continue;
    }
    const p = s.target(b),
      i = q.progress,
      j = q.type === 'party' ? q.index : -1;
    const a = j === 8 ? q.game.hub : b;
    let dx = p.x - a.x,
      dz = p.z - a.z,
      d = Math.hypot(dx, dz);
    if (q.task === 'city') {
      dx = -16 + q.progress * 5 - b.x;
      dz = 5 - b.z;
      d = Math.hypot(dx, dz);
    }
    const x = axis(dx, 0.42),
      y = axis(-dz, 0.42);
    const close = d < (j === 10 ? 1.25 : q.task === 'city' ? 1 : p.reach - 0.45);
    const inTest = q.task === 'test',
      jump = q.task === 'farm' || (q.task === 'launchpad' && i === 3) || (inTest && i === 3) || j === 5;
    let k =
      frame % 8 === 0 &&
      (close || j === 2 || (inTest && i === 0) || q.task === 'defend' || q.task === 'convoy')
        ? 1
        : 0;
    if (jump && d < 6 && frame % 5 === 0) k |= 8;
    if (!b.ride && q.spawnMounted && frame % 12 === 3) k |= 32;
    let input = {
      x,
      y,
      buttons: k,
      fire:
        b.ghost ||
        (j !== 7 &&
          (q.undead || boss.hp > 0 || ['past', 'defend', 'convoy'].includes(q.task) || (inTest && i === 1))),
    };
    if (b.edit) input = { x: 1, buttons: q.builds ? 1 : 16 };
    if (j === 7 && b.disguise > s.t) input = { x: 0, y: 0 };
    if (j === 10 && close) {
      input.x = 0;
      input.y = 0;
    }
    s.input(0, input);
    s.step(0.05);
    if (frame % 60 === 0) assert(Number.isFinite(b.x + b.z + b.hp));
    if (process.env.TRACE && frame % 120 === 0)
      console.log(
        mode,
        q.round,
        q.task,
        q.progress,
        'dist',
        d.toFixed(1),
        p.name,
        b.hp,
        b.ghost,
        boss.hp,
        q.news,
      );
  }
  const q = s.q;
  if (q.success) {
    wins++;
    console.log('pilot', mode, q.round, 'clear', Math.round(s.t), q.crew[0].deaths, 'deaths');
  } else
    console.log(
      'failed',
      mode,
      q.round,
      q.task,
      q.progress + '/' + q.goal,
      q.crew[0].goal?.name,
      'boss',
      q.boss.hp,
      'deaths',
      q.crew[0].deaths,
    );
}
console.log('actual input runs', wins, tries, rounds, 'rounds');
if (wins !== tries) process.exitCode = 1;
