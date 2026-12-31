// Adaptation 0..5 feel presets: rookies -> varsity -> blitz -> trap -> overtime
const ADAPT = [
  { lead: 0.15, pace: 0.84, gap: 5.4, lane: 0.72, hyst: 5.5, uses: 1, breath: 2.8, wind: 0.6, dur: 1.2 },
  { lead: 0.35, pace: 0.88, gap: 4.9, lane: 0.66, hyst: 4.8, uses: 2, breath: 2.4, wind: 0.6, dur: 1.4 },
  { lead: 0.55, pace: 0.93, gap: 4.4, lane: 0.6, hyst: 4.2, uses: 2, breath: 2.0, wind: 0.6, dur: 1.6 },
  { lead: 0.75, pace: 0.97, gap: 4.0, lane: 0.55, hyst: 3.6, uses: 3, breath: 1.6, wind: 0.4, dur: 1.8 },
  { lead: 0.92, pace: 1.01, gap: 3.6, lane: 0.5, hyst: 3.1, uses: 3, breath: 1.3, wind: 0.4, dur: 2.0 },
  { lead: 1.1, pace: 1.05, gap: 3.3, lane: 0.46, hyst: 2.6, uses: 4, breath: 1.0, wind: 0.4, dur: 2.2 },
];
const READY_ROLES = [0, 3, 2, 4, 1];
const EPS = 1e-6;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const cmpId = (a, b) =>
  a === b ? 0 : typeof a === typeof b ? (a < b ? -1 : 1) : typeof a < typeof b ? -1 : 1;
const specRank = (m) => (m.car ? 3 : m.heavy ? 2 : m.siege ? 1 : 0);

