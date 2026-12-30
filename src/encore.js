import { Vector3 as V, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three';
import { shape, group, mint, gold, red, black, white } from './tour.js';
import { Tow } from './tow.js';
import { bases, places } from './leagueData.js';
import { civic } from './civic.js';
import { TRACK_TITLES, getTrackData } from './voiceBank.js';

const weather = [
  'Sideways rain',
  'Lift strike',
  'Hail alley',
  'Slow zone',
  'Black ice',
  'Money storm',
  'Magnet poles',
  'Meteor shower',
  'Super springs',
  'Eye of the storm',
  'Crosscourt gusts',
  'Time fracture',
];
const scenes = [
  'Eviction notice',
  'Getaway granny',
  'Aisle nine',
  'Moonlifting',
  'Parking appeal',
  'Flight risk',
  'Gravity bill',
  'Family meeting',
  'Air supply',
  'Take a number',
  'At the line',
  'Cut the credits',
  'The service fee',
  'Home again',
];
const maps = [5, 12, 2, 9, 8, 0, 10, 1, 7, 13, 6, 14, 3];
const tasks = [
  'Post notices',
  'Collect rocket fuel',
  'Scan groceries',
  'Recover moon rocks',
  'Pay the meters',
  'Free the flock',
  'Reboot gravity',
  'Short the circuit',
  'Open the valves',
  'Stamp permits',
  'Charge the rim',
  'Rescue the cast',
  'Pull the plugs',
];
const hubs = [
  [0, -64],
  [62, 0],
  [0, 65],
  [-63, 0],
];
const shops = ['Firehouse', 'Vinyl club', 'Haunted diner', 'Launch pad'];
const colors = ['#ff4627', '#d38bff', '#5cf59c', '#ffe42c'];
const distance = (p, [x, z]) => Math.hypot(p.x - x, p.z - z);
const nearest = (p) => hubs.findIndex((h) => distance(p, h) < 6);
const library = new WeakMap();
const activeCity = (r) => r === 155 || r === 156;
const clampLevel = (n) => (Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0);
const worldKey = (r) => (r === 156 ? 'graveyard' : 'boulevard');
export const Encore = {
  ...Tow,
  weatherName() {
    return weather[this.s.why.front] || '';
  },
  triggerWeather() {
    const q = this.s.why;
    q.front = (q.front ?? -1) + 1 + Math.floor(Math.random() * 11);
    q.front %= weather.length;
    q.stormAt = this.t;
    q.nextPulse = this.t + 0.6;
  },
  weatherTick(dt) {
    const { t, g, s, m } = this,
      q = s.why,
      n = q.front,
      p = g.player;
    if (n == null || q.until <= t) {
      if (this.rain) this.rain.visible = false;
      return;
    }
    if (!this.rain) {
      const a = new Float32Array(420 * 3);
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(a, 3));
      this.rain = new Points(
        geo,
        new PointsMaterial({ size: 0.16, color: mint, transparent: true, opacity: 0.83 }),
      );
      this.rain.frustumCulled = false;
      this.world.add(this.rain);
    }
    this.rain.visible = !g.save.calm;
    if (this.rain.visible) {
      const attr = this.rain.geometry.attributes.position;
      this.rain.material.color.set(colors[n % 4]);
      for (let i = 0; i < attr.count; i++) {
        const y = 22 - ((t * (5 + (n % 4)) + i * 0.941) % 22);
        attr.setXYZ(
          i,
          ((i * 17.21) % 36) - 18 + (y - 10) * Math.sin(n) * 0.4,
          y - 2,
          ((i * 9.631) % 38) - 19,
        );
      }
      attr.needsUpdate = true;
      this.rain.position.copy(p.pos);
    }
    if (p.hp > 0) {
      if (n === 0) p.vel.x += dt * 17;
      if (n === 3) p.vel.multiplyScalar(Math.exp(-dt * 2));
      if (n === 4 && p.ground) {
        p.vel.z -= dt * 12;
        p.vel.x += dt * 5;
      }
      if (n === 6) p.vel.x += dt * (p.pos.x > 0 ? -21 : 21);
      if (n === 8 && p.ground) p.vel.y = 17;
      if (n === 9) {
        p.vel.x += dt * p.pos.z * 0.6;
        p.vel.z -= dt * p.pos.x * 0.6;
      }
      if (n === 10) p.vel.z += dt * 18 * Math.sin(t * 1.6);
    }
    if (!m.host || t < q.nextPulse) return;
    q.nextPulse = t + 1.8;
    for (const [id, a] of m.list) {
      if (n === 1) this.signal('lift', { to: id, v: 16 });
      if (n === 2) this.warn('freeze', a.pos, 3.8, 1.2, 14);
      if (n === 5) m.s.players[id].cash += 12;
      if (n === 7) this.warn('piano', a.pos, 4.1, 1.1, 22);
      if (n === 11 && a.hp > 0) {
        const u = m.s.players[id],
          prev = u.rewind;
        u.rewind = a.pos.toArray();
        if (prev) m.emit('warp', { to: id, at: prev });
      }
    }
  },
  beginEncore() {
    const { s, mode: r, m } = this,
      q = s.why;
    q.station = 0;
    q.nextAuto = 26;
    q.chapter = 0;
    q.cue = 0;
    q.introAt = 0;
    q.transfer = 0;
    q.announced = false;
    if (activeCity(r)) {
      this.newCargo();
      const save = this.stats[worldKey(r)] || {};
      q.blocks = Array.from({ length: 4 }, (_, i) => clampLevel(save.blocks?.[i]));
      q.jobs = Number.isSafeInteger(save.jobs) && save.jobs >= 0 ? save.jobs : 0;
      q.nextRent = 20;
      q.incident = -1;
      q.rescue = 0;
      q.sirenAt = 32;
      q.dispatch = 0;
      for (const u of Object.values(m.s.players)) {
        u.parcel = -1;
        u.destination = -1;
        u.paid = 0;
      }
    } else this.setMission();
  },
  setMission() {
    const q = this.s.why;
    q.team = 0;
    q.need = 2 + (q.chapter % 3);
    q.chief = q.chapter;
    q.bossDown = false;
    q.announced = false;
    q.transfer = 0;
    q.introAt = this.t;
    q.spawn = this.t + 6;
    q.nextAuto = this.t + 22;
    this.nextBeacon();
  },
  nextBeacon() {
    const q = this.s.why;
    const a = ((q.team * 3 + q.chapter) * Math.PI) / 4;
    q.x = Math.round(6 * Math.cos(a));
    q.z = Math.round(9 * Math.sin(a));
    q.icon = (q.chapter + q.team) % 20;
    if (q.team >= q.need) q.icon = -1;
  },
  buildEncore() {
    this.rain = null;
    if (!activeCity(this.mode) && ![189, 190].includes(this.mode)) return;
    this.buildCargo();
    this.boroughs = hubs.map(([x, z], i) => {
      const anchor = group(this.world, x, 0, z);
      anchor.rotation.y = Math.atan2(-x, -z);
      const building = civic(i);
      building.root.position.z = -8;
      anchor.add(building.root);
      this.streetSign(anchor, shops[i].toUpperCase(), 0, 9, -3, 0, colors[i]);
      const pad = shape(anchor, colors[i], 0, 0.18, 0, 8, 0.4, 8, 2);
      pad.rotation.x = Math.PI / 2;
      const stars = [];
      for (const side of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          const height = 4 + ((i * 3 + k * 7) % 10);
          shape(anchor, k % 2 ? black : '#344262', side * 10, height / 2, 4 * k, 5, height, 3.9);
          shape(anchor, colors[i], side * 7.48, height - 1, 4 * k, 0.1, 0.38, 3.85);
          shape(anchor, colors[i], side * 7.48, 2, 4 * k, 0.15, 1.4, 2.6);
        }
      }
      for (let j = 0; j < 4; j++) stars.push(shape(anchor, gold, j * 1.4 - 2.1, 4, -3, 0.75, 0.75, 0.75, 1));
      const road = group(anchor, 0, 0.05, 25);
      shape(road, '#202035', 0, 0, 0, 12, 0.035, 58);
      for (let k = -8; k <= 8; k++) shape(road, white, 0, 0.04, k * 3, 0.18, 0.04, 1.55);
      for (const side of [-1, 1])
        for (let j = -3; j <= 3; j++) {
          shape(road, black, 5.5 * side, 2, j * 8, 0.2, 4, 0.2);
          shape(road, colors[i], 5.5 * side, 4, j * 8, 0.72, 0.7, 0.72, 1);
        }
      return { anchor, building, pad, stars };
    });
  },
  blockCollision(p, v, radius) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = hubs[i],
        a = Math.atan2(-x, -z),
        cs = Math.cos(a),
        sn = Math.sin(a);
      let dx = (p.x - x) * cs - (p.z - z) * sn,
        dz = (p.z - z) * cs + (p.x - x) * sn;
      if (Math.abs(dx) > 15 || dz > 25 || dz < -14) continue;
      for (const [X, Z, w, h] of [
        [0, -8, 3.6, 3],
        [-10, 10, 2.5, 12],
        [10, 10, 2.5, 12],
      ]) {
        const l = w + radius - Math.abs(dx - X),
          f = h + radius - Math.abs(dz - Z);
        if (l <= 0 || f <= 0) continue;
        const nx = l < f ? Math.sign(dx - X) || 1 : 0,
          nz = l < f ? 0 : Math.sign(dz - Z) || 1;
        const normal = new V(cs * nx + sn * nz, 0, -sn * nx + cs * nz);
        p.addScaledVector(normal, Math.min(l, f));
        if (v) v.addScaledVector(normal, -Math.min(0, v.dot(normal)) * 1.45);
        return true;
      }
    }
    return false;
  },
  saveBlocks() {
    if (!this.m.host) return;
    const q = this.s.why;
    this.stats[worldKey(this.mode)] = { blocks: q.blocks.slice(), jobs: q.jobs };
    this.saveMetro();
    this.g.persist();
  },
  encoreKill(c, id, boss) {
    const q = this.s.why;
    if (boss != null) q.bossDown = true;
    if (q.blocks && q.incident >= 0 && distance(c.pos, hubs[q.incident]) < 17) this.rescueBlock(id);
  },
  rescueBlock(id) {
    const q = this.s.why,
      i = q.incident,
      u = this.m.s.players[id];
    if (i < 0 || ++q.rescue < 4) return;
    q.incident = -1;
    if (u) u.cash += 120;
    this.signal('heal', { n: 40 });
    this.say('Block saved', shops[i]);
    this.saveBlocks();
  },
  encoreUse(id, arm) {
    const { m, s, mode: r, t } = this,
      q = s.why,
      u = m.s.players[id],
      p = this.who(id).pos;
    if (!q.blocks) {
      if (q.team < q.need && distance(p, [q.x, q.z]) < 3.8) {
        q.team++;
        u.cash += 40;
        u.points += 3;
        switch (q.chapter) {
          case 0:
            this.object('wall', p.clone(), id, 9);
            break;
          case 1:
            this.signal('lift', { to: id, v: 19 });
            break;
          case 2:
            this.signal('heal', { n: 35 });
            break;
          case 3:
            this.object('pad', p.clone(), id, 24);
            break;
          case 4:
            for (const player of Object.values(m.s.players)) player.cash += 80;
            break;
          case 5:
            for (const enemy of this.g.clowns) if (!enemy.dead) enemy.kick.y += 17;
            break;
          case 6:
            this.signal('lift', { v: 13 });
            this.object('hoop', p.clone(), id, 16);
            break;
          case 7:
            s.armor = 0;
            for (const enemy of this.g.clowns) enemy.stun = 3;
            break;
          case 8:
            for (const enemy of this.g.clowns)
              enemy.kick.addScaledVector(enemy.pos.clone().sub(p).normalize(), 24);
            break;
          case 9:
            this.object('fence', p.clone(), id, 22);
            break;
          case 10:
            this.object('turret', p.clone(), id, 14);
            break;
          case 11:
            for (const player of Object.values(m.s.players)) {
              player.gift = 10;
              player.expire = t + 12;
            }
            break;
          case 12:
            s.armor = 0;
            q.until = t;
            this.signal('heal', { n: 18 });
            break;
        }
        this.signal('flash', { pos: p.toArray(), r: 4, color: mint });
        this.nextBeacon();
      }
      return;
    }
    if (s.seats.includes(id)) return this.boardFleet(id);
    if (distance(p, [0, 18]) < 3 && q.jobs > 0) {
      this.saveBlocks();
      return this.finish('Night bus • ' + q.jobs + ' deliveries');
    }
    const i = nearest(p);
    if (i < 0) return this.wrongAction(id, arm);
    if (q.incident === i) {
      if (t < (u.repair || 0)) return;
      u.repair = t + 1.8;
      this.rescueBlock(id);
      return;
    }
    if (u.destination === i) {
      const profit = 85 + 15 * q.blocks[i];
      q.jobs++;
      u.paid++;
      u.cash += profit;
      u.points += 4;
      q.blocks[i] = Math.min(4, q.blocks[i] + 1);
      u.parcel = u.destination = -1;
      if (i === 0) this.signal('heal', { n: 50 });
      if (i === 1) {
        q.station = (q.station + 1) % 2;
        this.say('Now spinning', TRACK_TITLES[q.station]);
      }
      if (i === 2)
        for (const v of Object.values(m.s.players)) {
          v.gift = 10;
          v.expire = t + 20;
        }
      if (i === 3) this.signal('lift', { v: 24 });
      this.signal('flash', { pos: p.toArray(), color: gold, r: 7 });
      this.saveBlocks();
      return;
    }
    if (u.parcel >= 0) return this.say('Still in transit', shops[u.destination]);
    u.parcel = i;
    u.destination = (i + 1 + ((q.jobs + id) % 3)) % 4;
    this.say(shops[i], 'Deliver to ' + shops[u.destination]);
  },
  encoreHUD() {
    const { s, me: u, g, t } = this,
      q = s.why,
      p = g.player.pos;
    if (q.blocks) {
      const i = nearest(p),
        target =
          u.destination >= 0
            ? u.destination
            : q.incident >= 0
              ? q.incident
              : q.blocks.indexOf(Math.min(...q.blocks));
      const action = s.seats.includes(this.m.id)
        ? q.loads.some((a) => a.by === this.m.id)
          ? 'J throw • tow to center'
          : 'J hook crate • L exit'
        : i >= 0
          ? q.incident === i
            ? 'L repair ' + q.rescue + '/4'
            : u.destination === i
              ? 'L deliver'
              : 'L take job'
          : 'L drive / work';
      return [
        action,
        shops[target] + ' ' + Math.round(distance(p, hubs[target])) + 'm',
        q.jobs + ' drops',
        q.incident >= 0
          ? 'SOS ' + shops[q.incident] + ' ' + Math.ceil(q.expires - t) + 's'
          : q.jobs
            ? 'L at north train to leave'
            : '',
        q.until > t ? this.weatherName() : '',
      ]
        .filter(Boolean)
        .join(' • ');
    }
    return [
      'Act ' + (q.chapter + 1) + '/13',
      scenes[q.chapter],
      q.transfer
        ? 'Next stop in ' + Math.ceil(q.transfer - t)
        : q.team < q.need
          ? tasks[q.chapter] +
            ' ' +
            q.team +
            '/' +
            q.need +
            ' • L ' +
            Math.round(distance(p, [q.x, q.z])) +
            'm'
          : q.bossDown
            ? 'Clear the court'
            : this.chiefName(),
      q.until > t ? this.weatherName() : '',
    ]
      .filter(Boolean)
      .join(' • ');
  },
  encoreTick(dt) {
    const { m, t, g, s, mode: r } = this,
      q = s.why;
    if (q.blocks) {
      this.cargoTick(dt);
      const p = g.player.pos;
      if (!s.seats.includes(m.id)) this.blockCollision(p, g.player.vel, 0.4);
      this.boroughs.forEach(({ building, stars, pad }, i) => {
        building.tick(g.save.calm ? 0 : t);
        stars.forEach((star, k) => (star.visible = q.blocks[i] > k));
        pad.scale.setScalar(q.incident === i ? 9 + Math.sin(6 * t) : 8);
      });
      const target =
        this.me.destination >= 0
          ? this.me.destination
          : q.incident >= 0
            ? q.incident
            : q.blocks.indexOf(Math.min(...q.blocks));
      const [x, z] = hubs[target];
      this.dispatch.position.set(x, 0.45, z);
    } else if (q.transfer || t < q.introAt + 5) {
      g.player.hp = Math.max(g.player.hp, Math.min(90, g.player.max));
    }
    if (!m.host) return;
    if (t >= q.nextAuto && !q.transfer) {
      const live = m.list.filter(([, p]) => p.hp > 0);
      if (live.length) this.pressWhy(live[Math.floor(Math.random() * live.length)][0]);
      q.nextAuto = t + 32;
    }
    if (q.blocks) {
      if (!m.z && g.clock < 30) g.clock = 1200;
      if (t >= q.nextRent) {
        q.nextRent = t + 20;
        for (const u of Object.values(m.s.players)) u.cash += q.blocks.reduce((a, b) => a + 5 * b, 0);
      }
      if (q.incident < 0 && t >= q.sirenAt) {
        q.incident = q.dispatch++ % 4;
        q.expires = t + 42;
        q.sirenAt = t + 72;
        q.rescue = 0;
        const [x, z] = hubs[q.incident];
        for (let j = -2; j <= 2; j++)
          if (g.clowns.length < 26) g.spawn(j === 0 ? 'brute' : 'runner', new V(x + j * 1.7, 1, z + 2));
        this.say(shops[q.incident] + ' needs help', 'Clear the mob or repair four times with L');
      }
      if (q.incident >= 0 && t >= q.expires) {
        q.blocks[q.incident] = Math.max(0, q.blocks[q.incident] - 1);
        this.say('Closed for repairs', shops[q.incident]);
        q.incident = -1;
        this.saveBlocks();
      }
      if (t >= q.show) {
        this.signal('radio', { i: q.voice++ % 36 });
        q.show = t + 18;
      }
      return;
    }
    if (!q.announced) {
      q.announced = true;
      this.signal('scene', { index: q.chapter });
    }
    if (m.z && g.z.wait > 0) {
      if (g.z.round === 0 && t < 5) g.z.wait = 1;
      if (g.z.round === q.chapter + 1 && g.z.left === 0) g.z.wait = 6;
    }
    if (!m.z && !q.bossDown && t >= q.spawn && s.raid < 0 && (!g.boss || g.boss.dead)) {
      s.boss = 24 + (q.chief % 6);
      g.spawnBoss();
      q.spawn = t + 7;
    }
    if (!q.transfer && q.team >= q.need && q.bossDown && (!m.z || (g.z.wait > 0 && g.z.left === 0))) {
      q.transfer = t + 5;
      this.signal('heal', { n: 75 });
      this.signal('honor', { title: 'Moon Heist • ' + scenes[q.chapter] });
      if (q.chapter === 12) this.signal('scene', { index: 13 });
    }
    if (!q.transfer || q.transfer > t) return;
    if (q.chapter === 12) return this.finish('Moon returned • Keep the toaster');
    q.chapter++;
    this.setMission();
    Object.assign(s, {
      place: maps[q.chapter],
      raid: -1,
      boss: 24 + (q.chapter % 6),
      engine: null,
      stress: {},
      pillars: {},
      broken: [],
      falls: {},
      objects: [],
      alerts: [],
      seats: [],
      armor: 0,
    });
    m.s.map = bases[s.place];
    m.setupMap();
    for (const [id] of m.list) m.emit('warp', { to: id, at: [id - 3, 2, 6] });
    if (m.z) g.z.wait = 5.6;
    else g.clock = 1200;
  },
  sceneCamera(cam, title) {
    const { s, t, g } = this,
      q = s.why;
    if (!q || g.save.calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (g.input.down('fire') || g.input.down('bonus') || g.input.move().some((n) => Math.abs(n) > 0.1))
      this.skipAct = q.chapter;
    const transition = q.transfer > t;
    if (this.skipAct === q.chapter || (!transition && t - q.introAt >= 4.6)) return false;
    const f = transition ? 1 - (q.transfer - t) / 5 : (t - q.introAt) / 4.6;
    const side = q.chapter % 2 ? 1 : -1;
    if (transition) {
      cam.position.set(8 * Math.cos(f * 3), 4 + f * 11, 7 * Math.sin(f * 3));
      cam.lookAt(0, 1, 0);
    } else {
      cam.position.set(side * 8 * Math.sin((f - 0.5) * 2.8), 5 + Math.sin(f * 3) * 3, -7 + f * 8);
      cam.lookAt(0, 3.5, -16);
    }
    cam.updateMatrixWorld();
    title.hidden = false;
    title.textContent =
      (transition
        ? q.chapter === 12
          ? 'HOME AGAIN'
          : 'Next • ' + places[maps[q.chapter + 1]]
        : 'ACT ' + (q.chapter + 1) + ' • ' + scenes[q.chapter]) +
      '   /   ' +
      (this.dialogue && this.expires > t ? this.dialogue : tasks[q.chapter]);
    return true;
  },
  jukebox(audio) {
    const q = this.s.why,
      i = q.blocks ? q.station : q.chapter % 2,
      ctx = audio.ctx;
    if (this.recordIndex === i) {
      if (this.recordGain)
        this.recordGain.gain.setTargetAtTime(this.expires > this.t ? 0.14 : 0.52, ctx.currentTime, 0.12);
      return;
    }
    this.stopRecord();
    this.recordIndex = i;
    audio.playMusic(null);
    if (!library.has(ctx)) library.set(ctx, []);
    const buffers = library.get(ctx),
      token = (this.recordToken = {});
    buffers[i] ??= getTrackData(i).then((data) => {
      if (!data) throw new Error('missing track');
      return ctx.decodeAudioData(Uint8Array.from(atob(data), (v) => v.charCodeAt(0)).buffer);
    });
    buffers[i]
      .then((clip) => {
        if (this.recordToken !== token) return;
        const source = (this.recordSource = ctx.createBufferSource()),
          gain = (this.recordGain = ctx.createGain());
        source.buffer = clip;
        source.loop = true;
        gain.gain.value = 0.18;
        source.connect(gain).connect(audio.musicBus);
        source.start(0, this.t % clip.duration);
      })
      .catch(() => {
        if (this.recordToken === token) audio.playMusic('bigtop');
      });
  },
  stopRecord() {
    this.recordToken = null;
    this.recordIndex = -1;
    this.recordSource?.stop();
    this.recordSource?.disconnect();
    this.recordGain?.disconnect();
    this.recordSource = this.recordGain = null;
  },
};
