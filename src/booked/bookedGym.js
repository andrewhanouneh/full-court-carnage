// One room can run both floors. When two hosts link, each keeps its own
// physics and volunteer IDs. Only upstairs can spend a hatch or score.
const QUARTER = 35;
const LENGTH = 4 * QUARTER;
const OFFER_CUTOFF = 9;
const DROP_CUTOFF = 5.6;
const REVERSE = 1,
  MOP = 2;
const RED = '#ff685a',
  GOLD = '#ffbe43',
  MINT = '#6ef1cf';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const millis = (s) => Math.max(0, Math.min(LENGTH * 1000, Math.round(1000 * s)));
const byId = (a, b) => a.id - b.id;
const personFirst = (a, b) => Number(!!a.bot) - Number(!!b.bot) || byId(a, b);
const ticket = (g, team) => (g.quarter - 1) * 2 + team + 1;
const active = (p) => p && !p.ghost && !p.left;
const hatch = (g, n) => g.hatches[n - 1];
const stamp = (id) => 1 << (id - 1);

function newGym(linked) {
  const route = [
    ['band', -4, -2],
    ['guard', 3.5, 2.5],
    ['lou', 6.8, -10],
  ].map(([job, x, z]) => ({ job, x, z, phase: 'wave', aboard: false, guide: -1 }));
  return {
    link: linked ? 'waiting' : 'single',
    quarter: 1,
    left: QUARTER,
    seats: 0,
    route,
    bus: { x: -6.7, z: 10.4 },
    window: { x: 7, z: 3 },
    hatches: [0, 1, 2, 3].map((i) => ({
      x: i % 2 ? 4.5 : -4.5,
      z: i < 2 ? -7 : 7,
      team: i < 2 ? 0 : 1,
      n: i + 1,
    })),
    bellUntil: 0,
    bellReady: 0,
    jammed: false,
    offer: null,
    drop: null,
    pending: null,
    spent: 0,
    ballTeam: 0,
    upWinner: -1,
    busWon: false,
    wonBy: [],
  };
}

function nearest(items, p) {
  let best = null,
    d = Infinity;
  for (const target of items) {
    const next = dist(p, target);
    if (next < d) {
      best = target;
      d = next;
    }
  }
  return best;
}
function canAsk(g, team) {
  return (
    g.link !== 'waiting' &&
    !g.offer &&
    !g.pending &&
    !g.drop &&
    g.left > OFFER_CUTOFF &&
    !(g.spent & stamp(ticket(g, team)))
  );
}
function pad(g, p) {
  return nearest(
    g.hatches.filter((h) => h.team === p.team),
    p,
  );
}
function available(g, p, reserveBand = false) {
  return nearest(
    g.route.slice(reserveBand ? 1 : 0, 2).filter((r) => !r.aboard && r.guide < 0),
    p,
  );
}
function quarter(q) {
  const time = Math.max(0, q.time);
  const g = q.gym;
  g.quarter = Math.min(4, 1 + Math.floor((LENGTH - time + 1e-7) / QUARTER));
  g.left = Math.max(0, time - (4 - g.quarter) * QUARTER);
}

function defender(q, team, at) {
  return Object.values(q.crew).find(
    (u) =>
      active(u) &&
      !u.down &&
      u.team !== team &&
      u.stun <= q.t &&
      u.y < 0.02 &&
      dist(u, at) < 1.55 &&
      Math.hypot(u.vx, u.vz) < 3.2,
  );
}

// Two friends can line up before spending their one call. Only a single
// room knows where both players stand. Never guess across a linked floor.
export function setupHatch(q, p) {
  const g = q.gym;
  if (!q.lastPlay || q.finished || g.link !== 'single' || !active(p) || p.bot || !canAsk(g, p.team)) return;
  const shooter = q.crew[q.ball.owner];
  if (!active(shooter) || shooter.bot || shooter.down || shooter.team !== p.team) return;
  if (!p.down && p.id !== shooter.id) return;
  let target,
    best = Infinity;
  for (const runner of Object.values(q.crew)) {
    if (!active(runner) || runner.bot || !runner.down || runner.team !== p.team) continue;
    const h = pad(g, runner);
    if (dist(runner, h) >= 2.35) continue;
    const gap = dist(shooter, h);
    if (gap < best) {
      best = gap;
      target = h;
    }
  }
  if (!target || (p.down && (pad(g, p) !== target || dist(p, target) >= 2.35))) return;
  const covered = !!defender(q, p.team, target);
  return { n: target.n, ready: best <= 2.2 && !covered, covered };
}

