import assert from 'node:assert/strict';
import { ghostHud } from '../src/ghostHud.js';
import { ropeCall } from '../src/bossRopeView.js';

let checked = 0;
const devices = ['keys', 'touch', 'pad', 'ps'];
for (const es of [false, true]) {
  const roles = new Set(),
    tips = new Set();
  for (const device of devices) {
    const trigger = { keys: 'H', touch: es ? 'ASUSTAR' : 'HAUNT', pad: 'RT', ps: 'R2' }[device];
    for (let role = 0; role < 10; role++) {
      for (let soul = 0; soul < 4; soul++) {
        const id = (role + soul * 2 + devices.indexOf(device)) % 8;
        const b = Object.freeze({ id, ghost: true, role, soul, back: 24 });
        const card = ghostHud(b, 8, es, device);
        const empty = ghostHud(b, 8, es, device, { props: [{ life: 0 }], mobs: [] });
        assert.equal(empty.tip !== card.tip, [0, 1, 3, 5].includes(role));
        const occupied = ghostHud(b, 8, es, device, { props: [{ life: 1 }], mobs: [{ hp: 25 }] });
        assert.deepEqual(occupied, card);
        roles.add(card.role);
        tips.add(card.tip);
        assert(card.progress.includes(soul + '/4'));
        assert(card.action.includes(trigger));
        assert(card.swap && card.tip);
        assert.equal(ropeCall({ ropes: { lanes: [{}] } }, b, 8, es), '');
        // Replaying an older packet cannot bring back a stale jump or countdown.
        for (const time of [8, 23.001, 23.999, 24, 24.02, 22, 70]) {
          const copy = JSON.parse(JSON.stringify(b));
          const view = ghostHud(copy, time, es, device);
          assert.deepEqual(view, ghostHud(b, time, es, device));
          assert.deepEqual(copy, b);
          if (time < b.back) assert(view.timer.endsWith(Math.ceil(b.back - time) + 's'));
          else assert.doesNotMatch(view.timer, /[0-9]|NaN|Infinity/);
          assert.equal(ghostHud({ ...b, ghost: false }, time, es, device), null);
          checked++;
        }
      }
    }
  }
  assert.equal(roles.size, 10);
  assert.equal(tips.size, 10);
}
console.log('PASS ghost HUD snapshots, return timing and restored living seats', checked);
