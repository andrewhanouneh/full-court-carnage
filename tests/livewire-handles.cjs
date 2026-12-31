// Replay guarded possessions, then stop the host clock on a movement cue.
// A real guest must receive the same body pose and clear it on release.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
let server, browser;
async function run() {
  const errors = [];
  const port = await new Promise((resolve, reject) => {
    const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
      server = s;
      resolve(s.address().port);
    });
    app.on('error', reject);
  });
  const url = pathToFileURL('dist/site/play/index.html').href + '?server=127.0.0.1:' + port;
  browser = await chromium.launch({
    headless: true,
    args: ['--disable-audio-input', '--disable-audio-output', '--mute-audio'],
  });
  const pages = [];
  for (let i = 0; i < 2; i++) {
    const p = await browser.newPage({ viewport: { width: 860, height: 560 } });
    await require('./manual-client.cjs')(p);
    p.setDefaultTimeout(65000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error' || (e.type() === 'warning' && e.text().startsWith('net ')))
        errors.push(e.text().slice(0, 134));
    });
    await p.goto(url);
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.evaluate(() => document.querySelector('#bOnline').click());
    pages.push(p);
  }
  const [host, guest] = pages;
  await host.locator('#bCreate').press('Enter');
  await host.waitForFunction(() => __FCC.net.on);
  await host.selectOption('#botFill', '3');
  await host.selectOption('#botLevel', '2');
  await guest.fill('#lbIn2', await host.evaluate(() => __FCC.net.code));
  await guest.keyboard.press('Enter');
  await guest.waitForFunction(() => __FCC.net.on && __FCC.net.mates.size === 2);
  await host.locator('#lbModes [data-m=versus]').press('Enter');
  await host.locator('#bGo').press('Enter');
  await Promise.all(
    pages.map((p) => p.waitForFunction(() => __FCC.state === 'play' && __FCC.mode === 'versus')),
  );
  await guest.evaluate(() => {
    window.crewClock = setInterval(() => {
      if (__FCC.state === 'play') __FCC.step(0.026);
    }, 30);
  });
  const trial = await host.evaluate(() => {
    const g = __FCC,
      n = g.net;
    g.god = true;
    g.spawnT = 100;
    g.step(0.05);
    const m = n.bench.active[0],
      c = n.bench.coach,
      b = g.ball;
    const press = new Set();
    const guard = g.player;
    const pos = (x, z) => {
      guard.pos.set(x, 0, z);
      guard.vel.set(0, 0, 0);
    };
    for (let i = 0; i < 46; i++) {
      b.state = 'free';
      b.carrier = b.ret = b.holder = null;
      g.holding = false;
      for (const q of n.mates.values()) q.hold = false;
      b.reset(0, 2, 15);
      b.noPick = 1;
      g.step(0.05);
      c.replace(m);
      const s = c.states.get(m.id);
      m.hp = 100;
      m.pos.set(0, 0, -6);
      m.tp.copy(m.pos);
      m.yaw = m.ty = 0;
      pos((i % 2 ? 1 : -1) * 0.63, -8.4);
      // Keep a fresh team and vary the defender's angle, never command the shooter.
      s.think = c.clock;
      g.giveBall(m);
      for (let j = 0; j < 32 && b.holder === m; j++) {
        pos((i % 2 ? 1 : -1) * (0.63 + j * 0.013), -8.4 + Math.min(0.83, j * 0.065));
        g.step(0.05);
        if (m.handleCode) press.add(Math.abs(m.handleCode) >> 7);
        if (m.grip && m.grip.weight > 0.98 && m.hold && m.rig.offset) {
          return {
            id: m.id,
            bot: m.bot,
            move: Math.abs(m.handleCode) >> 7,
            pose: { ...m.grip },
            pressure: [...press],
            round: i,
          };
        }
      }
    }
    throw Error('No move before release ' + JSON.stringify([...press]));
  });
  console.log('Host sold move', trial.move, 'bot', trial.bot, 'possession', trial.round);
  await guest.waitForFunction(
    ({ id, pose }) => {
      const q = __FCC.net.mates.get(id);
      return !!q?.grip && Math.abs(q.grip.bank - pose.bank) < 0.0001 && q.rig?.offset;
    },
    trial,
    { timeout: 6000 },
  );
  const read = await guest.evaluate((id) => {
    const g = __FCC,
      m = g.net.mates.get(id);
    for (let i = 0; i < 16; i++) g.step(0.03);
    return {
      pose: { ...m.grip },
      hold: m.hold,
      name: m.name,
      clearance: g.ball.pos.y - m.pos.y,
      finite: m.rig.p.hips.position.toArray().every(Number.isFinite),
    };
  }, trial.id);
  assert.deepEqual(read.pose, trial.pose);
  assert(read.hold && read.finite);
  assert(read.name.startsWith('BOT '));
  assert(Math.abs(read.clearance - trial.pose.height) < 0.035);
  const ended = await host.evaluate((id) => {
    const g = __FCC,
      m = g.net.mates.get(id),
      c = g.net.bench.coach;
    let ticks = 0;
    while (m.hold && ticks++ < 162) g.step(0.05);
    for (let j = 0; j < 4; j++) g.step(0.05);
    return [m.hold, !!m.grip, c.states.get(id).attempts];
  }, trial.id);
  assert(!ended[0] && !ended[1] && ended[2] > 0, JSON.stringify(ended));
  await guest.waitForFunction((id) => {
    const m = __FCC.net.mates.get(id);
    return !m.grip && !m.hold;
  }, trial.id);
  assert.deepEqual(errors, []);
  console.log('PASS real guest pose, ball height, finite legs, release and cleanup');
}
run()
  .catch((e) => {
    console.error(e.stack?.slice(0, 500));
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    // The local PeerServer keeps its discovery timer referenced after close.
    process.exit(process.exitCode || 0);
  });
