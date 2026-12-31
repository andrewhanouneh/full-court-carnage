import { shortName, isBot } from './botKit.js'
import { advanceFront, beginFront, frontUse, roadGoal } from './disasterFront.js';
import { daily, dawn } from './disasterCalendar.js';
import { trialPrompt } from './disasterTrials.js';
import { journeys, chapters, chapterMaps, buildings, bylaws, titans } from './disasterData.js';
import { newBoss, bossUse, weak } from './disasterBoss.js';
import {
  mark,
  team,
  living,
  nearest,
  front,
  heading,
  body,
  point,
  block,
  spot,
  bounded,
  dist,
  toward,
  carve,
  impulse,
} from './disasterSpace.js';
import { machinePlans } from './rigLinks.js';
import { launch, service, bind } from './disasterRig.js';

// Activity, target, player brief, arena / boss. Story numbers are stable in checkpoint files.
const war = [
  ['mow', 3, 'Mow lawns and collect scrap for your first machine.'],
  ['build', 3, 'Build two homes and a garage for the neighborhood.'],
  ['rescue', 4, 'Evacuate the first patients before the outbreak spreads.'],
  ['feed', 4, 'The street has teeth. Pull them, then dodge the bite.'],
  ['boss', 1, 'Fight the walking apartment block.', 1],
  ['escort', 4, 'Bolt armor onto your moving fortress.'],
  ['rescue', 4, 'Rescue stranded families above the flood.'],
  ['launch', 3, 'Build a flight deck and dispatch two fighter craft.'],
  ['trade', 3, 'Trade salvage with the carts under the moon.'],
  ['launchpad', 4, 'Load rocket fuel. Jump into the launch window.'],
  ['boss', 1, 'Fly into orbit to challenge Kevin.', 6],
  ['shatter', 4, 'Shatter three reality anchors. Run for the exit.'],
  ['create', 4, 'Reconstruct a universe inside a whale.'],
  ['invade', 4, 'Plant your flags in a rival universe. In a split room both sides race.'],
  ['past', 1, 'Fight your previous city and its former champions.', 2],
];
const warehouse = [
  ['fortify', 3, 'Build barricades at three checkout lanes.'],
  ['rescue', 4, 'Rescue employees from the warehouse floor.'],
  ['farm', 3, 'Jump to plant a farm on the high shelves.'],
  ['forge', 4, 'Forge weapons from bulk merchandise.'],
  ['convoy', 6, 'Intercept the cart cavalry.'],
  ['drill', 4, 'Excavate the cold-chain tunnels to the vault.'],
  ['boss', 1, 'The membership inspector wants a receipt.', 8],
];
const road = [
  ['fuel', 3, 'Refuel your machine before leaving the suburb.', 0],
  ['toll', 3, 'Pay the undead toll or ram the booth.', 5],
  ['cross', 4, 'Cross the collapsing bypass.', 4],
  ['rescue', 3, 'Pick up the infected hitchhikers.', 10],
  ['trade', 4, 'Recover a military convoy.', 9],
  ['convoy', 5, 'Overtake the armored convoy.', 5],
  ['defend', 6, 'Survive the motel siege.', 0],
  ['boss', 1, 'Chase down the highway monster.', 5, 5],
];
const neighbors = [
  ['wake', 3, 'Wake three houses. Jump when they snap.'],
  ['drill', 4, 'Find the source beneath the mailboxes.'],
  ['chase', 4, 'Catch the streets before they move again.'],
  ['rescue', 3, 'Collect samples from the infected garages.'],
  ['choose', 1, 'Choose destruction, a cure or permanent HOA membership.'],
  ['boss', 1, 'Face the heart of the neighborhood.', 1],
];
const cruise = [
  ['oxygen', 3, 'Charge the oxygen main.'],
  ['seal', 5, 'Weld the hull before the air runs out.'],
  ['engines', 3, 'Repair the engines in zero gravity.'],
  ['rescue', 4, 'Rescue passengers.'],
  ['pods', 3, 'Launch the escape pods.'],
  ['boss', 1, 'Flush the stowaway.', 7],
];
const campaigns = [warehouse, road, neighbors, cruise];
const days = [
  ['fortify', 'Build shelter'],
  ['rescue', 'Evacuate families'],
  ['cross', 'Drive the rift'],
  ['fuel', 'Collect fuel'],
  ['defend', 'Repel the horde'],
  ['convoy', 'Break the convoy'],
  ['farm', 'Jump and plant'],
  ['oxygen', 'Restore oxygen'],
  ['trade', 'Deliver supplies'],
];
function dayJob(day) {
  if (day % 10 === 0)
    return [
      'boss',
      1,
      day === 100 ? 'Take down the undead moon.' : 'Clear the eclipse.',
      day === 100 ? 6 : day / 10 - 1,
    ];
  const [act, goal] = days[(day - 1) % 10];
  return [act, 2 + Math.floor((day - 1) / 25), goal + ' before midnight.'];
}
export function chapterInfo(q) {
  const { type, index, city } = q;
  const id = type === 'war' ? (q.undead ? 1 : 0) : type === 'campaign' ? 2 + index : -1;
  const count = type === 'war' ? 15 : type === 'campaign' ? (index === 4 ? 100 : campaigns[index].length) : 1;
  const n = id < 0 ? 0 : city.records[id] % count;
  q.saveIndex = id;
  q.chapter = n;
  q.total = count;
  q.ng = id < 0 ? 0 : city.loops[id];
  const row =
    type === 'war'
      ? war[n]
      : type === 'campaign'
        ? index === 4
          ? dayJob(n + 1)
          : campaigns[index][n]
        : null;
  const map =
    type === 'war'
      ? chapterMaps[n]
      : type === 'campaign'
        ? index === 1
          ? road[n][3]
          : index === 4
            ? (n * 7 + city.seed) % 12
            : journeys[index][2]
        : q.homeMap;
  q.map =
    q.forced >= 0
      ? q.forced
      : type === 'campaign' && index === 4 && (n === 0 || n === 99)
        ? n
          ? 3
          : 0
        : map;
  if (row) {
    q.guide = row[2];
    q.goal = row[1];
    q.task = row[0];
    q.monster = row[4] ?? row[3] ?? 0;
    q.title = type === 'war' ? chapters[n] : journeys[index][0];
    q.wave = 1 + Math.floor(n / (count === 100 ? 5 : 2)) + q.ng;
  }
}
export function town(o) {
  const { q } = o;
  q.sites = [];
  for (const [i, [kind, x, z, lv, life, owner]] of q.city.sites.entries()) {
    const a = bounded(q, (x * q.size.x) / 32, (z * q.size.z) / 29, 2),
      hp = 4 + lv * 3;
    const p = block(o, a, 20 + kind, hp, { owner, site: i, level: lv, locked: true });
    if (p) {
      p.life = Math.ceil((life * hp) / 100);
      q.sites.push(p.id);
    }
  }
}
export function siteHealth(q, p) {
  const row = q.city.sites[p.site];
  if (row) row[4] = Math.max(0, Math.round((100 * p.life) / p.max));
}
export function construct(o, b, kind = b.lot, at = b, gratis = false) {
  const { q } = o,
    c = q.city;
  const p = nearest(
    at,
    q.props.filter((p) => p.site != null),
    2.75,
  );
  if (p) {
    const l = c.sites[p.site];
    if (p.life < p.max) {
      p.life = p.max;
      l[4] = 100;
      o.note('Repairs finished • ' + buildings[l[0]]);
      return true;
    }
    if (l[0] === 11) {
      if (isBot(b)) return false;
      b.candidate = b.id;
      b.law = (b.law + 1) % 6;
      o.note('Ballot • ' + bylaws[b.law]);
      return true;
    }
    if (l[3] >= 6) {
      o.note('Max level • Move to an empty lot');
      return false;
    }
    const cost = gratis ? 0 : 4 + l[3];
    if (b.coins + (isBot(b)?0:c.funds) < cost) return false;
    const cash = Math.min(b.coins, cost);
    b.coins -= cash;
    c.funds -= cost - cash;
    l[3]++;
    p.level++;
    p.max += 3;
    p.life = p.max;
    o.note('Upgraded ' + buildings[l[0]] + ' • Level ' + l[3]);
  } else {
    if (c.sites.length === 36) {
      o.note('36 lots • upgrade an existing building');
      return false;
    }
    const cost = gratis ? 0 : 6;
    if ((isBot(b)?0:c.funds) + b.coins < cost) {
      o.note('Collect $6 from enemies or broken props');
      return false;
    }
    const pos = bounded(q, at.x, at.z, 1),
      i = c.sites.length;
    const a = block(o, pos, 20 + kind, 7, { site: i, locked: true, level: 1, owner: b.id });
    if (!a) return false;
    const cash = Math.min(b.coins, cost);
    b.coins -= cash;
    c.funds -= cost - cash;
    c.sites.push([
      kind,
      Math.round((pos.x * 32) / q.size.x),
      Math.round((pos.z * 29) / q.size.z),
      1,
      100,
      b.id,
    ]);
    q.sites.push(a.id);
    c.citizens += kind === 0 ? 3 : 1;
    o.news(buildings[kind] + ' open • ' + shortName(b) + ' got a permit. Eventually.');
  }
  b.builds++;
  q.builds++;
  return true;
}
export function civicTick(o) {
  const { q, t } = o,
    c = q.city;
  if (t < q.economy) return;
  q.economy = t + 2.75;
  for (const p of q.props)
    if (p.site != null && p.life) {
      const row = c.sites[p.site],
        kind = row[0],
        level = row[3],
        b = q.crew[row[5]] || team(q)[0];
      if (!b) continue;
      const z = nearest(p, q.mobs, 14),
        u = nearest(p, living(q), 6);
      switch (kind) {
        case 0:
          if (u) u.shield = t + 0.7;
          break;
        case 1:
          if (u?.rig) {
            u.rig.ready = t;
            u.rig.health = u.rig.health.map((h) => (h ? Math.min(100, h + 5 * level) : 0));
          }
          break;
        case 2:
        case 7:
          c.funds += level * (c.law === 2 ? 2 : 1);
          if (u) u.coins += level;
          break;
        case 3:
          if (c.titles) c.funds += level;
          break;
        case 4:
          if (u && !(p.next > t)) {
            o.pickup(p, o.rand(14));
            p.next = t + 13;
          }
          break;
        case 5:
          if (u) {
            u.v = 18;
            u.rush = t + 5;
          }
          break;
        case 6:
          if (z) {
            o.hit(z, b, level * 17);
            o.ray(p, z, 2);
          }
          break;
        case 8:
          if (u) {
            u.points += level * 2;
            u.coins += 1;
          }
          break;
        case 9:
          if (z && dist(p, z) < 4) impulse(z, p, 20);
          break;
        case 10:
          if (u) u.hp = Math.min(100, u.hp + level * 10);
          break;
      }
    }
  if (c.law === 0) for (const u of living(q)) u.hp = Math.min(100, u.hp + 1);
  if (c.law === 5) for (const u of living(q)) if (q.mobs.length) o.hit(q.mobs[0], u, 8);
  if (t >= q.election) {
    const voters = team(q).filter(b=>!isBot(b)),
      leader = voters.slice().sort((a, b) => b.builds - a.builds || b.points - a.points)[0];
    const candidates = voters.map((b) => [b.id, voters.filter((v) => v.candidate === b.id).length]);
    candidates.sort((a, b) => b[1] - a[1]);
    const winner = candidates[0]?.[1] ? q.crew[candidates[0][0]] : leader;
    if (winner) {
      c.mayor = winner.id;
      c.law = winner.law;
      c.votes++;
      o.news('Mayor ' + shortName(winner) + ' passed ' + bylaws[c.law]);
    }
    q.election = t + 30;
  }
}

