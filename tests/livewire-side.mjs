import assert from 'node:assert/strict';
import { SideShow, stampCount, dareText, nextGate } from '../src/sideShow.js';
import { Simulation } from '../src/disasterSim.js';
import { civilization } from '../src/disasterSave.js';
import { DisasterPilots } from '../src/disasterPilots.js';
import { settingsFor } from '../src/botKit.js';
const design = [0, 4, 0, 7, 1, 10, 1, 7];
const seed = 65;
const fixture = {
  offer({ kind = 0 }) {
    return {
      kind,
      route: [
        { x: 2, z: 4 },
        { x: -7, z: 2 },
        { x: -13, z: -3 },
      ].slice(0, [3, 5].includes(kind) ? 3 : 1),
    };
  },
};
const sign = (o, id) => o.input(id, { join: { kit: design }, round: o.q.round });
for (const mode of [254, 255]) {
  const o = new Simulation(mode, [0, 1, 2, 3], {}, null, seed);
  for (const i of o.ids) sign(o, i);
  const q = o.q,
    [a, b, c, d] = Object.values(q.crew);
  d.bot = 4;
  q.race = true;
  q.teamGame = true;
  a.side = b.side = 0;
  c.side = d.side = 1;
  const show = new SideShow(fixture);
  show.reset(o);
  q.mobs = [{ hp: 1000, x: 10, z: 0, h: 0 }];
  for (let k = 0; k < 6; k++) {
    o.t += 40;
    a.x = b.x = c.x = 26;
    a.z = b.z = c.z = 12;
    const players = [a, b, c];
    show.roll(o, players, k);
    const bet = q.dare;
    const mark = nextGate(bet, a);
    assert.equal(bet.kind, k);
    assert(dareText(bet).every(Boolean) && dareText(bet, true).every(Boolean));
    assert.notEqual(dareText(bet)[1], dareText(bet, true)[1]);
    o.inputs[d.id] = { fire: true };
    for (let n = 0; n < 30; n++) {
      Object.assign(d, bet.route[n % bet.route.length], { ride: true, h: 1.5, v: 2, fire: o.t + 1 });
      d.ko++;
      o.t += 0.025;
      show.update(o);
    }
    assert.equal(bet.leader, -1);
    assert.equal(bet.won, undefined);
    d.x = 28;
    a.ride = k === 3;
    a.h = 0;
    a.v = 0;
    Object.assign(a, mark);
    o.inputs[a.id] = { fire: true };
    for (let n = 0; n < 100 && !bet.won; n++) {
      o.t += 0.04;
      if (k === 0 && n % 12 === 0) a.fire = o.t + 0.5;
      if (k === 1) {
        a.h = 1.4;
        a.v = 4;
      }
      if (k === 2) {
        a.x = mark.x + Math.sin(n * 0.12) * 2.4;
        a.z = mark.z + Math.cos(n * 0.12) * 2.4;
      }
      if (k === 3 || k === 5) Object.assign(a, nextGate(bet, a));
      if (k === 4 && n === 7) a.ko++;
      show.update(o);
    }
    assert(bet.won, 'dare ' + k);
    assert.equal(bet.leader, 0);
    assert.equal(stampCount(q.city), k + 1);
    assert(b.shield > o.t);
    assert(!(c.shield > o.t));
    assert(!(d.shield > o.t));
    if (k === 0) assert(b.shards > o.t);
    if (k === 1) assert.equal(b.v, 16);
    if (k === 2) assert(q.mobs[0].hp < 1000);
    if (k === 4) assert(q.mobs[0].stall > o.t);
    if (k === 5) assert(a.sugar > o.t);
    o.t += 3;
    show.update(o);
    assert.equal(q.dare, null);
    assert.equal(q.city.carnival, k + 1);
  }
  assert.equal(civilization(q.city).medals, 63);
  show.roll(o, [a, b, c], 5);
  o.t += 18;
  show.update(o);
  assert.equal(q.dare, null);
  assert.equal(q.city.carnival, 6);
}
{
  const o = new Simulation(255, [0, 1, 2, 3, 4, 5, 6, 7], {}, null, 111);
  sign(o, 0);
  sign(o, 1);
  const q = o.q;
  const active = o.ids.slice(2).map((id) => ({ id, bot: id }));
  const ai = new DisasterPilots({ active, seed, config: settingsFor({ fill: 8, tactics: 'mix' }) }, o);
  q.race = q.teamGame = true;
  for (const b of Object.values(q.crew)) b.side = b.id % 2;
  ai.update(o);
  ai.direct('hold');
  for (let j = 0; j < 10; j++) {
    o.t += 0.05;
    ai.update(o);
  }
  assert.equal(ai.formation.get(2).order, 'hold');
  assert.equal(ai.formation.get(3).order, 'mix');
  assert(!ai.rally(o, q.crew[3]));
  assert(ai.rally(o, q.crew[1]));
  assert(!ai.rally(o, q.crew[1]));
  o.t += 0.2;
  ai.update(o);
  assert.equal(ai.formation.get(2).order, 'hold');
  assert.equal(ai.formation.get(3).order, 'rally');
  assert(ai.rally(o, q.crew[0]));
  o.t += 0.2;
  ai.update(o);
  assert.equal(ai.formation.get(2).order, 'rally');
  o.t += 6;
  ai.update(o);
  assert.equal(ai.formation.get(2).order, 'hold');
  q.teamGame = false;
  o.t += 0.25;
  ai.update(o);
  assert.equal(ai.formation.size, 0);
  assert(!ai.rally(o, q.crew[0]));
  q.race = false;
  const human = q.crew[1];
  human.vote = 5;
  human.candidate = 2;
  human.pick = 1;
  human.ghost = true;
  const rig = human.rig;
  ai.replace(o, { id: 1, bot: 1 });
  assert.equal(human.rig, rig);
  assert(human.ghost);
  assert(human.pick == null && human.vote < 0 && human.candidate < 0);
  human.ghost = false;
  for (const k of [6, 11, 12, 13]) o.utility(human, k);
  assert(human.vote < 0 && human.candidate < 0);
  q.task = 'choose';
  q.city.decision = 0;
  for (let j = 0; j < 80; j++) {
    ai.update(o);
    o.t += 0.04;
  }
  assert([...ai.pilots].every(([id, s]) => !(o.inputs[id]?.buttons & 1)));
  assert.equal(q.city.decision, 0);
}
console.log(
  'PASS six dares, fair prizes, seat replacement, player-only decisions, team orders and rally isolation',
);
