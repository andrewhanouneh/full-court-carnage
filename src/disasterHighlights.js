// Keep pre-roll, the active take and three short clips. The cap is on
// distinct game states, including the highest point in each take.
const PRE = 2.4,
  POST = 1.2,
  MAX_CLIPS = 3,
  MAX_FRAMES = 125,
  EPS = 1e-9;

export class Highlights {
  constructor() {
    this.reset();
  }

  reset() {
    this._pre = [];
    this._saved = [];
    this._pending = null;
    this._seg = 0;
    this._seq = 0;
  }

  push(frame, signal = null) {
    const t = frame.t;
    if (this._pending && t > this._pending.endT + EPS) this._commit();
    const pre = this._pre;
    if (!pre.length || pre[pre.length - 1] !== frame) pre.push(frame);
    let drop = 0;
    while (drop < pre.length - 1 && pre[drop].t < t - PRE - EPS) drop++;
    if (drop) pre.splice(0, drop);

    if (this._pending) {
      const pf = this._pending.frames;
      if (pf[pf.length - 1] !== frame) pf.push(frame);
      if (signal && signal.rank > this._pending.rank) {
        const { title, id, kind, round, rank } = signal;
        Object.assign(this._pending, {
          title,
          id,
          kind,
          round,
          rank,
          peakT: t,
          peakFrame: frame,
          endT: t + POST,
        });
        let trim = 0;
        while (trim < pf.length - 1 && pf[trim].t < t - PRE - EPS) trim++;
        if (trim) pf.splice(0, trim);
      }
    } else if (signal) {
      this._start(frame, signal);
    }
    this._enforceCap(frame);
  }

  cut() {
    if (this._pending) this._commit();
    this._pre.length = 0;
    this._seg++;
  }

  clips() {
    const pool = this._pending ? [...this._saved, this._pending] : this._saved;
    return this._select(pool)
      .sort((a, b) => a.peakT - b.peakT || a.seq - b.seq)
      .map(({ title, id, kind, round, rank, frames }) => ({
        title,
        id,
        kind,
        round,
        rank,
        frames: frames.slice(),
      }));
  }

  _start(frame, signal) {
    const t = frame.t;
    let minPreT = -Infinity;
    for (let i = this._saved.length - 1; i >= 0; i--) {
      const c = this._saved[i];
      if (c.seg !== this._seg) continue;
      if (t - c.peakT <= PRE + EPS) {
        if (signal.rank <= c.rank) return;
        this._saved.splice(i, 1);
        continue;
      }
      const lastT = c.frames[c.frames.length - 1].t;
      if (lastT > minPreT) minPreT = lastT;
    }
    const frames = this._pre.filter((f) => f.t > minPreT + EPS);
    if (!frames.length || frames[frames.length - 1] !== frame) frames.push(frame);
    const { title, id, kind, round, rank } = signal;
    this._pending = {
      title,
      id,
      kind,
      round,
      rank,
      peakT: t,
      peakFrame: frame,
      endT: t + POST,
      seg: this._seg,
      seq: ++this._seq,
      frames,
    };
  }

  _commit() {
    const p = this._pending;
    this._pending = null;
    if (p && p.frames.length) this._saved = this._select([...this._saved, p]);
  }

  // Each completed clip competes against at most three saved moments.
  // Keep a peak, then reward different pilots, subjects and chapters.
  _select(pool) {
    if (pool.length <= MAX_CLIPS) return pool.slice();
    const peak = Math.max(...pool.map((c) => c.rank));
    const candidates = pool
      .map((drop) => pool.filter((c) => c !== drop))
      .filter((group) => group.some((c) => c.rank === peak));
    const score = (group) => {
      const unique = (k) => new Set(group.map((c) => c[k])).size;
      const total = group.reduce((s, c) => s + c.rank, 0);
      return total + 1.75 * (unique('id') + unique('kind')) + 0.003 * total + 0.0005 * unique('round');
    };
    // Retain earlier incidents if the scores tie.
    return candidates.reverse().sort((a, b) => score(b) - score(a))[0];
  }

  _enforceCap(curFrame) {
    const pools = [
      this._pre,
      ...(this._pending ? [this._pending.frames] : []),
      ...this._saved.map((c) => c.frames),
    ];
    if (pools.reduce((s, p) => s + p.length, 0) <= MAX_FRAMES) return;
    const unique = new Set(pools.flat());
    if (unique.size <= MAX_FRAMES) return;
    const prot = new Set([
      curFrame,
      ...(this._pending ? [this._pending.peakFrame] : []),
      ...this._saved.map((c) => c.peakFrame),
    ]);
    while (unique.size > MAX_FRAMES) {
      let victim = null,
        bestLen = 0;
      for (const p of pools) {
        if (p.length < 3 || p.length <= bestLen) continue;
        let minGap = Infinity,
          cand = null;
        for (let i = 1; i < p.length - 1; i++) {
          if (prot.has(p[i])) continue;
          const gap = p[i + 1].t - p[i - 1].t;
          if (gap < minGap) {
            minGap = gap;
            cand = p[i];
          }
        }
        if (cand) {
          bestLen = p.length;
          victim = cand;
        }
      }
      if (!victim) break;
      unique.delete(victim);
      for (const p of pools) {
        let idx;
        while ((idx = p.indexOf(victim)) !== -1) p.splice(idx, 1);
      }
    }
  }
}
