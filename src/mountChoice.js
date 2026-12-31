import { mountLimit } from './rigLinks.js';
/*
 * Deterministic O(n) mount selector with strict lexicographic priority:
 * 1) empty over occupied, 2) avoid exact cargo ID when all occupied,
 * 3) lower 20-HP band (0..4, clamping 80..100 together), 4) lowest predicted
 * post-swap handling cost: 1.5*|cx| + |cz| + 0.75*ch + (10 if replacing a
 * part carrying an occupied dependent branch); exact ties pick lower index.
 */
export function bestMount(r, cargo, mass) {
  if (!r || !Array.isArray(r.kit) || r.kit.length === 0) return 0;
  const kit = r.kit;
  const n = Math.min(kit.length, mountLimit);
  const health = Array.isArray(r.health) ? r.health : null;
  const pose = Array.isArray(r.pose) ? r.pose : null;
  const links = Array.isArray(r.links) ? r.links : null;
  const massOf = (id) => {
    const v = id > 0 && mass ? mass[id] : 0;
    return Number.isFinite(v) && v > 0 ? v : 0;
  };

  let sumM = 0;
  let sumMX = 0;
  let sumMZ = 0;
  let sumMH = 0;
  for (let i = 0; i < n; i++) {
    const m = massOf(kit[i]);
    if (m === 0) continue;
    const p = pose && pose[i];
    const x = p && Number.isFinite(p[0]) ? p[0] : 0;
    const z = p && Number.isFinite(p[1]) ? p[1] : 0;
    const h = p && Number.isFinite(p[2]) ? p[2] : 0;
    sumM += m;
    sumMX += m * x;
    sumMZ += m * z;
    sumMH += m * h;
  }

  const hasDep = new Uint8Array(n);
  if (links) {
    for (let i = n - 1; i >= 0; i--) {
      const lk = links[i];
      if (!lk) continue;
      const p = lk[0];
      if (Number.isInteger(p) && p >= 0 && p < n && p !== i && (kit[i] > 0 || hasDep[i])) {
        hasDep[p] = 1;
      }
    }
  }

  const cargoMass = massOf(cargo);
  let best = 0;
  let bestOcc = 2;
  let bestSame = 2;
  let bestBand = 5;
  let bestScore = Infinity;

  for (let i = 0; i < n; i++) {
    const id = kit[i];
    const occ = id > 0 ? 1 : 0;
    if (occ > bestOcc) continue;

    const same = occ && id === cargo ? 1 : 0;
    if (occ === bestOcc && same > bestSame) continue;

    const rawHp = health && Number.isFinite(health[i]) ? health[i] : 100;
    const hp = rawHp < 0 ? 0 : rawHp > 100 ? 100 : rawHp;
    const band = occ ? Math.min(4, Math.floor(hp / 20)) : 0;
    if (occ === bestOcc && same === bestSame && band > bestBand) continue;

    const p = pose && pose[i];
    const x = p && Number.isFinite(p[0]) ? p[0] : 0;
    const z = p && Number.isFinite(p[1]) ? p[1] : 0;
    const h = p && Number.isFinite(p[2]) ? p[2] : 0;
    const dm = cargoMass - (occ ? massOf(id) : 0);
    const nextM = sumM + dm;
    const cx = nextM > 0 ? (sumMX + dm * x) / nextM : 0;
    const cz = nextM > 0 ? (sumMZ + dm * z) / nextM : 0;
    const ch = nextM > 0 ? (sumMH + dm * h) / nextM : 0;
    const score = 1.5 * Math.abs(cx) + Math.abs(cz) + 0.75 * ch + (occ && hasDep[i] ? 10 : 0);

    if (occ < bestOcc || same < bestSame || band < bestBand || score < bestScore - 1e-12) {
      best = i;
      bestOcc = occ;
      bestSame = same;
      bestBand = band;
      bestScore = score;
    }
  }

  return best;
}
