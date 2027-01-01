import { compatibleFloors, gymMode, GymWire } from './booked/bookedBridge.js';
import { teamCount } from './botKit.js';

// Two distinct host-to-host channels never share a roster or game state. Each
// simulation owns its own flags, hazards and saves. Only the host that opened
// the challenge orders the two streams of postage stamps.
export const postLabel = 'whymania-post-1';
const room = /^[A-HJ-NP-Z]{5}$/;
const event = (n) => Number.isInteger(n) && ((n >= 254 && n <= 316) || gymMode(n));
function validCard(m) {
  if (
    !m ||
    !event(m.mode) ||
    !Number.isInteger(m.people) ||
    !Number.isInteger(m.bots) ||
    m.people < 1 ||
    m.bots < 0 ||
    m.bots + m.people > 8
  )
    return null;
  const card={ mode: m.mode, people: m.people, bots: m.bots };
  if(m.mode===317)card.lastPlay=m.lastPlay===true;
  return card;
}
export class PostLink {
  constructor(net, prefix) {
    this.net = net;
    this.prefix = prefix;
    this.phase = 'closed';
    this.message = '';
  }
  get mode() {
    return this.net.g.tourConfig?.league?.mode;
  }
  get lastPlay() {
    return this.mode===317 && this.net.g.tourConfig.league.lastPlay===true;
  }
  get changed(){
    return this.fixed!==this.mode || this.lastPlay!==this.fixedClock;
  }
  get eligible() {
    return this.net.host && this.net.on && !this.net.bench.local && !!this.net.peer && event(this.mode);
  }
  card() {
    const counts=teamCount(this.net);
    if(gymMode(this.mode))counts.bots=Math.max(counts.bots,4-counts.people);
    return { mode: this.mode, ...counts, ...(this.mode===317 ? {lastPlay:this.lastPlay}:{}) };
  }
  ticket() {
    return this.phase === 'paired' ? this.remote : null;
  }
  notify() {
    this.paint?.();
    if (this.net.host && this.net.on && !this.net.playing) this.net.cast({ t: 'mail', card: this.ticket() });
  }
  read(card) {
    if (!this.net.host) {
      this.opponent = compatibleFloors(this.mode, card?.mode) ? validCard(card) : null;
      this.paint?.();
    }
  }
  change() {
    if (!this.net.host || this.phase === 'closed' || this.phase === 'play') return;
    if (!this.eligible || this.changed) return this.close('change');
    if (this.phase === 'paired') this.send('card', this.card());
  }
  close(message = '', quiet = false) {
    clearTimeout(this.timeout);
    const c = this.link,
      contest = this.contest;
    this.link = this.contest = this.remote = this.opponent = null;
    this.phase = 'closed';
    this.message = message;
    this.hosting = this.ready = this.theyReady = false;
    this.code = '';
    if (contest && !contest.result) contest.result = 'left';
    // An orderly leave tells the other side to keep playing their own match.
    if (c) {
      if (!quiet && c.open)
        try {
          c.send({ op: 'exit' });
        } catch {}
      try {
        c.close();
      } catch {}
    }
    if (!quiet) this.notify();
  }
  wait(ms) {
    clearTimeout(this.timeout);
    const active = this.link;
    this.timeout = setTimeout(() => {
      if (this.link === active) this.close('timeout');
    }, ms);
  }
  open() {
    if (!this.eligible || this.net.playing || this.phase !== 'closed') return;
    this.fixed = this.mode;
    this.fixedClock=this.lastPlay;
    this.hosting = true;
    this.phase = 'open';
    this.message = '';
    this.notify();
    this.wait(120000);
  }
  call(input) {
    if (!this.eligible || this.net.playing || this.phase !== 'closed') return;
    const code = String(input).trim().toUpperCase();
    if (!room.test(code) || code === this.net.code) {
      this.message = 'code';
      return this.notify();
    }
    this.fixed = this.mode;
    this.fixedClock=this.lastPlay;
    this.hosting = false;
    this.phase = 'calling';
    this.code = code;
    this.message = '';
    try {
      const c = this.net.peer.connect(this.prefix + code, {
        label: postLabel,
        reliable: true,
        serialization: 'json',
      });
      this.attach(c);
      this.notify();
    } catch {
      this.close('failed');
    }
  }
  accept(c) {
    const code = String(c.peer || '').slice(this.prefix.length);
    if (
      !this.eligible ||
      this.net.playing ||
      !this.hosting ||
      this.phase !== 'open' ||
      this.link ||
      c.peer !== this.prefix + code ||
      code === this.net.code ||
      !room.test(code)
    ) {
      try {
        c.close();
      } catch {}
      return;
    }
    this.code = code;
    this.attach(c);
  }
  attach(c) {
    this.link = c;
    this.wait(18000);
    const gone = () => {
      if (this.link === c) this.close('left');
    };
    c.on('close', gone);
    c.on('error', gone);
    c.on('data', (m) => {
      if (this.link === c && m && typeof m === 'object') this.receive(m);
    });
    if (!this.hosting)
      c.on('open', () => {
        if (this.link === c && this.send('request', this.card())) this.wait(60000);
      });
  }
  send(op, fields) {
    try {
      if (this.link?.open) {
        this.link.send({ op, ...fields });
        return true;
      }
    } catch {}
    this.close('left');
    return false;
  }
  agree() {
    if (this.phase !== 'offered' || !this.remote || !this.eligible || this.net.playing) return;
    if(this.changed)return this.close('change');
    if (this.send('accept', this.card())) this.pair();
  }
  pair() {
    this.phase = 'paired';
    this.ready = this.theyReady = false;
    this.wait(180000);
    this.notify();
  }
  // Starting both games takes an explicit Ready on both hosts.
  permit() {
    if (this.phase === 'closed') return true;
    if (this.phase === 'launch') {
      this.phase = 'play';
      return true;
    }
    if (this.phase !== 'paired' || this.ready) return false;
    if (this.changed || !this.eligible) {
      this.close('change');
      return false;
    }
    this.ready = true;
    if (this.send('ready')) {
      this.notify();
      this.tryStart();
    }
    return false;
  }
  tryStart() {
    if (this.hosting && this.ready && this.theyReady && this.send('go')) this.launch();
  }
  launch() {
    if (!this.eligible || this.net.playing || this.changed) return this.close('change');
    clearTimeout(this.timeout);
    this.phase = 'launch';
    this.contest = {
      ours: 0,
      theirs: 0,
      mode: this.remote.mode,
      people: this.remote.people,
      bots: this.remote.bots,
      result: '',
      waiting: false,
      arrived: false,
      away: false,
      seen: performance.now(),
      next: 0,
    };
    if (gymMode(this.mode)) this.contest.gym = new GymWire(this.mode);
    this.net.start();
    if (this.phase !== 'play') this.close('failed');
  }
  receive(m) {
    if (m.op === 'exit') return this.close('left');
    if (this.phase === 'play') return this.playMessage(m);
    if (!this.eligible || this.net.playing || this.changed) return this.close('change');
    if (this.phase === 'open' && this.hosting && m.op === 'request') {
      if (!(this.remote = validCard(m))) return this.close('failed');
      if (!compatibleFloors(this.mode, m.mode)) return this.close('floor');
      this.phase = 'offered';
      this.wait(55000);
      this.notify();
    } else if (this.phase === 'calling' && !this.hosting && m.op === 'accept') {
      if (!(this.remote = validCard(m))) return this.close('failed');
      if (!compatibleFloors(this.mode, m.mode)) return this.close('floor');
      this.pair();
    } else if (this.phase === 'paired') {
      if (m.op === 'card' && m.mode === this.remote.mode && validCard(m)) {
        if(m.mode===317 && (m.lastPlay===true)!==this.remote.lastPlay)return this.close('change');
        this.remote = validCard(m);
        this.notify();
      } else if (m.op === 'ready' && !this.theyReady) {
        this.theyReady = true;
        this.notify();
        this.tryStart();
      } else if (m.op === 'go' && !this.hosting && this.ready && this.theyReady) this.launch();
    }
  }
  tick(c) {
    if (c !== this.contest || c.result) return;
    const now = performance.now();
    if (now - c.seen > 24000) return this.close('timeout');
    if (now >= c.next) {
      c.next = now + 2500;
      c.arrived = true;
      this.send('alive');
    }
  }
  point() {
    const c = this.contest;
    if (!c || c.gym || !c.arrived || !c.away || c.result || c.waiting) return false;
    if (this.hosting) {
      c.ours++;
      this.publish();
    } else {
      c.waiting = true;
      this.send('stamp', { n: c.ours + 1 });
    }
    return true;
  }
  publish(end = false) {
    const c = this.contest;
    if (!c || c.gym) return;
    const done = end || Math.max(c.ours, c.theirs) >= 3;
    if (done) c.result = outcome(c);
    this.send('tally', { home: c.ours, away: c.theirs, done });
  }
  playMessage(m) {
    const c = this.contest;
    if (!c || c.result) return;
    if (m.op === 'alive') {
      c.away = true;
      c.seen = performance.now();
      return;
    }
    if (!c.arrived || !c.away) return;
    if (c.gym) return c.gym.read(m);
    if (this.hosting) {
      if (m.op === 'stamp' && m.n === c.theirs + 1) {
        c.theirs++;
        this.publish();
      } else if (m.op === 'end') this.publish(true);
    } else if (m.op === 'tally') {
      if (
        typeof m.done !== 'boolean' ||
        !Number.isInteger(m.home) ||
        !Number.isInteger(m.away) ||
        m.home < c.theirs ||
        m.away < c.ours ||
        m.home > 3 ||
        m.away > 3 ||
        m.home - c.theirs + m.away - c.ours > 1 ||
        (m.away !== c.ours && !c.waiting) ||
        (!m.done && Math.max(m.home, m.away) >= 3)
      )
        return;
      if (c.ours !== m.away) c.waiting = false;
      c.ours = m.away;
      c.theirs = m.home;
      if (m.done) c.result = outcome(c);
    }
  }
  done(c) {
    if (!c || c.gym || c !== this.contest || c.result || c.closing) return;
    if (!c.arrived || !c.away) return this.close('left');
    c.closing = true;
    if (this.hosting) this.publish(true);
    else this.send('end');
  }
}
function outcome(c) {
  return c.ours === c.theirs ? 'draw' : c.ours > c.theirs ? 'won' : 'lost';
}
