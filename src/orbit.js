import { Vector3 as V } from 'three';
import {
  gap,
  travel,
  bearing,
  places,
  vec,
  district,
  shops,
  families,
  economy,
  build,
  resume,
  checkpointKey,
  globeSave,
  runs,
} from './orbitWorld.js';
import { OrbitView } from './orbitView.js';
const home = (mode) => (mode === 211 ? 6 : 0);
const route = [1, 2, 3, 12, 5, 6, 7, 13, 9, 10, 11, 0];
const mutations = ['Sprinter', 'Crusher', 'Leech', 'Summoner', 'Armor', 'Winged'];
const start = (i) => ({ n: places[i].toArray(), f: [1, 0, 0], h: 0, v: 0, speed: 0 });
const pilots = (q) => Object.values(q.crew).filter((b) => b.hp > 0);
const nearby = (v, arr) => arr.map((x, i) => [gap(v, x), i]).sort((a, b) => a[0] - b[0])[0];
const axis = (x) => (Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0);
function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function resetOrbit(m) {
  const a = m.apoc,
    mode = a.mode;
  const city = resume(m.host ? load(checkpointKey(mode)) : null);
  const q = (m.s.planet = {
    city,
    crew: {},
    mobs: [],
    fx: [],
    wave: 0,
    next: 3,
    left: 0,
    serial: 1,
    market: 10,
    incident: 0,
    news: 'Welcome to the only planet with a shot clock.',
    until: 4,
    seq: 0,
    alarm: 0,
    links: [],
    target: 1,
    legs: 0,
    bank: 0,
    open: 0,
  });
  if (mode === 212) {
    Object.assign(city.towns[6], { side: 2, life: 550, rank: 5 });
  }
  for (const [id] of m.list) {
    const b = (q.crew[id] = {
      ...start(home(mode)),
      id,
      hp: 100,
      life: 100,
      ride: false,
      kit: city.garage || a.c.ride || 0,
      part: 100,
      gear: a.c.arm % 15,
      tool: 0,
      genes: a.c.fusions?.slice(0, 3) || [],
      mut: [],
      xp: mode === 211 ? 6 : 0,
      dead: mode === 211,
      ko: 0,
      respawn: 0,
      fire: 0,
      jump: 0,
      use: 0,
      limb: 0,
      coat: (id + (a.c.skin || 0)) % 8,
    });
    if (mode !== 212) travel(b, 0, (id % 4) * 1.7, 0);
  }
  q.base = city.route % route.length;
  q.target = route[q.base];
  if (mode === 212) q.target = 6;
  if (mode === 211) q.target = 0;
  return q;
}
import { Wire } from './disasterWire.js';
export class Orbit {
  constructor(m,View=OrbitView) {
    this.m = m;
    this.g = m.g;
    this.mode = m.apoc.mode;
    this.wire = new Wire();
    this.inputs = {};
    this.saveAt = 0;
    this.sendAt = 0;
    this.ready = m.host;
    this.view = new View(m);
    this.live = true;
    this.onHide = () => this.save();
    window.addEventListener('pagehide', this.onHide);
  }
  get q() {
    return this.m.s.planet;
  }
  get t() {
    return this.m.t;
  }
  call(i) {
    this.q.call = { i, seq: (this.q.call?.seq || 0) + 1 };
  }
  note(text) {
    const q = this.q;
    q.news = text;
    q.until = this.t + 3;
    q.seq++;
  }
  save() {
    const q = this.q;
    if (!q || !this.live || !this.ready) return;
    try {
      const key = checkpointKey(this.mode) + (this.m.host ? '' : '-guest');
      localStorage.setItem(key, JSON.stringify({ ...q.city, stamp: Date.now() }));
    } catch {
      this.storageError = true;
    }
  }
  receive(id, msg) {
    if (!this.m.host || !this.q.crew[id]) return;
    const prev = this.inputs[id];
    this.inputs[id] = {
      x: axis(msg.x),
      y: axis(msg.y),
      fire: !!msg.fire,
      until: this.t + 0.5,
      buttons: (prev?.buttons || 0) | (Number.isInteger(msg.buttons) ? msg.buttons & 63 : 0),
    };
  }
  tick(dt) {
    const { g, m, q } = this,
      I = g.input;
    if (!q) return;
    if (q.ticked) this.ready = true;
    if (I.hit('pause')) {
      g.pause();
      return;
    }
    const [x, y] = I.move(),
      buttons = ['act', 'change', 'job', 'jump', 'use', 'reload'].reduce(
        (n, k, i) => n + (I.hit(k) ? 1 << i : 0),
        0,
      );
    const data = {
      t: 'bonus',
      op: 'planet',
      x: x + I.dx * 0.026,
      y,
      fire: I.down('bonus') || I.down('fire'),
      buttons,
    };
    if (m.host) {
      m.s.t += dt;
      this.receive(m.id, g.paused ? {} : data);
      this.advance(dt);
    } else if (g.t >= this.sendAt || buttons) {
      this.sendAt = g.t + 0.045;
      g.net.send(g.paused ? { t: 'bonus', op: 'planet' } : data);
    }
    if (!this.live) return;
    if (q.call && q.call.seq !== this.lastCall) {
      this.lastCall = q.call.seq;
      m.apoc.radioLine(q.call.i);
    }
    if (this.t >= this.saveAt) {
      this.save();
      this.saveAt = this.t + 5;
    }
    if (g.z) g.z.round = q.wave;
    g.net.tick(dt);
  }
  draw() {
    if (this.live && this.q) this.view.draw(this);
  }
  dispose() {
    window.removeEventListener('pagehide', this.onHide);
    this.save();
    this.live = false;
    this.view.dispose();
  }
  summon(i, heavy = false) {
    const q = this.q;
    if (q.mobs.length >= 22) return;
    let p = places[i].clone();
    if (heavy || this.mode === 211 || gap(p, vec(q.crew[0].n)) > 26) {
      const b = pilots(q)[q.serial % Math.max(1, pilots(q).length)] || q.crew[0];
      const up = vec(b.n),
        direction = vec(b.f).applyAxisAngle(up, Math.sin(q.serial * 3) * 1.8);
      p = up.multiplyScalar(0.86).addScaledVector(direction, 0.51).normalize();
    }
    q.mobs.push({
      id: q.serial++,
      n: p.toArray(),
      hp: heavy ? 360 : 60 + q.wave * 3,
      heavy,
      attack: this.t + 1,
    });
  }
  effect(a, b, kind) {
    const fx = this.q.fx;
    fx.push({ a: a.slice(), b: b.slice(), kind, end: this.t + 0.24 });
    if (fx.length > 20) fx.shift();
  }
  hit(mob, b, amount) {
    if (mob.hp <= 0) return;
    mob.hp -= amount;
    if (mob.hp > 0) return;
    const c = this.q.city;
    b.ko++;
    b.xp += 2;
    c.gold += 8;
    c.medals++;
    if (b.genes.includes(5)) b.shield = this.t + 0.9;
    if (b.mut.includes(2)) b.hp = Math.min(b.life, b.hp + 18);
    if (mob.heavy) {
      c.fallen++;
      this.note('The mayor dropped eight coins and a resignation letter.');
    }
  }
  shoot(b, source = b) {
    const { q, t } = this;
    if (b.fire > t) return;
    const n = vec(source.n),
      d = vec(source.f),
      mut = b.mut,
      genes = b.genes;
    b.fire = t + (b.gear === 10 ? 0.16 : 0.33);
    const targets = q.mobs
      .filter((x) => x.hp > 0)
      .map((x) => [x, gap(n, vec(x.n)), d.dot(vec(x.n).projectOnPlane(n).normalize())])
      .filter(([, l, a]) => l < 22 && (l < 4 || a > 0.35))
      .sort((a, b) => a[1] - b[1]);
    const target = targets[0]?.[0];
    const end = target?.n || n.clone().multiplyScalar(0.74).addScaledVector(d, 0.68).normalize().toArray();
    this.effect(source.n, end, b.gear % 4);
    b.limb = t + 0.32;
    if ((mut.includes(3) || genes.includes(6)) && target && !(b.callAt > t)) {
      b.callAt = t + 4;
      q.minions ??= [];
      q.minions.push({ id: b.id, n: b.n, end: t + 4 });
    }
    const splash = genes.includes(3) || b.gear === 14 || mut.includes(3);
    for (const [x, l] of targets.slice(0, splash ? 3 : 1)) {
      const power =
        26 +
        (b.gear % 5) * 4 +
        (genes.includes(4) && l < 6 ? 20 : 0) +
        (mut.includes(1) ? 28 : 0) +
        (this.mode === 212 ? 45 : 0);
      this.hit(x, b, power);
      if (genes.includes(8)) x.slow = t + 2.5;
      if (genes.includes(7)) x.n = vec(x.n).lerp(n, -0.15).normalize().toArray();
      if (genes.includes(2) && b.ride) x.n = vec(x.n).lerp(n, 0.38).normalize().toArray();
      if (genes.includes(9))
        for (const [j, town] of q.city.towns.entries())
          if (town.side === 1 && gap(n, places[j]) < 7)
            town.life = Math.min(120 + town.rank * 60, town.life + 2);
      if (genes.includes(1) && targets[1]) this.hit(targets[1][0], b, 12);
      if (genes.includes(4)) b.hp = Math.min(b.life, b.hp + 2);
    }
    const [range, i] = nearby(
      n,
      places.map((p, j) => (q.city.towns[j].side === 2 ? p : n.clone().negate())),
    );
    if (range < 9 && this.mode !== 211) {
      const o = q.city.towns[i];
      o.life -= this.mode === 212 ? 42 : 22;
      this.effect(source.n, places[i].toArray(), 2);
      if (o.life <= 0) this.ruin(i);
    }
  }
  ruin(i) {
    const { q, t } = this,
      c = q.city,
      o = c.towns[i];
    if (!o.side) return;
    c.gold += 25;
    if (!c.trophies.includes(i)) c.trophies.push(i);
    c.headlines.push(i);
    c.headlines = c.headlines.slice(-8);
    this.call(4);
    q.links.push({ i, time: t + 1.5, kind: o.kind });
    o.side = 0;
    o.rank = o.life = 0;
    q.incident++;
    this.note(district[i] + ' fell. Business is exploding.');
  }
  cascade() {
    const { q, t } = this;
    for (const e of q.links.filter((e) => e.time <= t)) {
      const i = e.i,
        p = places[i];
      if (e.kind === 1) q.city.gold += 35;
      if (e.kind === 5 || e.kind === 3) for (let k = 0; k < 4; k++) this.summon(i);
      for (const [j, o] of q.city.towns.entries()) {
        if (!o.side || j === i || gap(p, places[j]) > 19) continue;
        this.effect(p.toArray(), places[j].toArray(), 1);
        if (e.kind === 0) o.black = 4;
        if (e.kind === 2 || e.kind === 4) {
          o.life -= 90;
          if (o.life <= 0 && j !== 0) this.ruin(j);
        }
        if (e.kind === 1) o.stock = Math.min(80, o.stock + 8);
      }
    }
    q.links = q.links.filter((e) => e.time > t);
  }
  interact(b, i, d) {
    const { q, t, mode } = this,
      c = q.city,
      o = c.towns[i];
    if (b.use > t) return;
    b.use = t + 0.35;
    if (b.dead) {
      if (i === 0 && d < 5 && mode !== 211) {
        b.dead = false;
        b.hp = b.life = 100;
        return this.note('Cured. Still hungry.');
      }
      if (b.mut.includes(b.tool) || b.xp < 3)
        return this.note('Choose an unlearned mutation. Each costs 3 DNA.');
      b.xp -= 3;
      b.mut.push(b.tool);
      if (b.tool === 4) {
        b.hp += 70;
        b.life += 70;
      }
      return this.note('Evolved • ' + mutations[b.tool]);
    }
    if (d > 5) return this.note('Get within 5 m of a district beacon.');
    if (mode === 207 || mode === 208) {
      if (i === q.target && b.ride) {
        q.legs++;
        c.route++;
        this.call(q.legs % 2 ? 11 : 16);
        c.gold += 40;
        q.target = route[c.route % route.length];
        this.note('Parcel delivered • next ' + district[q.target]);
        this.save();
        return;
      }
      if (i === q.target) return this.note('K to board. Parcels require wheels.');
    }
    if (mode === 209 || mode === 210) {
      if (i === 0 && q.bank > 0) {
        c.gold += q.bank;
        c.vault += q.legs;
        this.save();
        return this.m.end('Cashed out • $' + q.bank);
      }
      if (i === q.target) {
        q.legs++;
        this.call(9);
        q.bank += 50 + q.legs * 12;
        q.alarm += 3;
        q.target = 1 + ((i * 5 + q.legs) % 13);
        if (i === q.target) q.target = i === 13 ? 1 : i + 1;
        this.note('Vault cracked. $' + q.bank + ' at risk. Bank at Clubhouse.');
        return;
      }
    }
    if (o.side === 2) return this.note('H to dismantle the rival building.');
    if (i === 1 && b.part < 100 && c.gold >= 10) {
      c.gold -= 10;
      b.part = 100;
      return this.note('Wheels reattached. Warranty void.');
    }
    if (o.side === 1 && o.kind === 1 && b.tool === 1) {
      if (c.gold >= 10) {
        c.gold -= 10;
        o.stock = Math.min(80, o.stock + 16);
        o.mood = Math.min(100, o.mood + 14);
        o.price = (o.price % 8) + 1;
      }
      return this.note('Stock ' + o.stock + ' • $' + o.price + ' • satisfaction ' + o.mood + '%');
    }
    if (!build(c, i, 1, b.tool)) return this.note('Upgrade needs $' + (25 + 15 * o.rank) + ' • max level 5');
    this.note(district[i] + ' • ' + shops[b.tool] + ' level ' + o.rank);
    this.save();
  }

