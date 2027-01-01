import { calls, callNames, isBot, botCard, settingsFor, profiles, seats } from './botKit.js';
import { benchPanel } from './botLobby.js';
import { CourtCoach } from './botCourt.js';
import { getEdition } from './edition.js';

// Only true connections belong in net.links. A bench player owns an ordinary
// Mate, so game code can target, revive, carry or knock them out just like a guest.
export class Bench {
  constructor(net, Mate) {
    this.net = net;
    this.Mate = Mate;
    this.reset();
  }
  reset() {
    this.local = false;
    this.config = settingsFor();
    this.round = 0;
    this.ping = null;
    this.acceptAfter = 0;
    this.lastCall = 0;
    this.seed = Math.floor(Math.random() * 0x3fffffff);
    this.coach = null;
  }
  kickoff() {
    // Play calls belong to one game. A guest may be the first to call
    // for a pass on a fast rematch while their last call is still cooling.
    this.ping = null;
    this.acceptAfter = this.lastCall = 0;
    this.coach = null;
    this.round++;
  }
  get active() {
    return [...this.net.mates.values()].filter(isBot);
  }
  practice(config = null, mode = 'coop') {
    const n = this.net;
    if (n.on) return;
    n.close();
    n.g.tourConfig = config;
    n.mode = mode;
    this.local = true;
    n.code = '';
    n.host = n.on = true;
    this.configure({ fill: 4, sub: false });
  }
  configure(changes, reroll = false) {
    const n = this.net;
    if (!n.host || !n.on || n.playing) return;
    this.config = settingsFor({ ...this.config, ...changes });
    if (reroll) {
      this.seed += 3;
      for (const x of this.active) this.retire(x);
    }
    n.roster();
  }
  retire(x) {
    const n = this.net;
    if (!isBot(x) || n.mates.get(x.id) !== x) return;
    x.hide();
    n.mates.delete(x.id);
    n.designs?.delete(x.id);
  }
  add(id, bot, picked = false) {
    const n = this.net;
    const m = new this.Mate(n.g, id, botCard(bot));
    m.bot = bot;
    m.picked = picked;
    n.mates.set(id, m);
    return m;
  }
  draft(was, bot) {
    const n = this.net;
    if (!n.host || !n.on || n.playing || !isBot(was) || n.mates.get(was.id) !== was || !isBot({ bot }))
      return false;
    const other = this.active.find((m) => m.bot === bot);
    if (was === other) was.picked = true;
    else {
      this.retire(was);
      if (other) {
        this.retire(other);
        this.add(other.id, was.bot, was.picked);
      }
      this.add(was.id, bot, true);
    }
    n.roster();
    return true;
  }
  // Keep a hand-picked player in a lower priority slot when a friend
  // arrives. A person always gets the seat, even if every bot was picked.
  trim(list) {
    const spare = this.active.filter((p) => !list.includes(p) && !p.picked).sort((a, b) => b.id - a.id);
    for (const p of list) {
      this.retire(p);
      if (p.picked && spare.length) {
        const out = spare.shift();
        this.retire(out);
        this.add(out.id, p.bot, true);
      }
    }
  }
  beforeGuest() {
    const n = this.net;
    if (n.playing) return;
    // Always allow a person to take a filled spot before tipoff. Prefer
    // consecutive human IDs so the two teams stay balanced.
    if (this.active.length) this.trim([this.active.sort((a, b) => a.id - b.id)[0]]);
  }
  settle() {
    const n = this.net;
    if (!n.host || n.playing) return;
    const plan = seats([...n.mates.values()], this.config, this.seed, getEdition().maxPlayers);
    this.trim(plan.remove);
    for (const x of plan.add) this.add(x.id, x.bot);
  }
  substitute(old) {
    const n = this.net,
      g = n.g;
    if (!this.config.sub || !n.host || !n.playing || g.state !== 'play' || isBot(old)) return;
    const taken = new Set(this.active.map((m) => m.bot));
    let bot = (old.id + this.seed) % profiles.length;
    while (taken.has(bot)) bot = (bot + 1) % profiles.length;
    const m = this.add(old.id, bot);
    m.pos.copy(old.pos);
    m.tp.copy(old.tp);
    for (const k of ['hp', 'max', 'gun', 'yaw', 'ty', 'pitch', 'kills', 'pts']) m[k] = old[k];
    const o = g.mad?.orbit;
    if (o?.sim?.q?.crew) o.pilots?.replace(o.sim, m);
    else this.coach?.replace(m);
    return m;
  }
  receiveRoster(msg) {
    const n = this.net;
    this.config = settingsFor(msg.bench);
    let seen = new Set();
    for (const row of (Array.isArray(msg.L) ? msg.L : []).slice(0, 8)) {
      const id = row?.id;
      if (!Number.isInteger(id) || id < 0 || id > 7 || id === n.id || seen.has(id)) continue;
      seen.add(id);
      const bot = id !== 0 && isBot(row) ? row.bot : undefined;
      const prior = n.mates.get(id);
      if (!prior || prior.bot !== bot) {
        prior?.hide();
        n.designs?.delete(id);
        if (bot != null) this.add(id, bot);
        else n.mates.set(id, new this.Mate(n.g, id, row.c));
      }
    }
    for (const m of [...n.mates.values()]) if (!seen.has(m.id)) n.drop(m);
  }
  get teamPlay() {
    const g = this.net.g,
      q = g.mad?.orbit?.q;
    if (!this.net.on || g.mode === 'versus' || (g.mad?.orbit && !q?.edition && !q?.booked)) return false;
    if (q?.race && !q.teamGame) return false;
    if (q?.booked) return Object.values(q.crew).some(x=>x.bot&&!x.left&&x.team===q.crew[this.net.id]?.team);
    return this.active.some((x) => !q?.teamGame || q.crew[x.id]?.side === q.crew[this.net.id]?.side);
  }
  title(es = this.es) {
    return callNames[calls.indexOf(this.config.tactics)]?.[+!!es] || '';
  }
  tactic(k) {
    const n = this.net;
    if (!this.teamPlay || !n.host || n.g.state !== 'play' || !calls.includes(k)) return;
    this.config.tactics = k;
    this.ping = null;
    const o = n.g.mad?.orbit;
    if (o?.pilots) o.pilots.direct(k);
    o?.sim?.note('Bench • ' + this.title());
    n.cast({ t: 'order', k });
    return this.title();
  }
  next() {
    const k = calls[(calls.indexOf(this.config.tactics) + 1) % calls.length];
    return this.tactic(k);
  }
  call(id = this.net.id) {
    const n = this.net,
      g = n.g,
      t = g.t;
    if (!n.on || g.state !== 'play' || g.mode === 'versus') return;
    if (!n.host) {
      if (!this.teamPlay || this.lastCall > t) return;
      n.send({ t: 'rally' });
      this.lastCall = t + 3;
      return true;
    }
    const o = g.mad?.orbit,
      q = o?.q;
    if ((o && !o.pilots) || (!o && t < this.acceptAfter)) return;
    if ((q?.race && !q.teamGame) || q?.intermission) return;
    const b = q?.crew?.[id] || (id === 0 ? g.player : n.mates.get(id));
    if (!b || isBot(b) || b.left || !(q?.booked
      ? Object.values(q.crew).some(v=>v.bot&&!v.left&&v.team===b.team)
      : this.active.some((x) => !q?.teamGame || q.crew[x.id]?.side === b.side)))
      return;
    this.ping = { id, until: t + 5.6 };
    if (o?.sim) {
      if (!o.pilots.rally(o.sim, b)) return;
      o.sim.note('P' + (id + 1) + (this.es ? ' pide refuerzos' : ' calls for backup'));
    }
    this.acceptAfter = t + 3;
    return true;
  }
  timeoutPanel() {
    const root = document.getElementById('pause')?.querySelector('.panel');
    if (!root) return;
    let holder = root.querySelector('#timeoutCoach');
    if (!holder) {
      holder = document.createElement('div');
      holder.id = 'timeoutCoach';
      root.append(holder);
      holder.style.cssText = 'display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:12px';
    }
    holder.replaceChildren();
    if (!this.teamPlay) return;
    const add = (text, fn) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'alt';
      button.textContent = text;
      button.onclick = fn;
      holder.append(button);
      return button;
    };
    if (this.net.host) {
      const title = () => (this.es ? 'Y · Equipo · ' : 'Y · Team · ') + this.title();
      const order = add(title(), () => {
        this.next();
        order.textContent = title();
      });
    }
    add(this.es ? 'T · Pedir ayuda' : 'T · Call for help', () => {
      this.call();
      this.net.g.resume();
    });
  }
  panel() {
    if (!this.ui) this.ui = benchPanel(this);
    this.ui();
  }
  advance(dt) {
    const n = this.net,
      g = n.g;
    if (!n.host || (!this.config.fill && !this.config.sub) || g.state !== 'play' || g.mad?.orbit?.sim) return;
    if (
      !this.coach ||
      this.coach.arena !== g.arena ||
      this.coach.stats !== g.stats ||
      this.coach.quarter !== g.quarter
    )
      this.coach = new CourtCoach(this);
    this.coach.step(dt);
  }
  event(m, msg) {
    if (this.net.host && this.net.g.state === 'play' && this.net.mates.get(m.id) === m)
      this.coach?.event(m, msg);
  }
}
