// Two real PeerJS rooms. The menu, consent, guest snapshots and between-room
// messages run through production code. Stage positions and button presses
// only. No injected mail, score writes or direct calls to the Gym rules.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const manual = require('./manual-client.cjs');

const total = Number(process.env.PLAYERS || 4);
assert(Number.isInteger(total) && total >= 2 && total <= 16 && total % 2 === 0);
const members = total / 2;
const seats = Math.max(4, members);
const errors = [];
let server, browser, port;
const live = process.env.FCC_PUBLIC_CHECK === '1';

async function page(mode, narrow = false) {
  const p = await browser.newPage({
    viewport: { width: narrow ? 390 : 1104, height: 810 },
    reducedMotion: narrow ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(85000);
  p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 420) || e.message));
  p.on('console', (e) => {
    if (
      (e.type() === 'warning' && e.text().startsWith('net ')) ||
      (e.type() === 'error' && !e.text().includes('favicon'))
    )
      errors.push(e.text().slice(0, 250));
  });
  await manual(p);
  const url = live
    ? new URL('https://whymania.com/play/index.html')
    : pathToFileURL(process.argv[2] || 'dist/site/play/index.html');
  if (!live) url.searchParams.set('server', '127.0.0.1:' + port);
  if (mode) url.searchParams.set('series', String(mode));
  await p.goto(url.href, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__FCC?.state === 'menu');
  await p.evaluate(() => {
    const g = __FCC;
    g.quality = 'low';
    g.god = true;
    setInterval(() => {
      if (g.state !== 'play') return;
      const sim = g.mad?.orbit?.sim;
      if (sim?.q?.kind === 'gym') {
        // Bench defenders sit out the scripted play. Bot policy and
        // full autonomous quarters are covered in booked-gym.mjs.
        sim.god = true;
        for (const p of sim.players()) if (p.bot) p.stun = sim.q.t + 0.3;
      }
      g.step(1 / 60);
    }, 33);
  });
  return p;
}

async function activate(p, selector) {
  const button = p.locator(selector);
  await button.waitFor({ state: 'visible' });
  assert(await button.isEnabled(), selector + ' should be enabled');
  await button.evaluate((el) => el.click());
}

async function host(mode, narrow) {
  const p = await page(mode, narrow);
  await p.waitForFunction(
    (m) => document.querySelector('#festival[open]') && Number(document.querySelector('#lpmode')?.value) === m,
    mode,
  );
  await activate(p, '#whyHost');
  await p.waitForFunction(() => __FCC.net.on && __FCC.net.host);
  assert.equal(await p.evaluate(() => __FCC.net.post.mode), mode);
  await p.selectOption('#botFill', String(seats));
  const code = await p.evaluate(() => __FCC.net.code);
  assert(/^[A-HJ-NP-Z]{5}$/.test(code));
  return { p, code, mode };
}

async function join({ code, mode }, index) {
  const p = await page();
  await activate(p, '#bOnline');
  await p.fill('#lbIn2', code);
  await p.press('#lbIn2', 'Enter');
  await p.waitForFunction(
    ({ index, mode }) => __FCC.net.on && __FCC.net.id === index && __FCC.net.post.mode === mode,
    { index, mode },
  );
  return p;
}

async function request(a, b) {
  for (const p of [a.p, b.p]) {
    if (!(await p.locator('#postDesk').evaluate((el) => el.open)))
      await p.locator('#postDesk summary').press('Enter');
    assert(await p.isVisible('#postOpen'));
  }
  await activate(a.p, '#postOpen');
  await b.p.fill('#postCode', a.code.toLowerCase());
  await b.p.press('#postCode', 'Enter');
}

async function offer(a, b) {
  await request(a, b);
  await a.p.waitForFunction(() => __FCC.net.post.phase === 'offered');
  assert(await a.p.isDisabled('#bGo'));
  assert(await b.p.isDisabled('#bGo'));
}

