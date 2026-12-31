// Mixed squads use the production host/guest protocol. Clients run in separate
// isolated Linux browser contexts and the default broker is local to this test.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const count = Number(process.env.PLAYERS || 4);
const modes = (process.env.ONLY || '254,255').split(',').map(Number);
const width = Number(process.env.WIDTH || 1104);
const errors = [];
let server, browser;
async function run() {
  assert(count % 2 === 0 && count >= 2 && count <= 16);
  const port = process.env.LIVE
    ? ''
    : await new Promise((resolve, reject) => {
        const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
          server = s;
          resolve(s.address().port);
        });
        app.on('error', reject);
      });
  const url =
    process.env.LIVE ||
    pathToFileURL(process.argv[2] || 'dist/site/play/index.html').href + '?server=127.0.0.1:' + port;
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input'],
  });
  const pages = [];
  const all = async (fn, arg) => Promise.all(pages.map((p) => p.evaluate(fn, arg)));
  const wait = async (fn, arg) => Promise.all(pages.map((p) => p.waitForFunction(fn, arg)));
  for (let i = 0; i < count; i++) {
    const p = await browser.newPage({
      viewport: { width: i === 1 ? 390 : width, height: 810 },
      reducedMotion: i === 1 ? 'reduce' : 'no-preference',
    });
    p.setDefaultTimeout(85000);
    p.on('pageerror', (e) => {
      console.error(i, e.stack?.slice(0, 480));
      errors.push(e.message);
    });
    p.on('console', (e) => {
      if (
        (e.type() === 'warning' && e.text().startsWith('net ')) ||
        (e.type() === 'error' && !e.text().includes('favicon'))
      ) {
        console.log('page', i, e.text().slice(0, 180));
        errors.push(e.text().slice(0, 160));
      }
    });
    await require('./manual-client.cjs')(p);
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__FCC?.state === 'menu');
    await p.evaluate(() => {
      const g = __FCC;
      g.quality = 'low';
      g.manual = true;
      g.god = true;
      window.clock = setInterval(() => {
        if (g.state === 'play' && !window.stay) g.step(0.016);
      }, 46);
    });
    pages.push(p);
    console.log('Menu ready', i);
  }
  const [home, away] = pages;
  const ids = [];
  for (let i = 0; i < 2; i++) {
    const h = pages[i];
    await h.evaluate((mode) => {
      document.getElementById('leagueOpen').click();
      const s = document.getElementById('lpmode');
      s.value = mode;
      s.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('whyHost').click();
    }, modes[i]);
    await h.waitForFunction(() => __FCC.net.on && __FCC.net.host);
    ids.push(await h.evaluate(() => __FCC.net.code));
    await h.selectOption('#botFill', '8');
    await h.selectOption('#botLevel', '2');
    await h.selectOption('#botTactics', 'hold');
    console.log('Host ready', i);
  }
  for (let i = 2; i < count; i++) {
    const p = pages[i];
    await p.evaluate(() => document.getElementById('bOnline').click());
    await p.fill('#lbIn2', ids[i % 2]);
    await p.keyboard.press('Enter');
    await p.waitForFunction((id) => __FCC.net.on && __FCC.net.id === id, Math.floor(i / 2));
  }
  const squad = count / 2;
  await wait((n) => __FCC.net.bench.active.length === 8 - n && __FCC.net.mates.size === 7, squad);
  console.log('Two crews ready', squad);
  const image = async (p, name) => {
    if (process.env.SNAP)
      await p.screenshot({ path: process.env.SNAP + '/post-' + name + '.jpg', quality: 88 });
  };
  for (const h of [home, away]) {
    await h.focus('#postDesk summary');
    await h.keyboard.press('Enter');
    assert(await h.isVisible('#postOpen'));
  }
  const challenge = async () => {
    await home.click('#postOpen');
    await away.fill('#postCode', ids[0].toLowerCase());
    await away.keyboard.press('Enter');
    console.log(
      'Request',
      await home.evaluate(() => __FCC.net.post.phase),
      await away.evaluate(() => __FCC.net.post.phase),
    );
    await home
      .waitForFunction(() => __FCC.net.post.phase === 'offered', undefined, { timeout: 18000 })
      .catch(async (e) => {
        console.log(
          'State',
          await all(() => [__FCC.net.post.phase, __FCC.net.post.message, __FCC.net.post.eligible]),
        );
        throw e;
      });
    assert(await home.isDisabled('#bGo'));
    assert(await away.isDisabled('#bGo'));
  };
  await challenge();
  await home.click('#postCancel');
  await away.waitForFunction(() => __FCC.net.post.phase === 'closed');
  assert(await home.isEnabled('#bGo'));
  await challenge();
  await image(home, 'offer');
  await home.click('#postAccept');
  await away.waitForFunction(() => __FCC.net.post.phase === 'paired');
  for (const p of pages.slice(2)) {
    await p.waitForFunction(() => __FCC.net.post.opponent != null);
    assert(!(await p.isVisible('#postCall')));
  }
  console.log('Independent host opt-in, decline and second link', count, 'clients', 16 - count, 'bots');
  const authority = await all(() => [
    __FCC.net.links.size,
    __FCC.net.mates.size,
    __FCC.net.bench.active.length,
  ]);
  for (const [i, a] of authority.entries()) assert.deepEqual(a, [i < 2 ? squad - 1 : 0, 7, 8 - squad]);
  await away.click('#bGo');
  await home.waitForFunction(() => __FCC.net.post.theyReady);
  assert(await away.isDisabled('#bGo'));
  assert.deepEqual(await all(() => __FCC.state), Array(count).fill('menu'));
  await image(away, 'ready');
  await home.click('#bGo');
  console.log('Hosts pressed Ready');
  await wait(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.post?.live);
  await wait(() => !!__FCC.mad?.orbit?.q?.post?.gate || __FCC.mad?.orbit?.q?.post?.step);
  const initial = await all(() => {
    const o = __FCC.mad.orbit,
      p = o.q.post;
    return [o.q.mode, p.mode, Object.keys(o.q.crew).length, p.people, p.bots];
  });
  for (const [i, a] of initial.entries())
    assert.deepEqual(a, [modes[i % 2], modes[(i + 1) % 2], 8, squad, 8 - squad]);
  // Preserve a genuine courier run up to the first gate, then stage only
  // crossings and a jump. No score writes, injected packets or result calls.
  const show = async (p, key) => {
    await p.evaluate(() => __FCC.render());
    await image(p, key);
  };
  await show(home, 'pickup');
  if (process.env.DROP) {
    await home.close();
    await away.waitForFunction(() => __FCC.mad.orbit.q.post.result === 'left');
    assert.equal(await away.evaluate(() => __FCC.state), 'play');
    console.log('Other host exit leaves the second game running');
    return;
  }
  const fly = async (p) => {
    await p.waitForFunction(
      () => {
        const q = __FCC.mad?.orbit?.q;
        return q?.post?.result || (q?.post?.gate && !q.intermission);
      },
      undefined,
      { timeout: 30000 },
    );
    return p.evaluate(
      (id) => {
        const g = __FCC,
          o = g.mad.orbit,
          q = o.q,
          d = q.post;
        if (d.result) throw Error('Derby ended: ' + JSON.stringify(d));
        if (!d.gate || q.intermission) return -1;
        const b = q.crew[id];
        if (b.bot != null || b.left || b.ghost) throw Error('Expected a player');
        const step = d.step,
          gate = d.gate;
        Object.assign(b, { x: d.gate.x, z: d.gate.z, h: 0.1, vx: 0, vz: 0, v: 0 });
        g.step(0.032);
        if (d.gate === gate)
          throw Error(
            'No contact ' +
              JSON.stringify({
                seat: b.seat,
                deck: b.deck,
                position: [b.x, b.z, b.h],
                gate,
                t: o.t,
                step,
                intermission: q.intermission,
                post: d,
                sim: o.sim.t,
                state: g.state,
              }),
          );
        return step;
      },
      squad > 1 ? 1 : 0,
    );
  };
  const deliver = async (p, n) => {
    for (let i = 0; i < 4; i++) if ((await fly(p)) === 1) break;
    console.log(
      'Stamp attempt',
      n,
      await p.evaluate(() => {
        const o = __FCC.mad.orbit,
          d = o.q.post;
        return [d.ours, d.theirs, d.result, d.step, o.t, o.q.chapter];
      }),
    );
    await p.waitForFunction((n) => __FCC.mad.orbit.q.post.ours === n, n, { timeout: 8000 });
  };
  await deliver(home, 1);
  await away.waitForFunction(() => __FCC.mad.orbit.q.post.strike != null);
  await away.evaluate(() => {
    const g = __FCC,
      o = g.mad.orbit,
      s = o.q.post.strike;
    window.stay = true;
    for (let i = 0; i < 186 && o.t < s.at - 0.72; i++) g.step(0.032);
    const b = o.q.crew[0];
    Object.assign(b, { x: s.x, z: s.z, h: 1.5, v: 4 });
    g.render();
  });
  await image(away, 'incoming');
  await away.evaluate(() => {
    __FCC.step(0.032);
    window.stay = false;
  });
  await away.waitForFunction(() => __FCC.mad.orbit.q.post.saved === 1);
  await deliver(away, 1);
  await deliver(home, 2);
  await deliver(home, 3);
  await wait(() => !!__FCC.mad.orbit.q.post.result);
  const scores = await all(() => {
    const q = __FCC.mad.orbit.q,
      p = q.post;
    return [p.result, p.ours, p.theirs, p.saved, q.city.derbies];
  });
  for (const [i, a] of scores.entries())
    assert.deepEqual(a, i % 2 ? ['lost', 1, 3, 1, 0] : ['won', 3, 1, 0, 1]);
  assert.deepEqual(errors, []);
  await show(home, 'stamps');
  console.log('Return to sender, human delivery, score across both games, saved award', scores[0], scores[1]);
}
run()
  .catch((e) => {
    console.error(e.stack || e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