const seedHash = (s) => {
  let h = 2166136261 >>> 0;
  for (const ch of String(s ?? 0)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h >>> 0;
};
const u01 = (seed, a, b = 0) => {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (const v of [a, b]) {
    for (const ch of String(v)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    h = Math.imul(h ^ 0x85ebca6b, 0xc2b2ae35) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const centroid = (ids, byId) => {
  let x = 0,
    z = 0;
  for (const id of ids) {
    const m = byId.get(id);
    x += m.x;
    z += m.z;
  }
  return [x / ids.length, z / ids.length];
};

export class PressBreak {
  #seed;
  #packs = new Map();
  #mobs = new Map();
  #heroes = new Map();
  #nextPid = 0;
  #lastT = null;

  constructor(seed = 1) {
    this.#seed = seedHash(seed);
  }

  update(time, mobs, heroes, adaptation = 2, bounds = { x: 36, z: 30 }) {
    const out = new Map();
    const t = Math.round(fin(time, 0) * 1000) / 1000;
    const dt = this.#lastT === null ? 0.2 : clamp(t - this.#lastT, 0, 1);
    this.#lastT = t;
    const adapt = clamp(Math.round(fin(adaptation, 2)), 0, 5);
    const cfg = ADAPT[adapt];
    const bx = Math.max(2, fin(bounds?.x, 36)),
      bz = Math.max(2, fin(bounds?.z, 30));

    // Canonicalize & bound living rosters without mutating caller inputs
    const liveH = (Array.isArray(heroes) ? heroes : [])
      .filter((h) => h && h.id != null && fin(h.hp, 0) > 0 && Number.isFinite(h.x) && Number.isFinite(h.z))
      .sort((a, b) => cmpId(a.id, b.id))
      .slice(0, 8);
    const liveM = (Array.isArray(mobs) ? mobs : [])
      .filter((m) => m && m.id != null && fin(m.hp, 0) > 0 && Number.isFinite(m.x) && Number.isFinite(m.z))
      .sort((a, b) => cmpId(a.id, b.id))
      .slice(0, 38);

    const byId = new Map(liveM.map((m) => [m.id, m]));
    const heroById = new Map(liveH.map((h) => [h.id, h]));
    for (const id of [...this.#mobs.keys()]) if (!byId.has(id)) this.#mobs.delete(id);
    for (const id of [...this.#heroes.keys()]) if (!heroById.has(id)) this.#heroes.delete(id);
    if (!liveM.length || !liveH.length) {
      this.#packs.clear();
      return out;
    }

    // Update per-mob damage & stall detectors before stepping tactical plays
    for (const m of liveM) {
      let ms = this.#mobs.get(m.id);
      if (!ms) {
        ms = {
          x: m.x,
          z: m.z,
          hp: m.hp,
          stall: 0,
          recUntil: -1,
          mark: null,
          wasWind: false,
          wpDist: 0,
          hurt: false,
        };
        this.#mobs.set(m.id, ms);
      } else {
        ms.hurt = m.hp < ms.hp - EPS;
        const moved = Math.hypot(m.x - ms.x, m.z - ms.z);
        ms.stall = dt > 0.05 && !ms.wasWind && ms.wpDist > 1.2 && moved < 0.18 ? ms.stall + 1 : 0;
        if (ms.stall >= 2) {
          ms.recUntil = Math.max(ms.recUntil, t + 0.8);
          ms.stall = 0;
        }
        if (ms.hurt && ms.wasWind) ms.recUntil = Math.max(ms.recUntil, t + 0.6);
      }
    }

    this.#syncPacks(liveM, byId, t, cfg);
    const markOf = this.#assignMarks(byId, liveH, cfg, Math.hypot(bx, bz) * 1.15);
    this.#updateLanes(liveH, liveM, markOf, bx, bz);
    this.#stepPlays(t, adapt, byId, heroById, cfg);

    // Map each mob -> pack context, then emit advisory commands in canonical ID order
    const packOf = new Map();
    for (const p of this.#packs.values()) p.ids.forEach((id, slot) => packOf.set(id, { p, slot }));

    for (const m of liveM) {
      const { p, slot } = packOf.get(m.id);
      const ms = this.#mobs.get(m.id);
      const mark = markOf.get(m.id);
      const hero = heroById.get(mark);
      const dHero = Math.hypot(m.x - hero.x, m.z - hero.z);
      const peeled = mark !== p.mark;
      const isLead = !peeled && m.id === p.leadId;
      const recover = dHero < 3.0 || t < ms.recUntil;

      // Velocity anticipation (clamped to max speed 9)
      const hvx0 = fin(hero.vx, 0),
        hvz0 = fin(hero.vz, 0),
        hSpd = Math.hypot(hvx0, hvz0);
      const hScale = hSpd > 9 ? 9 / hSpd : 1;
      const hvx = hvx0 * hScale,
        hvz = hvz0 * hScale;
      const tLead = clamp(dHero / 9, 0.15, 1.15) * cfg.lead * (hero.ride ? 1.2 : 1);
      const px = hero.x + hvx * tLead,
        pz = hero.z + hvz * tLead;
      const [pCx, pCz] = centroid(p.ids, byId);
      const fwd = hSpd > 0.4 ? Math.atan2(hvz, hvx) : Math.atan2(pCz - hero.z, pCx - hero.x);
      const side = (slot % 2 === 0 ? 1 : -1) * (u01(this.#seed, p.id, 3) < 0.5 ? 1 : -1);
      const spread = (slot - (p.ids.length - 1) / 2) * 0.22;

      // Role & telegraph assignment
      let role = 0,
        warn = false;
      if (!recover) {
        if (peeled) role = slot % 2 ? 3 : 0;
        else if (p.phase === 'windup' || p.phase === 'active') {
          if (p.play === 'car_blitz') role = isLead ? 2 : slot === 1 ? 1 : slot % 2 ? 3 : 4;
          else if (p.play === 'heavy_pick')
            role = isLead ? (m.siege && !m.heavy ? 4 : 1) : slot === 1 ? 2 : slot === 2 ? 3 : 0;
          else role = isLead ? 2 : slot === 1 ? 1 : slot % 2 ? 3 : 0;
          warn = p.phase === 'windup' && isLead;
        } else if (p.phase === 'breathe') {
          role = m.siege ? 4 : slot % 2 ? 3 : 0;
        } else {
          role = m.car ? 2 : m.heavy ? 1 : m.siege ? 4 : READY_ROLES[slot % 5];
        }
      }

      // Approach waypoint by role
      let wx = px,
        wz = pz;
      if (role === 0) {
        wx = hero.x + hvx * tLead * 0.45 + Math.cos(fwd + spread) * 0.8;
        wz = hero.z + hvz * tLead * 0.45 + Math.sin(fwd + spread) * 0.8;
      } else if (role === 1) {
        const a = fwd + side * 0.48 + spread * 0.5,
          r = cfg.gap * 0.78;
        wx = px + Math.cos(a) * r;
        wz = pz + Math.sin(a) * r;
      } else if (role === 2) {
        const blitzW = p.play === 'car_blitz' && p.phase === 'windup' && isLead;
        const blitzA = p.play === 'car_blitz' && p.phase === 'active' && isLead;
        const a = blitzW ? fwd + side * 0.75 : fwd + spread * 0.4;
        const r = blitzW ? cfg.gap * 1.35 : blitzA ? 1.2 : cfg.gap * 1.05;
        wx = px + Math.cos(a) * r;
        wz = pz + Math.sin(a) * r;
      } else if (role === 3) {
        const a = fwd + side * 1.55 + spread * 0.35,
          r = cfg.gap * 1.05;
        wx = px + Math.cos(a) * r;
        wz = pz + Math.sin(a) * r;
      } else {
        const a = fwd + side * 0.28 + spread * 0.4,
          r = cfg.gap * 0.92;
        wx = px + Math.cos(a) * r;
        wz = pz + Math.sin(a) * r;
      }

      // Traffic spacing repulsion
      let rx = 0,
        rz = 0,
        crowd = 0;
      for (const o of liveM) {
        if (o.id === m.id) continue;
        const dx = m.x - o.x,
          dz = m.z - o.z,
          d = Math.hypot(dx, dz);
        const sep = m.car || o.car || m.heavy || o.heavy ? 4.2 : 3.0;
        if (d < sep) {
          crowd++;
          const k = (sep - d) / sep,
            a = d > 1e-4 ? Math.atan2(dz, dx) : u01(this.#seed, m.id, o.id) * 6.283;
          rx += Math.cos(a) * k;
          rz += Math.sin(a) * k;
        }
      }
      wx += rx * (recover ? 0.6 : 1.4);
      wz += rz * (recover ? 0.6 : 1.4);

      // Enforce one navigable escape lane around target hero + clamp to arena bounds
      const lane = this.#heroes.get(mark).lane;
      let dx = wx - hero.x,
        dz = wz - hero.z,
        r = Math.hypot(dx, dz);
      let ang =
        r > 0.5
          ? Math.atan2(dz, dx)
          : dHero > 0.05
            ? Math.atan2(m.z - hero.z, m.x - hero.x)
            : wrap(lane + Math.PI);
      const diff = wrap(ang - lane);
      if (Math.abs(diff) < cfg.lane) {
        const sgn = diff === 0 ? (u01(this.#seed, m.id, 13) < 0.5 ? -1 : 1) : Math.sign(diff);
        ang = wrap(lane + sgn * (cfg.lane + 0.03));
        r = Math.max(r, 2.2);
      } else r = Math.max(r, 0.6);
      wx = clamp(hero.x + Math.cos(ang) * r, -bx, bx);
      wz = clamp(hero.z + Math.sin(ang) * r, -bz, bz);
      if (Math.abs(wrap(Math.atan2(wz - hero.z, wx - hero.x) - lane)) < cfg.lane) {
        const sgn = Math.sign(wrap(ang - lane)) || 1,
          alt = wrap(lane - sgn * (cfg.lane + 0.05));
        wx = clamp(hero.x + Math.cos(alt) * 2.2, -bx, bx);
        wz = clamp(hero.z + Math.sin(alt) * 2.2, -bz, bz);
        if (Math.abs(wrap(Math.atan2(wz - hero.z, wx - hero.x) - lane)) < cfg.lane) {
          const opp = wrap(lane + Math.PI);
          wx = clamp(hero.x + Math.cos(opp) * 1.5, -bx, bx);
          wz = clamp(hero.z + Math.sin(opp) * 1.5, -bz, bz);
        }
      }

      // Pace multiplier within [0.8, 1.15]
      let pace = cfg.pace + (hero.ride ? 0.04 : 0) - (crowd >= 2 ? 0.04 : 0);
      if (recover) pace += 0.06;
      else if (warn) pace -= 0.08;
      else if (!peeled && p.phase === 'active') pace += isLead ? 0.12 : 0.08;
      else if (!peeled && p.phase === 'breathe') pace -= 0.09;
      pace = clamp(pace, 0.8, 1.15);

      ms.x = m.x;
      ms.z = m.z;
      ms.hp = m.hp;
      ms.mark = mark;
      ms.wasWind = warn;
      ms.wpDist = Math.hypot(wx - m.x, wz - m.z);
      out.set(m.id, { mark, x: wx, z: wz, pace, role, warn });
    }
    return out;
  }

  #mkPack(id, uses) {
    return {
      id,
      ids: [],
      leadId: null,
      mark: null,
      phase: 'ready',
      play: 'none',
      phaseUntil: 0,
      charges: uses,
      rechargeAt: Infinity,
    };
  }

  #syncPacks(mobs, byId, t, cfg) {
    const assigned = new Set();
    for (const [pid, p] of this.#packs) {
      p.ids = p.ids.filter((id) => byId.has(id)).sort(cmpId);
      while (p.ids.length > 5) p.ids.pop();
      if (!p.ids.length || (mobs.length >= 3 && p.ids.length < 3)) this.#packs.delete(pid);
      else p.ids.forEach((id) => assigned.add(id));
    }
    if (mobs.length < 3) {
      const p =
        [...this.#packs.values()].sort((a, b) => a.id - b.id)[0] ?? this.#mkPack(++this.#nextPid, cfg.uses);
      this.#packs.clear();
      p.ids = mobs.map((m) => m.id);
      this.#packs.set(p.id, p);
    } else {
      const free = mobs.filter((m) => !assigned.has(m.id));
      if (free.length && free.length < 3) {
        const rem = [];
        for (const m of free) {
          let best = null,
            bd = Infinity;
          for (const p of this.#packs.values())
            if (p.ids.length < 5) {
              const [cx, cz] = centroid(p.ids, byId),
                d = Math.hypot(m.x - cx, m.z - cz);
              if (d < bd || (d === bd && p.id < best.id)) {
                bd = d;
                best = p;
              }
            }
          if (best) {
            best.ids.push(m.id);
            best.ids.sort(cmpId);
          } else rem.push(m);
        }
        while (rem.length && rem.length < 3) {
          const m0 = rem[0];
          let donor = null,
            bd = Infinity;
          for (const p of this.#packs.values())
            if (p.ids.length >= 4) {
              const [cx, cz] = centroid(p.ids, byId),
                d = Math.hypot(m0.x - cx, m0.z - cz);
              if (d < bd || (d === bd && p.id < donor.id)) {
                bd = d;
                donor = p;
              }
            }
          if (!donor) break;
          donor.ids.sort(
            (a, b) =>
              Math.hypot(byId.get(a).x - m0.x, byId.get(a).z - m0.z) -
                Math.hypot(byId.get(b).x - m0.x, byId.get(b).z - m0.z) || cmpId(a, b),
          );
          rem.push(byId.get(donor.ids.shift()));
          donor.ids.sort(cmpId);
        }
        free.length = 0;
        free.push(...rem);
      }
      if (free.length >= 3) {
        const k = clamp(Math.round(free.length / 4), Math.ceil(free.length / 5), Math.floor(free.length / 3));
        const pool = [...free],
          base = Math.floor(pool.length / k),
          extra = pool.length % k;
        for (let i = 0; i < k; i++) {
          pool.sort((a, b) => specRank(b) - specRank(a) || cmpId(a.id, b.id));
          const seed = pool.shift();
          pool.sort(
            (a, b) =>
              Math.hypot(a.x - seed.x, a.z - seed.z) - Math.hypot(b.x - seed.x, b.z - seed.z) ||
              cmpId(a.id, b.id),
          );
          const p = this.#mkPack(++this.#nextPid, cfg.uses);
          p.ids = [seed, ...pool.splice(0, base + (i < extra ? 1 : 0) - 1)].map((m) => m.id).sort(cmpId);
          this.#packs.set(p.id, p);
        }
      }
    }
    for (const p of this.#packs.values()) {
      const prevLead = p.leadId;
      p.leadId = [...p.ids].sort((a, b) => specRank(byId.get(b)) - specRank(byId.get(a)) || cmpId(a, b))[0];
      if (prevLead !== null && prevLead !== p.leadId && (p.phase === 'windup' || p.phase === 'active')) {
        p.phase = 'breathe';
        p.phaseUntil = t + cfg.breath;
      }
    }
  }

  #assignMarks(byId, heroes, cfg, reach) {
    const heroIds = new Set(heroes.map((h) => h.id));
    const packs = [...this.#packs.values()].sort((a, b) => a.id - b.id);
    const load = new Map(heroes.map((h) => [h.id, 0]));
    const nH = heroes.length,
      softCap = Math.max(3, Math.ceil(byId.size / nH));
    const ranked = packs
      .map((p) => {
        const [cx, cz] = centroid(p.ids, byId);
        let minD = Infinity;
        for (const h of heroes) minD = Math.min(minD, Math.hypot(cx - h.x, cz - h.z));
        return { p, cx, cz, minD };
      })
      .sort((a, b) => a.minD - b.minD || a.p.id - b.p.id);

    for (const { p, cx, cz } of ranked) {
      const prev = heroIds.has(p.mark) ? p.mark : null;
      let best = heroes[0],
        bestS = Infinity;
      for (const h of heroes) {
        const d = Math.hypot(cx - h.x, cz - h.z),
          l = load.get(h.id);
        const pen = l * (7.5 + cfg.lead * 3) + (nH > 1 && l + p.ids.length > softCap ? 16 : 0);
        const s = d + pen - (h.id === prev ? cfg.hyst : 0) - (h.ride ? 2 : 0);
        if (s < bestS || (s === bestS && cmpId(h.id, best.id) < 0)) {
          bestS = s;
          best = h;
        }
      }
      if (p.mark !== best.id) {
        p.mark = best.id;
        p.charges = cfg.uses;
        p.rechargeAt = Infinity;
        if (p.phase === 'windup' || p.phase === 'active') p.phase = 'ready';
      }
      load.set(best.id, load.get(best.id) + p.ids.length);
    }

    const markOf = new Map(),
      hCount = new Map(heroes.map((h) => [h.id, 0]));
    for (const p of packs)
      for (const id of p.ids) {
        markOf.set(id, p.mark);
        hCount.set(p.mark, hCount.get(p.mark) + 1);
      }
    if (nH > 1) {
      const cap = Math.max(2, Math.ceil(byId.size / nH));
      for (const h of heroes) {
        while (hCount.get(h.id) > cap) {
          let under = null,
            lowC = Infinity;
          for (const alt of heroes) {
            const c = hCount.get(alt.id);
            if (alt.id !== h.id && c < cap && (c < lowC || (c === lowC && cmpId(alt.id, under.id) < 0))) {
              lowC = c;
              under = alt;
            }
          }
          if (!under) break;
          let pick = null,
            ps = Infinity;
          for (const p of packs)
            if (p.mark === h.id)
              for (const id of p.ids) {
                if (markOf.get(id) !== h.id || id === p.leadId) continue;
                const m = byId.get(id),
                  dAlt = Math.hypot(m.x - under.x, m.z - under.z);
                if (dAlt > reach) continue;
                const ms = this.#mobs.get(id);
                const s =
                  dAlt - (ms?.mark === under.id ? cfg.hyst : 0) + (ms?.mark === h.id ? cfg.hyst * 0.5 : 0);
                if (s < ps || (s === ps && cmpId(id, pick) < 0)) {
                  ps = s;
                  pick = id;
                }
              }
          if (pick === null) break;
          markOf.set(pick, under.id);
          hCount.set(h.id, hCount.get(h.id) - 1);
          hCount.set(under.id, hCount.get(under.id) + 1);
        }
      }
    }
    return markOf;
  }

  #updateLanes(heroes, mobs, markOf, bx, bz) {
    for (const h of heroes) {
      let ax = 0,
        az = 0;
      for (const m of mobs)
        if (markOf.get(m.id) === h.id) {
          const dx = h.x - m.x,
            dz = h.z - m.z,
            d = Math.hypot(dx, dz) || 1;
          ax += dx / d;
          az += dz / d;
        }
      ax +=
        (Math.abs(h.x) > bx * 0.55 ? -Math.sign(h.x) * 3 : (-h.x / bx) * 0.5) +
        clamp(fin(h.vx), -9, 9) * 0.12;
      az +=
        (Math.abs(h.z) > bz * 0.55 ? -Math.sign(h.z) * 3 : (-h.z / bz) * 0.5) +
        clamp(fin(h.vz), -9, 9) * 0.12;
      const ideal =
        Math.hypot(ax, az) > 0.05 ? Math.atan2(az, ax) : u01(this.#seed, h.id, 7) * 6.283 - Math.PI;
      const hs = this.#heroes.get(h.id);
      if (!hs) this.#heroes.set(h.id, { lane: ideal });
      else {
        const blocked =
          Math.abs(h.x + Math.cos(hs.lane) * 4) > bx - 0.5 ||
          Math.abs(h.z + Math.sin(hs.lane) * 4) > bz - 0.5;
        hs.lane = blocked ? ideal : wrap(hs.lane + clamp(wrap(ideal - hs.lane), -0.35, 0.35));
      }
    }
  }

  #stepPlays(t, adapt, byId, heroById, cfg) {
    for (const p of this.#packs.values()) {
      const lead = byId.get(p.leadId),
        hero = heroById.get(p.mark),
        lms = this.#mobs.get(lead.id);
      const dLead = Math.hypot(lead.x - hero.x, lead.z - hero.z);
      const tooClose = dLead < 3.0,
        stalled = t < lms.recUntil;
      if (p.charges <= 0 && t + EPS >= p.rechargeAt) {
        p.charges = 1;
        p.rechargeAt = Infinity;
      }

      if (p.phase === 'windup') {
        if (lms.hurt || tooClose || stalled) {
          p.phase = 'breathe';
          p.phaseUntil = t + cfg.breath;
        } else if (t + EPS >= p.phaseUntil) {
          p.phase = 'active';
          p.phaseUntil = t + cfg.dur;
        }
      } else if (p.phase === 'active') {
        if (tooClose || stalled || t + EPS >= p.phaseUntil) {
          p.phase = 'breathe';
          p.phaseUntil = t + cfg.breath;
        }
      } else if (p.phase === 'breathe' && t + EPS >= p.phaseUntil) {
        p.phase = 'ready';
      }

      if (p.phase === 'ready' && p.charges > 0 && !lms.hurt && !tooClose && !stalled) {
        const play =
          lead.car && dLead >= 4.2 && dLead <= 26
            ? 'car_blitz'
            : (lead.heavy || lead.siege) && dLead >= 4.0 && dLead <= 22
              ? 'heavy_pick'
              : adapt >= 1 && p.ids.length >= 3 && dLead >= 4.8 && dLead <= 18
                ? 'press_pinch'
                : null;
        if (play) {
          p.play = play;
          p.phase = 'windup';
          p.phaseUntil = t + cfg.wind;
          if (--p.charges <= 0) p.rechargeAt = t + 18;
        }
      }
    }
  }
}