export function storyStart(o) {
  const { q, t } = o,
    c = q.city;
  q.game = { hub: body(), next: t + 4, checkpoint: c.votes, load: 0, fort: 100, lit: 0, lane: 0 };
  const g = q.game;
  if (q.type === 'city') {
    q.title = 'Whyopolis • City Hall';
    q.guide = 'K chooses a building. L builds or upgrades. Win the election and protect your blocks.';
    q.task = 'city';
    q.goal = 6;
    q.election = t + 14;
  }
  if (q.type === 'lab') {
    q.title = 'Crash Test County';
    q.task = 'test';
    q.goal = 4;
    q.guide = 'Edit a machine, break the red wall, drive through the fan and jump the press.';
    g.wall = block(o, mark(q, 1), 12, 4, { test: true });
  }
  if (q.type === 'carrier') {
    q.task = 'carrier';
    q.goal = 5;
    q.title = 'Carrier Combat';
    q.guide = 'Deploy an escort at the flight deck. Capture enemy outposts before the counterattack.';
    q.race = !o.m.z && team(q).length > 1;
    q.teamGame = q.race;
  }
  if (q.type === 'roulette') {
    q.task = 'roulette';
    q.title = 'Disaster Roulette';
    q.goal = 5;
    q.voteAt = t + 12;
    q.guide = 'Vote for a calamity. Claim power at the ring and survive five votes.';
  }
  if (q.type === 'boss') {
    q.task = 'boss';
    q.monster = q.index;
    q.goal = 1;
  }
  if (q.type === 'campaign' && q.index === 4) {
    const day = q.chapter + 1;
    q.day = day;
    q.deadline = t + (day % 10 === 0 ? 180 : 78);
    q.disaster = (day * 7 + Math.floor(day / 10)) % 12;
    g.weather = t + 3;
  }
  if (q.task === 'past' || q.task === 'invade') {
    const past = q.task === 'past';
    const old =
      !past && c.rivals.length
        ? c.rivals
        : c.archive.length
          ? c.archive
          : c.sites.length
            ? c.sites
            : [
                [6, -14, 9, 1, 100, 0],
                [0, 14, -9, 1, 100, 0],
              ];
    for (const [k, x, z, lv] of old.slice(0, 10))
      block(o, bounded(q, x, z), 20 + k, 2 + lv, { enemyCity: true, locked: true });
    const copy = o.spawn(13, point(0, -12), true);
    if (copy) {
      copy.past = true;
      copy.mirror = true;
      copy.hp = copy.max = 240;
      copy.copy = 0;
      copy.car = true;
    }
    if (!past) q.teamGame = q.race = !q.undead && team(q).length > 1;
  }
  if (q.task === 'boss' || q.task === 'past') {
    newBoss(o, q.monster);
    if (q.type === 'campaign' && q.index === 0) q.title = 'The Membership Inspector';
    if (q.type === 'campaign' && q.index === 2) {
      q.title = ['', 'Heart of the block', 'The infected garden', 'The HOA president'][c.decision] || q.title;
      if (c.decision === 2) q.boss.hp = q.boss.max = Math.round(q.boss.max * 0.8);
    }
    if (q.task === 'past') {
      q.title = 'Your former civilization';
      q.guide = 'Destroy your old towers and duplicate cart. Defeat the city’s last brain cell.';
    }
  }
  if (q.day) dawn(o);
  beginFront(o);
  if (q.task === 'convoy' || q.task === 'defend') g.startKills = q.kills;
  if (q.task === 'cross' || q.task === 'toll')
    for (let i = 0; i < 4; i++) block(o, mark(q, i), 12, 3, { barrier: true });
  if (q.task === 'chase' || q.task === 'escort') g.hub = body(3, -4);
  if (q.type === 'campaign' && q.index === 3) {
    q.zero = q.task === 'engines' ? t + 120 : 0;
    q.air = 100;
  }
  q.spawnMounted =
    [
      'mow',
      'test',
      'carrier',
      'escort',
      'launch',
      'launchpad',
      'fuel',
      'cross',
      'toll',
      'convoy',
      'invade',
    ].includes(q.task) ||
    (q.type === 'campaign' && q.index === 1);
  if (q.task === 'boss' && [3, 6].includes(q.monster)) q.spawnMounted = true;
  if (q.type === 'campaign' && q.index === 1) q.fuel = Math.max(20, c.fuel);
  q.wave = Math.max(q.wave, 1);
}

