import * as T from 'three';
const V = T.Vector3;
// Each district has two pairs of towers outside the painted lane.
// A storey has an open front, two side walls, a rear window and a solid roof.
const colors = [
  0xff4999, 0xdd3355, 0x96cd31, 0xf5effa, 0x23aee6, 0xdd7943, 0xff4308, 0x67efcf, 0x94c6ff, 0x88dd24, 0xcfa2ff,
  0xffb21f, 0xfecfc4, 0x9053ef, 0xe73159,
];
export const Fracture = {
  blocks() {
    this.ruins?.removeFromParent();
    this.ruins?.geometry.dispose();
    this.ruins?.material.dispose();
    const { s, g } = this,
      plan = g.arena.terrain.plan;
    this.tunnels = [];
    for (const side of [-1, 1]) {
      const x = side * (Math.min(...[-1, 0, 1].map((z) => plan.span(z, side).w)) - 2.4);
      const z = side < 0 ? plan.start + 4 : plan.end - 4;
      for (const p of [new V(x, 1.5, 0), new V(0, 1.5, z)]) {
        const ring = new T.Mesh(
          new T.TorusGeometry(1.65, 0.18, 6, 24),
          new T.MeshBasicMaterial({ color: side > 0 ? 0x4affc6 : 0xff4eaa }),
        );
        ring.position.copy(p);
        ring.rotation.y = p.x ? Math.PI / 2 : 0;
        this.world.add(ring);
        this.tunnels.push(ring);
      }
    }
    this.towers = [];
    this.panels = [];
    const mesh = (this.ruins = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.44, metalness: 0.24 }),
      650,
    ));
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.world.add(mesh);
    for (const sign of [-1, 1]) {
      const z = sign * Math.min(Math.abs(sign > 0 ? plan.end : plan.start) - 4, 26);
      for (const side of [-1, 1]) {
        const i = this.towers.length,
          h = 3 + ((s.place * 3 + i) % 5);
        const x = side * Math.min(9, ...[-3, 0, 3].map((k) => plan.span(z + k, side).w - 3));
        const tower = { i, x, z, sign, h, parts: [], pad: new V(x, 0, z - sign * 3.4) };
        this.towers.push(tower);
        const part = (dx, y, dz, w, b, d, color, k, solid = true) => {
          const id = mesh.count++,
            center = new V(x + dx, y, z + dz * sign),
            size = new V(w, b, d);
          const box = new T.Box3().setFromCenterAndSize(center, size);
          const obj = { id, center, size, box, tower, k };
          tower.parts.push(obj);
          if (solid) this.panels.push(obj);
          mesh.setColorAt(id, new T.Color(color));
        };
        part(0, 0.09, -3.4, 2, 0.18, 1.8, 0x00ffcd, -1, false);
        for (let k = 0; k < h; k++) {
          const y = k * 3.2;
          part(0, y + 3.05, 0, 5, 0.3, 4.8, 0x383451, k);
          for (const side of [-1, 1]) {
            part(side * 2.2, y + 1.45, 0, 0.35, 2.9, 4.4, colors[s.place], k);
            part(side * 2.2, y + 1.48, -2.26, 0.42, 3, 0.25, 0xff452d, k, false);
            for (let a = 0; a < 3; a++)
              part(
                side * 2.4,
                y + 1.7,
                a * 1.35 - 1.4,
                0.1,
                1.45,
                1.1,
                (k + a) % 3 ? 0x164260 : 0xffdf89,
                k,
                false,
              );
          }
          part(0, y + 1.45, 2.1, 4.2, 2.9, 0.22, 0x4697b1, k);
          part(0, y + 3, -2.46, 5, 0.16, 0.12, 0xffce59, k, false);
          part(0, y + 0.12, -1.15, 1.1, 0.18, 1.1, 0x4cffbc, k, false);
        }
        part(0, h * 3.2 + 0.5, 0, 1.3, 1, 1.3, 0xffc400, h, false);
      }
    }
    this.layout(true);
  },
  layout(force = false) {
    const { s, t, ruins: r } = this;
    const mat = new T.Object3D();
    let moving = false;
    for (const b of this.towers) {
      const f = s.falls[b.i],
        age = f ? t - f.at : 0;
      if (!force && !f && !b.changed) continue;
      if (!force && f && b.settled === f.at) continue;
      b.changed = !!f;
      b.settled = f && age > 3 ? f.at : null;
      for (const p of b.parts) {
        mat.position.copy(p.center);
        mat.rotation.set(0, 0, 0);
        mat.scale.copy(p.size);
        if (f && p.k >= f.level) {
          const a = Math.max(0, age - 0.095 * (p.k - f.level)),
            id = p.id;
          const floor = f.level * 3.2,
            fall = mat.position.y - floor - 0.22;
          const u = Math.min(1, a * 1.9),
            q = Math.min(1, a / 1.35);
          mat.position.y = floor + 0.22 + Math.max(0, fall - 10 * a * a) + Math.abs(Math.sin(a * 7)) * (1 - q) * a;
          mat.position.x += Math.sin(id * 13) * u * 2;
          mat.position.z -= b.sign * (p.k - f.level + 1) * q * 0.62;
          mat.rotation.set(Math.sin(id) * u, (u * id) % 3, u * Math.cos(id * 8));
          mat.scale.lerp(new V(0.95, 0.42, 0.85), u);
        }
        mat.updateMatrix();
        r.setMatrixAt(p.id, mat.matrix);
        moving = true;
      }
    }
    if (moving) r.instanceMatrix.needsUpdate = true;
  },
  intact(p) {
    return p.k < (this.s.falls[p.tower.i]?.level ?? Infinity);
  },
  panelHit(ray, range, best) {
    const pt = new V();
    for (const p of this.panels)
      if (this.intact(p) && ray.intersectBox(p.box, pt)) {
        const dist = pt.distanceTo(ray.origin);
        if (dist < range) {
          range = dist;
          best = { dist, panel: p };
        }
      }
    return best;
  },
  fracture(p, power) {
    const { m, s, t } = this;
    if (!m.host || !this.intact(p)) return;
    const { i, x, z } = p.tower,
      key = i + '-' + p.k;
    s.stress[key] = (s.stress[key] || 0) + power;
    if (s.stress[key] < 100) return;
    s.falls[i] = { level: p.k, at: t };
    this.say('Going down!', 'Clear the falling floors • Rebuild nearby');
    m.emit('blast', { at: [x, 3.2 * p.k + 1, z], r: 3 });
  },
  crash(pos, speed) {
    const p = this.panels.find((p) => this.intact(p) && p.box.distanceToPoint(pos) < 1.35);
    if (p) this.fracture(p, speed * 14);
  },
  restore(pos) {
    for (const b of this.towers)
      if (this.s.falls[b.i] && Math.hypot(pos.x - b.x, pos.z - b.z) < 7) {
        delete this.s.falls[b.i];
        for (let k = 0; k < b.h; k++) delete this.s.stress[b.i + '-' + k];
        return true;
      }
    return false;
  },
  solid(pos, r, enemy, v) {
    for (const p of this.panels) {
      if (!this.intact(p)) continue;
      const a = p.box;
      if (pos.y >= a.max.y + (v ? r : 0) || pos.y + (v ? r : 1.68) <= a.min.y) continue;
      const diff = pos.clone().sub(p.center),
        dx = p.size.x * 0.5 + r - Math.abs(diff.x),
        dz = p.size.z * 0.5 + r - Math.abs(diff.z);
      if (dx <= 0 || dz <= 0) continue;
      if (enemy && this.m.host && this.t >= (enemy.bashAt || 0)) {
        enemy.bashAt = this.t + 0.5;
        this.fracture(p, enemy.hero ? 125 : 36);
      }
      const dy = p.size.y * 0.5 + r - Math.abs(diff.y);
      const k = v && dy < Math.min(dx, dz) ? 'y' : dx < dz ? 'x' : 'z';
      const sign = diff[k] < 0 ? -1 : 1;
      pos[k] = p.center[k] + sign * (p.size[k] / 2 + r);
      if (v && v[k] * sign < 0) v[k] *= -0.79;
    }
  },
  towerFloor(x, z, y) {
    let top = 0;
    for (const b of this.towers || [])
      if (Math.abs(b.x - x) < 2.5 && Math.abs(b.z - z) < 2.4) {
        const f = this.s.falls[b.i],
          n = Math.min(f?.level ?? b.h, Math.floor((y + 0.46) / 3.2));
        top = Math.max(top, n * 3.2 + (f && n === f.level && this.t - f.at > 1 ? 0.4 : 0));
      }
    return top;
  },
  demolition() {
    this.layout();
    const { m, g, t, s } = this;
    for (const [i, ring] of this.tunnels.entries()) {
      ring.scale.setScalar(g.save.calm ? 1 : 1 + Math.sin(t * 4) * 0.06);
      const p = g.player;
      if (
        p.hp > 0 &&
        !s.seats.includes(m.id) &&
        t > (this.warpAt || 0) &&
        p.pos.distanceTo(ring.position) < 2.05
      ) {
        const dest = this.tunnels[i ^ 1].position;
        this.warpAt = t + 2;
        p.pos.copy(dest);
        p.vel.copy(dest).setY(0).normalize().multiplyScalar(-14).setY(6);
        p.yaw = Math.atan2(dest.x, dest.z);
        g.audio.sfx('swish');
      }
    }
    for (const b of this.towers) {
      const f = s.falls[b.i],
        h = (f?.level ?? b.h) * 3.2;
      const p = g.player;
      if (
        t > (this.bounceAt || 0) &&
        !s.seats.includes(m.id) &&
        p.vel.y <= 0 &&
        p.pos.y < h - 0.5 &&
        Math.abs(p.pos.x - b.x) < 1 &&
        Math.abs(p.pos.z - b.z + b.sign * 3.4) < 0.9
      ) {
        p.vel.y = Math.sqrt(38 * (h - p.pos.y + 1));
        p.vel.z = b.sign * 3;
        this.bounceAt = t + 1;
        g.audio.sfx('swish');
      }
      if (!m.host) continue;
      for (const [id, q] of m.list)
        if (!f && q.pos.distanceTo(new V(b.x, h, b.z)) < 2 && t > (b.claim || 0)) {
          b.claim = t + 22;
          m.s.players[id].cash += 60;
          this.signal('heal', { to: id, n: 35 });
          this.say('Rooftop stash', '+$60 • +35 HP');
        }
      if (!f || f.hit || t - f.at < 0.68) continue;
      f.hit = true;
      const center = new V(b.x, h + 1, b.z - b.sign * 1.6);
      m.emit('blast', { at: center.toArray(), r: 5 });
      for (const [id, q] of m.list)
        if (q.pos.distanceTo(center) < 5) m.emit('impact', { to: id, d: 40, kick: [0, 11, -b.sign * 9] });
      for (const c of [...g.clowns])
        if (c.pos.distanceTo(center) < 6) this.hit(c, 0, 9, 160, new V(0, 10, -b.sign * 11));
      if (center.distanceTo(new V(...s.ride)) < 5) s.hp = Math.max(0, s.hp - 70);
      this.shock(center, 6, 180);
    }
  },
};
