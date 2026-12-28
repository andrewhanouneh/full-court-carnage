import { batch } from './landmarks.js';
import * as T from 'three';
import { shape, group, gold, mint, red } from './tour.js';
import { lots, docks, street, undead } from './wrongData.js';
import { fleet } from './fleet.js';
import { block } from './blocks.js';
import { titan } from './titans.js';
const sDocks = (a) => a.s.why.fleet.map((c) => [c.x, c.z]);
const boards = new Map();
function sign(parent, text, x, y, z, angle, color) {
  if (!boards.has(text)) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#130f28';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 12, 96);
    ctx.fillStyle = '#fff8dd';
    ctx.font = '900 56px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 68, 472);
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    boards.set(
      text,
      new T.Mesh(new T.PlaneGeometry(6.8, 1.25), new T.MeshBasicMaterial({ map, side: T.DoubleSide })),
    );
  }
  const mesh = boards.get(text).clone();
  parent.add(mesh);
  mesh.position.set(x, y, z);
  mesh.rotation.y = angle;
}
const colors = ['#f94c72', '#04e7d0', '#ffc139', '#a38cff', '#8edf49', '#ff7329'];
const d = (p, x, z) => Math.hypot(p.x - x, p.z - z);
const attach = (w, b, x, y, z) => {
  w.add(b);
  b.position.set(x, y, z);
  return b;
};
const navy = '#191937';
function pedestrian(root, i) {
  const body = group(root),
    limbs = [];
  shape(body, colors[i], 0, 1, 0, 0.61, 0.78, 0.4);
  shape(body, '#ffbd88', 0, 1.64, 0, 0.59, 0.58, 0.55);
  shape(body, navy, 0, 1.86, 0, 0.65, 0.26, 0.6);
  shape(body, colors[i], 0, 1.8, 0.32, 0.66, 0.09, 0.31);
  for (const k of [-1, 1]) {
    shape(body, navy, k * 0.14, 1.6, 0.28, 0.07, 0.11, 0.06);
    for (let j = 0; j < 2; j++) {
      const l = group(body, k * (j ? 0.4 : 0.17), j ? 1.32 : 0.7);
      limbs.push(l);
      shape(l, j ? colors[i] : navy, 0, -0.29, 0, 0.21, 0.56, 0.23);
      shape(l, j ? '#ffbd88' : '#faf0c0', 0, -0.6, 0.045, 0.23, 0.18, 0.29);
    }
  }
  return { body, limbs };
}
export const WrongScene = {
  streetSign: sign,
  hitLot(o, dir, range, power, id) {
    let best,
      hit = range;
    for (const a of this.cityLots) {
      if (this.s.why.lost.includes(a.i)) continue;
      const k = new T.Vector3(a.x, 2, a.z).sub(o),
        l = k.dot(dir);
      if (l > 0 && l < hit && k.addScaledVector(dir, -l).length() < 3.8) {
        best = a;
        hit = l;
      }
    }
    if (best) {
      const wing = Math.abs(dir.z) > Math.abs(dir.x) ? (dir.z > 0 ? 0 : 1) : 2;
      this.smash(best.i, power * 0.53, wing);
      if (street(this.mode)) {
        this.s.why.offender = id;
        this.s.why.heat = Math.min(5, this.s.why.heat + 1);
      }
    }
  },
  citizen(i) {
    const [x, z] = lots[i],
      t = this.t * 0.2 + i;
    const npc = this.s.why?.locals?.[i];
    if (npc) return [npc.x, npc.z];
    if (this.t % 90 > 67) return [x, z + 1];
    return [x * 0.57 + Math.sin(t) * 2, z + Math.cos(t) * 4];
  },
  buildWrong() {
    const { world: w, mode: r } = this;
    this.vendor.visible = false;
    this.cityLots = [];
    this.bowls = [];
    this.trafficArt = [];
    this.janitors = [];
    if (street(r) || [68, 69, 72].includes(r) || undead(r)) {
      this.cityLots = lots.map(([x, z], i) => {
        const site = group(w, x, 0, z),
          root = group(site);
        const c = colors[i];
        const roof = shape(root, navy, 0, 4.34, 0, 8, 0.32, 8);
        const edge = shape(root, c, 0, 4, 0, 8, 0.48, 8);
        shape(root, '#332542', 0, 0.06, 0, 7.96, 0.12, 7.96);
        const wings = [group(root), group(root), group(root)];
        shape(wings[2], navy, Math.sign(x) * 3.9, 2, 0, 0.2, 4, 8);
        for (const side of [-1, 1]) {
          const wing = wings[side < 0 ? 0 : 1];
          shape(wing, navy, 0, 2, side * 3.9, 8, 4, 0.2);
          for (const k of [-1, 1]) shape(wing, c, k * 3.72, 2, side * 3.7, 0.4, 4, 0.4);
          for (let j = -2; j <= 2; j++) shape(wing, '#ffdf83', j * 1.36, 2.4, side * 4.03, 1, 1.55, 0.09);
        }
        wings.forEach(batch);
        batch(root);
        if (!undead(r))
          sign(
            root,
            ['SOFA CITY', 'BULK MART', 'DOCK 03', 'LAB 52', 'PENTHOUSE', 'PLATFORM 6'][i],
            -Math.sign(x) * 4.05,
            3.57,
            0,
            (-Math.sign(x) * Math.PI) / 2,
            c,
          );
        const lift = shape(root, mint, -Math.sign(x) * 4.88, 0.14, 0, 1.64, 0.26, 2.2);
        const shop = group(root, Math.sign(x) * 2, 0, 0);
        shop.rotation.y = (-Math.sign(x) * Math.PI) / 2;
        const debris = [];
        for (let j = 0; j < 6; j++)
          debris.push(shape(site, j % 2 ? c : navy, Math.cos(j) * 2, 0.28, Math.sin(j) * 2, 2, 0.48, 1.8));
        return { i, x, z, root, edge, roof, shop, lift, debris, wings };
      });
    }
    if (street(r)) {
      for (const k of [-1, 1]) {
        sign(w, 'METRO', 0, 3.6, 17.5 * k, k === 1 ? Math.PI : 0, mint);
        const train = attach(w, block(5), 0, 0, 18 * k);
        train.scale.set(2, 1.3, 1);
        shape(w, mint, 0, 0.09, 16.6 * k, 6, 0.15, 1.2);
      }
      this.sunGlow = new T.PointLight(0xff9537, 110, 30);
      w.add(this.sunGlow);
      this.metro = group(w, 0, -18, 0);
      this.metro.visible = false;
      this.metroCar = attach(this.metro, block(5), 0, 0, 0);
      this.metroCar.rotation.y = Math.PI / 2;
      shape(this.metro, navy, 0, -0.24, 0, 10, 0.42, 64);
      for (const side of [-1, 1]) {
        shape(this.metro, '#556382', side * 4.4, 2, 0, 0.25, 7, 64);
        shape(this.metro, gold, side * 0.6, 0, 0, 0.13, 0.13, 62);
        for (let z = -30; z <= 30; z += 3) shape(this.metro, mint, side * 4.2, 2, z, 0.25, 0.8, 1.4);
      }
      batch(this.metro);
      this.buildMetro();
      this.janitors = lots.map((_, i) => pedestrian(w, i));
      this.trafficArt = sDocks(this).map(([x, z], i) => {
        const b = fleet(i % 4);
        attach(w, b.root, x, 0, z);
        return b;
      });
      this.patrol = fleet(4);
      w.add(this.patrol.root);
      this.storm = attach(w, block(8), 0, 0, 0);
      this.storm.scale.setScalar(2.6);
      this.chairs = Array.from({ length: 5 }, (_, i) => attach(w, block(0), i * 4 - 8, 16, 0));
      const lamp = new T.PointLight(0xff3976, 50, 14);
      w.add(lamp);
      this.siren = lamp;
      for (let z = -20; z <= 20; z += 4) shape(w, '#ffe7a1', 0, 0.067, z, 0.23, 0.04, 1.7);
    }
    if (r === 67) {
      this.television = group(w);
      shape(this.television, navy, 0, 0, 0, 1.9, 1.3, 0.3);
      shape(this.television, mint, 0, 0, 0.17, 1.72, 1.11, 0.06);
      for (const k of [-1, 1]) attach(w, block(7), 0, 0, k * 14);
    }
    if (r === 70)
      for (let row = 0; row < 4; row++)
        for (let k = 0; k <= row; k++) {
          const pin = group(w, (k - row / 2) * 1.55, 0, -6 - row * 1.6);
          this.bowls.push(pin);
          shape(pin, '#fff8e1', 0, 1, 0, 1.1, 2, 1.1, 1);
          shape(pin, red, 0, 1.6, 0, 0.95, 0.32, 0.95);
          shape(pin, '#fff8e1', 0, 2, 0, 0.85, 0.86, 0.85, 1);
        }
    if (r === 73) {
      this.avatarBoss = titan(2);
      w.add(this.avatarBoss.root);
      this.avatarBoss.root.scale.setScalar(1.6);
    }
    if (undead(r)) {
      this.evac = fleet(6);
      w.add(this.evac.root);
      this.runner = pedestrian(w, 1);
      this.cacheBox = attach(w, block(3), 6, 0, 8);
      this.birdDinner = attach(w, block(1), 0, 0, 0);
      this.aisles = [-1, 1].map((k) => attach(w, block(0), k * 5, 0, 0));
      this.scooters = [-1, 1].map((k) => attach(w, block(4), k * 5, 0, 0));
    }
  },
  renderWrong(dt) {
    const { m, g, t, s, mode: r } = this,
      p = g.player,
      q = s.why;
    if (r === 71) {
      const type = r === 71 ? 5 : q.car;
      if (this.vehicleModel !== type || this.wrongCar !== this.car) {
        this.wrongCar = this.car;
        this.vehicleModel = type;
        this.skinCar?.root.removeFromParent();
        this.skinCar = type >= 0 ? fleet(type) : null;
        if (this.skinCar) this.world.add(this.skinCar.root);
      }
      if (this.skinCar) {
        const rig = this.skinCar;
        this.car.root.visible = false;
        rig.root.visible = s.hp > 0;
        rig.root.position.fromArray(s.ride);
        rig.root.rotation.copy(this.car.root.rotation);
        rig.tick(
          t,
          Math.hypot(s.engine?.vx || 0, s.engine?.vz || 0),
          this.axes?.steer || 0,
          Math.max(0, 1 - s.hp / 500),
        );
      }
    }
    for (const a of this.cityLots) {
      const { i, x, z, root, shop, edge } = a,
        lost = q.lost.includes(i);
      const type = undead(r) ? q.stop : i === 4 ? 6 : i;
      if (type !== a.show) {
        a.show = type;
        shop.clear();
        shop.add(block(type));
      }
      const cracks = q.cracks?.[i] || 0;
      a.wings.forEach((w, j) => {
        w.visible = !(cracks & (1 << j));
        w.rotation.x = 0;
      });
      if (lost && !a.lost) a.collapse = t;
      a.lost = lost;
      const tier = q.levels?.[i] || 0;
      if (a.tier !== tier) {
        a.tier = tier;
        for (const star of a.stars || []) star.removeFromParent();
        a.stars = Array.from({ length: tier }, (_, j) =>
          shape(a.root, gold, (j - 1) * 1.1, 4.96, 0, 0.9, 0.9, 0.9, 1),
        );
      }
      const f = lost ? Math.min(1, (t - a.collapse) * 1.4) : 0;
      root.visible = f < 1;
      root.scale.y = 1 - 0.97 * f * f;
      a.debris.forEach((b, j) => {
        b.visible = lost;
        const age = Math.max(0, t - (a.collapse ?? t)),
          v = 3 + j * 0.6,
          dt = Math.min(age, (2 * v) / 14),
          bounce = Math.min(Math.max(0, age - dt), (0.6 * v) / 14);
        const dist = 1.6 + Math.min(1.5, age) * (0.7 + j * 0.2);
        b.position.set(
          Math.cos(j) * dist,
          0.26 + v * dt - 7 * dt * dt + 0.3 * v * bounce - 7 * bounce * bounce,
          Math.sin(j) * dist,
        );
        b.rotation.z = f * (j - 3) * 0.27;
      });
      a.base ??= edge.material;
      edge.material = q.owned.includes(i) ? this.goalRing.material : a.base;
      if (lost || p.pos.y >= 4 || s.seats.includes(m.id)) continue;
      if (d(p.pos, x - Math.sign(x) * 4.88, z) < 1.2 && p.pos.y < 0.7) {
        p.vel.y = 15;
        p.ground = false;
      }
      const dx = p.pos.x - x,
        dz = p.pos.z - z;
      if (Math.abs(dx) < 4.25 && Math.abs(dz) < 4.25) {
        if (a.wings[dz < 0 ? 0 : 1].visible && Math.abs(dz) > 3.46)
          p.pos.z = z + Math.sign(dz) * (Math.abs(dz) > 3.9 ? 4.26 : 3.45);
        if (a.wings[2].visible && dx * Math.sign(x) > 3.46)
          p.pos.x = x + Math.sign(x) * (Math.abs(dx) > 3.9 ? 4.26 : 3.45);
      }
    }
    if (street(r)) {
      this.drawMetro();
      this.janitors.forEach(({ body, limbs }, i) => {
        const [x, z] = this.citizen(i);
        body.position.set(x, 0, z);
        body.rotation.y = q.locals[i].yaw;
        body.rotation.z = q.locals[i].panic ? 0.09 * Math.sin(t * 12) : 0;
        limbs.forEach(
          (l, j) =>
            (l.rotation.x =
              Math.sin(t * (q.locals[i].panic ? 12 : 6) + i) * (j === 0 || j === 3 ? 1 : -1) * 0.45),
        );
      });
      this.sunGlow.position.set(9 * Math.cos(t * 0.07), 9, 10 * Math.sin(t * 0.07));
      this.sunGlow.color.setHSL(0.07 + 0.6 * (1 - Math.cos(t * 0.07)) * 0.5, 0.91, 0.57);
      if (q.heat && t > (this.honkAt || 0)) {
        this.honkAt = t + 0.85;
        const x = q.police[0] - p.pos.x,
          z = q.police[1] - p.pos.z,
          l = Math.hypot(x, z) || 1;
        g.audio.sfx('horn', {
          gain: 0.4 / (1 + l * 0.16),
          pan: (x * Math.cos(p.yaw) - z * Math.sin(p.yaw)) / l,
          rate: Math.floor(t) % 2 ? 1.3 : 0.9,
        });
      }
      const cop = this.patrol.root;
      cop.visible = !!q.heat;
      cop.position.set(q.police[0], 0, q.police[1]);
      cop.lookAt(this.who(s.seats[0] ?? q.offender ?? 0)?.pos || p.pos);
      this.patrol.tick(t, 6, 0, 0);
      this.siren.position.copy(cop.position).y = 2.3;
      this.siren.visible = cop.visible;
      this.siren.color.set(Math.sin(t * 7) > 0 ? 0xff3451 : 0x228cff);
      const o = this.storm;
      o.visible = q.alarm > t;
      o.position.set(6 * Math.sin(t), 0, 11 * Math.cos(t * 0.6));
      o.rotation.y = t * 5;
      if (o.visible && p.pos.distanceTo(o.position) < 5) p.vel.y += dt * 42;
      this.chairs.forEach((a, i) => {
        a.visible = o.visible;
        a.position.set(8 * Math.sin(t * 0.4 + i), 15 - ((t * 7 + i * 3) % 15), 9 * Math.cos(t * 0.6 + i));
        a.rotation.z = t + i;
      });
    }
    if (r === 67) {
      const a = this.who(q.carrier);
      this.television.position.set(a?.pos.x ?? q.x, a ? 2.7 : 1, a?.pos.z ?? q.z);
      this.television.rotation.y = t;
    }
    if (r === 70) this.bowls.forEach((a, i) => (a.rotation.x = (q.pins >> i) & 1 ? -1.5 : 0));
    if (r === 73) {
      const a = this.who(0);
      if (a) {
        this.avatarBoss.root.visible = m.id !== 0;
        this.avatarBoss.root.position.copy(a.pos);
        this.avatarBoss.root.rotation.y = a.yaw + Math.PI;
        this.avatarBoss.tick(t, Math.max(0, (m.s.players[0].useAt || 0) - t - 3), 2);
      }
    }
    if (undead(r)) {
      const h = this.evac;
      h.root.visible = !!q.extract;
      h.root.position.set(0, 3.4 + 0.3 * Math.sin(t), 12);
      h.tick(t, 10, 0, 0);
      this.runner.body.visible = this.cacheBox.visible = !q.choice && !q.extract;
      this.runner.body.position.set(q.x, 0, q.z);
      this.birdDinner.visible = q.stop === 1;
      this.aisles.forEach((b, j) => {
        b.visible = q.stop === 0;
        b.position.z = Math.sin(t * 0.6 + j * 3) * 9;
        b.scale.x = 2.7;
        if (
          b.visible &&
          Math.abs(p.pos.x - b.position.x) < 4 &&
          Math.abs(p.pos.z - b.position.z) < 1.4 &&
          p.pos.y < 1.6
        )
          p.pos.z = b.position.z + (p.pos.z > b.position.z ? 1.4 : -1.4);
      });
      this.scooters.forEach((b, j) => {
        b.visible = q.stop === 4;
        b.position.z = ((t * 9 + j * 16) % 32) - 16;
        if (b.visible && p.pos.distanceTo(b.position) < 2) p.vel.y = 10;
      });
      if (q.stop === 2) {
        const h = Math.min(3.6, t * 0.025);
        this.water.position.y = h;
        if (p.pos.y < h && t > (this.drown || 0) && !q.extract) {
          this.drown = t + 2;
          g.hurt(5, p.pos.clone(), 'Rising tide');
        }
      }
    }
  },
};
