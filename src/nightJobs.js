import { group, shape, gold, white, black, mint, red } from './tour.js';
import { Vector3 as V } from 'three';
const cols = [gold, mint, '#a48aff', '#ff7859'];
export const NightJobs = {
  buildShift() {
    const q = this.s.why;
    if (q.game < 15 || q.game > 19) return;
    this.shiftArt = Array.from({ length: 9 }, (_, i) => {
      const root = group(this.world),
        c = cols[i % 4];
      if (q.game === 15) {
        shape(root, black, 0, 0.8, 0, 2.1, 1.6, 1.8);
        shape(root, c, 0, 1.7, 0, 2.4, 0.3, 2.1);
        for (let j = -1; j <= 1; j++) shape(root, white, j * 0.62, 1, 0.93, 0.32, 0.54, 0.1);
        if (i % 3 === 0) shape(root, c, 0, 2.7, 0, 0.24, 2, 0.24);
        if (i % 3 === 1) shape(root, red, 0, 2.4, 0, 1.42, 1.3, 1.44, 1);
        if (i % 3 === 2) shape(root, mint, 0, 2.6, 0, 1.2, 1.2, 0.5, 2);
      } else if (q.game === 16) {
        shape(root, red, 0, 0.63, 0, 1.1, 1.26, 0.63);
        shape(root, black, 0.21, 1.34, 0, 0.52, 0.29, 0.49);
        shape(root, white, 0, 0.64, 0.36, 0.55, 0.25, 0.12);
      } else if (q.game === 17) {
        for (const j of [-1, 1]) shape(root, black, j * 0.94, 1, 0, 0.12, 2, 0.67);
        for (let j = 0; j < 3; j++) {
          shape(root, white, 0, 0.67 * j, 0, 2, 0.12, 0.69);
          for (let x = -2; x <= 2; x++)
            shape(root, cols[(j + x + 3) % 4], x * 0.35, 0.67 * j + 0.25, 0, 0.24, 0.41, 0.44);
        }
      } else if (q.game === 18) {
        shape(root, '#644965', 0, 0.82, 0, 1, 1.64, 0.4);
        shape(root, mint, 0, 1, 0.2, 0.72, 0.21, 0.1);
        shape(root, mint, 0, 0.92, 0.2, 0.2, 0.8, 0.1);
      } else {
        shape(root, black, 0, 0.55, 0, 2.3, 1.1, 1.1);
        shape(root, c, 0, 1.16, 0, 2.45, 0.22, 1.3);
        shape(root, white, 0, 1.54, 0, 0.82, 0.55, 0.77);
        shape(root, mint, 0, 1.6, 0.4, 0.62, 0.28, 0.06);
      }
      return root;
    });
  },
  shiftClaim(id) {
    const { s, m, t } = this,
      q = s.why,
      k = q.game,
      u = m.s.players[id];
    if (k === 15 && q.buildings.length < 9) q.buildings.push([q.x * 1.42 + (q.team > 6 ? 2 : 0), q.z * 1.52]);
    if (k === 16) {
      q.fuel = 100;
      this.headline('Full tank. Partially infected snacks.', 'Shopping');
    }
    if (k === 17) {
      u.cash += q.stock * 2;
      q.stock = Math.min(40, q.stock + 10);
      q.rating = Math.min(100, q.rating + 12);
      this.headline('Store stocked • ' + q.stock + ' items', 'Shopping');
    }
    if (k === 18) {
      u.charge++;
      this.object('ghost', this.who(id).pos, id, 8);
    }
    if (k === 19) {
      if (q.team % 5 === 1) u.cash += 80;
      if (q.team % 5 === 2) this.signal('heal', { n: 40 });
      if (q.team % 5 === 3) for (const c of this.g.clowns) c.stun = 3;
      if (q.team % 5 === 4) this.object('clone', this.who(id).pos, id, 15);
      if (q.team % 5 === 0) this.signal('heal', { n: 75 });
    }
  },
  shiftTick(dt) {
    const { m, t, s, g } = this,
      q = s.why,
      k = q.game;
    if (k < 15 || k > 19) return;
    this.shiftArt.forEach((a, i) => {
      a.visible = k === 15 ? !!q.buildings[i] : i === 0;
      if (a.visible) {
        const [x, z] = q.buildings[i] || [q.x, q.z];
        a.position.set(x, 0, z - 1.5);
        a.rotation.y = g.player.yaw;
      }
    });
    if (!m.host) return;
    if (k === 16) {
      for (const [i, c] of q.fleet.entries())
        if (c.driver >= 0) {
          q.fuel = Math.max(0, q.fuel - dt * c.speed * 0.32);
          if (!q.fuel && this.engines[i]) {
            this.engines[i].vx *= 0.84;
            this.engines[i].vz *= 0.84;
          }
        }
      if (!s.seats.length) q.fuel = Math.min(100, q.fuel + dt * 6);
    }
    if (t < q.shiftAt) return;
    q.shiftAt = t + 8;
    if (k === 15 && q.team > 0) {
      const home = q.buildings[0],
        breach = g.clowns.some((c) => !c.dead && Math.hypot(c.pos.x - home[0], c.pos.z - home[1]) < 4);
      q.grid = breach ? Math.max(0, q.grid - 25) : Math.min(100, q.grid + 15);
      if (!q.grid) return this.headline('Power cut • draw the horde off the generator');
      if (q.team >= 2) this.signal('heal', { n: q.team >= 4 ? 18 : 7 });
      if (q.team >= 6) for (const u of Object.values(m.s.players)) u.cover = 1;
      if (q.team >= 9)
        for (const c of [...g.clowns].slice(0, 4)) if (!c.dead) this.hit(c, 0, 6, 95, new V(0, 9, 0));
    }
    if (k === 17) {
      const lost = g.clowns.filter((c) => !c.dead && Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < 6).length;
      q.stock = Math.max(0, q.stock - lost * 3 - 2);
      if (!q.stock) {
        q.rating -= 5;
        this.headline('Empty shelves • restock with L', 'Shopping');
      } else for (const u of Object.values(m.s.players)) u.cash += 4;
    }
    if (k === 19)
      this.headline(
        [
          'Please upsell the antidote.',
          'Mandatory smiling begins now.',
          'The freezer is biting again.',
          'No overtime during an apocalypse.',
        ][Math.floor(t / 8) % 4],
        'Shopping',
      );
  },
};
