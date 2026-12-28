import { Vector3 as V } from 'three';
import { shape, group, gold, white, black, red } from './tour.js';
const hazards = [
  [-3, -14],
  [3, 14],
  [-12, 5],
  [12, -5],
  [-4, 36],
  [4, -35],
  [-37, 4],
  [37, -4],
];
const init = ([x, z]) => ({ x, z, y: 0.7, vx: 0, vz: 0, vy: 0, by: -1, spin: 0, until: 0 });
export const Tow = {
  newCargo() {
    this.s.why.loads = hazards.map(init);
  },
  buildCargo() {
    this.loads = hazards.map((_, i) => {
      const root = group(this.world),
        c = i < 4 ? gold : red;
      shape(root, black, 0, 0, 0, 1.35, 1.35, 1.35);
      for (const k of [-1, 1]) {
        shape(root, c, 0, 0.62 * k, 0, 1.42, 0.14, 1.42);
        shape(root, c, k * 0.6, 0, 0, 0.16, 1.4, 1.43);
      }
      shape(root, white, 0, 0, 0, 0.4, 0.41, 1.42);
      shape(root, white, 0, 0, 0, 1.42, 0.41, 0.4);
      const cable = shape(this.world, gold, 0, 0, 0, 0.067, 0.067, 1);
      cable.visible = false;
      return { root, cable };
    });
  },
  hitch(id) {
    const { s, m, t } = this,
      q = s.why,
      c = q.fleet.find((a) => a.driver === id);
    if (!c) return;
    const hooked = q.loads.find((a) => a.by === id);
    if (hooked) {
      hooked.by = -1;
      hooked.vx += Math.sin(c.yaw) * 23;
      hooked.vz += Math.cos(c.yaw) * 23;
      hooked.vy = 9;
      hooked.credit = id;
      hooked.thrown = t + 3;
      return;
    }
    const a = q.loads
      .filter((a) => a.by < 0 && a.until <= t)
      .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    if (!a || Math.hypot(a.x - c.x, a.z - c.z) > 12)
      return this.say('Tow line', 'Move within 12 m of a striped crate');
    a.by = id;
    a.credit = id;
    this.signal('flash', { pos: [a.x, a.y, a.z], r: 2, color: gold });
  },
  cargoTick(dt) {
    const { m, s, t, g } = this,
      q = s.why;
    q.loads.forEach((a, i) => {
      const { root, cable } = this.loads[i];
      const index = q.fleet.findIndex((c) => c.driver >= 0 && c.driver === a.by),
        c = q.fleet[index];
      root.visible = a.until <= t;
      cable.visible = !!c && root.visible;
      if (!root.visible) return;
      const p = root.position.set(a.x, a.y, a.z);
      root.rotation.set(a.spin, a.spin * 0.34, 0);
      if (c) {
        const target = new V(c.x, c.y + 0.9, c.z);
        cable.position.copy(p).lerp(target, 0.5);
        cable.scale.z = target.distanceTo(p);
        cable.lookAt(target);
      }
      if (!m.host) return;
      if (!c) a.by = -1;
      const e = this.engines[index],
        v = new V(a.vx, a.vy, a.vz);
      if (e && c) {
        const delta = new V(c.x, c.y + 1, c.z).sub(p),
          l = delta.length();
        if (l > 19) {
          a.by = -1;
          this.signal('flash', { pos: p.toArray(), r: 1.5, color: red });
        } else if (l > 4) {
          const speed = new V(e.vx, e.vy || 0, e.vz).sub(v);
          const impulse = Math.min(85, Math.max(0, (l - 4) * 23 + speed.dot(delta.normalize()) * 4)) * dt;
          v.addScaledVector(delta, impulse);
          e.vx -= delta.x * impulse * 0.17;
          e.vz -= delta.z * impulse * 0.17;
        }
      }
      v.y -= 19 * dt;
      p.addScaledVector(v, dt);
      const floor = m.floor(p.x, p.z, p.y) + 0.69;
      if (p.y < floor) {
        p.y = floor;
        v.y = Math.max(0, -v.y * 0.33);
        const brake = Math.exp(-dt * (c ? 1.2 : 2.1));
        v.x *= brake;
        v.z *= brake;
      }
      g.arena.terrain.plan.confine(p, v, 0.7, 0.54);
      this.blockCollision(p, v, 0.7);
      const speed = v.length();
      if (speed > 7 && t > (a.hit || 0)) {
        const victim = g.clowns.find((o) => !o.dead && o.pos.distanceTo(p) < 2.25);
        if (victim) {
          a.hit = t + 0.6;
          victim.kick.addScaledVector(v, 1.5);
          g.damage(victim, Math.round(speed * 12), {
            by: a.credit ?? 0,
            label: 'Special delivery',
            at: p.clone(),
          });
          v.multiplyScalar(-0.46);
        }
      }
      if (c && Math.hypot(p.x, p.z) < 4 && m.s.players[c.driver]) {
        const u = m.s.players[c.driver];
        u.cash += 65;
        u.points += 4;
        this.say('Freight received', '+$65 • Horn optional');
        this.signal('flash', { pos: p.toArray(), r: 4, color: gold });
        Object.assign(a, init(hazards[i]), { until: t + 18 });
        return;
      }
      Object.assign(a, {
        x: p.x,
        y: p.y,
        z: p.z,
        vx: v.x,
        vy: v.y,
        vz: v.z,
        spin: (a.spin + speed * dt * 0.38) % 6.283185,
      });
    });
  },
};
