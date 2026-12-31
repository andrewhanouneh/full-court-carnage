// Weight the four moves by role, distance to the rim and available space.
// Each possession permits one decision, with less weight on the last move.
const MAX_HOLD = 1.45;
const MAX_DELAY = 0.75;

const ROLES = [
  { w: [1.0, 1.0, 1.0, 1.0], spd: 1.0, drv: 1.0, brk: 1.0 },
  { w: [0.85, 1.15, 0.75, 2.3], spd: 1.02, drv: 0.98, brk: 1.02 },
  { w: [1.9, 0.75, 2.0, 0.7], spd: 0.96, drv: 0.96, brk: 1.12 },
  { w: [1.15, 1.25, 1.15, 1.15], spd: 1.04, drv: 1.02, brk: 1.02 },
  { w: [1.7, 0.65, 1.35, 0.85], spd: 0.88, drv: 1.14, brk: 1.08 },
  { w: [1.2, 1.1, 1.15, 0.85], spd: 1.02, drv: 1.04, brk: 1.0 },
  { w: [0.75, 2.25, 0.9, 0.95], spd: 1.18, drv: 1.14, brk: 0.98 },
  { w: [1.05, 1.3, 1.0, 1.35], spd: 1.06, drv: 1.04, brk: 1.02 },
];

// Durations in seconds. The first pair of velocities sells the fake, the
// second controls the exit. Positive forward means towards the rim.
const MOVES = [
  null,
  { dur: 0.44, split: 0.48, delayEnd: 0.62, ts: -0.35, tf: -1.4, cs: 2.6, cf: 2.2 },
  { dur: 0.48, split: 0.38, delayEnd: 0.72, ts: -2.1, tf: -1.1, cs: 4.6, cf: 2.6 },
  { dur: 0.46, split: 0.36, delayEnd: 0.85, ts: -1.2, tf: 2.0, cs: 2.5, cf: -3.8 },
  { dur: 0.38, split: 0.45, delayEnd: 0.72, ts: -1.6, tf: 0.9, cs: 1.4, cf: -1.2 },
];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const clean = (v, fallback, lo, hi) => (Number.isFinite(v) ? clamp(v, lo, hi) : fallback);
const roomScale = (room) => clamp((room - 0.35) / 1.0, 0, 1);
const zero = (v) => (v === 0 ? 0 : v);

export class HandleRead {
  constructor(seed = 1, level = 1, role = 0) {
    this.level = Number.isFinite(level) ? clamp(Math.round(level), 0, 2) : 1;
    this.role = Number.isFinite(role) ? clamp(Math.round(role), 0, 7) : 0;
    const base = Number.isFinite(seed) ? Math.trunc(seed) | 0 : 1;
    this._rng = (base ^ Math.imul(this.role + 1, 0x9e3779b1) ^ Math.imul(this.level + 1, 0x85ebca6b)) | 0;
    this._move = 0;
    this._sign = 1;
    this._elapsed = 0;
    this._duration = 0;
    this._jumped = false;
    this._used = false;
    this._hadHold = false;
    this._lastHeld = 0;
    this._pressureAge = 0;
    this._delayTime = 0;
    this._lastMove = 0;
    this._repeatStreak = 0;
    this._lastSign = 1;
    this._rollHold();
  }

