import { cabinet } from './cabinet.js';
import { Vector3 as V } from 'three';
import { $, UI } from './ui.js';
import { shape, group, bird, vehicle, red, gold, white, black, mint, bosses } from './tour.js';
const types = [
  'Sprinter',
  'Dunker',
  'Exploder',
  'Cheerleader',
  'Referee',
  'Mascot',
  'Crawler',
  'Quarterback',
  'Thief',
  'Mimic',
  'Delivery Guy',
  'Abomination',
];
const quotes = [
  'No running. No breathing. No appeals. Score the last hit!',
  'I played before they invented the three-point line.',
  'Make me an offer I can bounce.',
  'Batter up. Extra crispy.',
  'Drop and give me twenty thousand!',
  'BRAAAINS. And a foul shot.',
  'You owe me a convenience fee.',
  'WE WANT A REFUND!',
  'Nobody saw that.',
];
const attacks = [
  'Whistle blast',
  'Slipper barrage',
  'Hostile rollover',
  'Egg strike',
  'Jump or pay',
  'Grave robbery',
  'Collection notices',
  'The wave',
  'Silence',
];
export const Enemies = {
  spawn(c) {
    if (!this.host) return;
    if (c.type === 'boss') {
      const i = this.secretBoss
        ? 8
        : (this.boss +
            (this.rule === 17 ? this.g.z.round - 1 : Math.max(0, Math.floor((this.g.z?.round || 0) / 5) - 1))) %
          8;
      this.secretBoss = false;
      this.dress(c, 100 + i);
      if (this.rule === 17) c.hp = c.max = Math.round((680 + this.g.z.round * 95) * (0.5 + 0.5 * this.g.np()));
      this.emit('boss', { i });
      this.attackAt = this.t + 4;
    } else if (this.z) this.dress(c, (this.index++ + this.map) % 12);
  },
  dress(c, v) {
    const boss = v >= 100,
      i = boss ? v - 100 : v;
    if (!Number.isInteger(v) || !(boss ? bosses : types)[i]) return;
    c.variant = v;
    c.d = { ...c.d, name: boss ? bosses[i] : types[i] };
    const top = group(c.c.p.head),
      body = c.c.root;
    const color = [
      mint,
      red,
      '#ff7c19',
      gold,
      white,
      '#cbfa46',
      '#c794ff',
      '#3891fb',
      black,
      '#ff35b3',
      red,
      '#5fdf70',
    ][i];
    shape(top, color, 0, 0.31, 0, 0.72, 0.17, 0.68);
    if (boss) {
      if (i === 0) {
        shape(top, black, 0, 0.57, 0, 0.54, 0.52, 0.55);
        shape(top, white, 0, 0.43, 0, 0.88, 0.07, 0.86);
        for (let j = -2; j <= 2; j++) shape(body, j % 2 ? black : white, j * 0.12, 1.05, 0.24, 0.12, 0.59, 0.12);
        shape(body, gold, 0, 1.35, 0.45, 0.26, 0.15, 0.2);
      }
      if (i === 1) {
        for (const x of [-0.2, 0.2]) shape(top, gold, x, 0.04, 0.35, 0.35, 0.35, 0.3, 2);
        shape(top, white, 0, 0.48, 0, 0.64, 0.5, 0.64, 1);
        vehicle(group(body, 0, 0.25, 0), red);
      }
      if (i === 2) {
        shape(top, color, 0, 0.05, 0, 0.97, 0.97, 0.97, 1);
        shape(top, black, 0, 0.04, 0.04, 0.94, 0.95, 0.85, 2);
        shape(top, black, 0, 0.62, 0, 0.84, 0.38, 0.74);
        shape(body, red, 0, 1.3, 0.35, 0.46, 0.14, 0.1);
      }
      if (i === 3) {
        const hen = group(top, 0, 0.1, 0);
        bird(hen);
        hen.rotation.y = -Math.PI / 2;
        shape(hen, red, 0.4, 1.4, 0, 0.27, 0.4, 0.5, 1);
      }
      if (i === 4) {
        shape(top, red, 0, 0.12, 0, 0.76, 0.12, 0.76);
        shape(body, black, 0, 2.35, 0, 2.5, 0.1, 0.1);
        for (const x of [-1, 1]) shape(body, black, x, 2.35, 0, 0.34, 0.82, 0.82);
      }
      if (i === 5) {
        for (let j = 0; j < 6; j++)
          shape(
            body,
            j % 2 ? mint : white,
            Math.cos(j) * 0.54,
            0.93 + Math.sin(j) * 0.3,
            0.38,
            0.32,
            0.38,
            0.28,
            1,
          );
      }
      if (i === 6) {
        shape(body, '#683022', 0.6, 0.92, 0.27, 0.72, 0.54, 0.22);
        shape(body, gold, 0.6, 1, 0.42, 0.19, 0.1, 0.08);
        shape(top, black, 0, 0.02, 0.32, 0.72, 0.2, 0.15);
      }
      if (i === 7)
        for (let j = 0; j < 18; j++)
          shape(
            body,
            [red, mint, gold][j % 3],
            Math.cos(j * 2.4) * 0.68,
            0.56 + j * 0.085,
            Math.sin(j * 2.4) * 0.62,
            0.46,
            0.46,
            0.46,
            1,
          );
      if (i === 8) shape(top, black, 0, 0, 0, 0.88, 0.92, 0.88, 1);
      return;
    }
    c.next = this.t + 2 + i * 0.22;
    if (i === 0) c.speed *= 1.8;
    if (i === 2) shape(body, red, 0, 1, 0, 1.2, 1.1, 1.2, 1);
    if (i === 3) for (const x of [-0.48, 0.48]) shape(body, gold, x, 1.4, 0, 0.52, 0.52, 0.52, 1);
    if (i === 4)
      for (let j = -2; j <= 2; j++) shape(body, j % 2 ? white : black, j * 0.12, 1.1, 0.26, 0.12, 0.6, 0.14);
    if (i === 5) {
      c.helmet = shape(top, gold, 0, 0, 0, 1, 1, 1, 1);
      c.hp *= 1.7;
      c.max = c.hp;
    }
    if (i === 7) shape(top, '#1358bb', 0, 0.12, 0, 0.96, 0.86, 0.94, 1);
    if (i === 8) shape(top, black, 0, 0.04, 0.25, 0.78, 0.23, 0.31);
    if (i === 9) {
      c.disguise = shape(body, mint, 0, 0.52, 0, 0.76, 0.76, 0.76);
      c.disguise.rotation.z = 0.75;
    }
    if (i === 10) {
      const car = group(body);
      vehicle(car, red);
      car.scale.setScalar(0.56);
      c.speed *= 1.42;
    }
    if (i === 11) {
      for (const x of [-0.51, 0.51]) shape(top, mint, x, -0.1, 0, 0.56, 0.58, 0.6, 1);
      c.c.scale *= 1.35;
      c.hp *= 1.8;
      c.max = c.hp;
    }
  },
  bossIntro(i) {
    if (!bosses[i]) return;
    const icons = (this.icons ??= document.createElement('canvas'));
    if (!this.iconsReady) {
      cabinet(
        icons,
        bosses.map((_, j) => j),
        bosses,
      );
      this.iconsReady = true;
    }
    const card = $('headliner');
    card.getContext('2d').drawImage(icons, (i % 3) * 320, Math.floor(i / 3) * 190, 320, 190, 0, 0, 320, 190);
    card.hidden = false;
    this.anthem(i);
    const g = this.g;
    g.audio.playMusic('boss');
    g.audio.sfx('horn', { rate: 0.55 + i * 0.1 });
    UI.banner(bosses[i], quotes[i], 'red', 3);
    UI.say('Chip: ' + quotes[i]);
    this.record(bosses[i]);
    this.introUntil = this.t + 2.5;
  },
  killed(c, o) {
    const g = this.g,
      v = c.variant;
    if ((o.by ?? 0) === this.id) this.mark = this.t + 0.35;
    if (c.type === 'boss' && v >= 100) {
      this.finale(c);
      const i = v - 100;
      if (!this.stats.cups.includes(i)) {
        this.stats.cups.push(i);
        this.stats.xp += 100;
        if (i === 0) g.prog.give('outfit_commissioner');
        if (i === 1) g.prog.give('hat_granny');
        if (this.stats.cups.length >= 8) g.prog.give('gun_tour');
        g.persist();
      }
      g.fx.burst(c.pos, 100, { speed: 11, life: 2, up: 12 });
      g.audio.sfx('crowd');
      this.record(bosses[i] + ' down');
      this.chosen = false;
      if (this.z) g.audio.playMusic('moon');
    }
    if ((o.by ?? 0) === this.id && this.rule === 20) this.throwables++;
    if (!this.host) return;
    if (this.rule === 20 && this.s.players[o.by ?? 0])
      this.s.players[o.by ?? 0].corpses = (this.s.players[o.by ?? 0].corpses || 0) + 1;
    if (v === 2) this.blast(c.pos, 3, 24);
    if (v === 5 && this.z) this.emit('power', { i: 24, to: o.by ?? 0 });
    if (o.extra != null) this.emit('kill', { i: o.extra, to: o.by ?? 0 });
    this.s.chaos += c.type === 'boss' ? 45 : 6;
    if (c.type === 'boss') {
      this.emit('power', { i: 11 });
      this.emit('news', { text: 'HEADLINER DOWN', sub: 'Unlimited budget for everyone' });
    }
  },
  enemies(dt) {
    const g = this.g,
      b = g.boss;
    for (const c of [...g.clowns]) {
      if (c.dead) continue;
      const v = c.variant;
      if (this.active(0)) c.big = 2.6;
      if (c.crawled) c.c.root.scale.y = c.c.scale * 0.4;
      if (v === 9) {
        const hide = c.pos.distanceTo(g.player.pos) > 3;
        for (const mesh of c.c.root.children) mesh.visible = mesh === c.disguise ? hide : !hide;
      }
      if (!this.host || v === undefined || v >= 100) continue;
      const target = this.list
        .filter(([, p]) => p.hp > 0)
        .sort((a, b) => a[1].pos.distanceTo(c.pos) - b[1].pos.distanceTo(c.pos))[0];
      if (!target) continue;
      const [id, p] = target,
        d = p.pos.distanceTo(c.pos);
      if (v === 2 && d < 1.9) {
        g.killClown(c, { by: id });
        continue;
      }
      if (v === 9 && d > 4) c.stun = 0.12;
      if (this.t < c.next) continue;
      c.next = this.t + 4;
      if (v === 1 && d < 9) {
        c.yv = 8;
        c.kick.copy(p.pos).sub(c.pos).normalize().multiplyScalar(15);
      }
      if (v === 3) {
        g.fx.ring(c.pos, 6, gold);
        for (const x of g.clowns) if (x !== c && x.pos.distanceTo(c.pos) < 6) x.hp = Math.min(x.max, x.hp + 18);
      }
      if (v === 4 && d < 6) this.emit('impact', { to: id, lock: 1.6 });
      if (v === 7) {
        const x = g.clowns.find((x) => x !== c && x.type !== 'boss');
        if (x) {
          x.pos.copy(c.pos);
          x.yv = 7;
          x.kick.copy(p.pos).sub(c.pos).normalize().multiplyScalar(20);
        }
      }
      if (v === 8 && d < 3) {
        this.emit('steal', { to: id });
        c.kick.copy(c.pos).sub(p.pos).normalize().multiplyScalar(14);
      }
      if (v === 10) g.enemyThrow(c, 'bomb');
    }
    this.zoom = 0;
    if (this.t >= this.introUntil) $('headliner').hidden = true;
    if (!b || b.dead || b.variant == null) return;
    const i = b.variant - 100,
      f = b.hp / b.max,
      phase = f > 0.65 ? 1 : f > 0.32 ? 2 : 3;
    if (this.introUntil > this.t) {
      b.stun = 0.12;
      if (!g.save.calm) this.zoom = -9 * Math.sin(((this.introUntil - this.t) * Math.PI) / 2.5);
    }

    if (!this.host || this.t < this.attackAt) return;
    this.attackAt = this.t + 6 - phase;
    const targets = this.list.filter(([, p]) => p.hp > 0);
    if (!targets.length) return;
    const [, p] = targets[Math.floor(Math.random() * targets.length)];
    this.emit('news', {
      text: attacks[i] + ' • ' + phase,
      sub: i === 0 && f <= 0.15 ? 'Finish with a basket!' : quotes[i],
    });
    const summon = (type, n) => {
      for (let j = 0; j < n && g.clowns.length < 18; j++)
        g.spawn(
          type,
          b.pos
            .clone()
            .setY(0)
            .add(new V(j - 1, 0, 2)),
        );
    };
    if (i === 0) {
      g.audio.sfx('whistle');
      for (const [to, x] of targets)
        if (x.vel.length() > 2) this.emit('impact', { to, d: 8, lock: phase * 0.6, kick: [0, 9, 0] });
      if (phase === 3) summon('grunt', 3);
    }
    if (i === 1) {
      for (let j = -phase; j <= phase; j++) g.enemyThrow(b, j ? 'pie' : 'bomb', j * 0.18);
      if (phase > 1) summon('grunt', 2);
      if (phase === 3) b.speed = 7;
    }
    if (i === 2) {
      b.kick.copy(p.pos).sub(b.pos).normalize().multiplyScalar(19);
      b.c.scale = Math.min(4, b.c.scale + 0.15);
      summon('grunt', phase);
    }
    if (i === 3) {
      for (let j = 0; j < phase * 2; j++) g.enemyThrow(b, 'bomb', (j - phase) * 0.17);
      if (phase === 3) {
        b.c.scale = 0.84;
        b.speed = 8;
      }
    }
    if (i === 4) {
      for (const [to, x] of targets)
        if (x.ground !== false && x.pos.y < 0.3) this.emit('impact', { to, d: 15, kick: [0, 10, phase * 3] });
      b.speed = p.vel.length() < 2 ? 8 : 4;
    }
    if (i === 5) {
      const x = g.clowns.find((x) => x !== b);
      if (x) {
        g.killClown(x, { silent: true });
        b.hp = Math.min(b.max, b.hp + 70);
      } else summon('grunt', 2);
      if (phase > 1) this.emit('impact', { to: targets[0][0], kick: [1, 14, -12] });
    }
    if (i === 6) {
      if (phase === 3 && !b.fees) {
        b.fees = true;
        b.hp += b.max * 0.32;
        b.d.name = 'Administrative Fees';
      }
      this.emit('steal', {});
      summon('grunt', phase);
    }
    if (i === 7) {
      this.blast(b.pos, 8 + phase * 3, 15);
      for (const [to] of targets) this.emit('impact', { to, kick: [0, phase * 5, 10] });
      summon('grunt', phase);
    }
    if (i === 8) {
      this.emit('impact', { lock: 2 });
      this.roll();
    }
  },
};
