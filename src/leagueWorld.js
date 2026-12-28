import { Box3, Vector3 as V } from 'three';
import { shape, group, gold, white, mint, black, red } from './tour.js';
import { raidRig } from './raidRig.js';
import { rideRig } from './rides.js';
const tracks = [
  'Escalator',
  'Heartbeat',
  'Sliding shelves',
  'Shipwreck',
  'Flush',
  'Runaway mower',
  'Lava',
  'Express lift',
  'Departures',
  'Grass cutter',
  'Moonshot',
  'Tunnel',
  'Scooter parade',
  'Room shift',
  'Digestion',
];
export const World = {
  supportHit(ray, range) {
    const hit = new V();
    let best;
    for (const [index, l] of this.layers.entries()) {
      if (!l.root.visible) continue;
      for (const box of l.columns) {
        if (!ray.intersectBox(box, hit)) continue;
        const d = ray.origin.distanceTo(hit);
        if (d < range) {
          range = d;
          best = { dist: d, support: index };
        }
      }
    }
    return this.panelHit(ray, range, best);
  },
  sabotage(i, power) {
    const s = this.s;
    if (!this.m.host || s.broken.includes(i)) return;
    s.pillars[i] = (s.pillars[i] ?? 110) - power;
    if (s.pillars[i] > 0) return;
    const a = this.layers[i];
    for (const [j, b] of this.layers.entries())
      if (b.x === a.x && b.z === a.z && j >= i && !s.broken.includes(j)) {
        s.broken.push(j);
        const pos = [b.x, b.y, b.z];
        this.m.emit('blast', { at: pos, r: 2 });
        for (const [id, x] of this.m.list)
          if (Math.hypot(x.pos.x - b.x, x.pos.z - b.z) < 3 && x.pos.y < b.y - 1) {
            this.m.emit('impact', { to: id, d: 18, kick: [4, 4, 5] });
            this.signal('honor', { to: id, title: 'OSHA Violation' });
          }
      }
    this.say('Structural failure', 'Deck ' + (i + 1) + ' collapsed • Use Rebuild');
  },
  shock(pos, r, power) {
    if (!this.layers) return;
    const struck = new Set();
    for (const panel of this.panels)
      if (this.intact(panel) && panel.box.distanceToPoint(pos) < r && !struck.has(panel.tower.i)) {
        this.fracture(panel, power);
        struck.add(panel.tower.i);
      }
    for (const [i, b] of this.layers.entries())
      if (!this.s.broken.includes(i) && b.columns.some((box) => box.distanceToPoint(pos) < r))
        this.sabotage(i, power * 0.58);
  },
  details() {
    const { s, world: w } = this;
    for (const l of this.layers) {
      const below = this.layers.findLast((a) => a.y < l.y && a.x === l.x && a.z === l.z);
      const height = l.y - (below?.y || 0);
      l.columns = [];
      for (const d of [-1, 1]) {
        const x = d * 2.62,
          z = Math.sign(l.z || 1) * 2.62;
        shape(l.root, '#455372', x, -height / 2, z, 0.33, height, 0.33);
        shape(l.root, red, x, -height + 1.2, z, 0.56, 0.8, 0.56);
        shape(l.root, gold, x, -height + 1.2, z, 0.6, 0.18, 0.6);
        l.columns.push(
          new Box3().setFromCenterAndSize(new V(l.x + x, l.y - height / 2, l.z + z), new V(0.6, height, 0.6)),
        );
      }
    }
    this.hazard = group(w);
    if ([5, 9, 12].includes(s.place)) {
      const ride = rideRig(s.place === 12 ? 0 : s.place === 5 ? 1 : 5);
      this.hazard.add(ride.root);
      for (let j = -2; j <= 2; j++) shape(this.hazard, red, j * 0.58, 0.35, 1.38, 0.58, 0.5, 0.7, 3);
    } else if (s.place === 2) {
      for (let i = -1; i <= 1; i++) {
        shape(this.hazard, black, i * 5, 1.6, 0, 0.24, 3.2, 4);
        for (let k = 0; k < 4; k++)
          shape(this.hazard, k % 2 ? gold : mint, i * 5, 1 + k * 0.53, 0, 0.86, 0.36, 3.6);
      }
    } else if (s.place === 11) shape(this.hazard, red, 0, 2.2, 0, 22, 1.24, 0.48);
    else if (s.place === 13) {
      for (const d of [-1, 1]) shape(this.hazard, '#62266b', d * 5, 1.6, 0, 6, 3.2, 0.55);
    } else if (s.place === 0 || s.place === 7) {
      shape(this.hazard, mint, 0, 0, 0, 3, 0.26, 4);
      for (const d of [-1, 1]) shape(this.hazard, black, 1.43 * d, 0.52, 0, 0.12, 0.96, 4);
    } else if (s.place === 14) {
      for (let i = -5; i <= 5; i++) shape(this.hazard, white, i * 1.8, 0.8, 0, 1.4, 2, 1.2, 3);
    }
    if (this.c.boss === 0 || this.s.boss === 0) {
      this.throwRig = raidRig(6);
      w.add(this.throwRig.root);
      this.throwRig.root.visible = false;
    } else this.throwRig = null;
    this.balls = group(w);
    for (let i = 0; i < 7; i++)
      shape(
        this.balls,
        '#fe682c',
        Math.cos(i * 0.897) * 3,
        0.4 + i * 0.34,
        Math.sin(i * 0.897) * 3,
        0.69,
        0.69,
        0.69,
        1,
      );
  },
  environment(dt) {
    const { g, m, t, s } = this,
      p = g.player,
      h = this.hazard,
      i = s.place;
    this.balls.visible = s.until > t && [5, 7].includes(s.event);
    this.balls.rotation.y = t * 3;
    if (this.throwRig) {
      const r = this.throwRig.root,
        a = s.alerts.find((x) => x.kind === 'fridge' && x.by < 0);
      r.visible = !!a;
      if (a) {
        const k = Math.max(0, Math.min(1, 1 - (a.at - t) / a.wait));
        r.position.fromArray(a.launch || [0, 0, 0]).lerp(new V(a.x, 0, a.z), k);
        r.position.y += 4 * (1 - k) + 9 * Math.sin(k * Math.PI);
        r.rotation.x = k * 6.28;
        this.throwRig.tick(t, 1, 2);
      }
    }
    let touch = false;
    if ([5, 9, 12, 11, 14].includes(i)) {
      h.position.set(i === 11 || i === 14 ? 0 : Math.sin(t * 0.45) * 6, 0, ((t * (i === 11 ? 13 : 6)) % 36) - 18);
      touch =
        Math.abs(h.position.z - p.pos.z) < 1.2 &&
        p.pos.y < 1.9 &&
        (i === 11 ? p.slide <= 0 : i === 14 || Math.abs(p.pos.x - h.position.x) < 2);
    }
    if (i === 2 || i === 13) {
      h.position.z = i === 2 ? 8 : 0;
      h.rotation.y = i === 2 ? 0 : Math.PI * 0.5 * Math.floor(t / 6);
      h.position.x = i === 2 ? Math.sin(t * 0.65) * 4 : 0;
      const a = h.worldToLocal(p.pos.clone());
      if (
        p.pos.y < 3 &&
        i === 2 &&
        Math.abs(a.z) < 1.9 &&
        Math.abs(a.x - Math.round(a.x / 5) * 5) < 0.66 &&
        Math.abs(a.x) < 6
      )
        p.pos.z = h.position.z + Math.sign(a.z || 1) * 2;
      if (p.pos.y < 3 && i === 13 && Math.abs(a.z) < 0.7 && Math.abs(a.x) > 2 && Math.abs(a.x) < 8) {
        a.z = Math.sign(a.z || 1) * 0.76;
        p.pos.copy(h.localToWorld(a));
      }
    }
    if (i === 0 || i === 7) {
      const top = i === 7 ? 55 : 12;
      h.position.set(-8, ((1 - Math.cos(t * (i === 7 ? 0.32 : 0.63))) * top) / 2, 5);
      if (
        Math.abs(p.pos.x + 8) < 1.48 &&
        Math.abs(p.pos.z - 5) < 1.95 &&
        Math.abs(p.pos.y - h.position.y) < 0.85 &&
        p.vel.y <= 0
      ) {
        p.pos.y = h.position.y + 0.14;
        p.vel.y = 0;
        p.ground = true;
      }
    }
    if (i === 1 && Math.sin(t * 2.6) > 0.95 && p.ground) p.vel.y = 9;
    if (touch && t > (this.nextHit || 0)) {
      this.nextHit = t + 1.2;
      g.hurt(15, p.pos.clone(), tracks[i]);
      p.vel.z += 17;
      p.vel.y = 8;
    }
  },
};
