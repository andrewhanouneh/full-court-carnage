import { Rumble } from './rumble.js';
import { living, dist, bounded } from './disasterSpace.js';

// Only the original stage scenery is destructible by dominoes. Mission
// geometry, homes, rides and anything placed by players never enter this set.
export class Collapse {
  constructor(q) {
    this.scene = new WeakSet(q.props);
    this.system = new Rumble(q.seed + q.round, 12.55);
    q.collapseMarks = [];
  }
  canFall(p) {
    return (
      this.scene.has(p) &&
      !p.sealed &&
      !p.base &&
      !p.locked &&
      p.site == null &&
      !p.platform &&
      p.h < 0.2 &&
      !p.foe
    );
  }
  kick(o, p, b, vx, vz, power = 1) {
    if (!this.canFall(p)) return false;
    let dx = vx ?? p.x - b.x,
      dz = vz ?? p.z - b.z;
    if (Math.hypot(dx, dz) < 0.1) {
      dx = b?.vx || Math.sin(b?.face || 0);
      dz = b?.vz || Math.cos(b?.face || 0);
    }
    return this.system.kick(
      o.t,
      { id: p.id, x: p.x, z: p.z, dx, dz, force: power, by: b?.id },
      o.q.props.filter((a) => this.canFall(a)),
    );
  }
  update(o) {
    const { q, t } = o;
    if (!this.system.active && !q.collapseMarks.length) return;
    const result = this.system.update(
      t,
      q.props.filter((a) => this.canFall(a)),
    );
    q.collapseMarks = result.markers;
    for (const f of result.falls) {
      const prop = q.props.find((a) => a.id === f.id);
      if (!prop?.life || !this.canFall(prop)) continue;
      const b = q.crew[f.by];
      // A second fall mustn't start a second cascade or duplicate scrap.
      prop.life = 1;
      o.smash(prop, null);
      const p = bounded(q, f.x + f.dx * 2.3, f.z + f.dz * 2.3);
      o.burst(p, 2);
      const launch = (a) => {
        a.v = Math.max(a.v || 0, 4 + 4 * f.scale);
        a.vx = (a.vx || 0) + f.dx * (6 + 6 * f.scale);
        a.vz = (a.vz || 0) + f.dz * (6 + 6 * f.scale);
      };
      for (const u of living(q)) {
        if (u.h > 2.25 || dist(p, u) > 2.75) continue;
        launch(u);
        if (b && !b.left && o.rival(b, u)) o.hit(u, b, Math.round(19 * f.scale));
      }
      for (const z of q.mobs) {
        if (z.hp <= 0 || z.h > 3 || dist(p, z) > 3.5) continue;
        launch(z);
        if (b && !b.left) o.hit(z, b, Math.round(37 + 54 * f.scale));
      }
      if (b && !b.left) {
        b.chain = (b.chain || 0) + 1;
        b.points += 4 + f.depth * 2;
        if (f.depth >= 2 && !(q.chainAt > t)) {
          q.chainAt = t + 4;
          o.note(
            [
              '',
              '',
              'Domino zoning violation!',
              'Three houses. One deductible.',
              'The whole block is moving.',
            ][f.depth],
          );
        }
      }
    }
  }
}
