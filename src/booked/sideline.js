import { clamp } from './floor.js';
import { pictureTime } from './ceremony.js';

const fx = {
  score: ['swish', 0.8],
  hit: ['shove', 0.29],
  jump: ['jump', 0.44],
  block: ['rim', 0.58],
  bank: ['bounce', 0.57],
  rim: ['rim', 0.63],
  catch: ['pickup', 0.32],
  confetti: ['pyro', 0.45],
  pick: ['squeak', 0.59],
  save: ['perfect', 0.68],
  tab: ['token', 0.61],
  spawn: ['boing', 0.19],
};
// Use the player's existing effects channel and volume controls. The host
// never sends audio or replay frames. Timers use match time on both peers.
export class Sideline {
  constructor() {
    this.seq = 0;
    this.next = {};
    this.edges = {};
  }
  update(q, p, audio, quiet) {
    const t = q.t + (q.after || 0);
    let budget = 3;
    const play = (key, gain, x = p.x, rate = 1, gap = 0.19) => {
      if (quiet || !audio || budget <= 0 || t < this.next[key]) return;
      budget--;
      this.next[key] = t + gap;
      audio.sfx(key, { gain, pan: clamp((x - p.x) * 0.067, -0.76, 0.76), rate });
    };
    const change = (key, value) => {
      const before = this.edges[key];
      this.edges[key] = value;
      return value !== before && before !== undefined;
    };
    if (change('finish', q.finished) && q.finished) play('buzzer', 0.54);
    if (change('photo', pictureTime(q) >= 1.19) && q.finished) play('click', 0.72, 0, 1.16);
    const g = q.gym;
    if (g) {
      if (change('bell', g.bellUntil) && g.bellUntil > q.t) play('ping', 1, g.window.x, 1.15);
      if (change('seats', g.seats) && g.seats) play(g.busWon ? 'horn' : 'token', 0.68, g.bus.x);
      if (change('drop', g.drop?.id || 0) && g.drop) play('glass', 0.55, g.hatches[g.drop.n - 1].x, 0.88);
    }
    if (q.van && change('horn', q.van.horn) && q.van.horn > 0) play('honk', 0.8, q.van.x);
    if (q.stilt && change('bridge', q.stilt.phase) && q.stilt.phase === 'fall') play('land', 0.69);
    if (q.wax && change('wax', q.wax.stage))
      play(q.wax.stage === 'polish' ? 'zamboni' : 'squeak', 0.57, q.wax.x, 0.95);
    if (q.lens && change('lens', q.lens.mode) && q.lens.mode === 'squeeze') play('click', 0.91, 0, 0.74);
    if (q.hand && change('hand', q.hand.phase) && q.hand.phase === 'swing') play('oop', 0.63);
    if (q.boss) {
      const b = q.boss;
      if (b.ref && change('fouls', b.ref.fouls)) play('whistle', 0.6, b.ref.x);
      if (change('five', b.phase) && b.phase === 'cheer') play('crowd', 0.76);
      if (b.heart && change('heart', b.heart.mode) && b.heart.mode === 'air')
        play('clutch_tick', 0.8, b.heart.x, 0.83);
    }
    const sorted = q.fx;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const v = sorted[i];
      if (v.n <= this.seq) break;
      const sound = fx[v.type];
      if (!sound || q.t - v.at > 0.32) continue;
      if (v.type === 'score') {
        play('crowd', 0.4, v.x, 1, 0.84);
        if (q.crew[q.highlights.at(-1)?.id]?.pose === 'slam') {
          play('dunk', 0.75, v.x);
          continue;
        }
      }
      if (v.type === 'jump' && Math.abs(v.x - p.x) > 2) continue;
      play(sound[0], sound[1], v.x);
    }
    this.seq = Math.max(this.seq, q.seq);
    const b = q.ball;
    if (b.owner === p.id && b.kind === 'hold' && !p.down && !q.finished && !q.clock) {
      const speed = Math.hypot(p.vx, p.vz);
      if (speed > 1.4 && p.y < 0.14) play('bounce', 0.19, p.x, 0.93, 0.34);
    }
  }
}
