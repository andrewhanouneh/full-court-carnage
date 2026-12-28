import { complaintBoss } from './complaintBoss.js';
import { strains } from './complaintData.js';
import { Group } from 'three';
import { shape, group, mint, red, gold, black, white } from './tour.js';
import { titan } from './chaosTitans.js';
import { spectacle } from './spectacle.js';
import { routeFor, mutants } from './unnecessaryData.js';
const palette = ['#ff4640', '#fff185', '#79ffde', '#cb70ff', '#22c6ff', '#fe8051'];
export const ChaosScene = {
  chaosName(boss, i) {
    return boss ? this.chiefName() : (this.mode >= 159 ? strains : mutants)[(i + this.mode) % 15];
  },
  chaosRig(boss, i, deadRig) {
    if (boss && this.mode >= 159) return complaintBoss(this.s.why.chief);
    if (boss) return titan(this.s.why.chief);
    const n = (i + this.mode) % 15,
      rig = deadRig(i % 12),
      hat = group(rig.root, 0, 2.1, 0),
      c = palette[n % 6];
    shape(hat, c, 0, 0, 0, 0.74, 0.14, 0.72);
    shape(hat, n === 14 ? white : c, 0, 0.16, 0, 0.48, 0.35, 0.49, n % 4 === 1 ? 3 : 0);
    for (let j = 0; j < 1 + Math.floor(n / 5); j++)
      shape(hat, gold, (j - 1) * 0.21, 0.41, 0, 0.14, 0.22, 0.14, 1);
    if (n === 5 || n === 7 || n === 12) shape(hat, black, 0, -0.25, 0.38, 0.64, 0.13, 0.09);
    if (n === 0 || n === 3 || n === 9) shape(hat, c, 0.48, -0.46, 0.35, 0.15, 0.72, 0.44);
    const animate = rig.tick.bind(rig);
    rig.tick = (t, speed) => {
      animate(t, speed);
      hat.rotation.z = 0.12 * Math.sin(t * (2 + n * 0.16));
    };
    return rig;
  },
  buildChaos() {
    const { world: w, mode: r } = this;
    if ([137, 138, 155, 156].includes(r)) this.buildWrong();
    if (r >= 159) return this.buildComplaint();
    if (r >= 155) this.buildEncore();
    this.vendor.visible = false;
    const prop = r >= 157 ? this.s.why.chief : routeFor(r).prop,
      color = palette[prop % 6];
    this.setPiece = spectacle(prop);
    const landmark = this.setPiece.root;
    w.add(landmark);
    landmark.position.set(0, 0, -16);
    landmark.scale.setScalar(0.86);
    const make = () => {
      const b = group(w);
      shape(b, black, 0, 0.14, 0, 2.5, 0.28, 2.5);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        shape(
          b,
          j % 2 ? gold : black,
          Math.sin(a) * 1.03,
          0.36,
          Math.cos(a) * 1.03,
          0.82,
          0.24,
          0.28,
        ).rotation.y = a;
      }
      shape(b, red, 0, 0.51, 0, 2, 0.7, 2, 1);
      shape(b, white, 0, 0.86, 0, 0.72, 0.025, 0.12);
      const ring = shape(b, '#ff194a', 0, 0.14, 0, 4.7, 0.4, 4.7, 2);
      ring.rotation.x = Math.PI / 2;
      return b;
    };
    this.button = make();
    this.echoButton = make();
    this.echoButton.position.set(-5, 0, 5);
    this.streetSign(this.button, 'WHY?', 0, 2.65, 0, 0, '#ff2854');
    this.button.children.at(-1).scale.setScalar(0.53);
    if (r === 153) {
      this.kevin = titan(3);
      w.add(this.kevin.root);
      this.kevin.root.scale.setScalar(0.65);
    }
    this.flags = [];
    if (r === 86 || r === 95)
      for (const [x, z] of [
        [-6, -8],
        [6, -8],
        [-6, 7],
        [6, 7],
        [0, 11],
      ]) {
        const flag = group(w, x, 0, z);
        shape(flag, color, 0, 0.75, 0, 1.7, 0.31, 1.4);
        shape(flag, color, 0, 1.36, -0.55, 1.7, 1, 0.26);
        for (const a of [-0.65, 0.65])
          for (const b of [-0.5, 0.5]) shape(flag, black, a, 0.32, b, 0.15, 0.65, 0.15);
        this.flags.push(shape(flag, gold, 0, 2.4, 0, 0.58, 0.58, 0.58, 1));
      }
    if (r === 136) this.cord = shape(w, mint, 0, 0, 0, 0.1, 0.1, 1);
    if ([87, 91, 92, 93, 94].includes(r)) {
      this.cargoRig = titan(r === 94 ? 2 : r === 91 ? 4 : 3);
      if (r === 94 || r === 92) {
        const body = group(w),
          car = r === 94;
        if (car) {
          shape(body, '#ffedca', 0, 1.8, 0, 3, 2.6, 5);
          shape(body, '#146691', 0, 2.15, 0, 3.1, 1, 5.08);
          shape(body, '#fe6031', 0, 1.2, 0, 3.12, 0.3, 5.1);
          for (const x of [-1.4, 1.4])
            for (const z of [-1.6, 1.6]) shape(body, black, x, 0.6, z, 0.72, 1.33, 1.33, 1);
          shape(body, white, 0, 3.3, 0.45, 1.6, 0.42, 1.6);
        } else {
          shape(body, red, 0, 1.2, 0, 2.2, 0.45, 2);
          shape(body, red, 0, 2, -0.78, 2.2, 1.6, 0.44);
          for (const x of [-0.8, 0.8])
            for (const z of [-0.7, 0.7]) shape(body, black, x, 0.55, z, 0.12, 1.1, 0.12);
          for (const x of [-0.45, 0.45]) shape(body, white, x, 2.2, -0.48, 0.43, 0.43, 0.23, 1);
        }
        this.cargoRig = {
          root: body,
          tick: (t) => {
            body.rotation.z = 0.05 * Math.sin(t * 8);
            if (!car) body.rotation.y = t;
          },
        };
      }
      w.add(this.cargoRig.root);
      this.cargoRig.root.scale.setScalar(r === 93 ? 0.93 : r === 92 || r === 94 ? 1 : 0.32);
    }
    this.scenery = [];
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        x = 11 * Math.sin(a),
        z = 14 * Math.cos(a),
        post = group(w, x, 0, z);
      post.rotation.y = a;
      shape(post, black, 0, 1.4, 0, 0.32, 2.8, 0.32);
      shape(post, color, 0, 2.85, 0, 1.12, 0.25, 1.12);
      const ball = shape(post, j % 2 ? color : gold, 0, 3.5, 0, 0.95, 0.95, 0.95, 1);
      shape(post, white, 0, 1.2, 0, 0.36, 0.14, 0.36);
      this.scenery.push(ball);
    }
    if ([3, 11, 13].includes(prop)) {
      this.crossTruck = group(w);
      shape(this.crossTruck, color, 0, 1, 0, 2.4, 1.3, 3.8);
      shape(this.crossTruck, black, 0, 2, 0.5, 2.2, 0.9, 1.7);
      for (const x of [-1, 1]) {
        shape(this.crossTruck, gold, x, 1, 1.94, 0.35, 0.36, 0.1);
        for (const z of [-1, 1]) shape(this.crossTruck, black, x, 0.48, z, 0.8, 1, 1, 1);
      }
    }
  },
  renderChaos() {
    const { mode: r, t, s, g } = this,
      q = s.why;
    if (r === 153) {
      const target = this.who(q.crown);
      this.kevin.root.visible = !!target && q.crown !== this.m.id;
      if (target) {
        this.kevin.root.position.copy(target.pos);
        this.kevin.root.rotation.y = target.yaw + Math.PI;
        this.kevin.tick(t, Math.max(0, (this.m.s.players[q.crown]?.useAt || 0) - t - 2));
      }
    }
    this.setPiece.tick(g.save.calm ? 0 : t);
    if (r === 108 || r === 139) this.setPiece.root.position.y = 2 * Math.sin(t * 0.9);
    if (r === 88 || r === 98) this.water.visible = true;
    this.button.scale.y = t < q.ready ? 0.53 : 1;
    this.button.children.at(-1).rotation.y = g.player.yaw;
    this.echoButton.visible = q.act === 20 && q.until > t;
    this.scenery.forEach((x, j) => (x.position.y = g.save.calm ? 3.5 : 3.8 + 0.53 * Math.sin(t * 2 + j)));
    this.flags.forEach((mesh, j) => {
      mesh.material = shapeColor(q.flags[j]);
      mesh.position.y = 2.25 + 0.12 * Math.sin(t * 3);
    });
    if (r === 136) {
      this.cord.visible = q.rope > t;
      if (this.cord.visible) {
        const start = g.player.pos.clone().setY(g.player.pos.y + 0.8),
          end = start.clone().set(q.anchor[0], 6, q.anchor[1]);
        this.cord.position.copy(start).lerp(end, 0.5);
        this.cord.scale.z = start.distanceTo(end);
        this.cord.lookAt(end);
      }
    }
    if (this.cargoRig) {
      const rig = this.cargoRig;
      rig.root.position.set(r === 91 ? q.ax || 0 : q.x, 0, r === 91 ? q.az || 0 : q.z);
      rig.tick(t, 0);
    }
    if (this.crossTruck) {
      const z = ((t * 8) % 32) - 16,
        x = 5 * Math.sin(Math.floor(t / 4) * 5);
      this.crossTruck.position.set(x, 0, z);
      if (
        Math.abs(g.player.pos.x - x) < 1.7 &&
        Math.abs(g.player.pos.z - z) < 2 &&
        g.player.pos.y < 2 &&
        t > (this.runOver || 0)
      ) {
        this.runOver = t + 1.2;
        g.player.vel.z = 17;
        g.player.vel.y = 9;
        g.hurt(12, g.player.pos.clone(), 'TRAFFIC');
      }
    }
  },
};
const colors = new Map();
function shapeColor(id) {
  if (!colors.has(id))
    colors.set(id, shape(new Group(), id < 0 ? white : palette[id % 6], 0, 0, 0, 1).material);
  return colors.get(id);
}
