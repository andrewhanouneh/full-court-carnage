import { DisasterPilots } from './disasterPilots.js'
import { fieldPad } from './disasterPad.js';
import { Orbit } from './orbit.js';
import { blueprint, valid } from './scrap.js';
import { cleanDesign } from './rigLinks.js';
import { loadCity, saveCity, snapshotCity } from './disasterSave.js';
import { makeState, Simulation, maskKeys } from './disasterSim.js';
import { fitIntent } from './fieldFit.js';
import { PostRun } from './postRun.js';
import { DisasterView } from './disasterView.js';
import { Replay } from './disasterReel.js';
import { Booth } from './disasterRadio.js';
import { team } from './disasterSpace.js';
import { readLoadout } from './disasterMenu.js';
export class Disaster extends Orbit {
  constructor(m) {
    super(m, DisasterView);
    const c = m.host ? m.apoc.c : readLoadout();
    this.slot = Number.isInteger(c.slot) && c.slot >= 0 && c.slot <= 2 ? c.slot : 0;
    this.initialFree = m.g.input.free;
    m.g.input.free = true;
    this.tv = new Replay();
    this.tv.focus = m.id;
    this.booth = new Booth(m);
    this.join = {
      kit: blueprint(),
      tool: c.arm,
      role: c.ghostJob,
      mutation: c.mutation,
      secret: c.forecast,
      pattern: c.pattern,
      hero: c.hero,
    };
    if (m.host) {
      const sim = (this.sim = new Simulation(
        this.mode,
        m.list.map(([i]) => i),
        m.apoc.c,
        loadCity(this.slot, false),
        1 + Math.floor(Math.random() * 2147483645),
      ));
      sim.input(m.id, { join: this.join, round: sim.q.round });
      this.pilots=new DisasterPilots(m.g.net.bench,sim)
      if (m.g.net.post?.contest) this.post = new PostRun(m.g.net.post);
      m.s.planet = sim.q;
    } else m.s.planet = makeState(this.mode, m.apoc.c);
  }
  receive(id, msg) {
    if (!this.m.host || !this.live || !this.sim) return;
    if (msg.round !== this.sim.q.round) return;
    this.sim.input(id, msg);
  }
  save() {
    const { m, q } = this;
    if (!this.live || !this.ready || !q?.ticked || !q.crew?.[m.id]?.signed) return;
    try {
      saveCity(this.slot, !m.host, snapshotCity(q));
      const b = q.crew[m.id],
        r = b.rig;
      if (r && valid(r) && (q.type === 'lab' || b.copy || b.edited))
        localStorage.setItem('why-wreck', JSON.stringify(cleanDesign(r)));
      this.storageError = false;
    } catch {
      this.storageError = true;
    }
  }
  tick(dt) {
    if (!this.live) return;
    const { m, g, sim } = this,
      I = g.input;
    let q = this.q,
      b = q?.crew?.[m.id];
    if (I.hit('pause')) {
      g.pause();
      return;
    }
    if (!q?.ticked || !b) {
      g.net.tick(dt);
      return;
    }
    this.ready = true;
    if (!m.host && !b.signed && !(this.nextKit > g.t)) {
      this.nextKit = g.t + 0.35;
      g.net.send({ t: 'bonus', op: 'planet', join: this.join, round: q.round });
    }
    const hud = this.view.hud;
    const tools = !g.paused && !q.intermission && I.pad && (!hud.nodes.Tray.hidden || I.hit('whistle'));
    if (!g.paused && !q.intermission && I.hit('whistle')) hud.toggle();
    else if (tools) fieldPad(hud, I.nav);
    const [x, y] = tools ? [0, 0] : I.move();
    const buttons = tools ? 0 : maskKeys(I);
    let cmd = this.command || 0;
    this.command = 0;
    for (let n = 0; n < 15; n++) if (I.hit('w' + n)) cmd = n + 1;
    if (I.hit('dunk') || this.radio) {
      this.radio = false;
      this.booth.next(this.t);
    }
    if ((!tools && I.hit('slide')) || this.perspective) {
      this.angle = this.angle === 2 ? 0 : 2;
      this.perspective = false;
    }
    const data = {
      t: 'bonus',
      op: 'planet',
      round: q.round,
      x,
      y,
      buttons,
      cmd,
      fire: !tools && (I.down('bonus') || I.down('fire')),
    };
    if (buttons & 16) data.fit = fitIntent(q,b);
    if (q.intermission) {
      const pick =
        cmd >= 1 && cmd <= 3 ? cmd - 1 : buttons & 2 ? 0 : buttons & 1 ? 1 : buttons & 4 ? 2 : null;
      if (pick != null) data.pick = pick;
    }
    if (m.host) {
      const peers = g.net.mates;
      for (const u of team(q)) {
        // A crashed browser can stay in the roster until the WebRTC timeout.
        // Require contact during the ballot, even if the peer cast an early vote.
        if (
          u.id !== m.id &&
          q.intermission &&
          u.pick != null &&
          performance.now() - peers.get(u.id)?.last > 4800
        )
          u.pick = null;
        if (u.id !== m.id && !peers.has(u.id)) {
          u.left = true;
          sim.ids = sim.ids.filter((i) => i !== u.id);
          sim.note('P' + (u.id + 1) + ' left • crew reassigned');
        }
      }
      this.receive(m.id, g.paused ? { round: q.round } : data);
      sim.g.god = !!g.god;
      if (q.finished) {
        sim.t += dt;
      }
      let left = Math.min(0.12, dt) * (q.slow > this.t ? 0.54 : 1);
      while (left > 0 && !sim.q.finished) {
        const step = Math.min(left, 1 / 40);
        this.pilots.update(sim)
        sim.step(step);
        left -= step;
      }
      this.post?.tick(sim);
      m.s.t = sim.t;
      m.s.planet = q = sim.q;
      b = q.crew[m.id];
    } else if (g.t >= this.sendAt || buttons || cmd) {
      this.sendAt = g.t + 0.043;
      g.net.send(g.paused ? { t: 'bonus', op: 'planet', round: q.round } : data);
    }
    if (!this.live || !b) return;
    const checkpoint = q.intermission || 0;
    if (m.host && q.finished && q.celebrate == null) q.celebrate = this.t;
    if (
      this.t >= this.saveAt ||
      (q.finished && !this.finalSave) ||
      checkpoint !== this.checkpoint ||
      q.round !== this.savedRound ||
      b.copy !== this.lastCopy
    ) {
      this.save();
      this.finalSave = q.finished;
      this.saveAt = this.t + 4;
      this.checkpoint = checkpoint;
      this.savedRound = q.round;
      this.lastCopy = b.copy;
    }
    this.tv.record(q, this.t);
    this.booth.tick(q, b, this.t);
    if (g.z) g.z.round = q.wave;
    g.clock = Math.max(0, q.deadline - this.t);
    if (m.host && q.finished && this.t >= q.celebrate + (q.success ? 2.45 : 0.8)) {
      m.end(q.result, q.success ? q.top : -1, q.winners);
      return;
    }
    g.net.tick(dt);
  }
  recap() {
    if (!this.live) return;
    this.save();
    this.g.input.free = this.initialFree;
    this.booth.dispose();
    this.live = false;
    this.view.dispose();
    this.tv.show(this);
    this.post?.dispose();
  }
  dispose() {
    this.booth.dispose();
    this.post?.dispose();
    this.tv.dispose();
    if (this.live) {
      this.g.input.free = this.initialFree;
      super.dispose();
    } else window.removeEventListener('pagehide', this.onHide);
  }
}