export function gymHint(q, p, es = false) {
  const g = q.gym,
    d = g.drop,
    o = g.offer;
  const tr = (en, sp) => (es ? sp : en);
  if (g.link === 'waiting') return tr('Connecting floors…', 'Conectando los pisos…');
  if (q.finished)
    return g.busWon
      ? tr('Everyone caught the bus!', '¡Todos al autobús!')
      : tr('The bus left early.', 'El autobús salió antes.');
  if (p.ghost) return tr('Help is coming. Watch the lift.', 'Viene ayuda. Mira el ascensor.');
  const setup = setupHatch(q, p);
  if (setup) {
    const n = setup.n;
    if (setup.covered)
      return p.down
        ? tr('Hatch covered · Change sides', 'Trampilla cubierta · Cambia de lado')
        : tr('They’re set · Bank or switch', 'Defensa plantada · Cambia de lado');
    if (p.down)
      return setup.ready
        ? tr('Trick now · Ready at ', 'Truco ahora · Jugador en ') + n
        : tr('Wait for your teammate at ', 'Espera a tu compañero en ') + n;
    return setup.ready
      ? tr('On ' + n + ' · Wait for the call', 'En ' + n + ' · Espera la señal')
      : tr('Move to ' + n + ' or Play here to bank', 'Ve a ' + n + ' o usa Jugada al tablero');
  }
  if (d) {
    if (d.runner === p.id && p.down) {
      if (d.phase === 'dust') return tr('Catch the falling ball!', '¡Atrapa el balón!');
      if (d.phase === 'wait') return tr('Waiting for the whistle…', 'Esperando el silbato…');
      return g.seats & 4
        ? tr('Shoot · Reverse dunk +2', 'Tirar · Clavada al revés +2')
        : tr('Shoot · +2   Play · Save Lou', 'Tirar · +2   Jugada · Salvar a Lou');
    }
    if (!p.down)
      return g.seats & 4
        ? tr('The basement can score two!', '¡El sótano puede anotar dos!')
        : tr('Their call. Two points or Lou?', 'Ellos eligen. ¿Dos puntos o Lou?');
    if (d.phase === 'dust') return tr('Clear hatch ', 'Despeja la trampilla ') + d.n;
  }
  if (p.down) {
    if (g.pending?.runner === p.id) return tr('Waiting for the floor…', 'Esperando al otro piso…');
    if (o?.runner === p.id) return tr('Ready at hatch ', 'Listo en la trampilla ') + o.n;
    if (g.route.some((a) => a.guide === p.id))
      return tr('Escort your passenger to the bus', 'Lleva al pasajero al autobús');
    const h = pad(g, p),
      a = available(g, p);
    if (a?.job === 'band' && dist(p, a) < 2.35)
      return tr('Play to escort the band', 'Jugada para escoltar a la banda');
    if (p.called > q.t && !g.busWon) return tr('The bench is on its way!', '¡Ya van tus refuerzos!');
    if (
      a?.job === 'band' &&
      g.seats & 2 &&
      !q.lastPlay &&
      !(g.helpUntil > q.t) &&
      Object.values(q.crew).some((v) => v.down && v.bot && !v.left)
    )
      return tr('Escort the band · Pass calls help', 'Escolta a la banda · Pase pide ayuda');
    if (canAsk(g, p.team) && dist(p, h) < 2.35)
      return tr('Trick · Request hoop at ', 'Truco · Pide el aro en ') + h.n;
    if (a)
      return (
        tr('Play · Escort ', 'Jugada · Escolta a ') +
        (a.job === 'band' ? tr('the band', 'la banda') : tr('the guard', 'la guardia'))
      );
    if (!g.busWon && !g.jammed && !canAsk(g, p.team))
      return tr('A bank shot opens Lou’s door', 'Un tiro al tablero libera a Lou');
    if (canAsk(g, p.team))
      return (
        tr('Trick at hatch ', 'Truco en la trampilla ') +
        h.n +
        (g.busWon ? tr(' · Ask for +2', ' · Pide dos puntos') : tr(' · Save Lou', ' · Salva a Lou'))
      );
    return g.busWon
      ? tr('Bus full. Protect the exit!', '¡Autobús lleno! Cuida la salida.')
      : tr('Hold out for the next hatch', 'Resiste hasta la próxima trampilla');
  }
  if (o && q.lastPlay && p.team === o.team && q.ball.owner === p.id && dist(p, hatch(g, o.n)) > 2.2)
    return tr('Play here for a bank, or at hatch ', 'Jugada aquí al tablero o en la trampilla ') + o.n;
  if (o && p.team === o.team && q.ball.owner === p.id && dist(p, hatch(g, o.n)) <= 2.2)
    return defender(q, p.team, hatch(g, o.n))
      ? tr('Covered! Trick to fake', '¡Te cubren! Truco para amagar')
      : tr('Play now · Slam at ', 'Jugada ahora · Clava en ') + o.n;
  if (o)
    return p.team === o.team
      ? tr('Play with ball at hatch ', 'Jugada con balón en la trampilla ') + o.n
      : tr('Plant both feet on ', 'Planta los pies en ') + o.n;
  if (q.ball.owner !== p.id) return tr('Call for a pass or cover the rim', 'Pide el pase o cubre el aro');
  if (g.jammed && !g.busWon)
    return tr('Lou needs a hatch. Watch for a signal.', 'Lou necesita el aro. Espera la señal.');
  if (g.bellReady > q.t) return tr('Bell winding up. Keep scoring!', 'El timbre se recarga. ¡Anota!');
  return (g.seats & 3) === 3 && !(g.seats & 4)
    ? tr('Play · Bank it to free Lou', 'Jugada · Tiro al tablero por Lou')
    : tr('Play outside the paint · Ring the bell', 'Jugada desde lejos · Toca el timbre');
}

