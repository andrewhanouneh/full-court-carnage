import { alive } from './bookedBossTools.js';
import { Heart, heartHint } from './bookedHeart.js';
import { Chalk, chalkHint } from './bookedChalk.js';
import { Official, refHint } from './bookedRef.js';
import { Ear, earHint } from './bookedEar.js';
import { LastChance, freeHint } from './bookedFree.js';

const plays = { heart: Heart, chalk: Chalk, ref: Official, ear: Ear };
const hints = { heart: heartHint, chalk: chalkHint, ref: refHint, ear: earHint };
export function bossHint(q, p, es = false) {
  if (!q?.boss || !p || q.finished) return '';
  if (q.boss.free) return freeHint(q, p, es);
  return hints[q.kind]?.(q, p, es) || '';
}

// One play owns the ball at a time. Only the host constructs a Boss. The
// overlay never sends a rescue shot through the interrupted boss's hooks.
export class Boss {
  constructor(sim) {
    this.sim = sim;
    const q = sim.q;
    this.b = q.boss = { kind: q.kind, phase: 'start', free: null, saved: false };
    this.spawnAt = q.t + 4.6;
    this.spawnIndex = 0;
    if (q.kind === 'foul') {
      q.time = 72;
      this.rescue = new LastChance(sim);
    } else this.play = new plays[q.kind](sim);
  }
  get active() {
    return this.rescue || this.play;
  }
  bot(p, c) {
    this.active.bot(p, c);
  }
  action(p, c) {
    return this.sim.q.finished || this.active.action(p, c);
  }
  launch(p, ball) {
    this.active.launch?.(p, ball);
  }
  made(p, ball) {
    return this.active.made?.(p, ball) ?? true;
  }
  miss(p, ball) {
    return this.active.miss?.(p, ball) ?? true;
  }
  settled() {
    const { b } = this;
    return b.ref?.fouls === 5 || ['slam', 'five', 'cheer', 'eject'].includes(b.phase);
  }
  hurt(p) {
    const s = this.sim,
      q = s.q;
    if (this.rescue || this.settled()) {
      p.hp = Math.max(1, p.hp);
      return true;
    }
    if (!q.zed) {
      // Knockdowns cost position in a duel, never a seat.
      if (q.ball.owner === p.id) s.loose(p.x, p.y + 1.42, p.z, 0, 4, -p.z * 0.22);
      p.hp = 3;
      p.stun = q.t + 0.72;
      return true;
    }
    // Don't let simultaneous contacts skip the last-survivor cut-in.
    if (!this.b.saved && s.players().some((v) => v.ghost) && !s.players().some((v) => v !== p && alive(v))) {
      p.hp = 1;
      return true;
    }
    return false;
  }
  pressure(living) {
    const s = this.sim,
      q = s.q;
    if (
      q.t < this.spawnAt ||
      this.settled() ||
      ['reset', 'preview', 'foul', 'catch', 'lob', 'lift'].includes(this.b.phase)
    )
      return;
    this.spawnAt = q.t + (living <= 2 ? 6.2 : 4.35);
    if (q.foes.length >= Math.min(6, living + 1)) return;
    const k = this.spawnIndex++;
    const mob = s.foe((k % 2 ? 1 : -1) * (q.w - 0.78), [-1, 6.3, 1.4, -6.3][k % 4]);
    if (mob && !q.foes.includes(mob)) q.foes.push(mob);
  }
  afterThrow() {
    const { sim: s, b } = this,
      q = s.q;
    if (q.kind === 'foul') {
      if (b.free.wave >= 3 || Math.max(...q.score) >= 4 || q.time <= 0) {
        s.finish(this.rescue.winner(), 'Both hands went with the ball.', 'Se le fueron las dos manos.');
      } else this.rescue = new LastChance(s, b.free.wave + 1);
      return;
    }
    this.rescue = null;
    b.free = null;
    this.spawnAt = q.t + 4.65;
    this.play.resume();
  }
  step(dt) {
    const { sim: s, b } = this,
      q = s.q;
    if (q.finished) return;
    if (this.rescue) {
      if (q.kind !== 'foul') q.time += dt;
      if (this.rescue.step(dt)) this.afterThrow();
      return;
    }
    if (q.zed && !this.settled()) {
      const players = s.players(),
        n = players.filter(alive).length;
      if (!n) {
        s.finish(1, 'The dead have the floor.', 'La cancha es de los muertos.');
        return;
      }
      if (n === 1 && !b.saved && q.time > 0 && players.some((p) => p.ghost)) {
        b.saved = true;
        this.rescue = new LastChance(s);
        return;
      }
      this.pressure(n);
    }
    this.play.step(dt);
  }
  expire() {
    if (this.sim.q.finished) return true;
    if (this.rescue) {
      if (this.sim.q.kind === 'foul') this.afterThrow();
      return true;
    }
    return this.play.expire();
  }
}
