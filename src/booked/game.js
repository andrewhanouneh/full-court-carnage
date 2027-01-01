import { Orbit } from '../orbit.js';
import { isBot } from '../botKit.js';
import { BookedSim, newCourt, readMemory, saveMemory } from './court.js';
import { buttons } from './floor.js';
import { View, recap } from './view.js';
import { Highlights } from './highlights.js';

function intent(I, hud) {
  const [x, forward] = I.move();
  const z = -forward;
  const tap = (key) => I.hit(key);
  return {
    x,
    z,
    aimX: x,
    aimZ: z,
    buttons: buttons({
      shoot: tap('bonus') || tap('fire'),
      pass: tap('change') || tap('reload'),
      trick: tap('job') || tap('slide'),
      act: tap('act') || tap('use') || tap('alt'),
      jump: tap('jump'),
    }),
    hold: I.down('act') || I.down('use') || I.down('alt'),
    again: !!hud.invited && (hud.accept || tap('change') || tap('reload')),
  };
}
const clockStep = 1 / 60;
function samePlayers(pair, m) {
  if (!pair || pair.mode !== m.apoc.mode || Date.now() > pair.expires || m.g.net.on !== pair.online) return false;
  return pair.people.every(([id, who]) => id === m.id || m.g.net.mates.get(id) === who);
}

export class BookGame extends Orbit {
  constructor(m) {
    super(m, View);
    this.highlights = new Highlights();
    const { g } = m;
    this.initialFree = g.input.free;
    g.input.free = true;
    this.pending = 0;
    this.angle = false;
    if (!m.host) {
      m.s.planet = newCourt(this.mode);
      return;
    }
    const { level, tactics } = g.net.bench.config;
    const memory = readMemory();
    // A private rematch invitation follows only the same seats in this room.
    memory.pair = samePlayers(g.bookPair, m) ? g.bookPair.pair : null;
    g.bookPair = null;
    let next = ((Math.random() * 2147483646) | 0) + 1;
    if (next === g.bookRound) next = next === 1 ? 2 : next - 1;
    g.bookRound = next;
    const roster = m.list.map(([id, v]) => ({ id, profile: isBot(v) ? v.bot : null }));
    const sim = (this.sim = new BookedSim(this.mode, roster, {
      post: g.net.post,
      level,
      tactic: tactics,
      memory,
      lastPlay: m.apoc.c.lastPlay,
      round: next,
    }));
    m.s.planet = sim.q;
    this.pilots = {
      replace(s, v) {
        s.substitute(v.id, v.bot);
      },
      direct(k) {
        sim.tactic = k;
      },
      rally(s, v) {
        if (!v || v.bot || v.left || s.q.finished) return false;
        s.rally = { id: v.id, team: v.team, until: s.q.t + 5.6 };
        v.called = s.q.t + 2.1;
        return true;
      },
    };
  }
  receive(id, msg) {
    if (!this.live || !this.m.host || !this.sim) return;
    this.sim.input(id, msg);
  }
  keepFinal() {
    // Guests can keep a horn the host has already confirmed. Never resolve
    // a pending shot, award an unconfirmed score or continue a live clock.
    const { q, m, g } = this;
    if (m.host || !q?.finished || !q.crew?.[m.id] || !Array.isArray(q.winners)) return false;
    if (g.state === 'over' && document.body.dataset.screen === 'over' && this.closedRoom) {
      this.hostLeft = true;
      this.closedRoom();
      return true;
    }
    if (this.live && g.state === 'play') {
      this.hostLeft = true;
      q.remember = null;
      q.paired = false;
      if (g.paused) g.resume();
      return true;
    }
    return false;
  }
  save() {
    if (!this.live || !this.sim || !this.q.finished || this.sim.saved) return;
    const m = this.m,
      memory = this.sim.memory;
    const pair = memory.pair;
    if (pair)
      this.g.bookPair = {
        pair,
        mode: this.mode,
        online: this.g.net.on,
        expires: Date.now() + 12 * 3600e3,
        people: m.list.map(([id, v]) => [id, id === m.id ? null : v]),
      };
    this.storageError = !saveMemory({ ...memory, pair: null });
    this.sim.saved = true;
  }
  tick(dt) {
    if (!this.live) return;
    const { g, m, q, sim, view } = this,
      I = g.input;
    if (this.hostLeft) {
      // Play out the confirmed scene locally, including the picture. The
      // normal end message may have arrived just before the channel closed.
      q.after = (q.after || 0) + dt;
      this.highlights.sample(q);
      if (q.after > (q.clock?.parade ? 5.06 : q.gym ? 4.52 : 3.87)) {
        if (!m.winner) m.event({ kind: 'end', winners: q.winners, text: q.result, finalShow: q });
        g.gameOver(q.winners.includes(m.id));
      }
      return;
    }
    if (I.hit('pause')) {
      g.pause();
      return;
    }
    const p = q?.crew?.[m.id];
    if (!q?.ticked || !p) {
      g.net.tick(dt);
      return;
    }
    this.ready = true;
    if (!g.paused && (I.hit('w14') || I.hit('whistle'))) view.hud.crossview?.toggle();
    if (!g.paused && (I.hit('dunk') || view.hud.swap)) {
      this.angle = !this.angle;
      view.hud.swap = false;
    }
    const data = { t: 'bonus', op: 'planet', round: q.round, ...(!g.paused && intent(I, view.hud)) };
    view.hud.accept = false;
    if (m.host) {
      for (const v of Object.values(q.crew)) {
        if (v.id !== m.id && !v.bot && !v.left && !g.net.mates.has(v.id)) sim.leave(v.id);
      }
      this.receive(m.id, data);
      sim.god = !!g.god;
      this.pending += Math.min(0.15, dt);
      while (this.pending + 1e-9 >= clockStep && !q.finished) {
        this.pending -= clockStep;
        sim.step(clockStep);
      }
      if (q.finished) {
        this.save();
        q.after = (q.after || 0) + dt;
        const invitation = q.remember && !q.paired;
        if (
          q.after >
          (invitation
            ? 8
            : q.paired
              ? Math.max(3.9, q.acceptedAt || 0)
              : q.clock?.parade
                ? 5.06
                : q.gym
                  ? 4.52
                  : 3.87)
        ) {
          m.end(q.result, -1, q.winners);
          return;
        }
      }
      m.s.t = q.t;
      m.s.planet = q;
    } else if (g.t >= this.sendAt || data.buttons || data.again || !!data.hold !== this.lastHold) {
      this.lastHold = !!data.hold;
      this.sendAt = g.t + 0.041;
      g.net.send(data);
    }
    this.highlights.sample(q);
    if (g.z) g.z.round = q.boss?.free?.wave ?? q.boss?.wave ?? q.wave;
    g.clock = q.time;
    if (q.finished) {
      g.stats.kills = p.kos;
      g.stats.makes = p.makes || 0;
      g.stats.att = p.attempts;
      g.stats.dunks = p.dunks || 0;
      g.stats.threes = p.threes || 0;
    }
    g.net.tick(dt);
  }
  recap() {
    if (!this.live) return;
    this.save();
    this.sim?.rule?.dispose?.();
    super.dispose();
    this.g.input.free = this.initialFree;
    this.reset = recap(this);
  }
  dispose() {
    if (this.live) {
      this.sim?.rule?.dispose?.();
      super.dispose();
      this.g.input.free = this.initialFree;
    }
    this.reset?.();
    this.reset = null;
  }
}