export class Gym {
  constructor(sim, link) {
    this.sim = sim;
    this.q = sim.q;
    this.post = link;
    this.match = link?.contest?.gym ? link.contest : null;
    this.wire = this.match?.gym;
    this.g = this.q.gym = newGym(!!this.wire);
    this.q.time = LENGTH;
    this.q.score = [49, 50];
    this.lastClock = LENGTH;
    this.lastPulse = -1;
    this.lastBell = Infinity;
    this.recover = new Map();
    this.nextAttack = new Map();
    this.bind();
    if (this.q.lastPlay && (!this.wire || this.wire.upstairs)) this.finale();
  }

  finale() {
    const { q, g } = this;
    q.lastPlay = true;
    this.lastClock = q.time = 22;
    g.quarter = 4;
    g.left = 22;
    this.seat(0);
    this.seat(1);
    const shooter = this.sim.owner();
    if (shooter) shooter.z = -6.2;
    this.sim.note('49–50. Save Lou or take the two?', '49–50. ¿Salvas a Lou o anotas dos?', 2.5);
  }

  bind() {
    const players = this.sim.players().sort(personFirst);
    // The first two friends trade jobs on the same team. Beyond the
    // starting four, add opponents in pairs so six players split 3–3.
    players.forEach((p, i) => {
      const otherSide = i < 4 ? i >> 1 : i % 2;
      const basement = i < 4 ? Boolean(i % 2) : i >= 6;
      p.side = p.team = this.wire ? i % 2 : otherSide;
      p.down = this.wire ? !this.wire.upstairs : basement !== (this.q.mode === 318);
    });
    this.lineUp();
  }

  lineUp() {
    const next = [0, 0, 0, 0];
    for (const p of this.sim.players().sort(personFirst)) {
      const i = next[p.team + (p.down ? 2 : 0)]++;
      if (p.ghost) this.sim.revive(p, 3);
      p.x = p.down ? (p.team ? 1 : -1) * (4.5 - i * 2) : [0, -2.3, 2.3, 6.8][i] || 0;
      p.z = p.down ? (p.team ? 1 : -1) * 6.7 : p.team ? -8.4 + i : -3.5 + i;
      p.y = p.vx = p.vy = p.vz = p.stun = 0;
      p.immune = this.q.t + 2.2;
      p.face = p.team ? 0 : Math.PI;
    }
    for (const a of this.g.route) {
      a.guide = -1;
      if (!a.aboard) a.phase = 'wave';
    }
    this.recover.clear();
    const first = this.sim
      .players()
      .filter((p) => !p.down && !p.team)
      .sort(personFirst)[0];
    if (first) this.sim.give(first);
    else this.park();
  }

  park() {
    Object.assign(this.q.ball, { owner: -1, kind: 'custom', x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0 });
  }

  // Give absent-floor jobs to the bench first. A room of eight friends
  // can keep all eight on their chosen floor, even through halftime.
  split() {
    this.g.link = 'apart';
    this.g.offer = this.g.pending = this.g.drop = null;
    this.wire = null;
    const people = this.sim.players(),
      moving = [];
    for (const team of [0, 1]) {
      const side = people.filter((p) => p.team === team).sort(personFirst);
      const sub = side.at(-1);
      moving.push(side.length > 1 && sub.bot ? sub : this.sim.relief(team));
    }
    const down = !people[0].down;
    this.sim.note(
      'Link lost. BOTs cover ' + (down ? 'the basement.' : 'upstairs.'),
      'Sin conexión. Los BOT cubren ' + (down ? 'el sótano.' : 'la cancha.'),
      4,
    );
    for (const p of moving) p.down = down;
    this.lineUp();
  }