  advance(dt) {
    const { q, t, mode, m, g } = this,
      c = q.city,
      mech = mode === 212,
      pilot = q.crew[0],
      alive = new Set(m.list.map(([id]) => id));
    q.ticked = true;
    const finish = (s, won = true) => {
      this.save();
      m.end(s, won ? undefined : -1);
    };
    for (const b of Object.values(q.crew)) {
      if (!alive.has(b.id)) {
        delete q.crew[b.id];
        continue;
      }
      if (b.hp <= 0) {
        if (t < b.respawn) continue;
        Object.assign(b, start(home(mode)), { hp: b.life, dead: m.z, ride: false });
      }
      const u = this.inputs[b.id],
        a = u && u.until >= t ? u : {},
        k = a.buttons || 0;
      if (u) u.buttons = 0;
      const body = mech ? pilot : b;
      const [d, i] = nearby(vec(body.n), places);
      if (k & 2) b.tool = (b.tool + 1) % 6;
      if (k & 4 && !mech) b.ride = !b.ride;
      if (k & 16 && b.ride && i === 1 && d < 5) {
        b.kit = (b.kit + 1) % 12;
        c.garage = b.kit;
        this.note('Garage • Ride ' + (b.kit + 1));
      } else if (k & 16) b.gear = (b.gear + 1) % 15;
      if (k & 32 && q.bank > 0) {
        b.returning = !b.returning;
      } else if (k & 32) {
        b.genes = [...b.genes.slice(-2), ((b.genes.at(-1) || 0) + 1) % 10];
        this.note('Spliced ' + b.genes.map((j) => families[j]).join(' + '));
      }
      if (k & 8 && (!body.h || (b.mut.includes(5) && body.h < 3)))
        body.v = mech ? 14 : b.genes.includes(0) ? 12 : 10;
      if (k & 1) {
        this.interact(b, i, d);
        if (g.state !== 'play') return;
      }
      if (!mech || b === pilot) {
        const speed = b.ride ? 10 + b.part * 0.112 : mech ? 11 : b.mut.includes(0) ? 13 : 8;
        b.speed += ((a.y || 0) * speed - b.speed) * Math.min(1, dt * (b.ride ? 4 : 10));
        travel(b, -(a.x || 0) * dt * 2.6, dt * b.speed, dt);
      } else {
        b.n = pilot.n;
        b.f = pilot.f;
        b.h = pilot.h;
      }
      if (mech && b !== pilot) b.aim = Math.max(-1.6, Math.min(1.6, (b.aim || 0) - (a.x || 0) * dt * 2.4));
      if (a.fire)
        this.shoot(
          b,
          b.aim ? { ...body, f: vec(body.f).applyAxisAngle(vec(body.n), b.aim).toArray() } : body,
        );
      if (b.ride && Math.abs(b.speed) > 8 && b.h < 1)
        for (const mob of q.mobs)
          if (mob.hp > 0 && gap(vec(b.n), vec(mob.n)) < 2) {
            this.hit(mob, b, 100);
            b.part = Math.max(0, b.part - 3);
          }
      if (mech && b.limb > t && b.id % 3 === 1) pilot.shield = t + 0.4;
    }
    if (t >= q.market) {
      economy(c);
      q.market = t + 10;
    }
    this.cascade();
    if (!q.left && !q.mobs.length && q.next === null) q.next = t + 4;
    if (q.next != null && t >= q.next) {
      q.wave++;
      if (q.wave === 1) this.call(mech ? 7 : 0);
      else if (q.wave % 3 === 0) this.call(mech ? 15 : 8);
      q.left = Math.min(40, (m.z ? 5 : 2) + q.wave + q.alarm + alive.size);
      q.next = null;
      q.open = t;
      this.note(
        q.wave % 3 === 0
          ? 'Mayor inbound. He has veto power.'
          : 'Wave ' + q.wave + ' • ' + q.left + ' uninvited guests',
      );
    }
    if (q.left && t >= q.open && q.mobs.length < 22) {
      this.summon((q.serial * 7 + q.wave) % 14, q.left === 1 && q.wave % 3 === 0);
      q.left--;
      q.open = t + (m.z ? 0.43 : 0.75);
    }
    const team = pilots(q);
    for (const minion of q.minions || []) {
      const mob = q.mobs.find((x) => x.hp > 0);
      if (!mob || !q.crew[minion.id]) continue;
      const n = vec(minion.n),
        dst = vec(mob.n);
      minion.n = n
        .lerp(dst, dt * 3)
        .normalize()
        .toArray();
      if (gap(n, dst) < 1.4 && !(minion.next > t)) {
        this.hit(mob, q.crew[minion.id], 40);
        minion.next = t + 0.5;
      }
    }
    q.minions = q.minions?.filter((x) => x.end > t);
    for (const x of q.mobs) {
      if (!team.length || x.hp <= 0) continue;
      const n = vec(x.n),
        [dist, j] = nearby(
          n,
          team.map((b) => vec(b.n)),
        ),
        target = team[j],
        p = vec(target.n);
      const dir = p.projectOnPlane(n).normalize();
      if (dir.lengthSq() < 0.1) dir.copy(vec(target.f));
      x.f = dir.toArray();
      if (dist > 1.45)
        x.n = n
          .addScaledVector(dir, dt * (x.slow > t ? 0.05 : 0.135 + Math.min(0.16, q.wave * 0.012)))
          .normalize()
          .toArray();
      else if (t > x.attack && target.h < 1.7) {
        x.attack = t + 1.3;
        if (g.god || target.shield > t) continue;
        if (target.ride && target.part > 0) {
          target.part = Math.max(0, target.part - 12);
          if (target.part === 0) this.call(3);
          continue;
        }
        target.hp = Math.max(0, target.hp - (x.heavy ? 25 : 9));
        if (!target.hp) {
          target.respawn = t + 3;
          this.note(m.z ? 'Reanimating in 3 seconds' : 'Ambulance en route');
        }
      }
    }
    if (t >= (q.defend || 0)) {
      q.defend = t + 1;
      for (const [i, o] of c.towns.entries()) {
        if (o.side !== 1 || o.black) continue;
        if (o.kind === 2 || o.kind === 4) {
          const mob = q.mobs.find((x) => gap(vec(x.n), places[i]) < (o.kind === 2 ? 13 : 7));
          if (mob) {
            this.effect(places[i].toArray(), mob.n, 3);
            this.hit(mob, pilot, 20 * o.rank);
          }
        }
        if (o.kind === 3)
          for (const b of team) if (gap(vec(b.n), places[i]) < 6) b.hp = Math.min(b.life, b.hp + 8 * o.rank);
      }
    }
    q.mobs = q.mobs.filter((x) => x.hp > 0);
    q.fx = q.fx.filter((x) => x.end > t);
    const owned = c.towns.filter((x) => x.side === 1).length;
    if (mode <= 206) {
      const options = places.map((v, i) => [i, gap(vec(pilot.n), v)]).filter(([i]) => c.towns[i].side !== 1);
      q.target = options.sort((a, b) => a[1] - b[1])[0]?.[0] ?? 0;
      if (owned >= 7 && (mode === 205 ? t > 10 : q.wave >= 5 && !q.left && !q.mobs.length))
        return finish('Seven districts • Planet champions');
    }
    if ((mode === 207 || mode === 208) && q.legs >= 8) return finish('Lunch delivered • Still warm');
    if ((mode === 209 || mode === 210) && !team.length) return finish('Busted • Vault loot lost', false);
    if (mode === 211 && team.some((b) => b.mut.length >= 3 && b.ko >= 10))
      return finish('Natural selection • Undead win');
    if (mech && c.towns[6].side !== 2) return finish('Citadel down • One enormous high five');
  }
  recap() {
    const { q, m } = this,
      b = q.crew[m.id];
    this.save();
    this.live = false;
    this.view.dispose();
    document.getElementById('ovS').textContent = [
      runs[this.mode - 205][0],
      b.ko + ' KOs',
      q.legs + ' stops',
      q.city.towns.filter((o) => o.side === 1).length + ' districts',
      '$' + q.city.gold,
    ].join(' • ');
  }
}
export { mutations };
