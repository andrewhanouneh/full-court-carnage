import * as T from 'three';
import { shape, group, bird, vehicle, red, gold, white, black, mint, venues } from './tour.js';
import { UI } from './ui.js';
const close = (p, x, z, d) => Math.hypot(p.x - x, p.z - z) < d;
export const Overtime = {
  backroom() {
    const g = this.g,
      c = venues[this.map][2];
    this.room = group(this.stage, -8.6, 0, -15.25);
    const w = this.room;
    shape(w, black, 0, 3.7, 0, 4.4, 0.3, 4.8);
    shape(w, c, 0, 3.37, 2.28, 4.35, 0.32, 0.32);
    for (const x of [-2, 2]) {
      shape(w, black, x, 1.7, 0, 0.2, 3.4, 4.6);
      shape(w, c, x, 1.7, 2.2, 0.25, 3.4, 0.3);
    }
    shape(w, black, 0, 1.7, -2.3, 4, 3.4, 0.2);
    this.door = shape(w, c, 0, 1.6, 2.2, 4, 3.2, 0.22);
    for (let j = -1; j <= 1; j++) shape(this.door, black, 0.23 * j, 0.1, 0, 0.08, 1.1, 1.18).rotation.z = 0.3;

    if (this.map === 6) {
      shape(this.stage, mint, -9, 1, 10, 2, 2, 2, 2);
    }

    if (this.z) {
      this.mystery = group(this.stage, 6, 0, -2);
      shape(this.mystery, black, 0, 1.2, 0, 1.7, 2.4, 1.1);
      shape(this.mystery, gold, 0, 1.45, 0, 1.8, 1.6, 1.21);
      shape(this.mystery, black, 0, 1.7, 0.66, 0.54, 0.54, 0.5, 2);
      shape(this.mystery, black, 0, 1.35, 0.66, 0.11, 0.27, 0.12);
      shape(this.mystery, black, 0, 1.07, 0.66, 0.14, 0.14, 0.14, 1);
    }
  },
  doorTick() {
    const g = this.g,
      s = this.s,
      p = g.player.pos;
    if (this.host && s.broken === 15) s.open = true;
    this.door.visible = !s.open;
    if (!s.open && p.x < -6.4 && p.x > -11 && p.z < -12.7 && p.z > -17.8 && p.y<3.7) {
      if (p.x > -6.9) p.x = -6.4;
      else p.z = -12.7;
    }
    if (!s.open && close(p, -8.6, -13, 3)) {
      this.prompt = this.z ? 'J • Open vault $250' : 'Break all four crates';
      if (this.z && g.input.hit('change') && g.z.cash >= 250) {
        g.z.cash -= 250;
        if (this.host) s.open = true;
        else g.net.send({ t: 'bonus', op: 'door' });
      }
    }
    if (this.z && close(p, 6, -2, 2.4)) {
      this.prompt = 'J • Mystery vending $150';
      if (g.input.hit('change') && g.z.cash >= 150) {
        g.z.cash -= 150;
        this.weapon = Math.floor(Math.random() * 10);
        g.selectGun(7 + Math.floor(Math.random() * 8), true);
        this.gain(Math.floor(Math.random() * 10));
        g.audio.sfx('pickup');
      }
    }
    if (this.rule === 14 && !s.secret && s.stage === 2 && this.t < 90)
      this.prompt = 'Optional • Break four crates for the vault';
    if (this.rule === 17 && g.boss?.variant === 100 && g.boss.hp <= g.boss.max * 0.12)
      this.prompt = 'Score a basket to finish the Ref!';
    if (this.rule === 18 && this.pulse <= 0 && g.ammo[g.gun] > 0 && this.t % 5 < 0.55) g.ammo[g.gun]--;
    if (this.rule === 16 && this.me.infected && g.holding) g.dropBall();
  },
  victory() {
    const g = this.g;
    if (!g.save.calm && g.player.hp > 0) {
      this.dance = group(g.cam, -1.9, -0.8, -2.95);
      this.dance.scale.setScalar(0.78);
      bird(this.dance);

      g.vm.root.visible = false;
    }
  },
  danceTick() {
    if (!this.dance) return;
    this.dance.position.y = -0.8 + Math.abs(Math.sin(this.g.t * 6)) * 0.8;
    this.dance.rotation.set(0, this.g.t * 4, Math.sin(this.g.t * 6) * 0.38);
  },
  anthem(i) {
    const a = this.g.audio,
      ctx = a.ctx;
    if (!ctx || !a.musicBus || ctx.state !== 'running') return;
    const root = [196, 247, 147, 330, 220, 110, 165, 262, 98][i];
    const scale = [
      [0, 7, 12, 7],
      [12, 9, 5, 0],
      [0, 3, 7, 10],
      [7, 7, 11, 12],
      [0, 12, 0, 12],
      [0, 1, 3, 1],
      [4, 0, 7, 2],
      [0, 4, 7, 12],
      [0, 6, 1, 6],
    ][i];
    for (let j = 0; j < 12; j++) {
      const o = ctx.createOscillator(),
        vol = ctx.createGain(),
        start = ctx.currentTime + j * (0.17 - i * 0.006);
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = root * 2 ** (scale[j % 4] / 12) * (j >= 8 ? 2 : 1);
      vol.gain.setValueAtTime(0.001, start);
      vol.gain.exponentialRampToValueAtTime(0.13, start + 0.014);
      vol.gain.exponentialRampToValueAtTime(0.001, start + 0.21);
      o.connect(vol);
      vol.connect(a.musicBus);
      o.start(start);
      o.stop(start + 0.22);
    }
  },
  finale(c) {
    const hero = c.hero;
    if (!hero) return;
    hero.exiting = true;
    const doll = group(this.root);
    doll.position.copy(c.pos);
    doll.add(hero.root);
    this.ends ??= [];
    this.ends.push({
      hero,
      doll,
      t: this.t,
      i: c.variant - 100,
      angle: c.c.root.rotation.y,
      y: c.pos.y,
      scale: c.c.root.scale.x,
    });
  },
  fly() {
    if (!this.ends) return;
    this.ends = this.ends.filter(({ hero, doll, t, i, angle, y, scale }) => {
      const u = Math.max(0, (this.t - t) / 1.8);
      if (u >= 1) {
        hero.dispose();
        doll.removeFromParent();
        return false;
      }
      hero.animate(this.t, 0, 1 - u, 3);
      const arc = Math.sin(Math.PI * u),
        spin = this.g.save.calm ? 0 : Math.PI * u;
      doll.rotation.set(
        [1, 0, 0, -2, 1, 0.5, 0, 1, 0][i] * spin,
        angle + spin * [2, 4, 1, 2, 0, 1, 3, 2, 5][i],
        spin * [0, 1, 2, 0, -1, 0, 1, 2, 0][i],
      );
      doll.position.y = y + arc * [5, 3, 4, 8, 3, 1, 4, 6, 7][i] + (i === 8 ? u * 7 : 0);
      doll.scale.setScalar(scale * (1 - u * u));
      if (i === 2 || i === 5) doll.scale.y *= 1 - arc * 0.84;
      if (i === 8) doll.scale.y *= 1 + arc * 1.6;
      return true;
    });
  },
};
