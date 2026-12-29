import { rotatingStores, turnStores } from './spinner.js';
import { Vector3 as V } from 'three';
import { group, shape as box, black, white, gold, red, mint } from './tour.js';
import { catastrophe } from './butterfly.js';
import { comicCar } from './comicCar.js';
import { complaintBoss } from './complaintBoss.js';
import { batch } from './landmarks.js';
import { worlds, colors, hub } from './complaintData.js';
const ring = (g, c, x, y, z, d) => box(g, c, x, y, z, d, d, d, 2);
const orb = (g, c, x, y, z, d) => box(g, c, x, y, z, d, d, d, 1);
function landmark(w, n, c) {
  const a = group(w, 0, 6, -16),
    s = group(a),
    parts = [];
  const spin = (t) => {
    s.rotation.y = t * 0.35;
  };
  const balls = (r, m) => {
    for (let j = 0; j < m; j++) {
      const u = (j * Math.PI * 2) / m;
      parts.push(orb(s, j % 2 ? gold : c, Math.sin(u) * r, 0, Math.cos(u) * r, 1.5));
    }
  };
  let animate = spin;
  switch (n) {
    case 0:
      orb(s, c, 0, 0, 0, 9);
      for (let i = 0; i < 3; i++) ring(s, black, 0, 0, 0, 8.17).rotation.y = (i * Math.PI) / 3;
      ring(s, black, 0, 0, 0, 8.17).rotation.x = Math.PI / 2;
      animate = (t) => {
        spin(t);
        a.position.y = 5 + Math.abs(Math.sin(t)) * 5;
      };
      break;
    case 1:
      box(s, c, 0, -2, 0, 11, 7, 4);
      ring(s, gold, 0, 1, 0, 7);
      for (const j of [-1, 1]) orb(s, gold, j, 2, 0, 2);
      for (let i = -4; i <= 4; i++) box(s, white, i, -1, 2.05, 0.65, 0.6, 0.1);
      animate = (t) => (s.rotation.z = 0.18 * Math.sin(t));
      break;
    case 2:
      for (let j = 0; j < 16; j++) parts.push(box(s, j % 2 ? black : c, 0, 0, 0, 6, 0.6, 1.2));
      animate = (t) =>
        parts.forEach((b, j) => {
          const z = (j + t * 3) % 16;
          b.position.set(0, z * 0.7 - 6, 4 - z);
        });
      break;
    case 3:
      for (let j = 0; j < 4; j++) {
        const d = 10 - j * 2;
        box(s, white, 0, -4 + j * 2, 0, d, 2, d);
        box(s, c, 0, -3 + j * 2, 0, d, 0.5, d);
      }
      for (const x of [-1, 1]) ring(s, gold, x, 5, 0, 3);
      break;
    case 4:
      for (let j = 0; j < 34; j++) {
        const r = j * 0.56;
        parts.push(orb(s, j % 2 ? c : '#fca6cd', Math.sin(r) * 3, Math.cos(r * 1.3) * 2, Math.cos(r) * 2, 3));
      }
      animate = (t) => {
        spin(t);
        s.scale.setScalar(1 + 0.065 * Math.sin(5 * t));
      };
      break;
    case 5:
      box(s, red, 0, -1, 0, 6, 9, 3);
      box(s, black, 0, 1, 1.6, 5, 3, 0.3);
      for (let j = -1; j <= 1; j++) box(s, mint, j * 1.4, 1, 1.81, 1, 1.8, 0.2);
      ring(s, black, 3.5, -2, 0, 6);
      orb(s, gold, 0, 4, 0, 2);
      break;
    case 6:
      for (let j = 0; j < 6; j++)
        box(s, j === 5 ? c : '#41253f', 0, j * 1.2 - 5, 0, 13 - j * 1.7, 1.5, 12 - j * 1.6);
      balls(3, 10);
      animate = (t) => parts.forEach((b, i) => (b.position.y = 1 + 6 * Math.abs(Math.sin(t * 1.6 + i))));
      break;
    case 7:
      box(a, white, 0, 0, -2, 12, 12, 3);
      orb(s, black, 0, 0, 0, 9).scale.z = 1;
      ring(s, c, 0, 0, 0, 9);
      for (let j = 0; j < 4; j++)
        box(s, j % 2 ? c : gold, Math.sin(j * 1.57) * 3, Math.cos(j * 1.57) * 3, 1, 2, 1, 0.7);
      animate = (t) => (s.rotation.z = t * 2);
      break;
    case 8:
      balls(5, 9);
      ring(s, gold, 0, 3, 0, 10).rotation.x = 1.3;
      orb(s, white, 0, 0, 0, 6);
      for (const x of [-1, 1]) orb(s, black, x, 0.5, 2.8, 0.55);
      break;
    case 9:
      for (let i = -3; i <= 3; i++) {
        box(s, gold, i * 2, 0, 0, 0.16, 11, 3);
        for (let j = -2; j <= 2; j++) {
          box(s, black, i * 2, j * 2, 0, 2.1, 0.2, 3);
          if (i < 3) box(s, (j + i) % 2 ? c : '#aa7248', i * 2 + 1, j * 2 + 0.7, 0, 1.6, 1.2, 2.8);
        }
      }
      animate = (t) => (s.rotation.y = 0.24 * Math.sin(t));
      break;
    case 10:
      for (let j = 0; j < 3; j++) {
        box(s, black, 0, -j * 3, 0, 14, 2, 2);
        for (let i = -3; i <= 3; i++) orb(s, [red, gold, mint][j], i * 2, -j * 3, 1, 1.4);
      }
      animate = (t) => (a.position.y = 10 + Math.sin(t));
      break;
    case 11:
      box(s, red, 0, -3, 0, 16, 4, 5);
      box(s, white, 0, 0, 0, 13, 3, 4);
      for (let j = -4; j <= 4; j++) orb(s, black, j * 1.4, 0, 2, 0.74);
      for (let i = -1; i <= 1; i++) box(s, black, i * 4, 2, 0, 2, 3, 2);
      animate = (t) => (s.rotation.z = 0.4 * Math.sin(0.42 * t));
      break;
    case 12:
      for (let i = -3; i <= 3; i++) box(a, white, i * 2, -1, -3, 0.8, 10, 0.8);
      box(a, gold, 0, 4, -3, 15, 1, 3);
      box(s, c, 0, 1, 0, 2, 5, 2);
      orb(s, c, 0, -3, 0, 2);
      break;
    case 13:
      for (const i of [-1, 1]) {
        orb(s, i < 0 ? white : c, 5 * i, 0, 0, 7);
        ring(s, gold, 5 * i, 0, 0, 8).rotation.x = 1;
      }
      animate = (t) => (s.rotation.z = t * 0.5);
      break;
    case 14:
      box(a, white, 0, 0, -3, 7, 7, 3);
      box(a, white, 0, -4, 0, 5, 4, 5);
      ring(s, white, 0, -2, 1, 8).rotation.x = 1.57;
      orb(s, '#24b9ec', 0, -2.2, 1, 7).scale.y = 0.3;
      animate = (t) => (s.position.y = 0.45 * Math.sin(t * 2));
  }
  return animate;
}
export const ComplaintArt = {
  buildComplaint() {
    const { s, world: w } = this,
      q = s.why,
      n = q.theme,
      c = colors[n];
    this.vendor.visible = false;
    this.currentPrize = null;
    this.shownPrize = -1;
    this.catastrophe = catastrophe(w);
    this.buildShift();
    this.stores = [7, 9, 10, 12].includes(n) ? rotatingStores(w, c) : null;
    this.monument = landmark(w, n, c);
    this.streetSign(w, worlds[n].toUpperCase(), 0, 10, -11, 0, c);
    this.festivalCars = q.fleet.map((_, i) => comicCar(w, this.carIndex(i)));
    this.courtEdges = group(w);
    for (const d of [-1, 1])
      for (let z = -12; z <= 12; z += 4) {
        box(this.courtEdges, c, 10 * d, 0.08, z, 0.36, 0.13, 3.7);
        box(this.courtEdges, black, 10 * d, 0.65, z, 0.3, 1.2, 0.3);
        orb(this.courtEdges, c, 10 * d, 1.3, z, 0.48);
      }
    batch(this.courtEdges);
    this.links = Array.from({ length: 7 }, () => box(w, gold, 0, 0, 0, 0.11, 0.11, 1));
    this.chainBall = orb(w, '#ff6726', 0, 2, 0, 4);
    this.flood = box(w, n === 6 ? '#ff4822' : '#1a9aca', 0, -3, 0, 39, 0.1, 44);
    this.danger = ring(w, red, 0, 0.25, 0, 8);
    this.danger.rotation.x = Math.PI / 2;
    this.disguises = Array.from({ length: q.game === 11 ? 8 : 0 }, (_, i) =>
      (() => {
        const rack = group(w);
        box(rack, gold, 0, 0, 0, 1.7, 2.2, 1.7);
        orb(rack, red, 0, 0, 0, 2.5);
        box(rack, mint, 0, 0, 0, 2, 2.7, 2, 3);
        ring(rack, gold, 0, 0, 0, 2.8);
        box(rack, white, 0, 0, 0, 3, 2, 0.48);
        const kart = comicCar(rack, 3);
        kart.root.position.y = -1;
        return rack;
      })(),
    );
    this.robot = q.game === 1 ? complaintBoss(5) : null;
    if (this.robot) {
      w.add(this.robot.root);
      this.robot.root.scale.setScalar(1.7);
    }
    this.hotdog = group(w, 0, -0.16, 0);
    box(this.hotdog, '#e59748', 0, 0.7, 0, 1.5, 0.65, 0.8, 1);
    box(this.hotdog, red, 0, 1, 0, 1.7, 0.42, 0.4, 1);
    this.nugget = box(w, gold, 0, 1, 0, 1.2, 1.1, 1.4, 1);
    if (q.loads) {
      this.buildEncore();
      for (const [x, z, j] of [
        [-18, 0, 1],
        [18, 0, 14],
        [0, -24, 5],
        [0, 24, 7],
      ]) {
        ring(w, c, x, 2, z, 5).rotation.y = x ? 1.57 : 0;
        this.streetSign(w, worlds[(n + j) % 15], x, 5, z, Math.atan2(-x, -z), c);
      }
    }
    this.comicTraffic = Array.from({ length: 3 }, (_, i) => {
      const b = group(w);
      box(b, [gold, mint, red][i], 0, 0.7, 0, 2.3, 1.4, 4.6);
      box(b, black, 0, 1.6, 0, 2, 0.8, 2.7);
      for (const x of [-1, 1]) for (const z of [-1, 1]) orb(b, white, x, 0.48, z * 1.6, 0.82);
      return b;
    });
  },
  drawComplaint(dt) {
    const { s, t, m, g } = this,
      q = s.why,
      n = q.theme,
      k = q.game,
      p = g.player,
      calm = g.save.calm,
      u = this.me;
    if (!s.seats.includes(m.id)) turnStores(this, p);
    else if (this.stores) turnStores(this, { pos: new V(0, 100, 0), vel: new V() });
    this.monument(calm ? 0 : t);
    if (q.loads) {
      if (!s.seats.includes(m.id)) this.blockCollision(p.pos, p.vel, 0.4);
      this.boroughs.forEach(({ building, stars }, i) => {
        building.tick(calm ? 0 : t);
        stars.forEach((star, j) => (star.visible = q.levels[i] > j));
      });
    }
    this.hotdog.visible = q.chain < 0 && Math.hypot(p.pos.x, p.pos.z) > 1.8;
    this.hotdog.rotation.y = calm ? 0 : t;
    this.festivalCars.forEach((rig, i) => {
      const c = q.fleet[i];
      rig.root.visible = c.driver !== m.id && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 42;
      rig.root.position.set(c.x, c.y, c.z);
      rig.root.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
      if (rig.root.visible) rig.tick(calm ? 0 : t, c.speed, 1 - c.hp / 420);
    });
    const list = m.list.slice().sort(([i], [j]) => i - j);
    this.links.forEach((l, i) => {
      l.visible = k === 0 && i + 1 < list.length;
      if (l.visible) {
        const a = list[i][1].pos.clone().setY(1),
          b = list[i + 1][1].pos.clone().setY(1);
        l.position.copy(a).lerp(b, 0.5);
        l.scale.z = a.distanceTo(b);
        l.lookAt(b);
      }
    });
    for (const [i, b] of this.disguises.entries()) {
      const a = this.who(i);
      b.visible = !!a && !!m.s.players[i]?.disguise && i !== m.id;
      if (b.visible) {
        b.position.copy(a.pos).add(new V(0, 1, 0));
        b.children.forEach((part, j) => (part.visible = j + 1 === m.s.players[i].disguise));
      }
    }
    if (this.robot) {
      const pilot = list[q.actor % list.length][1];
      this.robot.root.position.set(pilot.pos.x + 2, 0, pilot.pos.z - 2);
      this.robot.root.rotation.y = pilot.yaw + Math.PI;
      this.robot.tick(t, Math.max(0, 1 - ((q.lastPunch ?? -5) - t) ** 2));
    }
    this.nugget.visible = k === 2 || k === 4;
    this.nugget.position.set(q.x, 1, q.z);
    const cycle = (t - q.stageAt) % 20,
      wet = (q.chain >= 10 && q.chain < 13) || ([6, 11, 14].includes(n) && cycle > 12);
    this.flood.visible = wet;
    this.flood.position.y = 0.45 + 0.3 * Math.sin(t);
    this.danger.visible = k === 6 || n === 4 || n === 8 || n === 12;
    const radius = k === 6 ? 4 + t * 0.2 : 2 + ((t * 3) % 11);
    this.danger.scale.set(radius * 2, radius * 2, 0.5);
    const hurt = (amount, label) => {
      if (t > (this.badAt || 0) && p.hp > 0) {
        this.badAt = t + 1.25;
        g.hurt(amount, p.pos.clone(), label);
        p.vel.y = 10;
      }
    };
    this.catastrophe(this, t, hurt);
    const l = Math.hypot(p.pos.x, p.pos.z);
    if (k === 6 && l > radius) hurt(9, 'OUT OF BOUNDS');
    if (k !== 6 && this.danger.visible && Math.abs(l - radius) < 0.55 && p.pos.y < 0.7)
      hurt(6, 'MIND THE RING');
    if (wet && p.pos.y < this.flood.position.y) hurt(n === 6 ? 14 : 5, 'HIGH TIDE');
    if (n === 0 || n === 13) p.vel.y += dt * 6;
    if (n === 1 || n === 9) p.vel.x -= Math.sign(p.pos.x) * dt * 7;
    if (n === 2 && Math.abs(p.pos.x) < 3) p.vel.z -= dt * 21;
    if (n === 3 && p.ground && Math.sin(t * 1.7) > 0.95) p.vel.y = 8;
    if (n === 5 && l < 4) p.vel.y += dt * 28;
    if (n === 7) {
      p.vel.x += dt * p.pos.z * 1.2;
      p.vel.z -= dt * p.pos.x * 1.2;
    }
    if (n === 11 || n === 13) p.vel.x += dt * 18 * Math.sin(t * (n === 11 ? 0.42 : 1.5));
    this.chainBall.visible = q.chain === 8 || q.chain === 9 || n === 0;
    this.chainBall.position.set(
      5 * Math.sin(t * 0.8),
      2 + Math.abs(Math.sin(t * 2)) * 3,
      ((t * 8) % 30) - 15,
    );
    if (this.chainBall.visible && this.chainBall.position.distanceTo(p.pos) < 3) hurt(12, 'DRIBBLED');
    this.comicTraffic.forEach((a, i) => {
      a.visible = n === 10 || q.chain === 1 || q.chain === 6;
      if (a.visible) {
        a.position.set((i - 1) * 5, 0, ((t * (9 + i) + i * 8) % 34) - 17);
        if (a.position.distanceTo(p.pos) < 2.1) hurt(12, 'RUSH HOUR');
      }
    });
  },
};
