import { layout, cleanField } from './disasterGrounds.js';
import { epicKey, buildings } from './disasterData.js';
import { valid } from './scrap.js';
import { cleanDesign } from './rigLinks.js';
const int = (n, max, def = 0, min = 0) => (Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : def);
export function lots(data) {
  return (Array.isArray(data) ? data : [])
    .slice(0, 36)
    .filter((a) => Array.isArray(a) && a.length === 6 && a.every(Number.isInteger))
    .map(([k, x, z, lv, life, owner]) => [
      int(k, buildings.length - 1),
      int(x, 29, 0, -29),
      int(z, 26, 0, -26),
      int(lv, 6, 1, 1),
      int(life, 100, 100),
      int(owner, 30),
    ]);
}
export const cityFile = (slot, guest = false) => epicKey + '-' + int(slot, 2) + (guest ? '-guest' : '');
const chapters = (d) => Array.from({ length: 7 }, (_, i) => int(d?.[i], i === 6 ? 99 : 14));
export function civilization(data) {
  return {
    field: cleanField(data?.field) || layout(0),
    foreignField: cleanField(data?.foreignField),
    sites: lots(data?.sites),
    citizens: int(data?.citizens, 999),
    funds: int(data?.funds, 999999, 50),
    law: int(data?.law, 5),
    mayor: int(data?.mayor, 30),
    titles: int(data?.titles, 511),
    wins: int(data?.wins, 999999),
    medals: int(data?.medals, 63),
    carnival: int(data?.carnival, 999999),
    derbies: int(data?.derbies, 999999),
    votes: int(data?.votes, 9999),
    records: chapters(data?.records),
    loops: chapters(data?.loops),
    decision: int(data?.decision, 3),
    era: int(data?.era, 999),
    archive: lots(data?.archive),
    blueprint: valid(data?.blueprint) ? cleanDesign(data.blueprint) : null,
    rivals: lots(data?.rivals),
    rivalRig: valid(data?.rivalRig) ? cleanDesign(data.rivalRig) : null,
    trophyRig: valid(data?.trophyRig) ? cleanDesign(data.trophyRig) : null,
    fuel: int(data?.fuel, 100, 80),
    road: Array.from({ length: 8 }, (_, i) => {
      const r = data?.road?.[i];
      return valid(r?.plan)
        ? {
            plan: cleanDesign(r.plan),
            hp: Array.from({ length: (r.plan.kit || r.plan).length }, (_, j) => int(r.hp?.[j], 100, 100)),
          }
        : null;
    }),
    bulk: int(data?.bulk, 15),
    distance: int(data?.distance, 999999),
    detour: int(data?.detour, 9),
    credits: int(data?.credits, 99999),
    failures: int(data?.failures, 99999),
    bestAir: int(data?.bestAir, 999),
    legacyGun: int(data?.legacyGun, 17),
    legacyPower: int(data?.legacyPower, 13),
    gun: int(data?.gun, 17),
    power: int(data?.power, 13),
    marks: int(data?.marks, 65535),
    seed: int(data?.seed, 2147483646, 0),
  };
}
export function loadCity(slot, guest) {
  try {
    return civilization(JSON.parse(localStorage.getItem(cityFile(slot, guest))));
  } catch {
    return civilization();
  }
}
export function saveCity(slot, guest, data) {
  localStorage.setItem(cityFile(slot, guest), JSON.stringify(civilization(data)));
}
export function exportCity(c) {
  // Invaders get only building type, location, condition and the public exhibition rig.
  const pack = civilization(c);
  return 'TOWN1-' + btoa(JSON.stringify([pack.sites, pack.trophyRig, pack.field]));
}
export function importCity(slot, code) {
  if (typeof code !== 'string' || code.length > 8500 || !code.startsWith('TOWN1-')) return false;
  try {
    const [sites, vehicle, field] = JSON.parse(atob(code.slice(6))),
      c = loadCity(slot);
    const copy = lots(sites);
    if (
      !Array.isArray(sites) ||
      (!copy.length && !cleanField(field)) ||
      (field !== undefined && !cleanField(field)) ||
      JSON.stringify(copy) !== JSON.stringify(sites) ||
      (vehicle !== null && !valid(vehicle))
    )
      return false;
    c.foreignField = cleanField(field);
    c.rivals = copy;
    c.rivalRig = vehicle;
    saveCity(slot, false, c);
    return true;
  } catch {
    return false;
  }
}
export function swapCity(slot) {
  const a = loadCity(slot),
    b = loadCity(slot, true);
  if (!localStorage.getItem(cityFile(slot, true))) return false;
  localStorage.setItem(cityFile(slot) + '-backup', JSON.stringify(a));
  saveCity(slot, false, b);
  saveCity(slot, true, a);
  return true;
}
// A browser may go away between host ticks. Build a fresh record so a guest
// never mutates the authoritative frame used to apply the next network delta.
export function snapshotCity(q) {
  if (q.type !== 'campaign' || q.index !== 1 || (q.finished && q.success)) return q.city;
  const city = { ...q.city, road: q.city.road.slice() };
  recordCrew({ ...q, city });
  return city;
}
export function recordCrew(q) {
  const c = q.city;
  if (!c) return;
  if (q.type === 'campaign' && q.index === 1) {
    c.fuel = Math.max(0, Math.round(q.fuel));
    for (const b of Object.values(q.crew)) {
      if (b.id > 7 || !b.signed || !b.rig) continue;
      const r = b.rig;
      if (!valid(r)) continue;
      c.road[b.id] = {
        plan: r.pose ? cleanDesign(r) : r.kit.slice(),
        hp: r.health.map((h) => Math.max(0, Math.round(h))),
      };
    }
  }
}