  send(kind, ...data) {
    if (this.wire && this.post.contest === this.match && !this.match.result)
      return this.wire.send(this.post, kind, ...data);
  }

  pulse(force = false) {
    if (!this.wire?.upstairs || this.g.link !== 'live') return;
    const { q, g } = this;
    const changed = this.lastA !== q.score[0] || this.lastB !== q.score[1];
    if (!force && !changed && q.t < this.lastPulse + 0.2) return;
    this.lastPulse = q.t;
    [this.lastA, this.lastB] = q.score;
    this.send('clock', millis(q.time), ...q.score, g.ballTeam, g.seats);
  }

  network() {
    const c = this.match;
    if (this.post.contest === c && !c.result) {
      if (this.wire.overflow || (!this.wire.upstairs && this.q.t - (this.syncedAt ?? 0) > 24))
        this.post.close('timeout');
      else this.post.tick(c);
    }
    if (this.post.contest !== c || c.result) {
      // A final pulse and a hang-up can reach the basement between two
      // frames. Honor delivered scores before reassigning any jobs.
      if (!this.wire.upstairs && c.arrived && c.away) {
        for (const { kind, data } of this.wire.inbox) this.fromCourt(kind, ...data);
        this.wire.inbox.length = 0;
        if (this.lastClock === 0) return;
      }
      return this.split();
    }
    if (!(c.arrived && c.away)) return;
    if (this.wire.upstairs && this.g.link === 'waiting') {
      this.g.link = 'live';
      this.pulse(true);
    }
    const pending = this.wire.inbox;
    for (const { kind, data } of pending) {
      if (this.wire.upstairs) this.fromBus(kind, ...data);
      else this.fromCourt(kind, ...data);
    }
    pending.length = 0;
    if (this.wire.upstairs || this.g.link === 'waiting') return;
    // Interpolate at most a quarter second past the latest confirmed clock.
    // Only an official zero ends the connected basement's final.
    const age = Math.min(0.25, this.q.t - this.syncedAt);
    this.q.time = this.lastClock ? Math.max(0.001, this.lastClock - age) : 0;
  }

  fromBus(kind, a, b) {
    if (this.q.time <= 0) return;
    const g = this.g;
    if (kind === 'bus') {
      // The crew can board the guard and band. Lou needs an upstairs bank
      // or a confirmed mop decision. A bus notice alone cannot free him.
      const mask = a & 3,
        known = g.seats & 3;
      if ((mask & known) === known && (mask ^ known) !== 3) this.syncSeats(mask);
    } else if (kind === 'offer') {
      const team = (a - 1) % 2;
      if (g.spent & stamp(a)) return;
      if (a !== ticket(g, team) || !canAsk(g, team)) return this.send('deny', a);
      this.raise(team, b, -1);
    } else if (
      kind === 'choice' &&
      g.drop?.id === a &&
      this.q.t < g.drop.until &&
      !g.drop.remotePick &&
      !(b === MOP && g.seats & 4)
    ) {
      // A fast basement can see the catch before a slower upstairs host.
      // Keep one answer, but no point can land before its matching drop.
      g.drop.remotePick = b;
      if (g.drop.phase === 'choice') this.resolve(b);
    }
  }

  acceptScore(x, y) {
    const [a, b] = this.q.score;
    const dx = x - a,
      dy = y - b;
    if (dx || dy) {
      if ((dx && dy) || dx < 0 || dy < 0 || dx + dy < 2 || dx + dy > 3) return false;
    }
    this.q.score[0] = x;
    this.q.score[1] = y;
    return true;
  }

  fromCourt(kind, a, b, c, d, e) {
    const { q, g } = this;
    if (kind === 'clock') {
      const remaining = a / 1000;
      if (g.link === 'waiting') {
        q.lastPlay = false;
        if (remaining <= 22 && remaining > 0 && (e & 3) === 3) this.finale();
      }
      if (remaining > this.lastClock || (g.drop && (b !== q.score[0] || c !== q.score[1])) || !this.acceptScore(b, c))
        return;
      this.lastClock = remaining;
      this.syncedAt = q.t;
      g.link = 'live';
      g.ballTeam = d;
      q.time = remaining;
      quarter(q);
      // Upstairs may unlock Lou via a bank. Only local escorts can
      // fill the first two seats on this host.
      if (e & 4 && !g.jammed && g.bellUntil > q.t && (g.seats & 3) === 3) this.seat(2);
      return;
    }
    if (g.link !== 'live' || !this.lastClock) return;
    if (kind === 'bell' && a <= millis(this.lastClock) && a <= this.lastBell - 8990) {
      this.lastBell = a;
      this.lunch(false);
    } else if (kind === 'raise' && g.pending?.id === a && g.pending.n === b) {
      const { runner, team } = g.pending;
      g.pending = null;
      if (a !== ticket(g, team) || g.spent & stamp(a)) return;
      g.spent |= stamp(a);
      g.offer = { id: a, n: b, team, runner, until: q.t + Math.max(0, q.time - c / 1000) };
    } else if (kind === 'deny') {
      if (g.pending?.id === a) g.pending = null;
      if (g.offer?.id === a) g.offer = null;
    } else if (kind === 'slam' && g.offer?.id === a && g.offer.n === b) {
      this.drop(-1, Math.max(0, c / 1000 - q.time));
    } else if (kind === 'result' && g.drop?.id === a) {
      if (b && b !== g.drop.pick) return;
      if (b === MOP && !(e & 4)) return;
      const points = b === REVERSE ? 2 : 0;
      if (c !== q.score[0] + (g.drop.team ? 0 : points) || d !== q.score[1] + (g.drop.team ? points : 0)) return;
      if (this.acceptScore(c, d)) this.resolve(b, true);
    }
  }

