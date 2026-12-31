import assert from 'node:assert/strict';
import { Simulation } from '../src/disasterSim.js';
import { service, editRig, bind, pit } from '../src/disasterRig.js';
import { valid } from '../src/scrap.js';
import { fitting, proposedFit, fitIntent } from '../src/fieldFit.js';
import { pitText, pitKeys, cargoPrompt } from '../src/fitLabels.js';
import { cleanDesign, linkRows, machinePlans } from '../src/rigLinks.js';

function room(mode, plan = machinePlans[1][1]) {
  const o = new Simulation(mode, [0, 1, 2], {}, null, 947);
  for (const b of Object.values(o.q.crew)) {
    o.input(b.id, {
      join: { kit: plan, role: 1, tool: 0, mutation: 1, secret: 0, pattern: 1 },
      round: o.q.round,
    });
    Object.assign(b, { ride: true, h: 0, x: b.id, z: 1, coins: 0 });
    bind(b, plan);
  }
  return o;
}

const confirm = (o, b, fit = fitIntent(o.q, b)) => editRig(o, b, { x: 1, fit }, 16);
for (const mode of [254, 255, 293, 316]) {
  for (const [name, plan] of machinePlans) {
    const o = room(mode, plan),
      q = o.q,
      b = q.crew[1],
      r = b.rig,
      n = q.builds;
    r.cargo = 4;
    const original = structuredClone(r);
    service(o, b);
    const e = b.edit;
    assert.equal(e.page, fitting);
    assert.equal(e.id, 1);
    const d = proposedFit(e, r);
    assert(valid(d), name);
    assert.equal(d.kit[e.slot], 4);
    assert.deepEqual(r, original, 'preview is local');
    assert.match(pitText(q, b, true)[0], /Soldar Resorte/);
    assert.match(pitText(q, b, false)[0], /Weld Spring/);
    editRig(o, b, {}, 1);
    assert(!b.edit);
    assert.equal(q.builds, n);
    assert.deepEqual(r, original, 'cancel keeps cargo');
    service(o, b);
    const slot = b.edit.slot;
    confirm(o, b);
    assert.equal(b.edit, null);
    assert.equal(b.coins, 0);
    assert.equal(r.kit[slot], 4);
    assert.equal(r.cargo, original.kit[slot] || 0);
    assert.equal(r.health[slot], 100);
    assert.equal(r.rev, original.rev + 1);
    assert.equal(q.builds, n + 1);
    assert.deepEqual(q.city.trophyRig, d);
    assert.deepEqual(cleanDesign(r), d);
    assert(valid(r));
  }
}
console.log('Preview, append, cancel, install, labels and exhibition passed 60 rig and event pairs');

{
  const o = room(255),
    q = o.q,
    b = q.crew[1],
    r = b.rig;
  r.cargo = 4;
  r.kit[1] = 0;
  r.health[1] = 0;
  service(o, b);
  assert.equal(b.edit.slot, 1, 'reuse a broken mount');
  const intent = fitIntent(q, b);
  editRig(o, b, {}, 2);
  assert.equal(b.edit.slot, 2);
  const was = r.kit[2];
  confirm(o, b, intent);
  assert.equal(r.kit[2], was);
  assert.equal(r.cargo, 4, 'ignore a confirmation that no longer matches');
  const good = fitIntent(q, b);
  o.input(1, { buttons: 16, fit: good, round: q.round });
  o.input(1, { x: 0, round: q.round });
  o.step(0.025);
  assert(!b.edit);
  assert.equal(r.cargo, was);
  assert.equal(r.kit[2], 4);
  const n = q.builds;
  b.action = 9;
  o.input(1, { buttons: 16, fit: good, round: q.round });
  o.step(0.025);
  assert.equal(b.edit, null, 'replayed confirmations do not open another picker');
  assert.equal(q.builds, n);
}

{
  const o = room(254),
    q = o.q,
    [owner, a, b] = Object.values(q.crew);
  q.race = false;
  owner.rig.cargo = 2;
  for (const pilot of [a, b]) {
    pilot.ride = false;
    pilot.park = null;
    pilot.rig.cargo = 5 + pilot.id;
    pit(o, pilot);
    assert.equal(pilot.edit.id, 0);
    for (let i = 0; i < 6; i++) editRig(o, pilot, {}, 4);
    assert.equal(pilot.edit.page, fitting);
    pilot.edit.slot = 0;
  }
  const stale = fitIntent(q, b),
    was = owner.rig.kit[0];
  confirm(o, a);
  assert.equal(a.rig.cargo, was);
  assert.equal(owner.rig.cargo, 2);
  assert.equal(owner.rig.kit[0], 6);
  editRig(o, b, {}, 0);
  confirm(o, b, stale);
  assert.equal(owner.rig.kit[0], 6, 'no blind swap into a modified rig');
  assert.equal(b.rig.cargo, 7);
  b.edit.slot = 0;
  confirm(o, b);
  assert.equal(owner.rig.kit[0], 7);
  assert.equal(b.rig.cargo, 6, 'the second builder gets the actual part displaced');
  assert.equal(owner.rig.cargo, 2);
}

{
  const full = {
    kit: Array(48).fill(1),
    links: linkRows(48),
    frame: [120, 145, 0],
    pose: Array.from({ length: 48 }, (_, i) => [(i % 8) * 80 - 280, Math.floor(i / 8) * 80 - 200, 100, 0]),
  };
  assert(valid(full));
  const o = room(255, full),
    b = o.q.crew[2];
  b.rig.cargo = 4;
  b.rig.health[47] = 4;
  service(o, b);
  assert.equal(b.edit.spot, null);
  assert.equal(b.edit.slot, 47);
  editRig(o, b, {}, 2);
  assert.equal(b.edit.slot, 0);
  o.t += 0.3;
  editRig(o, b, { x: -1 }, 0);
  assert.equal(b.edit.slot, 47);
  confirm(o, b);
  assert.equal(b.rig.kit.length, 48);
  assert.equal(b.rig.kit[47], 4);
  assert.equal(b.rig.cargo, 1);
  b.bot = 3;
  b.rig.kit[33] = 0;
  b.rig.health[33] = 0;
  service(o, b);
  assert.equal(b.rig.kit[33], 1);
  assert.equal(b.rig.cargo, 0);
  assert.equal(b.edit, null);
}

assert.match(cargoPrompt(4, { touch: true }, true), /Resorte · Kit . Soldar/);
assert.match(pitKeys({ touch: true }, true, true), /SOLDAR/);
assert.match(pitKeys({ pad: true }, false, true), /RB/);
assert.match(pitKeys({}, false, true), /E weld/);
console.log(
  'Stale preview, concurrent builders, 48 sockets, bot repair, keyboard, controller and touch passed',
);
