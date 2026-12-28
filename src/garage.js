import { motor, drive } from './drive.js';
import { Vector3 as V } from 'three';
const clamp = (n) => (Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0);
export const specials =
  'Senior priority|Earthquake|Rocket rush|Carpet dunk|Extinction roar|Egg clutch|Brain freeze|Pinball|Emergency stop|Ejector seat|Feeding frenzy|Power nap'.split(
    '|',
  );
export const Garage = {
  special(id) {
    if(this.s.why?.fleet)return this.nitro(id);
    const { s, t, g, m } = this,
      e = s.engine,
      i = s.mount;
    if (id !== s.seats[0] || !e || t < (s.superAt || 0) || !s.hp) return;
    s.superAt = t + 8;
    const pos = new V(...s.ride),
      dir = new V(Math.sin(e.yaw), 0, Math.cos(e.yaw));
    this.say(specials[i], 'Ride special • 8s recharge');
    this.signal('flash', { pos: s.ride, r: 7, color: '#67ffce' });
    if (i === 0) {
      s.hp = Math.min(500, s.hp + 100);
      this.object('turret', pos, id, 6);
    }
    if (i === 1) m.wild.explode(pos, 7, 170);
    if (i === 2) {
      e.vx = dir.x * 29;
      e.vz = dir.z * 29;
      e.vy = 7;
    }
    if (i === 3 || i === 5)
      for (let j = 0; j < 5; j++) {
        const aim = pos
          .clone()
          .addScaledVector(dir, (i === 3 ? 1 : -1) * (3 + j * 3))
          .setY(1);
        g.arena.terrain.plan.confine(aim, null, 1);
        this.warn(i === 3 ? 'piano' : 'pop', aim, 3, 0.6 + j * 0.19, 90, id);
      }
    if (i === 7) {
      s.pinball = t + 5;
      e.vy = 11;
    }
    if (i === 8) {
      e.vx = e.vz = 0;
      for (const x of [-3, 3]) this.object('fence', pos.clone().add(new V(x, 0, 0)), id, 8);
    }
    if (i === 9) {
      s.seats = [];
      for (const [key, p] of m.list) if (p.pos.distanceTo(pos) < 3) this.signal('lift', { to: key, v: 23 });
      this.warn('pop', pos, 5, 1.4, 160, id);
    }
    if (i === 11) {
      for (const to of s.seats) this.signal('heal', { to, n: 55 });
    }
    if ([1, 4, 6, 10, 11].includes(i)) {
      const targets = [
        ...g.clowns,
        ...(m.pvp ? m.list.filter(([key]) => !s.seats.includes(key)).map(([, q]) => q) : []),
      ];
      for (const q of targets)
        if (q.hp > 0 && q.pos.distanceTo(pos) < (i === 4 ? 13 : 8)) {
          const force = q.pos
            .clone()
            .sub(pos)
            .normalize()
            .multiplyScalar(i === 4 ? 30 : i === 10 ? -14 : 4)
            .setY(i === 1 ? 16 : 2);
          this.hit(q, id, 9, i === 10 ? 95 : 38, force, i === 6 ? 3 : i === 11 ? 1.5 : 0.5);
          if (i === 10) s.hp = Math.min(500, s.hp + 24);
        }
    }
  },
  controls(id, msg) {
    if(this.s.why?.fleet)return this.driveFleet(id,msg);
    if (this.s.seats[0] !== id) return;
    this.axes = {
      id,
      until: this.t + 0.4,
      gas: clamp(msg.gas),
      steer: clamp(msg.steer),
      up: !!msg.up,
      brake: !!msg.brake,
      boost: !!msg.boost,
    };
  },
  traffic(dt) {
    if(this.s.why?.fleet)return this.fleetTick(dt);
    const { g, s, m, t } = this,
      p = g.player,
      car = this.car.root;
    if (m.host) s.seats = s.seats.filter((id) => this.who(id)?.hp > 0);
    const pilot = s.seats[0];
    if (pilot === m.id) {
      const [steer, gas] = g.input.move(),
        msg = {
          t: 'bonus',
          op: 'steer',
          steer,
          gas,
          boost: g.input.down('sprint'),
          brake: g.input.down('slide'),
          up: g.input.down('jump'),
        };
      if (m.host) this.controls(m.id, msg);
      else if (performance.now() >= (this.nextDrive || 0)) {
        g.net.send(msg);
        this.nextDrive = performance.now() + 49;
      }
    }
    if (m.host && s.hp > 0) {
      if (!s.engine || this.lastType !== s.mount || s.ride[0] !== s.engine.x || s.ride[2] !== s.engine.z) {
        s.engine = Object.assign(motor(s.mount), { x: s.ride[0], y: s.ride[1], z: s.ride[2] });
        this.lastType = s.mount;
      }
      const e = s.engine,
        live = pilot != null && this.axes?.id === pilot && this.axes.until > t;
      drive(e, s.mount, live ? this.axes : { brake: true }, dt, (x, z, y) => m.floor(x, z, y));
      const pos = new V(e.x, e.y, e.z),
        v = new V(e.vx, 0, e.vz),
        speed = v.length();
      const bank = g.arena.terrain.plan.confine(pos, v, 0.9, s.pinball > t ? 1.2 : 0.32);
      if (t > (s.warpAt || 0) && pilot != null) {
        for (const [j, ring] of this.tunnels.entries())
          if (pos.distanceTo(ring.position) < 2.45) {
            const dest = this.tunnels[j ^ 1].position;
            pos.copy(dest);
            e.y = pos.y;
            e.yaw = Math.atan2(-dest.x, -dest.z);
            v.copy(dest).setY(0).normalize().multiplyScalar(-13);
            s.warpAt = t + 2;
            this.signal('flash', { pos: pos.toArray(), r: 3, color: '#33ffdd' });
            break;
          }
      }
      const before = pos.clone();
      if (speed > 6 && pilot != null) {
        const panel = m.wild.blocks.find(
          (b) => m.wild.alive(b) && b.kind !== 'span' && b.box.distanceToPoint(pos) < 1.2,
        );
        if (panel) m.wild.damage(panel, speed * 10);
        this.crash(pos, speed);
      }
      m.wild.wall(pos, 0.87);
      if (pos.distanceTo(before) > 0.01) v.multiplyScalar(-0.28);
      if ((bank || pos.distanceTo(before) > 0.01) && speed > 6 && !(s.pinball > t) && t > (this.bump || 0)) {
        this.bump = t + 0.45;
        s.hp -= Math.ceil(speed);
        this.signal('flash', { pos: pos.toArray(), r: 2, color: '#ffac44' });
      }
      Object.assign(e, { x: pos.x, z: pos.z, vx: v.x, vz: v.z });
      s.ride = pos.toArray();
      s.yaw = e.yaw;
      if (pilot != null && speed > 3) {
        const shove = v
          .clone()
          .normalize()
          .multiplyScalar(speed + 11)
          .setY(8);
        for (const c of [...g.clowns])
          if (c.pos.distanceTo(pos) < 2.45 && t > (c.ram || 0)) {
            c.ram = t + 0.65;
            s.hp -= 8;
            this.hit(c, pilot, 9, Math.round(speed * (s.pinball > t ? 16 : 8)), shove.clone());
          }
        if (m.pvp)
          for (const [id, other] of m.list)
            if (!s.seats.includes(id) && other.pos.distanceTo(pos) < 2.1 && t > (other.ram || 0)) {
              other.ram = t + 0.8;
              m.emit('impact', { to: id, d: Math.min(50, speed * 3), kick: shove.toArray() });
            }
      }
      s.hp = Math.max(0, s.hp);
    }
    if (m.host && s.hp <= 0) {
      s.seats = [];
      if (this.mode === 15) this.finish('Convoy wrecked', -1);
    }
    const e = s.engine,
      seat = s.seats.indexOf(m.id);
    car.visible = s.hp > 0&&!this.skinCar;
    car.position.fromArray(s.ride);
    car.rotation.set(e?.pitch || 0, s.yaw, e?.roll || 0, 'YXZ');
    this.car.tick(t, Math.min(1, Math.hypot(e?.vx || 0, e?.vz || 0) / 12));
    if (seat >= 0) {
      p.pos
        .set([0, -0.64, 0.64, 0][seat], 0.6, [0.67, -0.12, -0.12, -0.91][seat])
        .applyAxisAngle(new V(0, 1, 0), s.yaw)
        .add(car.position);
      p.vel.set(0, 0, 0);
      if (!seat) p.yaw = s.yaw - Math.PI;
    }
  },
  chase(cam) {
    const { s, m, g } = this;
    if (!s.seats.includes(m.id)) return;
    const p = g.player;
    cam.position.copy(p.pos).y += 2.15;
    if (s.why?.fleet||m.id === s.seats[0]) {
      cam.position.x += Math.sin(p.yaw) * 5;
      cam.position.z += Math.cos(p.yaw) * 5;
      cam.position.y += 0.9;
      cam.rotation.x -= 0.19;
    }
    cam.updateMatrixWorld();
  },
};