  _rand() {
    let t = (this._rng = (this._rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  _rollHold() {
    this._pickRoll = this._rand();
    this._sideRoll = this._rand();
    this._delayBias = this._rand();
    this._durJitter = this._rand() * 2 - 1;
  }

  _cancel() {
    this._move = 0;
    this._elapsed = 0;
    this._duration = 0;
    this._jumped = false;
  }

  _idle() {
    return { move: 0, phase: 0, sign: this._sign, strafe: 0, forward: 0, delay: false, jump: false };
  }

  _pressure(gap, closing) {
    if (!Number.isFinite(gap)) return 0;
    const near = clamp((3.5 - gap) / 2.5, 0, 1);
    const close = gap < 4.4 ? clamp((closing - 0.6) / 3.0, 0, 1) * clamp((4.4 - gap) / 2.2, 0, 1) : 0;
    const retreat = closing < -0.4 ? Math.min(0.45, (-closing - 0.4) * 0.2) : 0;
    return Math.max(0, Math.max(near, close * 0.9) - retreat);
  }

  _chooseSign(side, left, right) {
    const leftBlocked = left < 0.85;
    const rightBlocked = right < 0.85;
    if (leftBlocked !== rightBlocked) return leftBlocked ? 1 : -1;
    const bias = (Math.min(right, 4) - Math.min(left, 4)) * 1.2 - clamp(side, -2, 2) * 1.5;
    if (bias > 0.35) return 1;
    if (bias < -0.35) return -1;
    const nudge = (this._lastSign > 0 ? -0.15 : 0.15) + bias * 0.4;
    return this._sideRoll + nudge >= 0.5 ? 1 : -1;
  }

  _startMove(distance, closing, side, gap, left, right, canPass) {
    const sign = this._chooseSign(side, left, right);
    const finishRoom = sign > 0 ? right : left;
    const closeHard = clamp((closing - 0.5) / 2.5, 0, 1);
    const tight = clamp((2.3 - gap) / 1.5, 0, 1);
    const inRange = distance <= 9.2 ? clamp((9.5 - distance) / 3.5, 0.2, 1) : 0.1;
    const midOrOut = clamp((distance - 1.8) / 2.2, 0.15, 1);
    const laneOpen = clamp((finishRoom - 0.75) / 1.4, 0, 1);
    const trapped = left < 0.9 && right < 0.9;
    const retreating = closing < -0.5 && gap > 1.6;
    const raw = [
      0,
      !retreating && gap < 3.6 && (closing > 0.1 || gap < 2.1)
        ? (0.35 + 1.35 * closeHard + 0.65 * tight) * inRange
        : 0,
      finishRoom >= 0.95
        ? (0.45 + 1.1 * laneOpen + 0.55 * clamp(Math.abs(side), 0, 1) + 0.35 * closeHard) *
          clamp((3.5 - gap) / 2.0, 0.15, 1)
        : 0,
      distance <= 9.8 && (gap < 2.9 || closing > 0.9)
        ? (0.3 + tight + 0.95 * closeHard + (trapped ? 0.8 : 0)) * midOrOut * inRange
        : 0,
      canPass
        ? 0.35 + 0.95 * tight + 0.7 * closeHard + (trapped ? 0.95 : 0) + (distance > 6.5 ? 0.55 : 0)
        : 0,
    ];
    const roleW = ROLES[this.role].w;
    const sharp = 0.85 + 0.2 * this.level;
    const weights = [0, 0, 0, 0, 0];
    let total = 0;
    for (let m = 1; m <= 4; m++) {
      weights[m] = raw[m] > 0 ? Math.pow(raw[m] * roleW[m - 1], sharp) : 0;
      total += weights[m];
    }
    if (this._lastMove > 0 && weights[this._lastMove] > 0 && total - weights[this._lastMove] > 0.05) {
      const reduced = weights[this._lastMove] * (0.32 / (1 + this._repeatStreak));
      total -= weights[this._lastMove] - reduced;
      weights[this._lastMove] = reduced;
    }
    if (total <= 0) return false;
    let pick = this._pickRoll * total;
    let chosen = 0;
    for (let m = 1; m <= 4; m++) {
      if (weights[m] <= 0) continue;
      chosen = m;
      pick -= weights[m];
      if (pick <= 0) break;
    }
    if (chosen === 0) return false;
    this._move = chosen;
    this._sign = sign;
    this._duration = MOVES[chosen].dur * (1.08 - 0.08 * this.level) * (1 + 0.06 * this._durJitter);
    this._elapsed = 0;
    this._jumped = false;
    this._repeatStreak = chosen === this._lastMove ? this._repeatStreak + 1 : 0;
    this._lastMove = chosen;
    this._lastSign = sign;
    return true;
  }

  _evaluate(move, phase, done, left, right, grounded, delayDt) {
    const cfg = MOVES[move];
    const profile = ROLES[this.role];
    const skill = 0.84 + 0.13 * this.level;
    const sign = this._sign;
    let strafe = 0;
    let forward = 0;
    if (!done) {
      const isTele = phase < cfg.split;
      const env = Math.sin(Math.PI * (isTele ? phase / cfg.split : (phase - cfg.split) / (1 - cfg.split)));
      const room = roomScale((isTele ? -sign : sign) > 0 ? right : left);
      const lat = isTele ? cfg.ts : cfg.cs;
      const fwd = isTele ? cfg.tf : cfg.cf;
      strafe = sign * lat * skill * profile.spd * room * env;
      forward = fwd * skill * (fwd < 0 ? profile.brk : profile.drv) * env;
    }
    let delay = !done && phase < cfg.delayEnd;
    if (delay) {
      if (this._delayTime + delayDt > MAX_DELAY) delay = false;
      else this._delayTime += delayDt;
    }
    const jump = done && grounded && !this._jumped && move === 3;
    if (jump) this._jumped = true;
    return { move, phase: zero(phase), sign, strafe: zero(strafe), forward: zero(forward), delay, jump };
  }

  step(dt, a) {
    const stepDt = clean(dt, 0, 0, 0.1);
    const inp = a && typeof a === 'object' ? a : {};
    const held = clean(inp.held, 0, 0, 1e6);
    const ready = Boolean(inp.ready);
    const distance = inp.distance === Infinity ? 100 : clean(inp.distance, 5, 0, 100);
    const closing = clean(inp.closing, 0, -30, 30);
    const side = clean(inp.side, 0, -20, 20);
    const gap = inp.gap === Infinity ? Infinity : clean(inp.gap, Infinity, 0, 1e6);
    const left = inp.left === Infinity ? 20 : clean(inp.left, 0, 0, 20);
    const right = inp.right === Infinity ? 20 : clean(inp.right, 0, 0, 20);
    const canPass = Boolean(inp.canPass);
    const requested = Boolean(inp.requested);
    const grounded = Boolean(inp.grounded);

    if (held <= 0 || (this._hadHold && held < this._lastHeld - 1e-6)) {
      if (this._hadHold) {
        this._rollHold();
        this._hadHold = false;
      }
      this._cancel();
      this._used = false;
      this._pressureAge = 0;
      this._delayTime = 0;
    }
    this._lastHeld = held;
    if (held > 0) this._hadHold = true;
    if (held <= 0 || !ready || requested || held > MAX_HOLD || (this._move === 4 && !canPass)) {
      this._cancel();
      this._pressureAge = 0;
      return this._idle();
    }

    let delayDt = stepDt;
    if (this._move === 0) {
      if (!this._used && held < MAX_HOLD && stepDt > 0) {
        const pressure = this._pressure(gap, closing);
        if (pressure >= 0.22) {
          this._pressureAge += stepDt;
          const wait = (0.04 + 0.05 * this._delayBias) * (1.25 - 0.6 * pressure) * (1.14 - 0.14 * this.level);
          if (
            this._pressureAge >= wait &&
            this._startMove(distance, closing, side, gap, left, right, canPass)
          ) {
            const overshoot = clamp(this._pressureAge - wait, 0, stepDt);
            this._elapsed = overshoot;
            this._used = true;
            delayDt = overshoot;
          }
        } else {
          this._pressureAge = Math.max(0, this._pressureAge - stepDt * 2);
        }
      }
      if (this._move === 0) return this._idle();
    } else {
      this._elapsed += stepDt;
    }

    const phase = this._duration > 0 ? clamp(this._elapsed / this._duration, 0, 1) : 1;
    const done = this._elapsed >= this._duration - 1e-9;
    const out = this._evaluate(this._move, phase, done, left, right, grounded, delayDt);
    if (done) this._cancel();
    return out;
  }
}
