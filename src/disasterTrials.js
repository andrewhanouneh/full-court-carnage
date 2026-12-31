import { shortName } from './botKit.js'
import { finalRow, finalStage } from './disasterFinales.js';
import {
  front,
  bounded,
  body,
  team,
  living,
  block,
  impulse,
  toward,
  dist,
  carve,
  nearest,
  heading,
  point,
} from './disasterSpace.js';
import { instruments } from './disasterData.js';
import { cleanDesign } from './rigLinks.js';

// The named mechanisms are also the on-field prompts. Each act changes how the
// fight plays and has a way through for a lone pilot with a stock machine.
export const mechanisms = [
  [
    ['Chain the bath plug', 'Ride the surge'],
    ['Grab a decoy', 'Return it to the nest'],
    ['Open the air valve', 'Winch the duck down'],
    ['Enter through the bill', 'Disarm the left reed', 'Pull out the squeaker'],
  ],
  [
    ['Break a support', 'Inspect the lobby'],
    ['Find the tenant union', 'Negotiate rent'],
    ['Climb the fire escape', 'Disconnect the lift'],
    ['Serve the eviction', 'Ignite the foundations'],
  ],
  [
    ['Catch the bad idea', 'Erase a memory'],
    ['Jam the cloning booth', 'Reverse the copier'],
    ['Hack the predictor', 'Burn the answer key'],
    ['Record your double', 'Delete the original thought'],
  ],
  [
    ['Unplug the left magnet', 'Cut the conveyor'],
    ['Find the parking token', 'Free the captured car'],
    ['Return a stolen wheel', 'Overload the strip'],
    ['Lift the exit barrier', 'Crash through checkout'],
  ],
  [
    ['Steal the cake knife', 'Slice a support'],
    ['Ride a fallen tier', 'Remove the candles'],
    ['Climb the icing ramp', 'Smash the topper'],
    ['Collect the bouquet', 'Launch the couple'],
  ],
  [
    ['Grab the tongs', 'Cut the first link'],
    ['Find the weak seam', 'Cut the next link'],
    ['Close the mustard valve', 'Split the third link'],
    ['Grab a giant bun', 'Grill the last link'],
  ],
  [
    ['Drill through a tooth', 'Assemble the booster'],
    ['Cap one nostril', 'Plug the other vent'],
    ['Fuel the ship', 'Enter low orbit'],
    ['Catch the satellite', 'Launch at the core'],
  ],
  [
    ['Anchor the bathmat', 'Shut the supply'],
    ['Jump onto the seat', 'Find the float valve'],
    ['Catch the plunger', 'Reverse the vortex'],
    ['Open the tank', 'Pull the plug'],
  ],
  [
    ['Clock in', 'Submit the performance review'],
    ['Get a red stamp', 'File form 8-B'],
    ['Dismiss middle management', 'Shred the promotion list'],
    ['Find the board minutes', 'Resign on everyone’s behalf'],
  ],
];
export const guidance = [
  [
    'Run across the basin between waves.',
    'Decoys confuse the nursery bombs.',
    'Opening the valve drops the duck within reach.',
    'The reeds are inside. Sprint to the squeaker.',
  ],
  [
    'The lobby has a very active security deposit.',
    'The union halves the rent.',
    'Use the lift or jump. Pull the lever in the air.',
    'Deliver the papers, then launch the building.',
  ],
  [
    'It learns the gun you use most. Switch with J.',
    'Take back the copier to turn a duplicate.',
    'The red cross predicts where you’ll be. Turn away.',
    'Catch a recording and it will fight for you.',
  ],
  [
    'Hit the magnets to get parts back.',
    'Reclaim your machine at the gold ring.',
    'Stolen cargo makes the cart harder to turn.',
    'Smash the checkout, on foot or behind the wheel.',
  ],
  [
    'Dodge the icing. The collapsed tiers become ramps.',
    'Bounce off a fallen tier to reach the candles.',
    'Use a layer as a springboard.',
    'The bouquet turns the topper into a rocket.',
  ],
  [
    'Cut the hot dog at the gold seam.',
    'The loose links now fight independently.',
    'Defeat any surviving links before the last bite.',
    'The grill helps finish stragglers.',
  ],
  [
    'Drilling through teeth earns flight components.',
    'Plug both vents before Kevin sneezes.',
    'Tap the orbital pad to launch. Fire from the air.',
    'Ride the last launch and shoot down.',
  ],
  [
    'Fight against the pull, then open the inlet.',
    'Use a floating bathroom tile for lift.',
    'Bring back the plunger to interrupt a flush.',
    'Jump as you approach the marked plug.',
  ],
  [
    'Reviews suspend weapons. Hand in the paperwork.',
    'Find the stamp before you file.',
    'Promoted zombies share armor. Shred their paperwork.',
    'The board can only be dissolved by resignation.',
  ],
];
export function startTrial(o) {
  const { q, t } = o,
    x = q.boss,
    id = x.id,
    n = x.phase;
  x.sequence = 0;
  x.began = t;
  x.fired = 0;
  x.jammed = 0;
  x.next = t + (n ? 2.65 : 4.25);
  x.trial = mechanisms[id][n].length;
  x.baseX = x.x;
  x.baseZ = x.z;
  if (id === 0 && n === 3) {
    x.door = point(x.x, x.z + 2);
    x.throat = bounded(q, x.x + 4, x.z - 5);
  }
  if (!x.finale && id === 8 && n === 3) {
    x.staff = Array.from({ length: 5 }, (_, j) => ({
      x: x.x + (j - 2) * 2.68,
      z: x.z - 3 * Math.abs(j % 2),
      rank: 2 - Math.abs(j - 2),
    }));
  }
  if (id === 6 && !x.finale) {
    for (let j = 0; j < 5; j++) {
      const p = bounded(q, Math.sin(j * 1.257 + n) * 10, Math.cos(j * 1.257 + n) * 11);
      block(o, p, 18, 3, { tooth: true });
    }
  }
  nextLatch(o);
}
function nextLatch(o) {
  const { q, t } = o,
    x = q.boss,
    id = x.id,
    n = x.phase,
    i = x.sequence;
  const name = x.finale ? (i < 2 ? finalRow(x)[1 + i] : null) : mechanisms[id][n][i];
  if (!name) {
    x.form = false;
    x.weak = t + 4;
    return;
  }
  const angle = n * 1.56 + (i ? 1 : -1) * 1.32 + id * 0.36;
  const d = id === 5 ? 11 : id === 6 ? 12 : id === 3 ? 9.3 : 7;
  const anchor = id === 6 ? point(0, 0) : point(x.baseX, x.baseZ);
  let a = bounded(q, anchor.x + d * Math.sin(angle), anchor.z + d * Math.cos(angle));
  let height = 0;
  if (id === 0 && n === 3)
    a =
      i === 0
        ? bounded(q, x.x, x.z + 2.65)
        : i === 1
          ? bounded(q, x.x - 1.63, x.z - 1.34)
          : bounded(q, x.x + 1.9, x.z - 2.3);
  if ((id === 1 && n > 1) || (id === 4 && n > 0) || (id === 7 && n > 0)) {
    height = i ? 1.68 + n * 0.38 : 0.61;
    const platform = block(o, a, id === 4 ? 17 : id === 1 ? 4 : 16, 8, {
      platform: true,
      boost: 15,
      locked: true,
      platformOf: x.phase,
      expires: t + 19,
    });
    if (platform) x.step = platform.id;
  }
  x.form = { ...a, name, until: t + 14, h: height, index: i };
  if (id === 1 && i === 0 && n > 0) o.spawn([0, 2, 6, 14][n], a, n > 1);
  if (id === 4 && i === 1 && n > 0) {
    const z = o.spawn(8, a);
    if (z) z.candle = true;
  }
}
export function trialPrompt(o) {
  const { q, t } = o,
    x = q.boss;
  if (x.form) return x.form.name + (x.form.h > 1 ? ' • high' : '');
  if (x.buds.length && x.phase === 3) return 'Defeat loose links • ' + x.buds.length;
  if (x.id === 6 && x.phase >= 2) return 'L launch • H fire from orbit';
  return x.fired ? 'Exposed • H fire or L strike' : 'Brace for the first attack';
}
export function confiscate(o, b) {
  const { q, t } = o,
    x = q.boss;
  if (!b.ride || b.captured || x.cars?.length >= 3) return;
  (x.cars ??= []).push({ id: b.id, plan: cleanDesign(b.rig), at: t });
  b.ride = false;
  b.captured = true;
  b.v = 12;
  b.park = null;
  for (const u of team(q))
    if (u.seat === b.id) {
      u.seat = null;
      u.v = 9;
    }
  o.note(shortName(b) + ' lost a machine. Break the marked magnet to recover it.');
}
export function freeCars(o) {
  const { q } = o,
    x = q.boss;
  for (const c of x.cars || []) {
    const u = q.crew[c.id];
    if (!u) continue;
    u.captured = false;
    const a = bounded(q, u.x + 1.9, u.z);
    u.park = body(a.x, a.z);
    u.park.v = 6;
  }
  x.cars = [];
}
export function useTrial(o, b) {
  const { q, t } = o,
    x = q.boss,
    p = x.form,
    n = x.phase,
    i = x.sequence,
    id = x.id;
  if (!p || x.intro > t) return;
  if (p.h > 0.5 && b.h < p.h - 0.25) {
    b.v = 14;
    b.shield = Math.max(b.shield, t + 1.25);
    return o.note('Springboard • press L in the air');
  }
  if (id === 6 && n >= 2 && i === 1) {
    b.v = 18;
    b.orbit = t + 4;
    b.rig.boost = t + 2;
  }
  o.ray(b, p, 1);
  o.burst(p, 2);
  b.points += 18;
  b.coins += 3;
  if (x.finale) finalStage(o, b, x);
  if (id === 0) {
    if (!n) {
      if (i === 0) q.drain = t + 3;
      else b.v = 16;
    }
    if (n === 1) {
      if (!i) b.decoy = true;
      else {
        b.decoy = false;
        x.decoy = t + 6;
        for (const a of q.hazards)
          if (a.label === 'Duckling') {
            a.x = x.x;
            a.z = x.z;
          }
      }
    }
    if (n === 2) {
      x.leak = t + 9;
      x.v = -12;
      x.vx = 0;
      x.vz = 0;
    }
    if (n === 3) {
      if (i === 0) {
        b.inside = t + 18;
        b.shield = t + 4;
        b.scale = 0.53;
        x.inspector = b.id;
      }
      if (i === 2) {
        const u = q.crew[x.inspector] || b;
        u.inside = 0;
        u.scale = 1;
        u.v = 18;
        x.squeaker = true;
      }
    }
  }
  if (id === 1) {
    if (n === 0)
      for (const a of q.props.filter((a) => a.tier && !a.locked).slice(0, 3)) {
        a.base = 0;
        a.vx = 7;
        a.v = 8;
      }
    if (n === 1) {
      x.union = true;
      if (i) b.coins += 15;
    }
    if (n === 2) b.v = 15;
    if (n === 3 && i) {
      x.v = 20;
      x.evicted = true;
    }
  }
  if (id === 2) {
    if (i)
      for (const e of o.tapes) {
        if (e.hostile) {
          e.hostile = false;
          e.ref.hostile = false;
        }
      }
    if (n === 2) x.blind = t + 5;
    if (n === 3) o.echo(b, false);
  }
  if (id === 3) {
    freeCars(o);
    x.jammed = t + 4;
    if (n === 3 && i) {
      b.vz = -15;
      o.vehicle(b, heading(b, x), 26, b.id);
    }
  }
  if (id === 4) {
    x.icing = t + 2;
    if (i) {
      o.drop(p, 3.14, 2, b.id);
      b.v = 14;
    }
  }
  if (id === 5 && i) {
    x.cut = true;
    for (const z of q.mobs.filter((a) => a.sausage)) {
      z.stall = t + 1.5;
      o.hit(z, b, 20);
    }
  }
  if (id === 6 && !n && !i) {
    carve(o, p, 3.6, 3);
    b.rockets = (b.rockets || 0) + 1;
  }
  if (id === 6 && n === 1) x.plugs = (x.plugs || 0) + 1;
  if (id === 7) {
    x.plug = t + (i ? 5 : 2);
    if (n === 2 && i) {
      for (const z of q.mobs) impulse(z, x, 21);
    }
  }
  if (id === 8) {
    x.review = 0;
    b.stall = 0;
    if (i) {
      b.coins += 12;
      for (const z of q.mobs)
        if (z.manager) {
          z.armor = 0;
          z.stall = t + 4;
        }
    }
  }
  x.sequence++;
  nextLatch(o);
  if (!x.form) {
    o.note('Exposed • hit the marked side');
    x.openedAt = t;
  }
}
export function trialTick(o, x, t) {
  if (x.id === 0 && x.phase === 3 && x.form?.index > 0) {
    const b = o.q.crew[x.inspector];
    if (b && !b.ghost) {
      b.inside = t + 0.5;
      b.scale = 0.53;
    }
  }
  if (x.id === 8 && x.review > t) for (const b of living(o.q)) b.fire = Math.max(t + 0.1, b.fire);
  if (x.id === 4 && x.phase > 0 && x.form) {
    const d = x.form;
    d.flame = 0.5 + 0.5 * Math.sin(t * 7);
  }
  if (x.id === 6 && x.phase > 1 && x.fired === 1 && x.orbitCall == null) {
    x.orbitCall = t + 6;
  }
}
