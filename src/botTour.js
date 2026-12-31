import { vec, bearing, gap, places } from './orbitWorld.js';
import { angDiff, clamp } from './util.js';
import { profiles } from './botKit.js';
import { machinePlans } from './rigLinks.js';
import { fightGiant } from './bossRopes.js';
import { PilotMotor } from './pilotMotor.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (p, things) => things.reduce((a, b) => (!a || dist(p, b) < dist(p, a) ? b : a), null);

// Bots produce the same steering, actions and firing flags as a human guest.
// Never vote, spend the team's bank, change city laws or cash out a heist.
export function playPlanet(coach, s) {
  const o = coach.g.mad.orbit,
    { q, t } = o,
    b = q?.crew[s.m.id];
  if (!b || q.cleared || q.finished) return;
  b.bot = s.role;
  let buttons = 0;
  const act = () => {
    if (!(s.action > t)) {
      s.action = t + 0.45 + s.random() * 0.29;
      buttons |= 1;
    }
  };
  if (o.mode <= 212) {
    const target = b.dead && o.mode !== 211 ? 0 : q.target;
    if (!places[target]) return;
    const here = vec(b.n),
      d = gap(here, places[target]);
    const mech = o.mode === 212;
    let turn = bearing(b, target);
    if (!mech && [207, 208].includes(o.mode) && !b.ride) buttons |= 4;
    if (!mech && d < 4 && target !== 0 && o.mode >= 207 && o.mode <= 210) act();
    if (b.dead && d < 4 && target === 0 && o.mode !== 211) act();
    if (b.dead && b.xp >= 3 && o.mode === 211) {
      if (b.mut.includes(b.tool)) buttons |= 2;
      else act();
    }
    if (mech) {
      const focus = q.mobs
        ?.filter((z) => z.hp > 0)
        .sort((a, b) => gap(here, vec(a.n)) - gap(here, vec(b.n)))[0];
      if (focus) {
        const forward = vec(b.f),
          dir = vec(focus.n).projectOnPlane(here).normalize();
        turn = Math.atan2(forward.clone().cross(dir).dot(here), forward.dot(dir)) - (b.aim || 0);
      }
      if (s.action <= t) {
        buttons |= 1;
        s.action = t + 2.1;
      }
    }
    const x = clamp(-turn * 1.8, -1, 1),
      y = clamp(d * 0.27) * clamp(Math.cos(turn));
    o.receive(b.id, { x, y, fire: Math.abs(turn) < 0.7 || d < 6, buttons });
    return;
  }
  if (!b.signed && b.rig) o.receive(b.id, { kit: machinePlans[profiles[s.role][7]][1], round: q.round });
  const pickup = b.load && [0, 15, 16].includes(q.j);
  const goal = pickup ? { x: 0, z: 0 } : q.race ? q.gates[b.gates] : q.pad;
  const enemy = nearest(
    b,
    q.mobs.filter((x) => x.hp > 0),
  );
  let target = goal || q.crew[0];
  if ((q.j === 5 || b.ghost) && enemy) target = enemy;
  if (!target) return;
  const drive = (s.motor ??= new PilotMotor(s.seed, s.level));
  const launcher = q.j === 12 && q.rim && !b.ghost;
  if (launcher) {
    // Spread around the pad, then break for the rebound. Delay and drift
    // still come from the same pilot controls as the rest of the tour.
    const angle = (b.id * Math.PI) / 4 + q.done * 1.25;
    const r = q.toss ? 3.25 : 1.83;
    const center = q.toss ? { x: 0, z: 0 } : q.pad;
    target = { x: center.x + Math.cos(angle) * r, z: center.z + Math.sin(angle) * r };
    if (
      t >= q.rim.ready + 1.65 &&
      t < q.rim.ready + 1.95 &&
      !q.toss &&
      !(s.hop > t) &&
      !b.h &&
      s.random() < 0.16 * (1 + s.level)
    ) {
      buttons |= 8;
      s.hop = t + 2.4;
    }
  }
  let avoid;
  if (q.j === 5 && !b.ghost) {
    // A close-up cluster of eight giants hides the wind-up. Give each
    // pilot a shooting lane, and let them peel away from the front line.
    const theta = (b.id * Math.PI) / 4 + 0.34 * Math.sin((t - q.start) * 0.61) + q.boss.phase * 0.6;
    const range = 6.2 + (s.role % 3) * 1.5;
    const teams = Object.values(q.crew).filter((p) => p !== b && !p.ghost);
    target = {
      x: q.boss.x * 0.62 + Math.sin(theta) * range,
      z: q.boss.z * 0.62 + Math.cos(theta) * range,
    };
    avoid = [...teams, q.boss, ...q.mobs.filter((p) => p.hp > 0)];
    if (q.warning) avoid.push({ ...q.warning, r: 5 });
  }
  const { x, y } = drive.move(
    t,
    b,
    {
      x: target.x,
      z: target.z,
      reach: launcher ? 0.42 : q.j === 5 ? 0.86 : 1.6,
      brake: !q.race,
    },
    avoid,
  );
  const giant = q.j === 5 && !b.ghost && fightGiant(q, t, b, s, enemy);
  if (giant) {
    if (giant.jump) buttons |= 8;
  } else if (launcher ? !q.toss && t >= q.rim.ready + 2 && dist(q.pad, b) < 2.8 : dist(target, b) < 2.64)
    act();
  if (!giant && t > (s.hop || 0) && !b.h && (q.map === 7 || q.map === 11 || s.random() < 0.04)) {
    buttons |= 8;
    s.hop = t + 2.4;
  }
  const rev = q.limit === 4 && Math.floor(t / 7) % 2 ? -1 : 1;
  o.receive(b.id, {
    round: q.round,
    x: x * rev,
    y: y * rev,
    buttons,
    fire: giant ? giant.fire : b.ghost || !!enemy || q.boss?.hp > 0,
  });
}