  seat(i) {
    const { q, g } = this,
      a = g.route[i];
    if (!a || a.aboard) return;
    g.seats |= 1 << i;
    const guide = q.crew[a.guide];
    if (guide) guide.saves++;
    a.aboard = true;
    a.guide = -1;
    a.phase = 'cheer';
    a.x = g.bus.x + (i - 1) * 0.82;
    a.z = g.bus.z;
    g.busWon = g.seats === 7;
    if (i === 2) g.jammed = false;
    this.sim.flash(a.x, 1.7, a.z, MINT);
    if (g.busWon) this.sim.note('All aboard! The night shift wins.', '¡Todos a bordo! Ganó el turno de noche.', 3);
    if (this.wire && !this.wire.upstairs) this.send('bus', g.seats);
  }

  syncSeats(mask) {
    for (let i = 0; i < 3; i++) if (mask & (1 << i)) this.seat(i);
  }

  lunch(announce) {
    const { q, g, sim } = this;
    g.bellUntil = q.t + 5;
    g.bellReady = q.t + 9;
    sim.flash(g.window.x, 2, g.window.z, GOLD);
    sim.note('Lunch! Five seconds to move.', '¡A comer! Tienes cinco segundos.');
    if (announce) {
      if (this.wire) this.send('bell', millis(q.time));
      if ((g.seats & 3) === 3 && !g.jammed) this.seat(2);
    }
  }

  made(p, b) {
    if (!p || p.down || this.g.drop || this.g.link === 'waiting' || this.q.time <= 0) return true;
    if (b.bank && b.hitBoard && this.q.t >= this.g.bellReady) this.lunch(true);
    if (this.q.lastPlay) this.q.time = 0;
    // The shared shot engine credits the make and serves the other side.
    return false;
  }

  raise(team, n, runner) {
    const { q, g, sim } = this;
    const id = ticket(g, team);
    const at = hatch(g, n);
    if (!canAsk(g, team) || at?.team !== team) return;
    const until = q.t + Math.min(12, g.left - DROP_CUTOFF);
    if (this.wire && !this.wire.upstairs) {
      // Keep the volunteer visible until an ordered answer, quarter change or split.
      g.pending = { id, n, runner, team };
      this.send('offer', id, n);
      return;
    }
    g.spent |= stamp(id);
    g.offer = { id, n, team, runner, until };
    this.send('raise', id, n, millis(q.time - (until - q.t)));
    sim.flash(at.x, 0.7, at.z, GOLD);
    sim.note('Hatch ' + n + ' is up! Slam or guard it.', '¡Trampilla ' + n + ' lista! Clava o defiende.');
  }

  cancel() {
    const offer = this.g.offer;
    if (!offer) return;
    this.g.offer = null;
    this.send('deny', offer.id);
  }

  attempt(p) {
    const { sim, q, g } = this;
    const o = g.offer;
    if (
      !o ||
      p.down ||
      p.team !== o.team ||
      q.ball.owner !== p.id ||
      q.t >= o.until ||
      g.left < DROP_CUTOFF ||
      (this.wire && !this.wire.upstairs)
    )
      return false;
    const at = hatch(g, o.n);
    if (dist(p, at) > 2.2) return false;
    const blocker = defender(q, p.team, at);
    if (blocker) {
      this.cancel();
      sim.give(blocker);
      sim.flash(at.x, 1, at.z, RED);
      sim.note('Two feet planted! Hatch denied.', '¡Pies firmes! Trampilla bloqueada.');
    } else this.drop(p.id, 0);
    return true;
  }

