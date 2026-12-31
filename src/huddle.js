const TAU = Math.PI * 2;
const DIRS = new Set(['mix', 'cover', 'attack', 'rally', 'hold']);
// Role affinity [runner, guard, medic, screen, wait, scout] for roles 0..7
const AFF = [
  [0.3, 0.7, 0.9, 0.5, 0.5, 0.3],
  [0.9, 0.5, 0.3, 0.4, 0.3, 0.7], // 0 mechanic, 1 passer
  [0.4, 0.7, 0.2, 1.0, 0.3, 0.6],
  [0.2, 0.7, 1.3, 0.2, 0.4, 0.3], // 2 shooter,  3 medic
  [0.2, 1.2, 0.4, 0.9, 0.5, 0.2],
  [0.8, 0.8, 0.4, 0.5, 0.3, 0.6], // 4 shield,   5 driver
  [1.3, 0.3, 0.2, 0.3, 0.2, 0.7],
  [0.6, 0.3, 0.2, 0.7, 0.2, 1.3], // 6 runner,   7 scout
];
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const unit = (x, z, fx = 1, fz = 0, l = Math.hypot(x, z)) => (l > 1e-4 ? [x / l, z / l] : [fx, fz]);
const hash = (seed, a, b = 0) => {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (const ch of `${a}:${b}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 0x85ebca6b) >>> 0;
    h = ((h << 13) | (h >>> 19)) >>> 0;
  }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export class Huddle {
  #seed;
  #bots = new Map();
  #people = new Map();
  #runnerId = null;
  #runnerUntil = 0;
  #lastTime = NaN;
  #lastProg = 0;
  #progTime = 0;
  #lastDir = '';
  constructor(seed = 1) {
    this.#seed = (Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) : 1) >>> 0;
  }
  plan(time, people, bots, mission, directive, danger) {
    const t = num(time, 0),
      reset = Number.isFinite(this.#lastTime) && t < this.#lastTime;
    const dt = Number.isFinite(this.#lastTime) && !reset ? clamp(t - this.#lastTime, 0.05, 1) : 0.2;
    const dir = DIRS.has(directive) ? directive : 'mix';
    const m = {
      x: num(mission?.x),
      z: num(mission?.z),
      progress: num(mission?.progress),
      reach: Math.max(1, num(mission?.reach, 4)),
    };
    if (!Number.isFinite(this.#lastTime) || reset) {
      this.#lastProg = m.progress;
      this.#progTime = t;
      if (reset) {
        this.#runnerId = null;
        this.#runnerUntil = 0;
      }
    } else if (m.progress > this.#lastProg + 1e-4) {
      this.#lastProg = m.progress;
      this.#progTime = t;
    }
    const rawP = Array.isArray(people) ? people : [],
      rawB = Array.isArray(bots) ? bots : [],
      rawD = Array.isArray(danger) ? danger : [];
    let mh = 0;
    for (const u of rawP) mh = Math.max(mh, num(u?.hp));
    for (const u of rawB) mh = Math.max(mh, num(u?.hp));
    const hpScale = mh > 0 && mh <= 1.5 ? 1 : 100,
      nextPeople = new Map(),
      alive = [];
    for (const p of rawP) {
      if (!p || p.id == null) continue;
      const x = num(p.x),
        z = num(p.z),
        vx = num(p.vx),
        vz = num(p.vz),
        ghost = Boolean(p.ghost);
      const prev = this.#people.get(p.id),
        [fx, fz] = unit(m.x - x, m.z - z),
        spd = Math.hypot(vx, vz);
      let hx = prev?.hx ?? fx,
        hz = prev?.hz ?? fz;
      if (spd > 0.45) [hx, hz] = unit(hx * 0.65 + (vx / spd) * 0.35, hz * 0.65 + (vz / spd) * 0.35, fx, fz);
      const revUntil = reset ? -1 : prev?.ghost && !ghost ? t + 4.5 : (prev?.revUntil ?? -1);
      const distM = Math.hypot(m.x - x, m.z - z),
        velM = vx * fx + vz * fz,
        closeM = prev && !reset ? (prev.distM - distM) / dt : velM;
      const actNow =
        !ghost &&
        ((distM <= m.reach * 2.8 + 3 && (velM > 0.35 || closeM > 0.35)) ||
          (distM <= m.reach * 1.25 && (t - this.#progTime < 0.8 || velM > 0.05)));
      const adv = ghost
        ? 0
        : prev && !reset
          ? clamp(prev.adv + (actNow ? 0.45 : -0.3), 0, 1)
          : actNow
            ? 0.8
            : 0;
      const st = {
        id: p.id,
        x,
        z,
        vx,
        vz,
        ghost,
        ride: Boolean(p.ride),
        hp: clamp(num(p.hp, hpScale) / hpScale, 0, 1),
        hx,
        hz,
        distM,
        revUntil,
        adv,
        revived: !ghost && t < revUntil,
      };
      nextPeople.set(p.id, st);
    }
    for (const st of nextPeople.values()) if (!st.ghost) alive.push(st);
    alive.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    this.#people = nextPeople;
    const threats = [];
    for (const d of rawD) {
      if (!d || (d.hp != null && num(d.hp, 1) <= 0)) continue;
      const td = { x: num(d.x), z: num(d.z), vx: num(d.vx), vz: num(d.vz) };
      let anchor = m,
        bestD = Math.hypot(m.x - td.x, m.z - td.z);
      for (const p of alive) {
        const dp = Math.hypot(p.x - td.x, p.z - td.z);
        if (dp < bestD) {
          bestD = dp;
          anchor = p;
        }
      }
      const [tx, tz] = unit(anchor.x - td.x, anchor.z - td.z),
        appr = td.vx * tx + td.vz * tz;
      if (bestD <= 22)
        threats.push({ ...td, anchor, dist: bestD, score: 24 - bestD + Math.max(0, appr) * 1.5 });
    }
    threats.sort((a, b) => b.score - a.score || a.x - b.x || a.z - b.z);
    let leadAdv = null,
      leadHuman = null;
    for (const p of alive) {
      let nt = 0;
      for (const th of threats) if (Math.hypot(th.x - p.x, th.z - p.z) < 10) nt += 0.6;
      p.vuln = (1 - p.hp) * 1.8 + (p.revived ? 1.4 : 0) + (p.ride ? 0.2 : 0) + Math.min(1.2, nt);
      if (p.adv >= 0.4 && (!leadAdv || p.distM < leadAdv.distM)) leadAdv = p;
      if (!leadHuman || p.distM < leadHuman.distM) leadHuman = p;
    }
    if (leadAdv) leadHuman = leadAdv;
    const needRunner =
      dir === 'mix' &&
      !leadAdv &&
      (t - this.#progTime >= 0.6 || (leadHuman ? leadHuman.distM : Infinity) > m.reach * 1.3);
    const bMap = new Map();
    for (const b of rawB)
      if (b && b.id != null)
        bMap.set(b.id, {
          id: b.id,
          x: num(b.x),
          z: num(b.z),
          vx: num(b.vx),
          vz: num(b.vz),
          ghost: Boolean(b.ghost),
          ride: Boolean(b.ride),
          role: clamp(Math.trunc(num(b.role, 0)), 0, 7),
        });
    const normBots = [...bMap.values()].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const unassigned = new Map(normBots.filter((b) => !b.ghost).map((b) => [b.id, b]));
    if (!unassigned.has(this.#runnerId)) {
      this.#runnerId = null;
      this.#runnerUntil = 0;
    }
    const plan = new Map(),
      load = new Map(),
      groups = new Map();
    const addG = (k, it) => (groups.has(k) ? groups.get(k) : groups.set(k, []).get(k)).push(it);
    const sticky = (prev, job, tid) =>
      !prev || reset
        ? 0
        : (prev.job === job ? (t < prev.holdUntil ? 1.2 : 0.65) : 0) +
          (tid != null && prev.targetId === tid ? 0.55 : 0);
    const pick = (fn) => {
      let best = null,
        bs = -Infinity;
      for (const b of unassigned.values()) {
        const s = fn(b, this.#bots.get(b.id)) + hash(this.#seed, b.id, 7) * 0.02;
        if (s > bs) {
          bs = s;
          best = b;
        }
      }
      if (best) unassigned.delete(best.id);
      return best;
    };
    const put = (b, job, act, tx, tz, targetId = null, ex = {}) => {
      const it = { b, job, act, tx, tz, targetId, ...ex };
      plan.set(b.id, it);
      return it;
    };
    for (const b of normBots)
      if (b.ghost) {
        const a = leadHuman || m,
          g = hash(this.#seed, b.id, 1) * TAU;
        put(b, 'wait', false, a.x + Math.cos(g) * 4.5, a.z + Math.sin(g) * 4.5);
      }
    if (dir === 'hold') {
      for (const b of [...unassigned.values()]) {
        unassigned.delete(b.id);
        const prev = this.#bots.get(b.id);
        const ax = this.#lastDir === 'hold' && prev?.holding ? prev.ax : b.x,
          az = this.#lastDir === 'hold' && prev?.holding ? prev.az : b.z;
        put(b, 'wait', false, ax, az, null, { holding: true, ax, az });
      }
    } else {
      const actAll = dir === 'attack';
      if (needRunner || actAll) {
        const r = pick(
          (b) =>
            AFF[b.role][0] * 2.2 -
            Math.hypot(m.x - b.x, m.z - b.z) * 0.04 +
            (b.ride ? 0.25 : 0) +
            (b.id === this.#runnerId ? (t < this.#runnerUntil ? 2.0 : 0.85) : 0),
        );
        if (r) {
          if (r.id !== this.#runnerId) {
            this.#runnerId = r.id;
            this.#runnerUntil = t + 1.6;
          }
          put(r, 'runner', true, m.x, m.z, 'mission');
        }
      } else {
        this.#runnerId = null;
        this.#runnerUntil = 0;
      }
      for (const p of alive
        .filter((p) => p.vuln >= 0.75)
        .sort((a, b) => b.vuln - a.vuln || String(a.id).localeCompare(String(b.id)))) {
        if (!unassigned.size) break;
        const b = pick(
          (x, prev) =>
            AFF[x.role][2] * 2.0 - Math.hypot(p.x - x.x, p.z - x.z) * 0.05 + sticky(prev, 'medic', p.id),
        );
        if (b) {
          load.set(p.id, (load.get(p.id) || 0) + 1);
          addG(p.id, put(b, 'medic', actAll, p.x, p.z, p.id));
        }
      }
      const scrPool =
        dir === 'rally'
          ? threats.filter((th) => Math.hypot(th.x - (leadHuman || m).x, th.z - (leadHuman || m).z) < 10)
          : threats;
      const maxScr = Math.min(
        2,
        scrPool.length,
        dir === 'cover' && alive.length ? Math.max(0, unassigned.size - 1) : unassigned.size,
      );
      for (let i = 0; i < maxScr; i++) {
        const th = scrPool[i],
          lx = th.x + th.vx * 0.4,
          lz = th.z + th.vz * 0.4,
          [ux, uz] = unit(th.anchor.x - lx, th.anchor.z - lz);
        const ix = lx + ux * Math.min(2.2, th.dist * 0.45),
          iz = lz + uz * Math.min(2.2, th.dist * 0.45);
        const b = pick(
          (x, prev) =>
            AFF[x.role][3] * 2.0 - Math.hypot(ix - x.x, iz - x.z) * 0.05 + sticky(prev, 'screen', 'screen'),
        );
        if (b) put(b, 'screen', actAll, ix, iz, 'screen');
      }
      const uncov = alive.filter((p) => !(load.get(p.id) > 0)).length;
      if (
        (dir === 'mix' || actAll) &&
        unassigned.size > uncov &&
        [...unassigned.values()].some((b) => AFF[b.role][5] >= 0.7)
      ) {
        const sc = pick(
          (x, prev) => (AFF[x.role][5] >= 0.7 ? AFF[x.role][5] * 2.0 : -9) + sticky(prev, 'scout', 'mission'),
        );
        if (sc) addG('mission', put(sc, 'scout', actAll, m.x, m.z, 'mission'));
      }
      for (const b of [...unassigned.values()]) {
        unassigned.delete(b.id);
        const prev = this.#bots.get(b.id);
        if (actAll) addG('mission', put(b, b.role === 7 ? 'scout' : 'runner', true, m.x, m.z, 'mission'));
        else if (dir === 'rally' && leadHuman)
          addG(
            leadHuman.id,
            put(b, b.role === 7 ? 'scout' : 'guard', false, leadHuman.x, leadHuman.z, leadHuman.id),
          );
        else if (alive.length) {
          let bestP = alive[0],
            bestC = Infinity;
          for (const p of alive) {
            const c =
              (load.get(p.id) || 0) * 5 +
              Math.hypot(p.x - b.x, p.z - b.z) * 0.05 -
              p.vuln * 0.6 -
              (prev?.targetId === p.id ? 0.7 : 0);
            if (c < bestC) {
              bestC = c;
              bestP = p;
            }
          }
          load.set(bestP.id, (load.get(bestP.id) || 0) + 1);
          addG(bestP.id, put(b, 'guard', false, bestP.x, bestP.z, bestP.id));
        } else addG('mission', put(b, b.role === 7 ? 'scout' : 'guard', false, m.x, m.z, 'mission'));
      }
    }
    for (const [key, items] of groups) {
      const p = key === 'mission' ? null : this.#people.get(key),
        anchor = p || m,
        n = items.length;
      let base = p
        ? p === leadAdv
          ? Math.atan2(p.z - m.z, p.x - m.x)
          : Math.atan2(p.hz, p.hx) + Math.PI
        : Math.atan2((leadHuman?.z ?? 0) - m.z, (leadHuman?.x ?? 0) - m.x);
      if (p && p !== leadAdv && threats.length && Math.hypot(threats[0].x - p.x, threats[0].z - p.z) < 14)
        base = Math.atan2(threats[0].z - p.z, threats[0].x - p.x);
      const span = n === 1 ? 0 : Math.min(TAU * 0.8, (n - 1) * 0.95);
      for (let k = 0; k < n; k++) {
        const it = items[k],
          g =
            base + (n === 1 ? (hash(this.#seed, it.b.id, 3) - 0.5) * 0.45 : -span / 2 + (k / (n - 1)) * span);
        const r = p
          ? (dir === 'rally' ? 3.2 : it.job === 'medic' ? 2.3 : 2.9) +
            (k % 2) * 0.75 +
            (p === leadAdv ? 0.6 : 0)
          : dir === 'attack'
            ? 2.3 + (k % 2) * 0.85
            : m.reach + 2.2 + (k % 2) * 0.95;
        it.tx = anchor.x + Math.cos(g) * r;
        it.tz = anchor.z + Math.sin(g) * r;
      }
    }
    const arr = normBots.map((b) => {
      const it = plan.get(b.id),
        prev = this.#bots.get(b.id),
        snap = !prev || reset || (dir === 'hold' && this.#lastDir !== 'hold');
      const a = dir === 'hold' ? 0.35 : clamp(dt * 2.4, 0.25, 0.55);
      it.x = snap ? it.tx : prev.x + (it.tx - prev.x) * a;
      it.z = snap ? it.tz : prev.z + (it.tz - prev.z) * a;
      return it;
    });
    const minSep = dir === 'hold' ? 1.6 : dir === 'attack' ? 1.9 : 2.15;
    for (let pass = 0; pass < 14; pass++) {
      if (dir !== 'hold')
        for (const a of arr) {
          for (const p of alive) {
            const dx = a.x - p.x,
              dz = a.z - p.z,
              d = Math.hypot(dx, dz),
              pad = p === leadAdv ? 2.5 : 1.7;
            if (d < pad) {
              const g = d > 1e-4 ? Math.atan2(dz, dx) : hash(this.#seed, a.b.id, p.id) * TAU;
              a.x = p.x + Math.cos(g) * pad;
              a.z = p.z + Math.sin(g) * pad;
            }
          }
          if (!a.act) {
            const dx = a.x - m.x,
              dz = a.z - m.z,
              d = Math.hypot(dx, dz),
              pad = m.reach + 1.5;
            if (d < pad) {
              const g = d > 1e-4 ? Math.atan2(dz, dx) : hash(this.#seed, a.b.id, 99) * TAU;
              a.x = m.x + Math.cos(g) * pad;
              a.z = m.z + Math.sin(g) * pad;
            }
          }
        }
      for (let i = 0; i < arr.length; i++)
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i],
            b = arr[j],
            dx = a.x - b.x,
            dz = a.z - b.z,
            d = Math.hypot(dx, dz);
          if (d < minSep) {
            const g = d > 1e-4 ? Math.atan2(dz, dx) : hash(this.#seed, a.b.id, b.b.id) * TAU;
            const push = (minSep - d) * 0.52,
              cx = Math.cos(g) * push,
              cz = Math.sin(g) * push;
            a.x += cx;
            a.z += cz;
            b.x -= cx;
            b.z -= cz;
          }
        }
    }
    const nextBots = new Map(),
      out = new Map();
    for (const it of arr) {
      const id = it.b.id,
        prev = this.#bots.get(id),
        fx = num(it.x),
        fz = num(it.z);
      const holdUntil = prev && !reset && prev.job === it.job ? prev.holdUntil : t + 1.2;
      nextBots.set(id, {
        job: it.job,
        x: fx,
        z: fz,
        holdUntil,
        targetId: it.targetId,
        holding: Boolean(it.holding),
        ax: num(it.ax, fx),
        az: num(it.az, fz),
      });
      out.set(id, { job: it.job, x: fx, z: fz, act: Boolean(it.act) });
    }
    this.#bots = nextBots;
    this.#lastTime = t;
    this.#lastDir = dir;
    return out;
  }
}