async function start(a, b, guests = []) {
  await offer(a, b);
  await activate(a.p, '#postAccept');
  for (const [us, them] of [
    [a, b],
    [b, a],
  ]) {
    await us.p.waitForFunction(
      (m) => __FCC.net.post.phase === 'paired' && __FCC.net.post.ticket()?.mode === m,
      them.mode,
    );
  }
  for (const { p, other } of guests) {
    await p.waitForFunction((m) => __FCC.net.post.opponent?.mode === m, other);
    assert(!(await p.isVisible('#postCall')));
  }
  await activate(b.p, '#bGo');
  await a.p.waitForFunction(() => __FCC.net.post.theyReady);
  assert(await b.p.isDisabled('#bGo'));
  for (const p of [a.p, b.p]) assert.equal(await p.evaluate(() => __FCC.state), 'menu');
  await activate(a.p, '#bGo');
}

async function snap(p, name) {
  if (!process.env.SNAP) return;
  await p.evaluate(() => __FCC.render());
  await p.screenshot({ path: process.env.SNAP + '/gym-' + name + '.jpg', quality: 88 });
}

async function run() {
  if (!live)
    port = await new Promise((resolve, reject) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        resolve(s.address().port);
      });
      app.on('error', reject);
    });
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-input', '--disable-audio-output'],
  });

  const upstairs = await host(317);
  const previous = await host(254);
  await request(upstairs, previous);
  await upstairs.p
    .waitForFunction(() => __FCC.net.post.phase === 'closed', null, { timeout: 27000 })
    .catch(async (err) => {
      for (const { p } of [upstairs, previous])
        console.error(
          'Mailbox',
          await p.evaluate(() => {
            const r = __FCC.net.post;
            return [r.mode, r.phase, r.message, r.link?.open, r.link?.peerConnection?.iceConnectionState];
          }),
        );
      throw err;
    });
  assert.equal(await upstairs.p.evaluate(() => __FCC.net.post.message), 'floor');
  await previous.p.waitForFunction(() => __FCC.net.post.phase === 'closed');
  assert(await upstairs.p.isEnabled('#bGo'));
  const oldRival = await host(255);
  await start(previous, oldRival);
  for (const { p, mode } of [previous, oldRival]) {
    await p.waitForFunction(
      (m) => __FCC.state === 'play' && __FCC.mad?.s.planet?.mode === m && __FCC.mad.s.planet.post?.live,
      mode,
    );
    assert(!(await p.evaluate(() => !!__FCC.net.post.contest?.gym)));
  }
  await Promise.all([previous.p.close(), oldRival.p.close()]);
  console.log('Mismatched floor declined. Postage Due started in both legacy rooms.');

  const downstairs = await host(318, true);
  const guests = [];
  for (let index = 1; index < members; index++) {
    for (const [room, rival] of [
      [upstairs, downstairs],
      [downstairs, upstairs],
    ]) {
      guests.push({ p: await join(room, index), other: rival.mode });
    }
  }
  const up = upstairs.p,
    down = downstairs.p;
  const pages = [up, down, ...guests.map(({ p }) => p)];
  const wait = (fn, arg) => Promise.all(pages.map((p) => p.waitForFunction(fn, arg)));
  const read = (fn) => Promise.all(pages.map((p) => p.evaluate(fn)));
  await wait(
    ({ seats, members }) => __FCC.net.mates.size === seats - 1 && __FCC.net.bench.active.length === seats - members,
    { seats, members },
  );
  await offer(upstairs, downstairs);
  await activate(up, '#postCancel');
  await down.waitForFunction(() => __FCC.net.post.phase === 'closed');
  assert(await down.isEnabled('#bGo'));
  await start(downstairs, upstairs, guests); // The room opening the link can be downstairs.
  await wait(() => __FCC.state === 'play' && __FCC.mad?.s.planet?.gym?.link === 'live');
  const identity = await read(() => {
    const q = __FCC.mad.s.planet;
    const crew = Object.values(q.crew);
    return [
      q.mode,
      crew.length,
      crew.filter((p) => p.bot).length,
      crew.every((p) => p.down === (q.mode === 318)),
      __FCC.net.links.size,
    ];
  });
  identity.forEach((v, i) =>
    assert.deepEqual(v, [i % 2 ? 318 : 317, seats, seats - members, true, i < 2 ? members - 1 : 0]),
  );
  console.log('Both hosts opted in. Local crews and guest replicas stayed separate.', total, 'clients');

  // Wait for real enemies before calling lunch. Stage a two-point bank
  // shot and check both its physical launch and the resulting diversion.
  await down.waitForFunction(() => __FCC.mad.s.planet.foes.length > 0);
  const bank = await up.evaluate(() => {
    const sim = __FCC.mad.orbit.sim,
      q = sim.q,
      p = q.crew[0];
    Object.assign(p, { x: 0, z: -7.2, vx: 0, vz: 0 });
    if (sim.owner() !== p) throw Error('Expected the opening possession');
    sim.input(0, { round: q.round, buttons: 4 });
    sim.step();
    return [q.ball.kind, q.ball.bank, q.ball.hitBoard];
  });
  assert.deepEqual(bank, ['shot', true, false]);
  await wait(() => {
    const q = __FCC.mad.s.planet;
    return q.score[0] === 51 && q.score[1] === 50 && q.gym.bellUntil > q.t;
  });
  assert(
    await down.evaluate(() => {
      const q = __FCC.mad.s.planet,
        g = q.gym;
      return q.foes.some(
        (f) => f.target?.until === g.bellUntil && f.target.x === g.window.x && f.target.z === g.window.z,
      );
    }),
  );
  await snap(down, 'lunch');

  await down.evaluate(() => {
    const sim = __FCC.mad.orbit.sim,
      q = sim.q,
      h = q.gym.hatches[0];
    Object.assign(q.crew[0], { x: h.x, z: h.z, vx: 0, vz: 0 });
    sim.input(0, { round: q.round, buttons: 8 });
    sim.step();
  });
  await wait(() => __FCC.mad.s.planet.gym.offer?.n === 1);
  await snap(up, 'panel');
  await up.evaluate(() => {
    const sim = __FCC.mad.orbit.sim,
      q = sim.q,
      p = q.crew[0],
      h = q.gym.hatches[0];
    Object.assign(p, { x: h.x, z: h.z, vx: 0, vz: 0 });
    sim.give(p);
    sim.input(0, { round: q.round, buttons: 4 });
    sim.step();
  });
  await wait(() => __FCC.mad.s.planet.gym.drop?.phase === 'choice');
  const picked = await down.evaluate(() => {
    const sim = __FCC.mad.orbit.sim,
      q = sim.q;
    if (q.gym.drop.runner !== 0) throw Error('Wrong volunteer');
    sim.input(0, { round: q.round, buttons: 1 });
    sim.step();
    return [q.gym.drop?.phase, ...q.score];
  });
  assert.deepEqual(picked, ['wait', 51, 50], 'The basement must wait for confirmation');
  await wait(() => {
    const q = __FCC.mad.s.planet,
      g = q.gym;
    return !g.drop && g.last?.pick === 1 && q.score[0] === 53 && q.score[1] === 50;
  });
  console.log('A bank rang the bell. The volunteer scored once after the upstairs acknowledgement.');

  const times = await read(() => __FCC.mad.s.planet.time);
  await down.evaluate(() => __FCC.net.post.close('left'));
  await wait(() => __FCC.mad.s.planet.gym.link === 'apart');
  const stillPlaying = await read(() => {
    const q = __FCC.mad.s.planet;
    const crew = Object.values(q.crew);
    const covered = [0, 1].every((team) =>
      [false, true].every((down) => crew.some((p) => p.team === team && p.down === down)),
    );
    return [__FCC.state, covered, ...q.score, __FCC.net.links.size];
  });
  stillPlaying.forEach((v, i) => assert.deepEqual(v, ['play', true, 53, 50, i < 2 ? members - 1 : 0]));
  await Promise.all(
    pages.map((p, i) =>
      p.waitForFunction((t) => __FCC.mad.s.planet.time < t - 0.25 && !__FCC.mad.s.planet.finished, times[i]),
    ),
  );
  await snap(down, 'fallback');
  assert.deepEqual(errors, []);
  console.log('Both rooms retained 53–50, kept their own guests, filled both floors and resumed.');
}

run()
  .catch((e) => {
    console.error(e.stack || e);
    if (errors.length) console.error(errors.slice(0, 4));
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
