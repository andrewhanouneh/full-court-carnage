const MAX_PROPS = 160,
  MAX_MARKERS = 12,
  MAX_PER_EVENT = 8,
  MAX_EVENTS = 16,
  MAX_RECENT = 160;
const MAX_RANGE = 6,
  MAX_DEPTH = 4,
  COOLDOWN = 0.15,
  MIN_LEAD = 0.25,
  BASE_LEAD = 0.3,
  DIST_LEAD = 0.18;
const MIN_ENERGY = 0.22,
  DECAY = 0.78,
  BRANCH_DECAY = 0.78,
  MAX_BRANCH = 2;
const MAX_BUDGET = 12,
  BUDGET_RATE = 6,
  RECENT_TTL = 2.0,
  MOVE_EPS = 0.01;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const cmpKey = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const cmpItem = (a, b) => (a.at !== b.at ? a.at - b.at : cmpKey(a.key, b.key));

const hash01 = (seed, salt, id) => {
  let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const isEligible = (p) =>
  p != null &&
  Number.isFinite(p.x) &&
  Number.isFinite(p.z) &&
  Number.isFinite(p.life) &&
  p.life > 0 &&
  !p.locked &&
  !p.base &&
  p.site == null;

const indexProps = (props) => {
  const map = new Map();
  if (!Array.isArray(props) || !props.length) return map;
  const list = props.filter((p) => p && p.id != null).map((p) => ({ p, key: String(p.id) }));
  list.sort((a, b) => cmpKey(a.key, b.key));
  for (let i = 0, n = Math.min(list.length, MAX_PROPS); i < n; i++) map.set(list[i].p.id, list[i].p);
  return map;
};

export class Rumble {
  #seed;
  #now = null;
  #lastKick = -Infinity;
  #budget = MAX_BUDGET;
  #seq = 0;
  #pending = new Map();
  #events = new Map();
  #recent = new Map();

  #range;
  get active() {
    return this.#pending.size > 0;
  }
  constructor(seed = 1, distance = MAX_RANGE) {
    this.#range = clamp(distance, 2, 13);
    this.#seed =
      typeof seed === 'string'
        ? Math.floor(hash01(0x517cc1b7, 0, seed) * 0xffffffff) >>> 0
        : Number(seed) >>> 0;
  }

  kick(time, hit, props) {
    if (!this.#advance(time) || !hit || !Number.isFinite(hit.x) || !Number.isFinite(hit.z)) return false;
    if (this.#now - this.#lastKick + 1e-9 < COOLDOWN) return false;
    if (this.#events.size >= MAX_EVENTS || this.#pending.size >= MAX_MARKERS || this.#budget < 1)
      return false;
    const dx0 = Number.isFinite(hit.dx) ? hit.dx : 0,
      dz0 = Number.isFinite(hit.dz) ? hit.dz : 0;
    const mag = Math.hypot(dx0, dz0);
    const energy = clamp(Number(hit.force) || 0, 0, 1) * (mag > 1e-6 ? Math.min(1, mag) : 0);
    if (energy < MIN_ENERGY) return false;
    this.#lastKick = this.#now;
    const ev = { id: ++this.#seq, by: hit.by, count: 0, active: 0, seen: new Set() };
    if (hit.id != null) ev.seen.add(hit.id);
    const src = { x: hit.x, z: hit.z, dx: dx0 / mag, dz: dz0 / mag, energy, depth: 0 };
    this.#propagate(this.#now, src, ev, indexProps(props));
    if (ev.active > 0) this.#events.set(ev.id, ev);
    return ev.active > 0;
  }

  update(time, props) {
    if (!this.#advance(time)) return { markers: [], falls: [] };
    const now = this.#now;
    const map = indexProps(props);
    for (const [id, item] of this.#pending) {
      const p = map.get(id);
      if (!isEligible(p) || Math.hypot(p.x - item.x, p.z - item.z) > MOVE_EPS) {
        this.#pending.delete(id);
        this.#release(item.eventId);
      }
    }
    const ready = [...this.#pending.values()].filter((m) => m.shown && now + 1e-9 >= m.at).sort(cmpItem);
    const falls = [];
    for (const item of ready) {
      this.#pending.delete(item.id);
      this.#markRecent(item.id, now + RECENT_TTL);
      const h = Number.isFinite(item.h) ? clamp(item.h, 0.5, 4) : 1;
      const scale = clamp(item.energy * (0.7 + 0.18 * h), 0.35, 2);
      falls.push({
        id: item.id,
        x: item.x,
        z: item.z,
        dx: item.dx,
        dz: item.dz,
        scale,
        by: item.by,
        depth: item.depth,
      });
      const ev = this.#events.get(item.eventId);
      if (ev) {
        this.#propagate(now, item, ev, map);
        this.#release(item.eventId);
      }
    }
    const list = [...this.#pending.values()];
    for (const item of list) {
      if (!item.shown) {
        if (item.at < now + MIN_LEAD) item.at = now + item.lead;
        item.shown = true;
      }
    }
    list.sort(cmpItem);
    const markers = list.slice(0, MAX_MARKERS).map(({ id, x, z, at, dx, dz }) => ({ id, x, z, at, dx, dz }));
    return { markers, falls };
  }

  #advance(time) {
    if (!Number.isFinite(time)) return false;
    const prev = this.#now;
    const now = prev === null ? time : Math.max(prev, time);
    if (prev !== null && now > prev)
      this.#budget = Math.min(MAX_BUDGET, this.#budget + (now - prev) * BUDGET_RATE);
    this.#now = now;
    for (const [id, until] of this.#recent) if (until <= now) this.#recent.delete(id);
    return true;
  }

  #release(eventId) {
    const ev = this.#events.get(eventId);
    if (ev && --ev.active <= 0) this.#events.delete(eventId);
  }

  #markRecent(id, until) {
    this.#recent.delete(id);
    this.#recent.set(id, until);
    while (this.#recent.size > MAX_RECENT) this.#recent.delete(this.#recent.keys().next().value);
  }

  #propagate(now, src, ev, map) {
    if (src.depth >= MAX_DEPTH || src.energy < MIN_ENERGY || ev.count >= MAX_PER_EVENT) return;
    if (this.#budget < 1 || this.#pending.size >= MAX_MARKERS) return;
    const hopDecay = src.depth === 0 ? 1 : DECAY;
    const cands = [];
    for (const p of map.values()) {
      if (!isEligible(p) || ev.seen.has(p.id) || this.#pending.has(p.id)) continue;
      if ((this.#recent.get(p.id) ?? -Infinity) > now) continue;
      const rx = p.x - src.x,
        rz = p.z - src.z,
        dist = Math.hypot(rx, rz);
      if (dist > this.#range) continue;
      const ux = dist > 1e-6 ? rx / dist : src.dx,
        uz = dist > 1e-6 ? rz / dist : src.dz;
      const dot = ux * src.dx + uz * src.dz;
      const dirGain = dot >= 0 ? 0.35 + 0.65 * dot : 0.26 * (1 + 0.7 * dot);
      const energy = src.energy * hopDecay * dirGain * (1 - 0.4 * (dist / this.#range));
      if (energy >= MIN_ENERGY) cands.push({ p, key: String(p.id), dist, ux, uz, energy });
    }
    cands.sort((a, b) =>
      Math.abs(b.energy - a.energy) > 1e-9
        ? b.energy - a.energy
        : Math.abs(a.dist - b.dist) > 1e-9
          ? a.dist - b.dist
          : cmpKey(a.key, b.key),
    );
    for (let i = 0; i < cands.length && i < MAX_BRANCH; i++) {
      if (ev.count >= MAX_PER_EVENT || this.#budget < 1 || this.#pending.size >= MAX_MARKERS) break;
      const c = cands[i],
        energy = c.energy * (i === 0 ? 1 : BRANCH_DECAY);
      if (energy < MIN_ENERGY) continue;
      const bx = 0.35 * src.dx + 0.65 * c.ux,
        bz = 0.35 * src.dz + 0.65 * c.uz;
      const ang = (hash01(this.#seed, ev.id, c.p.id) - 0.5) * 0.18;
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const rx = bx * ca - bz * sa,
        rz = bx * sa + bz * ca,
        rm = Math.hypot(rx, rz) || 1;
      const lead =
        (this.#range > MAX_RANGE ? 0.26 : 0) +
        BASE_LEAD +
        DIST_LEAD * (c.dist / this.#range) +
        0.04 * hash01(this.#seed ^ 0x27d4eb2d, ev.id, c.p.id);
      ev.seen.add(c.p.id);
      ev.count++;
      ev.active++;
      this.#budget -= 1;
      this.#pending.set(c.p.id, {
        id: c.p.id,
        key: c.key,
        x: c.p.x,
        z: c.p.z,
        h: c.p.h,
        at: now + lead,
        lead,
        dx: rx / rm,
        dz: rz / rm,
        energy,
        depth: src.depth + 1,
        eventId: ev.id,
        by: ev.by,
        shown: false,
      });
    }
  }
}