export function playTour(coach, s) {
  const { m, goal, role } = s,
    { g, clock: t } = coach,
    tour = g.mad,
    a = tour.apoc,
    u = tour.s.players[m.id];
  if (!u || ['medic', 'rally', 'hold'].includes(s.job) || s.locked > t) return;
  const ask = (op, args = {}) => tour.request({ op, ...args }, m);
  if (!a) {
    if (tour.rule === 3 && tour.s.tag === m.id && s.enemy && dist(m.pos, s.enemy.pos) < 2)
      ask('tag', { id: s.enemy.id ?? 0 });
    if (tour.z && !tour.s.open && dist(m.pos, { x: -8.6, z: -13 }) < 3.2) ask('door');
    if (s.enemy && s.action < t && s.noticed < t) {
      ask('fire', { i: (role * 2) % 14 });
      s.action = t + 2 + s.random();
    }
    return;
  }
  const { why: q, seats } = a.s;
  const use = (key) => {
    ask('league', { key, arm: profiles[role][4] % 15, rank: 0 });
    s.action = t + 0.52 + s.random() * 0.35;
  };
  const driving = q?.fleet?.find((c) => c.driver === m.id);
  const riding = seats.includes(m.id);
  s.seat = null;
  if (riding) {
    const car = driving || { x: a.s.ride[0], z: a.s.ride[2], yaw: a.s.yaw, h: a.s.ride[1] };
    s.seat = car;
    if (driving || seats[0] === m.id) {
      const dest = q?.icon >= 0 ? q : (s.enemy?.pos ?? coach.players[0].pos);
      const bearing = Math.atan2(car.x - dest.x, car.z - dest.z),
        delta = angDiff(car.yaw || 0, bearing);
      const d = dist(car, dest);
      ask('steer', {
        gas: d < 1.7 ? 0 : Math.abs(delta) > 1.45 ? 0.34 : 1,
        steer: clamp(-delta * 1.65, -1, 1),
        boost: d > 13 && Math.abs(delta) < 0.24,
        brake: d < 2,
        up: false,
      });
    }
    if (t >= s.action) use(s.enemy ? 11 : 8);
    return;
  }
  if (t < s.action || m.hold) return;
  if (a.mode < 17 && !a.s.found && a.rescue?.position) {
    goal.copy(a.rescue.position);
    if (dist(m.pos, goal) < 2.65) use(7);
    return;
  }
  const car =
    q?.fleet &&
    nearest(
      m.pos,
      q.fleet.filter((c) => c.driver < 0 && c.hp > 0),
    );
  if (car && (role === 0 || role === 5 || (a.mode >= 159 && dist(m.pos, car) < 3))) {
    goal.set(car.x, 0, car.z);
    if (dist(goal, m.pos) < 3) use(0);
    return;
  }
  if (
    !q?.fleet &&
    seats.length > 0 &&
    seats.length < 4 &&
    dist(m.pos, { x: a.s.ride[0], z: a.s.ride[2] }) < 3.6
  ) {
    use(0);
    return;
  }
  if (q?.icon >= 0 && Number.isFinite(q.x + q.z)) {
    const target = a.who(q.carrier)?.pos || q;
    goal.set(target.x, 0, target.z);
    if (dist(m.pos, target) < 2.72) {
      use(8);
      return;
    }
  }
  if (s.enemy && s.noticed < t && s.random() < 0.27) use(11);
}