  drop(setter, age) {
    const { q, g } = this;
    const { id, n, team, runner } = g.offer;
    g.offer = null;
    g.drop = { id, n, team, runner, setter, phase: 'dust', land: q.t + 0.8 - age, until: q.t + 5 - age };
    g.jammed = !(g.seats & 4);
    this.park();
    const h = hatch(g, n);
    Object.assign(q.ball, { x: h.x, y: 3.2, z: h.z });
    if (this.wire?.upstairs) this.send('slam', id, n, millis(q.time));
    this.sim.note('Mind the hatch!', '¡Cuidado con el aro!');
  }

  land(d) {
    const { g, q, sim } = this,
      at = hatch(g, d.n);
    d.phase = 'choice';
    sim.flash(at.x, 0.5, at.z, GOLD);
    for (const z of q.foes) {
      if (dist(z, at) <= 3.8) {
        z.hp = 0;
        z.stun = q.t + 2;
        z.vy = 8;
      }
    }
    for (const p of sim.players()) {
      if (!p.down || !active(p)) continue;
      if (p.id === d.runner) {
        p.x = at.x;
        p.z = at.z;
        p.vx = p.vz = p.y = p.vy = 0;
        p.stun = 0;
        p.immune = Math.max(p.immune || 0, d.until);
      } else if (dist(p, at) < 2.8) {
        p.vy = 8;
        p.vx = (p.x - at.x || 1) * 3.6;
        p.vz = (p.z - at.z) * 3.6;
      }
    }
    sim.note(
      g.seats & 4 ? 'Reverse dunk for two!' : 'One dunk. Two points or Lou?',
      g.seats & 4 ? '¡Clavada al revés por dos!' : 'Una clavada. ¿Dos puntos o Lou?',
      3.7,
    );
  }

  choose(p, pick) {
    const { q, g } = this,
      d = g.drop;
    if (
      !d ||
      d.runner !== p.id ||
      !p.down ||
      !active(p) ||
      d.phase !== 'choice' ||
      q.t >= d.until ||
      q.time <= 0 ||
      (pick === MOP && g.seats & 4)
    )
      return;
    if (this.wire) {
      d.phase = 'wait';
      d.pick = pick;
      this.send('choice', d.id, pick);
    } else this.resolve(pick);
  }

  resolve(pick, confirmed = false) {
    const { q, g, sim } = this;
    const d = g.drop;
    if (!d) return;
    g.drop = null;
    const h = hatch(g, d.n);
    if (pick === REVERSE) {
      const scorer = q.crew[d.runner] || q.crew[d.setter];
      if (!confirmed) sim.score(d.team, 2, scorer);
      else if (scorer) scorer.points += 2;
      if (scorer?.down) {
        scorer.vy = 8;
        sim.pose?.(scorer, 'slam', 0.65);
      }
      sim.note('Up and in! Two from below!', '¡Dos puntos desde abajo!');
      sim.flash(h.x, 3, h.z, GOLD);
    } else if (pick === MOP) {
      sim.note('Lou grabs the mop! No basket.', '¡Lou se agarra del trapeador! Sin puntos.');
      const runner = q.crew[d.runner];
      if (runner) runner.saves++;
      sim.flash(h.x, 2, h.z, MINT, 'save');
      this.seat(2);
    } else sim.note('Too late. Back upstairs!', 'Se acabó el tiempo. ¡Arriba!');
    g.last = { n: d.n, team: d.team, runner: d.runner, pick, at: q.t };
    if (q.lastPlay) q.time = 0;
    if (!confirmed) {
      this.send('result', d.id, pick, ...q.score, g.seats);
      sim.serve(1 - d.team);
      this.pulse(true);
    } else this.park();
  }

  frozen(p) {
    const d = this.g.drop;
    return this.g.link === 'waiting' || (p.down && d?.runner === p.id && d.phase !== 'dust');
  }

  // A human runner gets first dibs on the band, including after halftime
  // when the only player started upstairs. A runner who escorts the guard
  // instead, or asks with Pass, hands the other pickup back to the bench.
  // All-bot crews and a floor rebuilt after a link loss remain independent.
  passenger(p) {
    const { g, q, sim } = this;
    if (!p.bot || g.route[0].aboard || g.route[0].guide >= 0 || g.helpUntil > q.t) return available(g, p);
    const people = sim.players().filter((v) => !v.bot);
    const giveTurn = people.some((v) => v.down) || (g.link === 'single' && g.quarter < 3 && people.length > 0);
    return available(g, p, giveTurn && !this.humanEscort);
  }

