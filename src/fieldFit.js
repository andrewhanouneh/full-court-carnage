import { bestMount } from './mountChoice.js';
import { appendMount, cleanDesign, mountLimit } from './rigLinks.js';
import { parts, valid } from './scrap.js';

const masses = parts.map((p) => p[1]);
export const fitting = 6;
export const socketFor = (rig, cargo) => bestMount(rig, cargo, masses);

// The extra position is optional. Keep parts near the frame, low and on the
// lighter side. Search only on entering the picker or after a co-builder edit.
function newMount(rig) {
  if (rig.kit.length >= mountLimit) return null;
  let mx = 0,
    mz = 0;
  for (let i = 0; i < rig.kit.length; i++) {
    mx += rig.pose[i][0] * masses[rig.kit[i]];
    mz += rig.pose[i][1] * masses[rig.kit[i]];
  }
  const xs = [0, 80, -80, 160, -160, 240, -240];
  for (const h of [100, 175, 250]) {
    for (const dz of [80, -80, 160, -160, 0, 240, -240])
      for (const dx of xs) {
        const x = mx > 0 ? -dx : dx,
          z = mz > 0 ? -dz : dz;
        if (!x && !z && h < 175) continue; // leave the driver visible
        if (rig.pose.every(([a, b, c]) => (a - x) ** 2 + (b - z) ** 2 + (c - h) ** 2 >= 58 ** 2))
          return [x, z, h, 0];
      }
  }
  return null;
}

export function prepareFit(e, r, cargo) {
  e.page = fitting;
  e.spot = newMount(r);
  e.offer = cargo;
  e.seen = r.rev;
  const best = socketFor(r, cargo);
  e.slot = e.spot && r.kit[best] && r.health[best] > 40 ? r.kit.length : best;
}

// The same proposal is used by the local model and by the room host.
// The old part goes into the builder's hands, even on a friend's machine.
export function proposedFit(e, r) {
  if (!e.offer || !parts[e.offer] || e.seen !== r.rev || !Number.isInteger(e.slot) || e.slot < 0) return null;
  const d = cleanDesign(r);
  if (e.slot === r.kit.length && e.spot && e.slot < mountLimit) appendMount(d, e.offer, e.spot);
  else if (e.slot < r.kit.length) d.kit[e.slot] = e.offer;
  else return null;
  return d;
}

// Input identifies exactly the preview that the builder confirmed. Rig
// revisions, scrap, target mount and original part can all change over a
// data channel round trip. None of these values authorize a change.
export function fitIntent(q, b) {
  const e = b.edit;
  if (e?.page !== fitting) return;
  const r = q.crew[e.id]?.rig;
  if (!r || e.seen !== r.rev || e.offer !== b.rig.cargo) return;
  return [q.round, e.id, e.seen, e.slot, e.offer, r.kit[e.slot] ?? -1].join('.');
}

export function fitScrap(o, b, u, delta, apply) {
  const e = b.edit,
    r = u.rig,
    hand = b.rig;
  if (!hand.cargo) {
    b.edit = null;
    return;
  }
  if (e.seen !== r.rev || e.offer !== hand.cargo) {
    // A teammate may have removed an entire branch under our cursor.
    // Show a fresh preview and require a separate confirmation.
    prepareFit(e, r, hand.cargo);
    return;
  }
  const n = r.kit.length + Number(!!e.spot);
  if (delta && !apply) e.slot = (((e.slot + delta) % n) + n) % n;
  if (!apply) return;
  const d = proposedFit(e, r);
  if (!d || !valid(d)) return;
  const slot = e.slot;
  hand.cargo = r.kit[slot] || 0;
  Object.assign(r, d);
  r.health[slot] = 100;
  r.slot = slot;
  u.edited = true;
  r.rev = ++u.revision;
  o.q.builds++;
  b.builds++;
  o.q.city.trophyRig = cleanDesign(r);
  b.fit = { at: o.t, part: e.offer, id: u.id, slot };
  b.edit = null;
}
