import { Simulation } from '../src/disasterSim.js';
import { disasters, lastDisaster } from '../src/disasterData.js';
import { machinePlans } from '../src/rigLinks.js';
import { presets } from '../src/scrap.js';
import assert from 'node:assert/strict';
function finite(q) {
  const s = JSON.stringify(q, function (k, v) {
    if (typeof v === 'number' && !Number.isFinite(v)) console.log(this);
    if (typeof v === 'number') assert(Number.isFinite(v), 'non-finite ' + k);
    return v;
  });
  return s.length;
}
let size = 0,
  steps = 0;
for (let n = 254; n <= lastDisaster; n++) {
  const ids = Array.from({ length: +(process.env.PLAYERS || 3) }, (_, i) => i);
  const s = new Simulation(n, ids, { rate: n % 4 }, null, 32 + n);
  for (const b of Object.values(s.q.crew))
    s.join(b, {
      kit: process.env.POWERED ? machinePlans[(n + b.id) % 12][1] : presets[(n + b.id) % 19][1],
      mutation: (n + b.id) % 14,
      secret: (n + b.id) % 12,
    });
  try {
    for (let f = 0; f < +(process.env.STEPS || 540); f++) {
      for (const i of ids)
        s.input(i, {
          x: Math.cos(i + f / 40),
          y: Math.sin(n + f / 44),
          fire: true,
          buttons: f % 23 === 0 ? 2 : f % 37 === 0 ? 8 : f % 31 === 0 ? 1 : f % 83 === 0 ? 32 : 0,
          cmd: process.env.POWERED && f % 101 === 1 ? 3 : f % 57 === 0 ? (f / 57 + i) % 15 : 0,
        });
      s.step(0.05);
      steps++;
      if (!(f % 64)) size = Math.max(size, finite(s.q));
      if (s.q.finished) break;
    }
    finite(s.q);
  } catch (e) {
    console.log('Failed', n, s.t, s.q.title);
    throw e;
  }
}
console.log(disasters.length, 'full input simulations', steps, 'frames, max raw state', size);