  action(p, c) {
    const { q, g } = this;
    if (g.link === 'waiting' || q.time <= 0) return true;
    if (p.ghost) return !p.down;
    if (p.stun > q.t) return true;
    if (!p.down) return !!g.drop || (c.act && this.attempt(p));
    if (g.drop?.runner === p.id) {
      if (c.act) this.choose(p, MOP);
      else if (c.shoot) this.choose(p, REVERSE);
      return true;
    }
    if (c.pass && !p.bot && available(g, p) && this.sim.players().some((v) => v.down && v.bot)) {
      g.helpUntil = q.t + 16;
      p.called = q.t + 2;
      this.sim.flash(p.x, p.y + 2.18, p.z, MINT, 'call');
    }
    c.pass = false;
    const h = pad(g, p);
    if (c.trick && canAsk(g, p.team) && dist(p, h) < 2.35) {
      this.raise(p.team, h.n, p.id);
      return true;
    }
    if (!c.act) return false;
    const a = this.passenger(p);
    if (a && dist(p, a) < 2.35 && !g.route.some((r) => r.guide === p.id)) {
      a.guide = p.id;
      if (!p.bot) this.humanEscort = true;
      a.phase = 'run';
      this.sim.flash(a.x, 1.5, a.z, MINT);
      return true;
    }
    if (canAsk(g, p.team) && dist(p, h) < 2.35) {
      this.raise(p.team, h.n, p.id);
      return true;
    }
    return false;
  }

  downstairs(dt) {
    const { q, g, sim } = this;
    if (q.t < g.bellUntil) {
      for (const z of q.foes) {
        z.target = { x: g.window.x, z: g.window.z, until: g.bellUntil };
      }
    }
    for (let i = 0; i < 2; i++) {
      const a = g.route[i];
      if (a.aboard || a.guide === -1) continue;
      const p = q.crew[a.guide];
      if (!active(p) || !p.down) {
        a.guide = -1;
        a.phase = 'wave';
        continue;
      }
      const d = dist(a, p);
      if (d > 0.75) {
        const step = Math.min(1, (dt * (q.t < g.bellUntil ? 7.6 : 6.2)) / d);
        a.x += (p.x - a.x) * step;
        a.z += (p.z - a.z) * step;
        a.phase = 'run';
      } else a.phase = 'wave';
      if (dist(g.bus, a) < 2.4) this.seat(i);
    }
    for (const p of sim.players()) {
      if (!p.down || !p.ghost) {
        this.recover.delete(p.id);
      } else if (!this.recover.has(p.id)) {
        this.recover.set(p.id, q.t + 4);
      } else if (q.t >= this.recover.get(p.id)) {
        sim.revive(p, 3);
        p.x = g.bus.x;
        p.z = g.bus.z - 2;
        this.recover.delete(p.id);
      }
    }
  }

  bot(p, c) {
    const { sim, g, q } = this;
    const o = g.offer;
    const steer = (target, stop = 0.55) => {
      c.pass = c.act = c.shoot = c.trick = c.hold = c.jump = false;
      c.x = c.z = 0;
      if (target) sim.steer(c, target, p, stop);
    };
    if (p.ghost && p.down && g.link !== 'waiting') return;
    if (!active(p) || g.link === 'waiting') return steer();
    if (!p.down) {
      if (g.drop) return steer();
      // In the last-shot drill a basement player needs time to read the
      // panel numbers. Don't let the fill shooter end the game at tipoff.
      if (q.lastPlay && !o && g.left > 13 && sim.players().some((v) => v.down && !v.bot && active(v))) {
        if (q.ball.owner === p.id) return steer({ x: -1.9, z: -6.7 });
        return steer({ x: p.team ? 1.4 : -2.3, z: p.team ? -10.2 : -8.4 });
      }
      if (o && o.team === p.team && q.ball.owner === p.id) {
        const h = hatch(g, o.n);
        steer(h);
        c.act = dist(h, p) < 1.65;
      } else if (o && o.team !== p.team && (g.quarter + p.id) % 3 === 0) {
        steer(hatch(g, o.n), 0.8);
      } else if (q.ball.owner === p.id && g.bellReady <= q.t && g.seats !== 7 && !g.jammed) {
        const rim = sim.hoop(p.team),
          d = dist(p, rim);
        const spot = { x: p.team ? 2 : -2, z: rim.z * 0.6 };
        steer(spot);
        c.act = d > 3.6 && d < 6.8 && g.left < 33;
      }
      return;
    }

    const d = g.drop;
    if (d?.runner === p.id) {
      steer(hatch(g, d.n));
      if (d.phase === 'choice' && q.t >= d.land + 0.9) {
        // A late volunteer rescues Lou. An earlier one saves him when
        // the rest of the crew is aboard, otherwise tries for the lead.
        c.act = !(g.seats & 4) && (g.quarter >= 3 || (g.seats & 3) === 3);
        c.shoot = !c.act;
      }
      return;
    }
    if (o?.runner === p.id || g.pending?.runner === p.id) {
      steer(hatch(g, (o || g.pending).n));
    } else if (g.route.some((a) => a.guide === p.id)) {
      steer(g.bus, 0.7);
    } else {
      const a = this.passenger(p);
      const h = pad(g, p);
      const otherRunner = sim.players().some((u) => u.down && u.team === p.team && !u.bot && active(u));
      const signal =
        canAsk(g, p.team) &&
        !(a && g.helpUntil > q.t) &&
        !otherRunner &&
        g.ballTeam === p.team &&
        (g.jammed || !a || (g.quarter === 1 && p.team === 0 && g.left > 30));
      if (signal) {
        steer(h);
        c.trick = dist(p, h) < 2.1;
      } else if (a) {
        steer(a);
        c.act = dist(p, a) < 1.9;
      } else steer(h, 0.9);
    }
    if (!c.act && !c.trick && q.t >= (this.nextAttack.get(p.id) || 0)) {
      const foe = nearest(
        q.foes.filter((z) => z.hp > 0),
        p,
      );
      if (foe && dist(p, foe) < 3.6) {
        c.shoot = true;
        const range = dist(foe, p) || 1;
        c.aimX = (foe.x - p.x) / range;
        c.aimZ = (foe.z - p.z) / range;
        this.nextAttack.set(p.id, q.t + 0.6);
      }
    }
  }