const prompts = {
  mow: 'Mow for scrap',
  build: 'Build a settlement',
  rescue: 'Bring a survivor aboard',
  feed: 'Pull a tooth',
  escort: 'Install armor',
  launch: 'Assemble a flight deck',
  trade: 'Trade with the carts',
  launchpad: 'Load rocket fuel',
  shatter: 'Break an anchor',
  create: 'Install a continent',
  invade: 'Capture a flag',
  fortify: 'Barricade a checkout',
  farm: 'Jump and plant',
  forge: 'Make a weapon',
  drill: 'Dig into the vault',
  fuel: 'Collect fuel',
  toll: 'Pay $5 or ram through',
  cross: 'Drive through',
  wake: 'Ring the doorbell',
  chase: 'Catch the garage',
  choose: 'Choose a fate',
  oxygen: 'Recharge air',
  seal: 'Seal the hull',
  engines: 'Restart engines',
  pods: 'Launch a pod',
  carrier: 'Capture an outpost',
  city: 'Build or upgrade',
  roulette: 'Collect a power',
};
const fate = ['Destroy the block', 'Cure the neighborhood', 'Join the HOA'];
const testNames = [
  'Make a rig edit • select Pit crew',
  'Ram the wall • L boost',
  'Survive the wind tunnel',
  'Jump the hydraulic press',
];
export function storyGoal(o, b) {
  const { q } = o,
    g = q.game,
    task = q.task,
    i = o.progress(b);
  let p = mark(q, i + q.chapter * 2 + 1, 0.65),
    name = prompts[task],
    reach = 4;
  if (g.road) p = roadGoal(q, i, p);
  switch (task) {
    case 'boss':
    case 'past': {
      const x = q.boss;
      p = weak(o);
      name = trialPrompt(o);
      reach = 4.45;
      if (task === 'past' && x.hp <= 0) {
        p = q.mobs.find((a) => a.past) || q.props.find((a) => a.enemyCity && a.life) || p;
        name = 'Fire at the old city';
      }
      break;
    }
    case 'test':
      p = i === 0 ? b : i === 1 ? g.wall || mark(q, 1) : mark(q, i);
      name = testNames[i];
      break;
    case 'city':
      if (i >= 5) {
        p =
          nearest(
            b,
            q.mobs.filter((a) => a.raidSite),
          ) || b;
        name =
          q.city.votes === g.checkpoint
            ? 'Protect until vote • ' + Math.ceil(Math.max(0, q.election - o.t)) + 's'
            : 'Protect a lot';
      } else if (
        i < 3 &&
        q.props.filter((a) => a.life && a.site != null).length <= i &&
        nearest(
          b,
          q.props.filter((a) => a.site != null),
          2.75,
        )
      ) {
        p =
          Array.from({ length: 12 }, (_, j) => mark(q, j, 0.47)).find(
            (a) =>
              !nearest(
                a,
                q.props.filter((b) => b.site != null),
                3.5,
              ),
          ) || b;
        name = 'Build on open land';
      } else {
        name = 'Build ' + buildings[b.lot] + ' • K changes';
        p = b;
      }
      break;
    case 'roulette':
      if (g.lit > q.votes) {
        p = b;
        name = 'Survive to the next vote';
      }
      break;
    case 'convoy':
    case 'defend':
      p = nearest(b, q.mobs) || q.pad;
      name = 'Defeat the attackers';
      break;
    case 'chase':
    case 'escort':
      p = g.hub;
      reach = 5;
      break;
    case 'launch':
      if (i > 0) name = 'Deploy an escort';
      break;
    case 'launchpad':
      if (i === 3) name = 'Jump through the hatch';
      break;
    case 'shatter':
      if (i === 3) name = 'Leave before the collapse';
      break;
    case 'choose':
      name = fate[b.lot % 3] + ' • K changes';
      p = q.pad;
      break;
    case 'carrier':
      if (i === 0) name = 'Dispatch a craft';
      break;
    case 'invade':
      if (q.teamGame && b.side) p = point(-p.x, -p.z);
      break;
  }
  return { x: p.x, z: p.z, name, reach };
}
export function storyUse(o, b) {
  const { q, t } = o,
    g = q.game,
    c = q.city,
    task = q.task,
    i = o.progress(b),
    p = storyGoal(o, b);
  if (task === 'boss' || (task === 'past' && q.boss.hp > 0)) return bossUse(o, b);
  if (task === 'past') {
    if (dist(p, b) < 4 && p.name) {
      const a = q.props.find((a) => a.enemyCity && a.life && dist(a, p) < 0.1);
      if (a) o.smash(a, b);
    }
    return;
  }
  if (task === 'test' && i === 0) return o.utility(b, 8);
  if (task === 'defend' || task === 'convoy') return o.shoot(b);
  if (task === 'city') {
    const sites = c.sites.length;
    if (construct(o, b) && q.progress < 5 && (c.sites.length > sites || b.builds > 0)) {
      const lots = q.props.filter((a) => a.site != null && a.life).length;
      if (q.progress < 3 && lots <= q.progress) {
        o.note('Find a new plot • three separate lots required');
        return;
      }
      o.score(b, 1);
    }
    return;
  }
  if (task === 'roulette') {
    if (g.lit > q.votes) return o.note('Next vote in ' + Math.ceil(q.voteAt - t) + ' seconds');
    if (dist(b, p) < 4) {
      g.lit++;
      o.pickup(b, o.rand(14));
      g.lane++;
    }
    return;
  }
  if (dist(p, b) > p.reach) return o.note(p.name + ' • follow the gold trail');
  switch (task) {
    case 'mow':
      if (!b.ride) return o.note('R boards your lawn mower');
      b.coins += 10;
      carve(o, b, 2, 0.5);
      break;
    case 'build':
    case 'fortify':
    case 'farm':
      if (task === 'farm' && b.h < 0.55) return o.note('Jump to plant on the roof');
      construct(o, b, task === 'farm' ? 7 : task === 'build' ? (i === 2 ? 1 : 0) : 9, p, true);
      break;
    case 'rescue':
      c.citizens++;
      b.rescues++;
      if (q.index === 1) o.spawn(3, front(b, b.face + Math.PI, 3));
      b.hp = Math.min(100, b.hp + 20);
      break;
    case 'feed':
    case 'wake':
      q.migration = t + 5;
      o.hazard(p, 4, 1.1, 17, 'Bite');
      o.spawn(8, front(b, 0, 5));
      break;
    case 'escort':
      block(o, p, 12, 4, { escort: i + 1, locked: true });
      g.fort = Math.min(120, g.fort + 8);
      break;
    case 'launch':
    case 'carrier': {
      if (task === 'launch' && i === 0) {
        bind(b, machinePlans[4][1]);
        break;
      }
      if (task === 'launch' || i === 0) {
        if (!b.rig.kit.includes(24)) {
          bind(b, machinePlans[4][1]);
          o.note('Replacement carrier issued');
        }
        launch(o, b);
      } else {
        o.vehicle(p, heading(p, b), 16, -1, true);
        b.coins += 6;
      }
      break;
    }
    case 'trade':
      if (b.coins < 4) {
        b.coins += 5;
        return o.note('Emergency voucher • L trades');
      }
      b.coins -= 4;
      b.tool = (b.tool + 4) % 18;
      break;
    case 'launchpad':
      if (i === 3 && b.h < 0.8) return o.note('Jump first, then launch');
      b.v = i === 3 ? 28 : 11;
      break;
    case 'shatter':
      carve(o, p, 5, 6);
      o.drop(p, 5, 3);
      q.fold = t + 12;
      break;
    case 'create':
      block(o, p, o.rand(12), 6);
      c.citizens += 4;
      q.tide = Math.max(0, q.tide - 1);
      break;
    case 'invade':
      o.echo(b, true);
      break;
    case 'forge':
      b.tool = [3, 9, 13, 17][i % 4];
      o.pickup(b, 9);
      break;
    case 'drill':
      b.under = t + 8;
      carve(o, b, 3.7, 4);
      break;
    case 'fuel':
      q.fuel = Math.min(100, q.fuel + 32);
      break;
    case 'toll':
      if (Math.hypot(b.vx, b.vz) < 5) {
        if (b.coins < 5) return o.note('Ram through at speed');
        b.coins -= 5;
      } else b.points += 15;
      break;
    case 'cross':
      if (!b.ride) return o.note('R boards your vehicle');
      carve(o, p, 3, 5);
      break;
    case 'chase':
      g.hub = body(-g.hub.x, -g.hub.z);
      q.migration = t + 12;
      break;
    case 'choose':
      if (isBot(b)) return;
      c.decision = (b.lot % 3) + 1;
      if (c.decision === 1) c.funds += 80;
      else if (c.decision === 2) c.citizens += 15;
      else c.law = 2;
      o.news(fate[b.lot % 3]);
      break;
    case 'oxygen':
    case 'seal':
    case 'engines':
      q.air = Math.min(100, q.air + 30);
      b.breath = 100;
      block(o, p, 4, 3, { sealed: true });
      break;
    case 'pods':
      b.v = 15;
      c.citizens++;
      o.vehicle(p, 0, 12, b.id);
      break;
    case 'test':
      if (i === 1 && g.wall?.life) {
        if (!b.ride) return o.note('R boards a machine. Ram the wall at speed.');
        if (!(b.kickstart > t)) {
          const angle = heading(b, g.wall);
          b.kickstart = t + 0.83;
          if (b.h > 2.1) b.v = -27;
          b.vx += Math.sin(angle) * 22;
          b.vz += Math.cos(angle) * 22;
          b.rig.boost = t + 0.75;
          if (dist(b, g.wall) < 2.7 && b.h < 3.1) {
            o.smash(g.wall, b);
            o.ray(b, g.wall, 2);
          }
          o.burst(b, 3);
          o.note('Battering ram • ' + g.wall.life + ' sections standing');
        }
        return;
      }
      if (i === 3 && b.h < 1) return o.note('Jump over the press');
      break;
  }
  frontUse(o, b, p);
  o.score(b, 1);
  o.burst(p, 1);
}
export function storyTick(o, dt) {
  const { q, t } = o,
    g = q.game,
    c = q.city;
  const a = living(q),
    leader = a[0] || team(q)[0];
  if (!leader) return;
  advanceFront(o, dt);
  if (q.type === 'campaign' && q.index === 3) {
    q.air = Math.max(0, q.air - dt * 0.94);
    if (q.air <= 0) for (const b of a) o.hurt(b, 7);
    if (g.next < t) {
      o.hazard(spot(q), 4, 2, 18, 'Hull breach');
      g.next = t + 7;
    }
  }
  if (q.day) daily(o);
  if (q.task === 'boss' || q.task === 'past') {
    const cityLeft = q.props.some((p) => p.life && p.enemyCity) || q.mobs.some((z) => z.past);
    if (!q.boss.hp && !cityLeft) o.score(leader, 1);
  }
  if (q.task === 'past' || q.task === 'invade') {
    if (t >= g.next) {
      for (const p of q.props.filter((p) => p.enemyCity && p.life).slice(0, 5)) {
        o.hazard(front(leader, heading(leader, p), 1), 2, 1.7, 8, 'Old guard');
        o.ray(p, leader, 2);
      }
      g.next = t + 5;
    }
  }
  if (q.task === 'convoy' || q.task === 'defend') {
    if (t >= g.next) {
      const p = mark(q, o.rand(15));
      o.vehicle(p, heading(p, leader), 13, -1, true);
      o.spawn(7, p);
      g.next = t + 4;
    }
    if (q.kills - g.startKills > q.progress) o.score(leader, 1);
  }
  if (
    q.task === 'city' &&
    q.progress >= 5 &&
    c.votes > g.checkpoint &&
    q.props.some((p) => p.site != null && p.life)
  )
    o.score(leader, 1);
  if (q.task === 'roulette') {
    if (q.votes > q.progress && a.length) o.score(leader, 1);
  }
  if (q.task === 'escort' || q.task === 'chase') {
    const p = mark(q, Math.floor(t / 5));
    toward(g.hub, p, dt * (q.task === 'chase' ? 5 : 3));
    for (const a of q.props)
      if (a.escort) {
        a.x = g.hub.x + (a.escort % 2 ? 2 : -2);
        a.z = g.hub.z + Math.floor(a.escort / 2) * 2;
      }
  }
  if (q.task === 'test') {
    const n = q.progress;
    if (n === 0 && q.builds > 0) o.score(leader, 1);
    else if (n === 1 && g.wall && !g.wall.life) o.score(leader, 1);
    else if (n === 2 || n === 3)
      for (const b of a) {
        const p = storyGoal(o, b);
        if (dist(p, b) < 8 && n === 2) b.vx += dt * 31;
        if (dist(p, b) < 3.2 && b.ride && (n === 2 || b.h >= 1.2)) {
          o.score(b, 1);
          break;
        }
      }
    if (n === 3 && t >= g.next) {
      o.hazard(mark(q, 3), 4, 1.5, 21, 'Press');
      g.next = t + 3.5;
    }
  }
  if (q.type === 'campaign' && q.index === 2) q.migration = t + 1;
  if (q.type === 'campaign' && q.index === 1 && q.fuel < 16)
    for (const b of a)
      if (dist(b, q.pad) < 4) {
        q.fuel += 15;
        service(o, b);
        break;
      }
}
