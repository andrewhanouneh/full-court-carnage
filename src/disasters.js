import { Vector3 as V } from 'three';
import { UI } from './ui.js';
import { shape, group, bird, vehicle, red, gold, white, black, mint, venues } from './tour.js';
export const events = [
  'Rogue mascot',
  'UFO abduction',
  'Scoreboard down',
  'Marching band',
  'Dino stampede',
  'Court repossessed',
  'Toddler rearrangement',
  'Hungry basketball',
  'Announcers fight back',
  'Food fight',
  'Jetpack zombies',
  '10,000 basketballs',
  'Tiny league',
  'Reverse gravity',
  'Bazookas only',
  'Flash flood',
  'Position swap',
  'Zombie invasion',
  'Ball multiplication',
  'Bus crossing',
];
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
export const Environment = {
  buildMap() {
    const root = this.stage,
      i = this.map,
      c = venues[i][2];
    this.secret = group(root, -9, 1, -15);
    shape(this.secret, gold, 0, 0, 0, 1.25, 1.25, 1.25, 2);
    shape(this.secret, mint, 0, 0, 0, 0.46, 0.46, 0.46, 1);
    this.crates = [];
    for (const [x, z] of [
      [-6, -6],
      [6, 6],
      [7, -9],
      [-7, 11],
    ]) {
      const box = group(root, x, 0, z);
      shape(box, '#b65823', 0, 0.66, 0, 1.32);
      shape(box, gold, 0, 0.6, 0, 1.4, 0.19, 1.4);
      shape(box, black, 0, 0.68, 0, 0.16, 1.4, 1.38);
      this.crates.push(box);
    }
    if (this.host) {
      this.s.broken = 0;
      this.s.open = false;
    }
    this.runner = group(root);
    if (i === 0) {
      const door = group(root, 11.4, 3, 6);
      shape(door, black, 0, 0, 0, 0.5, 6, 6);
      shape(door, c, -0.27, 0, 0, 0.15, 4.9, 4.9);
      this.hatch = shape(door, white, -0.4, 0, 0, 0.3, 5, 5);
    }
    if (i === 5) {
      for (const x of [-7, 0, 7]) {
        const cab = group(root, x, 0, -20);
        vehicle(cab, [red, white, gold][x / 7 + 1]);
        cab.rotation.y = Math.PI / 2;
        cab.scale.setScalar(2.2);
      }
      for (const x of [-3.5, 3.5]) shape(root, black, x, 0.03, 0, 0.21, 0.04, 35);
    }
    if (i === 10) {
      for (const x of [-7, 6]) {
        shape(root, white, x, 6, -18, 1, 12, 1);
        shape(root, white, x, 12, -15, 1, 1, 7);
        shape(root, mint, x, 6, -12, 0.7, 12, 0.7, 1);
      }
    }
    if (i === 1) {
      this.vortex = group(root);
      for (let j = 0; j < 8; j++)
        shape(this.vortex, white, Math.sin(j) * 3, 0.16, Math.cos(j) * 3, 0.24, 0.18, 1.65, 1).rotation.y =
          j + 1.55;
    }
    if (i === 8) {
      for (const x of [-8, 8])
        for (let n = 0; n < 7; n++)
          shape(root, n % 2 ? '#d3b7aa' : black, x, n * 0.21, 11 + n * 0.6, 3, 0.24, 0.62);
    }
    if (i === 4) {
      for (const x of [-6, 6])
        for (let j = 0; j < 12; j++) shape(root, black, x, 0.056, j * 2.6 - 14, 4, 0.06, 0.22);
    }

    if (i === 5) vehicle(this.runner, red);
    if (i === 10) bird(this.runner);
    if (i === 8) {
      shape(this.runner, black, 0, 0.4, 0, 1.7, 0.22, 1);
      for (let j = -2; j <= 2; j++) shape(this.runner, white, j * 0.35, 1, 0, 0.12, 1, 1);
      shape(this.runner, red, -1, 1.6, 0, 0.25, 0.2, 1.2);
    }
    if (i === 2) {
      shape(this.runner, c, 0, 0.18, 0, 4, 0.4, 2, 1);
      shape(this.runner, red, 1, 0.46, 0, 2, 1.3, 2, 1);
    }
    if (i === 3 || i === 6) {
      shape(this.runner, i === 3 ? '#68bc2d' : '#95bed4', 0, 0.74, 0, 3, 1.3, 1.4, 1);
      shape(this.runner, c, 0, 1.55, 0, 1, 1, 1, 3);
      shape(this.runner, red, 1, 0.66, 0, 1, 0.24, 1);
      for (const z of [-0.44, 0.44]) shape(this.runner, black, 0.92, 1, z, 0.19);
    }
    if (i === 4) {
      shape(this.runner, c, 0, 1, 0, 2, 2, 1, 1);
      shape(this.runner, black, 0, 1, 0.46, 0.34, 0.34, 0.3, 1);
    }
    this.pads = [];
    if (i === 7 || this.rule === 4)
      for (const x of [-6, 0, 6])
        for (const z of [-10, 0, 10]) this.pads.push(shape(root, black, x, 0.6, z, 4, 0.38, 4));
    this.zone = shape(root, red, 0, 0.06, 0, 1, 1, 0.01, 2);
    this.zone.rotation.x = Math.PI / 2;
    this.pool = shape(root, i === 1 ? '#3ac9ff' : red, 0, 0, 0, 21, 0.04, 35);
    this.goal = group(root, 0, 0, 10);
    if ([2, 19].includes(this.rule)) {
      bird(this.goal);
      this.goal.scale.setScalar(1.65);
    }
    if (this.rule === 15) {
      this.goal.position.z = 0;
      shape(this.goal, black, 0, 1, 0, 2);
      shape(this.goal, mint, 0, 2, 0, 1.2, 1.2, 1.2, 1);
    }
    this.ring = shape(root, gold, 0, 3, 0, 4, 4, 2, 2);
    this.ring.visible = this.rule === 9;
    this.walls = [];
    if (this.z) {
      for (const x of [-5, 5]) {
        const wall = group(root, x, 0, 1);
        for (let j = 0; j < 4; j++) shape(wall, j % 2 ? gold : black, 0, 0.3 + j * 0.45, 0, 4, 0.4, 0.4);
        this.walls.push(wall);
      }
      this.shop = group(root, 0, 0, 10);
      shape(this.shop, '#642882', 0, 1.35, 0, 2, 2.7, 1.25);
      shape(this.shop, mint, 0, 1.5, 0, 2.1, 1.5, 1.3);
      shape(this.shop, black, 0, 1.4, 0, 2.2, 0.36, 1.4);
      this.beacon = group(root, 7, 0, -13);
      shape(this.beacon, gold, 0, 2, 0, 0.52, 4, 0.52);
      shape(this.beacon, white, 0, 4, 0, 1.4, 1.4, 1.4, 1);
      this.chopper = group(root, 0, 4, -14);
      shape(this.chopper, '#418a55', 0, 0, 0, 4, 3, 5, 1);
      shape(this.chopper, black, 0, 0.15, 1.55, 3.6, 2, 2, 1);
      this.rotor = shape(this.chopper, white, 0, 1.7, 0, 11, 0.15, 0.34);
    }
    this.warn = group(root);
    for (let j = 0; j < 5; j++)
      shape(this.warn, j % 2 ? gold : red, 0, j * 0.7, 0, 2.6 - j * 0.4, 0.76, 2.6 - j * 0.4, 1);
    this.special = group(root);
    this.lastEvent = null;
  },
  floor(x, z, y) {
    const surface = this.g.arena.terrain?.height(x, z) || 0;
    const pad = this.pads.some((o) => Math.abs(o.position.x - x) < 2 && Math.abs(o.position.z - z) < 2 && y > 0.48)
      ? 0.8
      : 0;
    return Math.max(this.apoc?.floor(x,z,y)||0,this.wild?.support(x,z,y)||0,pad, y >= surface - 0.42 ? surface : 0);
  },
  blast(pos, r, d) {
    this.emit('blast', { at: pos.toArray(), r });
    for (const [to, p] of this.list)
      if (p.pos.distanceTo(pos) < r) this.emit('impact', { to, d, kick: [0, 6, 0] });
    for (const c of [...this.g.clowns])
      if (!c.dead && c.pos.distanceTo(pos) < r) this.g.damage(c, d * 2, { quiet: true });
  },
  roll(i) {
    if (!this.host) return;
    const s = this.s,
      g = this.g;
    i = i ?? Math.floor(Math.random() * events.length);
    if (i === s.disaster) i = (i + 1) % events.length;
    s.disaster = i;
    s.until = this.t + 8;
    this.next = this.t + (this.rule === 12 ? 20 : Math.max(10, 42 - this.rate * 9 - s.level * 2));
    this.emit('news', { text: events[i], sub: 'CHAOS LEVEL ' + s.level });
    if ([0, 4, 8, 17].includes(i))
      for (let j = 0; j < (i === 8 ? 2 : 4) && g.clowns.length < 18; j++) {
        const c = g.spawn(i === 0 ? 'brute' : 'grunt', new V(j * 3 - 5, 0, -11));
        if (i === 17) c.undead = true;
      }
    if (i === 6 || i === 16) {
      const a = this.list.map(([, p]) => p.pos.toArray());
      this.list.forEach(([to], j) =>
        this.emit('warp', { to, at: a.length === 1 ? [0, 4, -6] : a[(j + 1) % a.length] }),
      );
    }

    if (i === 2 || i === 5) g.rimShow(0, true);
    if (i === 9) for (const c of g.clowns.slice(0, 9)) g.enemyThrow(c, 'pie');
    if (i === 11 || i === 18) {
      g.runStreak('balls');
      g.runStreak('rain');
    }
    if (i === 19) g.runStreak('zamboni');
  },
  repair(id) {
    if (!this.host || !this.z) return;
    const p = this.list.find(([k]) => k === id)?.[1];
    if (!p) return;
    const j = this.walls.findIndex((w) => near(w.position, p.pos, 2.6));
    if (j >= 0) this.s.walls[j] = 120;
    else if (this.rule === 15 && near(this.goal.position, p.pos, 2.6)) this.s.hp = Math.min(100, this.s.hp + 25);
  },
  world(dt) {
    const g = this.g,
      s = this.s,
      p = g.player,
      t = this.t,
      i = this.map,
      r = this.rule;
    const a = t % 12,
      lane = ((Math.floor(t / 12) % 3) - 1) * 7,
      phase = (t % 6) / 6;
    const border=g.arena.terrain.plan
    const cross=(z,u)=>-border.span(z,-1).w*(1-u)+border.span(z,1).w*u
    this.prompt = '';
    if (this.host) {
      if (s.chaos >= 100) {
        s.level = Math.min(9, s.level + 1);
        s.chaos -= 100;
        if (this.rate) this.next = Math.min(this.next, t + 1);
      }
      if ((this.rate || r === 12) && t >= this.next && r !== 10) this.roll();
      if (t > s.until) s.disaster = -1;
      if (s.open && !s.secret && this.list.some(([, m]) => near(m.pos, this.secret.position, 1.4))) {
        s.secret = true;
        this.emit('secret');
        if (this.z && !g.boss) {
          this.secretBoss = true;
          g.boss = g.spawn('boss', new V(0, 0, -8));
        } else this.roll((i + 2) % 20);
      }
    }
    this.secret.visible = !s.secret;
    this.secret.rotation.y = t * 2;
    const rest = (o) => (o.position.y = g.arena.terrain?.height(o.position.x, o.position.z) || 0);
    this.crates.forEach((box, j) => {
      box.visible = !(s.broken & (1 << j));
      rest(box);
    });
    rest(this.goal);
    if (this.z) {
      this.walls.forEach(rest);
      rest(this.shop);
      rest(this.beacon);
    }
    const e = s.disaster;
    if (e !== this.lastEvent) {
      this.special.clear();
      this.special.position.set(0, 0, 0);
      this.lastEvent = e;
      if (e === 6) {
        shape(this.special, '#efad80', 0, 9, 0, 6, 5, 3, 1);
        for (let j = -2; j < 3; j++) shape(this.special, '#efad80', j * 1.25, 6, 0, 1.2, 6, 1.3, 1);
      }
      if (e === 1 || e === 2) {
        shape(this.special, black, 0, 0, 0, 6, 1.6, 4, e === 1 ? 1 : 0);
        shape(this.special, mint, 0, -0.5, 0, 6.3, 0.35, 4.4, e === 1 ? 1 : 0);
      }
      if (e === 7) shape(this.special, '#ff6709', 0, 1, 0, 2, 2, 2, 1);
      if (e === 19) vehicle(this.special, gold);
      if ([0, 3, 4, 9, 11, 18].includes(e))
        for (let j = -3; j <= 3; j++) {
          const w = group(this.special, 0, 0.1, j * 3);
          if (e === 0 || e === 4) bird(w, e === 4 ? mint : gold);
          else if (e === 3) {
            shape(w, red, 0, 0.85, 0, 0.75, 1.7, 0.65);
            shape(w, gold, 0.65, 1, 0, 1, 1, 1, 1);
          } else shape(w, e === 9 ? red : '#fa7824', 0, 1, 0, 1.35, 1.35, 1.35, 1);
        }
    }
    const wave = s.until - t,
      active = [0, 3, 4, 9, 11, 18, 19].includes(e);
    if (active) this.special.position.set(cross(0,1-phase), Math.abs(Math.sin(t * 4)), 0);
    if (e === 1) this.special.position.set(Math.sin(t) * 6, 7, 0);
    if (e === 2) this.special.position.set(0, Math.max(1, (wave - 6) * 6), 0);
    if (e === 7) {
      if (this.host) {
        const pos = this.special.position;
        pos.lerp(p.pos, dt * 0.88);
        s.hunt = [pos.x, pos.y, pos.z];
      } else if (s.hunt) this.special.position.fromArray(s.hunt);
    }
    const run = [2, 3, 4, 5, 6, 8, 10].includes(i);
    this.runner.position.set(cross(lane,phase), 0, lane);
    rest(this.runner);
    this.runner.scale.setScalar(i === 10 ? 2 : 1.5);
    if (i === 4) this.runner.rotation.z = -t * 4;

    if (i === 3) {
      g.hoops[0].visible = a < 9;
      if (a >= 9 && this.host && !g.hoops[0].broken) g.rimShow(0, true);
    } else g.hoops[0].visible = true;

    if (i === 0) this.hatch.position.y = a < 8 ? 0 : Math.min(5, (a - 8) * 7);
    if (i === 1) {
      this.vortex.visible = a > 7;
      this.vortex.rotation.y = t * 3;
    }
    if (i === 0 && a > 8 && Math.abs(p.pos.z-6)<3) {
      p.vel.x += dt * 26;
      if (a > 10 && p.ground) p.vel.y = 6;
    }
    if (i === 1 && a > 7) {
      p.vel.x += (-p.pos.x + p.pos.z) * dt * 2;
      p.vel.z += (-p.pos.z - p.pos.x) * dt * 2;
    }
    if (i === 8 && Math.abs(p.pos.x) > 6.5 && p.pos.z > 10 && p.pos.z < 15) p.pos.z += dt * 5;
    if (i === 6 && near(p.pos, { x: -9, z: 10 }, 1)) p.pos.set(8, 2, -11);
    if (((i === 9 && a > 8) || e === 13 || (e === 1 && near(p.pos, this.special.position, 4))) && p.pos.y < 6)
      p.vel.y = Math.max(p.vel.y, 5);
    if (e === 10) for (const c of g.clowns) if (c.pos.y < 2) c.yv = 6;
    if (e === 15) p.vel.multiplyScalar(0.96);
    if (i === 3 && a > 8.5 && a < 9 && this.pulse <= 0) UI.add('THE RAPTOR ATE THE HOOP', 'r');
    if (i === 0 && a > 7.5 && a < 8 && this.pulse <= 0) UI.add('CARGO DOOR OPEN', 'r');
    if (i === 1 && a > 6.5 && a < 7 && this.pulse <= 0) UI.add('FLUSH! JUMP!', 'r');
    this.zone.visible = r === 4 || r === 8 || i === 7;
    const safe = r === 4 || r === 8 ? s.zone : 10 + 5 * Math.cos(t * 0.26);
    this.zone.scale.set(2 * safe, 2 * safe, 0.04);
    if (i === 7 || r === 4) {
      this.pool.visible = false;
      if (!this.lava || this.lava[0].parent !== this.stage)
        this.lava = Array.from({ length: 28 }, () => shape(this.stage, red, 0, 0, 0, 1, 0.07, 1));
      this.lava.forEach((tile, j) => {
        const z = ((j % 14) - 6.5) * 2.5,
          k = Math.min(10.5, Math.sqrt(Math.max(0, safe * safe - z * z)));
        tile.scale.set(10.6 - k, 0.08, 2.45);
        tile.position.set(((j < 14 ? 1 : -1) * (k + 10.6)) / 2, 0.08 + 0.04 * Math.sin(t * 4 + z), z);
      });
    }
    this.pool.visible = (i === 1 && a > 7) || e === 15 || e === 5;
    this.pool.position.y = e === 15 ? 0.46 : 0.022;

    this.warn.visible = i === 11;
    this.warn.position.set(Math.sin(Math.floor(t / 3) * 12) * 6, 0, lane);
    rest(this.warn);
    this.warn.scale.y = t % 3 > 2 ? 1 : 0.025;
    if (this.host && this.pulse <= 0) {
      if (i === 4 && this.t > 5 && Math.floor(this.t) % 12 === 11 && this.fridgeAt !== Math.floor(this.t)) {
        this.fridgeAt = Math.floor(this.t);
        this.blast(new V(6, 0, lane), 4, 22);
      }
      if (i === 10 && a > 10 && p.ground && Math.abs(p.pos.x + 7) < 2) p.vel.y = 11;

      const hot = (x) =>
        (run && near(x, this.runner.position, 2.3)) ||
        (i === 11 && t % 3 > 2 && near(x, this.warn.position, 1.6)) ||
        (i === 7 && Math.hypot(x.x, x.z) > safe && x.y < 0.4) ||
        (i === 1 && a > 7 && Math.hypot(x.x, x.z) < 2) ||
        (i === 0 && a > 8 && x.x > 9 && Math.abs(x.z-6)<3) ||
        (active && Math.abs(x.x - this.special.position.x) < 1.6 && Math.abs(x.z) < 10) ||
        (e === 7 && near(x, this.special.position, 1.7)) ||
        (e === 2 && wave < 6 && Math.hypot(x.x, x.z) < 3);
      for (const [to, x] of this.list)
        if (x.pos.y < 1.6 && hot(x.pos)) this.emit('impact', { to, d: 13, kick: [5, 6, 2] });
      for (const c of [...g.clowns]) if (hot(c.pos)) g.damage(c, 50, { quiet: true });
    }
    if (this.z) {
      this.rotor.rotation.y = t * 19;
      this.beacon.visible = r === 14 && s.stage < 3;
      this.chopper.visible = r === 14 ? s.stage >= 3 : g.z.round >= 5 && r === 13;
      this.walls.forEach((w, j) => {
        w.visible = s.walls[j] > 0;
        if (this.host && w.visible)
          for (const c of g.clowns)
            if (near(c.pos, w.position, 2.2)) {
              c.stun = 0.18;
              s.walls[j] -= dt * 13;
            }
      });
      if (
        this.host &&
        r === 14 &&
        this.beacon.visible &&
        this.list.some(([, x]) => near(x.pos, this.beacon.position, 1.7))
      ) {
        s.stage++;
        this.emit('news', {
          text: 'BEACON ' + s.stage + '/3',
          sub: s.stage === 3 ? 'Reach the helicopter' : 'Next arena',
        });
        if (s.stage < 3) {
          s.map = (i + 1) % 12;
          this.setupMap();
          for (const [to] of this.list) this.emit('warp', { to, at: [0, 0, 6] });
        }
      }
      if (this.host && this.chopper.visible && this.list.some(([, x]) => near(x.pos, this.chopper.position, 2.2)))
        this.end(s.secret ? 'Secret extraction' : 'Evacuated');
    }
    if ([2, 19, 15].includes(r)) {
      if (r !== 15) {
        const f = s.progress;
        this.goal.position.set(r === 19 ? Math.sin(f * 16) * 5 : 0, 0, 10 - 24 * (1 - Math.abs(1 - f)));
      }
      if (this.host) {
        rest(this.goal);
        if (r !== 15 && this.list.some(([, x]) => near(x.pos, this.goal.position, 4))) s.progress += dt / 23;
        for (const c of g.clowns) if (near(c.pos, this.goal.position, 2.6)) s.hp -= dt * 3;
        if (s.hp <= 0) this.end('Defense failed', -1);
        if (s.progress >= 2) this.end('Mascot delivered');
      }
    }
  },
};