  step(dt) {
    const { sim, g, q } = this;
    const prev = g.quarter;
    if (this.wire) this.network();
    if (g.link === 'waiting') {
      sim.spawnAt = q.t + 2;
      q.time = this.wire?.upstairs && q.lastPlay ? 22 : LENGTH;
      return;
    }
    // Put the dead in the path of both escorts before the bus fills.
    // Leave the hatches clear while a new runner reads the choices.
    if (!this.crowd && !this.wire?.upstairs) {
      this.crowd = true;
      for (const [x, z] of [
        [-7.2, 1.4],
        [-1.1, 0.4],
        [6, -3.2],
        [-1.8, 11.6],
      ]) {
        if (q.foes.length >= 8) break;
        sim.foe(x, z).stun = q.t + (q.lastPlay ? 1.25 : 0.4);
      }
    }
    quarter(q);
    const official = !this.wire || this.wire.upstairs;
    if (g.quarter !== prev) {
      if (g.offer && official) this.cancel();
      g.pending = null;
      if (g.quarter === 3 && g.link === 'single') {
        if (g.drop) this.resolve(0);
        for (const p of sim.players()) p.down = !p.down;
        this.lineUp();
        sim.note('Halftime! Trade floors with your teammate.', '¡Descanso! Cambia de piso con tu equipo.', 4);
      }
    }
    if (g.offer && official && (q.t >= g.offer.until || g.left < DROP_CUTOFF)) this.cancel();
    if (g.drop) {
      const d = g.drop;
      if (d.phase === 'dust') {
        q.ball.y = 0.3 + 2.9 * Math.max(0, (d.land - q.t) / 0.8);
        if (q.t >= d.land) this.land(d);
      }
      if (d.phase !== 'dust') {
        const p = q.crew[d.runner];
        if (active(p) && p.down) Object.assign(q.ball, { x: p.x, y: p.y + 1.3, z: p.z });
        else q.ball.y = -50;
      }
      if (official && (q.t >= d.until || q.time <= 0)) this.resolve(0);
      else if (official && d.phase === 'choice' && d.remotePick) this.resolve(d.remotePick);
    }
    if (!this.wire?.upstairs) this.downstairs(dt);
    if (official) {
      g.ballTeam = g.drop?.team ?? sim.owner()?.team ?? q.ball.team ?? -1;
      this.pulse();
    }
  }

  expire() {
    const { q, g, sim } = this;
    if (q.finished) return true;
    if (this.wire && !this.wire.upstairs && this.lastClock > 0) return true;
    if (g.drop) this.resolve(0, this.wire?.upstairs === false);
    const [a, b] = q.score;
    g.upWinner = a === b ? -1 : a > b ? 0 : 1;
    g.busWon = g.seats === 7;
    g.wonBy = sim
      .players()
      .filter((p) => (p.down ? g.busWon : p.team === g.upWinner))
      .map((p) => p.id);
    this.pulse(true);
    const en = a + '–' + b + (g.busWon ? ' · All aboard!' : ' · The bus left short');
    const es = a + '–' + b + (g.busWon ? ' · ¡Todos a bordo!' : ' · Faltó gente en el autobús');
    sim.finish(g.upWinner, en, es);
    return true;
  }

  dispose() {
    if (this.match && this.post.contest === this.match) this.post.close();
  }
}
