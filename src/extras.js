import { Vector3 as V } from 'three';
import { events } from './disasters.js';
import { UI, $ } from './ui.js';
import { shape, group, bird, gold, red, mint, white, black, powers, gear } from './tour.js';
// Index order matches the bonus gear list in tour.js. The host resolves damage and credit.
const delay = [0.9, 0.115, 1.35, 0.66, 0.32, 1.18, 2.3, 0.8, 0.19, 1.55, 24, 0.6, 0.8, 0.68];
const dmg = [34, 10, 78, 95, 7, 115, 158, 48, 14, 120, 340, 68, 140, 164];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const Arsenal = {
  gain(i) {
    const g = this.g,
      p = g.player;
    this.powers[i] = Math.max(this.t, this.powers[i] || 0) + 16;
    if (i === 3) {
      p.vel.copy(g.aimDir()).multiplyScalar(35);
      p.vel.y = 10;
    }
    if (i === 4) this.potato = this.t + 4;
    if (i === 17) g.runStreak('goose');
    if (i === 11) {
      this.weapon = 10;
      this.nuke = 1;
    }
    if (i === 23) {
      const c = g.near(p.pos, 20);
      if (c && c.type !== 'boss') {
        c.yv = 21;
        g.damage(c, 160, { gun: true });
      }
    }
    if (Object.keys(this.powers).filter((k) => this.active(k)).length >= 3) this.badge('Triple trouble');
    UI.add(powers[i] + ' +16s', 'g');
    g.audio.sfx('pickup');
    this.record(powers[i]);
  },
  fire(i) {
    const g = this.g;
    if (this.cool > 0 || this.lock > this.t || this.me.out || g.player.hp <= 0) return;
    if (this.rule === 10 && this.host && g.net.on) {
      this.roll(this.call || 0);
      this.cool = 4;
      return;
    }
    if (this.rule === 16 && this.me.infected) i = 11;
    if (this.rule === 5) i = this.me.frags >= 8 ? 11 : -1;
    if (i < 0) return;
    if (i === 10) {
      if (!this.nuke) return;
      this.nuke--;
      this.weapon = this.cfgWeapon ?? 0;
    }
    if (i === 12) {
      if (!this.throwables) return;
      this.throwables--;
      if (!this.throwables) this.weapon = this.cfgWeapon;
    }
    this.cool = i === 10 ? 1 : delay[i] * (this.active(11) ? 0.4 : 1);
    this.shots++;
    g.vm.fire(0.026, 1);
    g.audio.sfx(i === 7 ? 'honk' : i === 3 ? 'swish' : 'launcher', { rate: 1 + i * 0.03 });
    if (this.host) this.shoot(this.id, i);
    else g.net.send({ t: 'bonus', op: 'fire', i });
  },
  shoot(id, i) {
    const g = this.g,
      s = this.s,
      u = s.players[id],
      x = id === this.id ? g.player : g.net.mates.get(id);
    if (!x || !u || this.t < (u.ready || 0) || u.out || x.hp <= 0) return;
    if ((this.rule === 5 && (i !== 11 || u.frags < 8)) || (this.rule === 16 && u.infected && i !== 11)) return;
    if ((i === 10 && !u.nuke) || (i === 13 && !s.secret && !u.legend) || (i === 12 && !u.corpses)) return;
    if (i === 10) u.nuke = false;
    if (i === 12) u.corpses--;
    u.ready = this.t + (i === 10 ? 0.8 : delay[i] * 0.35);
    const origin = x.pos.clone().add(new V(0, 1.42, 0)),
      dir = new V(
        -Math.sin(x.yaw) * Math.cos(x.pitch),
        Math.sin(x.pitch),
        -Math.cos(x.yaw) * Math.cos(x.pitch),
      ).normalize();
    const range = [3, 5, 11].includes(i) ? 3.9 : i === 4 ? 7 : 38;
    const barrier=this.wild.strike(origin,dir,range,i===10?180:Math.max(28,dmg[i]))
    const candidates = [];
    for (const c of [
      ...g.clowns,
      ...(this.pvp ? this.list.filter(([k]) => k !== id).map(([, m]) => m) : []),
      ...this.crates.filter((o) => o.visible),
    ]) {
      if (c.hp <= 0 || c.dead) continue;
      const pos = c.position || c.pos,
        delta = pos
          .clone()
          .add(new V(0, c.type === 'boss' ? 2.4 : 1, 0))
          .sub(origin),
        along = delta.dot(dir),
        spread = delta.clone().addScaledVector(dir, -along).length();
      if (
        i === 10 ||
        (along >= 0 &&
          along <= barrier &&
          spread < (c.type === 'boss' ? 2.7 : range < 8 ? 2.4 : 1.12 + along * 0.038))
      )
        candidates.push({ c, pos, along });
    }
    candidates.sort((a, b) => a.along - b.along);
    const end = candidates[0]?.pos.clone().setY(1) || origin.clone().addScaledVector(dir, Math.min(17, barrier));
    if(i===10)this.wild.explode(x.pos,18,180)
    if (i === 6) origin.copy(end).setY(11);
    this.emit('shot', { i, a: origin.toArray(), b: end.toArray() });
    if (candidates.length && id === this.id) this.hits++;
    for (const { c, pos } of candidates) {
      if (
        ![4, 5, 10, 13].includes(i) &&
        c !== candidates[0].c &&
        (![2, 6, 9, 12].includes(i) || dist(pos, end) > 3)
      )
        continue;
      const j = this.crates.indexOf(c);
      if (j >= 0) {
        s.broken |= 1 << j;
        c.visible = false;
        this.smashed++;
        this.emit('blast', { at: pos.toArray(), r: 1.4 });
        this.emit('power', { to: id, i: Math.floor(Math.random() * 25) });
        continue;
      }
      const kick = dir.clone().multiplyScalar(i === 4 || this.rule === 9 ? 28 : 9);
      kick.y = i === 5 || this.rule === 9 ? 12 : 4;
      const damage = dmg[i] * (1 + (u.evo || 0) * 0.25) * (i === 8 && this.z ? 1.5 : 1);
      if (c.type) {
        c.kick.add(kick);
        c.yv = kick.y;
        if (i === 0 || i === 7) c.stun = i === 0 ? 2.2 : 0.6;
        if (i === 10) c.big = 5;
        g.damage(c, damage, { gun: true, by: id, extra: i, label: gear[i], at: pos });
      } else {
        const to = c === g.player ? 0 : c.id;
        if (this.rule === 3) this.pass(id, to);
        if (this.rule === 9) {
          u.target = to;
          s.players[to].thrownBy = id;
          s.players[to].thrownAt = this.t;
        }
        this.emit('impact', {
          to,
          by: id,
          d: this.rule === 9 ? 4 : Math.min(78, damage * 0.58),
          kick: kick.toArray(),
          blind: i === 0,
          snare: i === 7 ? 1 : 0,
          fling: this.rule === 9,
        });
      }
    }
    if ([2, 6, 9, 10, 12].includes(i)) this.emit('blast', { at: end.toArray(), r: i === 10 ? 12 : 3 });
  },
  tracer(i, a, b) {
    const m = group(this.root);
    if (i === 7 || i === 1) {
      bird(m, i === 7 ? white : gold);
      m.scale.setScalar(i === 1 ? 0.22 : 0.5);
    } else if (i === 12) {
      shape(m, '#589555', 0, 0, 0, 0.8, 0.9, 0.72, 1);
      for (const x of [-0.19, 0.19]) shape(m, red, x, 0.12, 0.36, 0.14, 0.14, 0.1, 1);
    } else if (i === 13) {
      shape(m, mint, 0, 0, 0, 0.75, 0.67, 0.62, 1);
      shape(m, black, 0, -0.35, 0, 0.49, 0.24, 0.33);
      for (const x of [-0.15, 0.15]) shape(m, black, x, 0.08, 0.31, 0.2, 0.18, 0.09, 1);
    } else if (i === 0) {
      shape(m, mint, 0, 0, 0, 0.48, 0.55, 0.1);
      shape(m, mint, 0, 0.18, 0, 0.83, 0.18, 0.13);
    } else if (i === 2) {
      shape(m, red, 0, 0, 0, 0.93, 0.24, 0.24, 1);
      shape(m, gold, 0, 0.1, 0, 0.89, 0.08, 0.1);
      shape(m, '#c98241', 0, -0.08, 0, 0.92, 0.2, 0.39, 1);
    } else if (i === 3) {
      shape(m, black, 0, 0, 0, 0.7, 0.1, 0.6);
      for (const x of [-0.32, 0.32]) shape(m, white, x, 0, 0, 0.07, 1.3, 0.09);
      shape(m, red, 0, 0.54, 0, 0.68, 0.34, 0.08);
    } else if (i === 5 || i === 11) {
      shape(m, gold, 0, 0, 0, 0.14, 1, 0.14);
      shape(m, red, 0, 0.45, 0, i === 5 ? 1.2 : 0.52, 0.56, 0.44);
    } else if (i === 6 || i === 9) {
      shape(m, i === 6 ? '#258bce' : white, 0, 0, 0, 1.25, 2, 1.2);
      shape(m, black, 0, 0.4, 0, 1.28, 0.08, 1.22);
      shape(m, gold, 0.44, 0.12, 0.66, 0.08, 0.43, 0.1);
    } else if (i === 8) shape(m, mint, 0, 0, 0, 0.44, 0.24, 0.02);
    else shape(m, i === 12 ? '#6ebe54' : gold, 0, 0, 0, 0.66, 0.66, 0.66, i === 4 ? 2 : 1);
    if ((this.stats.master[i] || 0) >= 10) shape(m, gold, 0, 0, 0, 1, 1, 1, 2);
    if (i === 2) for (let j = 1; j < 7; j++) shape(m, gold, 0, -0.1, j * 0.12, 0.12 / j, 0.12 / j, 0.28);
    m.position.copy(a);
    this.objects.push({ m, a, b, i, age: 0 });
  },
  extras(dt) {
    const g = this.g,
      p = g.player,
      s = this.s,
      r = this.rule,
      I = g.input,
      change = !this.apoc && I.hit('change');
    if (!this.lootMeshes) this.lootMeshes = [];
    if (this.host) {
      if (this.t >= this.dropAt && s.loot.length < 5) {
        const n = this.dropCount || 0;
        this.dropCount = n + 1;
        this.dropAt = this.t + 5;
        s.loot.push([n ? Math.random() * 16 - 8 : 3, n ? Math.random() * 26 - 13 : 2, (n * 7 + this.map) % 25]);
      }
      for (let j = s.loot.length - 1; j >= 0; j--) {
        const [x, z, i] = s.loot[j];
        for (const [id, m] of this.list)
          if (m.hp > 0 && !s.players[id].out && dist(m.pos, { x, z }) < 1.6) {
            s.loot.splice(j, 1);
            this.emit('power', { i, to: id });
            break;
          }
      }
    }
    for (let j = 0; j < Math.max(s.loot.length, this.lootMeshes.length); j++) {
      const item = s.loot[j],
        mesh = (this.lootMeshes[j] ??= group(this.root));
      mesh.visible = !!item;
      if (!item) continue;
      if (!mesh.children.length) {
        mesh.scale.setScalar(0.65);
        for (let a = 0; a < 3; a++) shape(mesh, gold, 0, 0, 0, 0.19, 1.18, 0.22).rotation.z = (a * Math.PI) / 3;
        shape(mesh, mint, 0, 0, 0, 1.5, 1.5, 1.5, 2);
      }
      mesh.position.set(item[0], (g.arena.terrain?.height(item[0],item[1])||0)+1 + Math.sin(this.t * 4 + j) * 0.18, item[1]);
      mesh.rotation.y = this.t * 2;
      if (dist(p.pos, mesh.position) < 4) this.prompt = powers[item[2]];
    }
    if (
      (this.z && this.walls.some((w) => dist(w.position, p.pos) < 2.6)) ||
      (r === 15 && dist(p.pos, this.goal.position) < 2.6)
    ) {
      this.prompt = 'J • Build / repair $100';
      if (change && g.z.cash >= 100) {
        g.z.cash -= 100;
        if (this.host) this.repair(this.id);
        else g.net.send({ t: 'bonus', op: 'fix' });
      }
    } else if (this.z && dist(this.shop.position, p.pos) < 2.5) {
      this.prompt = 'J • Dunk-O-Matic $350';
      if (change && g.z.cash >= 350) {
        g.z.cash -= 350;
        g.up.dmg = (g.up.dmg || 0) + 1;
        this.me.evo = Math.min(5, (this.me.evo || 0) + 1);
        UI.add('EVOLVED +1', 'g');
        if (Math.random() < 0.18) {
          this.me.legend = true;
          this.weapon = 13;
        }
        if (!this.host) g.net.send({ t: 'bonus', op: 'upgrade', legend: this.weapon === 13 });
      }
    } else if (r === 10 && this.host && g.net.on) {
      this.prompt = 'H ' + events[this.call || 0] + ' • J Swap';
      if (change) this.call = ((this.call || 0) + 1) % 20;
    } else if (r === 17 && g.z.wait > 0 && g.z.round > 0 && !this.chosen) {
      this.prompt = 'J +25 HP   •   H +20% damage';
      if (change || I.hit('bonus')) {
        this.chosen = true;
        if (change) {
          p.max += 25;
          p.hp += 25;
        } else g.up.dmg = (g.up.dmg || 0) + 1;
      }
    } else if (
      change &&
      !(
        this.z &&
        (dist(p.pos, this.mystery.position) < 2.4 || dist(p.pos, this.door.getWorldPosition(new V())) < 3)
      )
    )
      this.weapon = (this.weapon + 1) % 10;
    if (r === 20 && this.throwables > 0) this.weapon = 12;
    if (r === 5) this.prompt = this.me.frags >= 8 ? 'H • FOAM FINGER' : 'Get a player KO';
    if (r === 16 && this.me.infected) this.prompt = 'H • Infect at close range';
    if (!this.apoc && !g.paused && I.down('bonus') && !g.holding && !g.dunk) this.fire(this.weapon);
    for (let j = this.objects.length - 1; j >= 0; j--) {
      const o = this.objects[j];
      o.age += dt;
      const u = Math.min(1, o.age / (o.i === 6 ? 0.55 : 0.3));
      o.m.position.lerpVectors(o.a, o.b, u);
      o.m.rotation.y = u * 6;
      o.m.rotation.z = u * 3;
      if (u >= 1) {
        o.m.removeFromParent();
        this.objects.splice(j, 1);
        if (o.i === 9)
          for (let k = -1; k <= 1; k += 2) {
            this.tracer(9, o.b, o.b.clone().add(new V(k, 1, 0)));
            const child = this.objects.at(-1);
            child.m.scale.setScalar(0.38);
            child.i = -1;
          }
      }
    }
    if (this.z && this.me.legend && this.weapon === 13 && this.t > (this.digAt || 0)) {
      this.digAt = this.t + 2;
      g.fx.ring(p.pos, 1.5, mint);
    }
    if (this.active(2) || this.active(11)) g.pw.ammo = 1;
    if (this.active(14) && p.vel.y > 4 && p.pos.y < 1) p.vel.y = 15;
    if (this.active(13) && this.pulse <= 0 && p.hp > 0) {
      if (p.hp === p.max) this.aura(3, 25);
      p.hp = Math.min(p.max, p.hp + 7);
    }
    if (this.potato && this.t >= this.potato) {
      this.potato = 0;
      g.boom(g.ball.pos.clone(), 5, 80);
    }
    if (this.active(9) && this.pulse <= 0) {
      for (const c of g.clowns) if (dist(c.pos, p.pos) < 6) c.stun = 0.7;
      if (this.pvp) for (const m of g.net.mates.values()) if (dist(m.pos, p.pos) < 5) this.tag(m.id);
    }
    if (this.active(15) || this.active(9))
      for (const o of g.shots)
        if (!o.mine && o.m.position.distanceTo(p.pos) < 3) {
          o.v.multiplyScalar(-1);
          o.mine = true;
        }
    if (this.pulse <= 0) {
      if (this.active(1) && p.vel.length() > 2) {
        this.aura(5, 10, true);
        this.ankles++;
      }
      if (this.active(6) || this.active(12))
        for (const c of g.clowns)
          if (c.pos.distanceTo(p.pos) < 9) {
            c.kick.copy(p.pos).sub(c.pos).multiplyScalar(2);
            if (this.active(12)) {
              c.kick.x += c.kick.z * 0.7;
              c.yv = 5;
              g.fx.ring(c.pos, 1.1, mint);
            }
          }
      if (this.active(10))
        for (const c of [...g.clowns]) {
          c.c.scale = Math.min(4, c.c.scale + 0.065);
          if (c.c.scale > 2 && c.type !== 'boss') g.damage(c, 85);
        }
      if (this.active(19)) {
        this.trail ??= [];
        const tile = shape(this.root, red, p.pos.x, 0.09, p.pos.z, 2, 0.08, 2, 1);
        this.trail.push(tile);
        if (this.trail.length > 6) this.trail.shift().removeFromParent();
        for (const c of [...g.clowns])
          if (this.trail.some((x) => dist(c.pos, x.position) < 1)) g.damage(c, 14, { gun: true });
      } else if (this.trail) {
        for (const t of this.trail) t.removeFromParent();
        this.trail = null;
      }
      if (this.active(19) || this.active(20)) this.aura(this.active(20) ? 4 : 2, 38);
      if (this.active(21)) {
        const c = g.clowns.find((x) => x.type !== 'boss' && x.pos.distanceTo(p.pos) < 10);
        if (c) {
          c.stun = 1;
          c.kick.copy(g.aimDir()).multiplyScalar(17);
          const v = g.clowns.find((x) => x !== c && x.pos.distanceTo(c.pos) < 5);
          if (v) g.damage(v, 58);
        }
      }
    }
    const helpers = this.active(5) ? 3 : this.active(8) ? 2 : this.active(17) || this.active(7) ? 1 : 0;
    while (this.buffs.length > helpers) this.buffs.pop().removeFromParent();
    while (this.buffs.length < helpers) {
      const h = group(this.root);
      if (this.active(17)) bird(h, white);
      else {
        const col = this.active(7) ? '#dc64ac' : this.active(8) ? mint : gold;
        shape(h, col, 0, 0.6, 0, 0.74, 0.95, 0.5);
        shape(h, white, 0, 1.35, 0, 0.68, 0.68, 0.65, 1);
        for (const x of [-0.16, 0.16]) shape(h, black, x, 1.38, 0.32, 0.09);
        if (this.active(7)) {
          shape(h, white, 0, 1.8, 0, 0.5, 0.5, 0.5, 1);
          for (const x of [-0.16, 0.16]) shape(h, black, x, 1.38, 0.35, 0.26, 0.26, 0.26, 2);
        } else shape(h, black, 0.4, 0.78, -0.12, 0.2, 0.2, 0.9);
      }
      h.scale.setScalar(0.6);
      this.buffs.push(h);
    }
    this.buffs.forEach((m, j) => {
      m.position.copy(p.pos).add(new V(Math.cos(this.t + j * 2) * 2, 0.6, Math.sin(this.t + j * 2) * 2));
      const c = g.near(m.position, 11);
      if (this.pulse <= 0 && c) {
        this.tracer(1, m.position.clone(), c.pos.clone());
        g.damage(c, 16, { gun: true });
      }
    });
    if (this.blind > this.t) $('madHud').style.boxShadow = '0 0 0 150vmax #27e4d3ad';
    else $('madHud').style.boxShadow = '';
  },
  aura(r, d, trip = false) {
    const g = this.g;
    g.fx.ring(g.player.pos, r, trip ? mint : red);
    for (const c of [...g.clowns])
      if (c.pos.distanceTo(g.player.pos) < r) {
        if (trip) c.stun = 1.3;
        g.damage(c, d, { gun: true });
      }
  },
};
