import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { machinePlans } from '../src/rigLinks.js';
import { PostRun, mailHint } from '../src/postRun.js';
import { bounded, dist } from '../src/disasterSpace.js';
import { civilization } from '../src/disasterSave.js';
let cases = 0,
  placements = 0,
  throws = 0;
for (let mode = 254; mode <= 316; mode++)
  for (const world of [0, 1 + (mode % 12)]) {
    const seed = 4639 + mode * 47;
    const sim = new Simulation(mode, [0, 1, 2], { rate: 1, world }, null, seed);
    const { q } = sim;
    for (const b of Object.values(q.crew))
      sim.input(b.id, {
        join: { kit: machinePlans[0][1], tool: 3, mutation: 3, role: 1, secret: 0 },
        round: q.round,
      });
    const b = q.crew[0],
      bot = q.crew[1],
      guest = q.crew[2];
    bot.bot = 0;
    const c = { ours: 0, theirs: 0, mode: 255, bots: 1, people: 2, result: '', arrived: true, away: true };
    const bus = {
      contest: c,
      tick() {},
      point() {
        if (++c.ours === 3) c.result = 'won';
        return true;
      },
    };
    const game = new PostRun(bus);
    const step = () => {
      sim.t += 0.04;
      game.tick(sim);
    };
    step();
    const p = q.post;
    assert(p.live);
    const next = () => {
      for (let i = 0; i < 115 && !p.gate; i++) step();
      const site = p.gate;
      assert(site, 'No route in ' + [mode, q.map]);
      assert(Number.isFinite(site.x + site.z));
      assert(dist(site, bounded(q, site.x, site.z, 0)) < 0.01);
      assert(q.pits.every((h) => dist(h, site) >= (h.r || 0)));
      placements++;
      return site;
    };
    for (let i = 0; i < 3; i++) {
      const first = next();
      Object.assign(bot, first);
      step();
      assert.equal(p.step, 1);
      const last = next();
      Object.assign(bot, last);
      step();
      assert.equal(
        c.ours,
        i,
        JSON.stringify({
          mode,
          world,
          id: p.lead,
          step: p.step,
          first,
          last,
          actor: [b.x, b.z],
          bot: [bot.x, bot.z],
          guest: [guest.x, guest.z],
        }),
      );
      Object.assign(guest, last);
      step();
      assert.equal(c.ours, i + 1);
      assert.equal(guest.posted, i + 1);
      if (!i) {
        c.theirs = 1;
        step();
        const impact = p.strike;
        assert(mailHint(p, b, sim.t, true).includes('Salta'));
        while (sim.t < impact.at - 0.8) step();
        Object.assign(b, { x: impact.x, z: impact.z, h: 1.5 });
        step();
        assert(impact.blocked && p.saved === 1 && b.shield > sim.t);
        b.h = 0;
        c.theirs = 2;
        for (let k = 0; k < 180 && (!p.strike || p.strike === impact); k++) step();
        const second = p.strike;
        assert(second && second !== impact);
        Object.assign(b, { x: second.x - 0.55, z: second.z, h: 0, shield: 0, v: 0 });
        for (let k = 0; k < 100 && !second.hit; k++) step();
        assert(second.hit && !second.blocked && b.v >= 10);
        throws++;
      }
    }
    step();
    assert.equal(p.result, 'won');
    assert.equal(civilization(q.city).derbies, 1);
    assert.equal(p.gate, null);
    for (let i = 0; i < 60; i++) step();
    assert.equal(q.city.derbies, 1);
    cases++;
  }
// An unposted parcel and telegraphed impact survive a change of world.
{
  const o = new Simulation(254, [0], { world: 1 }, null, 25);
  const c = { ours: 1, theirs: 1, mode: 255, people: 2, bots: 1, arrived: true, away: true, result: '' };
  const game = new PostRun({ contest: c, tick() {} });
  game.tick(o);
  o.t += 1.3;
  game.tick(o);
  Object.assign(o.q.crew[0], o.q.post.gate);
  game.tick(o);
  assert(o.q.post.strike && !o.q.post.strike.hit);
  assert.equal(o.q.post.step, 1);
  o.q.intermission = o.t + 6;
  game.tick(o);
  assert.equal(o.q.post.gate, null);
  o.t += 6;
  o.start();
  game.tick(o);
  assert.equal(o.q.post.step, 1);
  assert.equal(o.q.post.strike.at, o.t + 3);
  o.t += 1.3;
  game.tick(o);
  assert(o.q.post.gate);
}
console.log(
  cases,
  'normal and custom matches',
  placements,
  'safe gates',
  throws,
  'parries and impacts on all events',
);
