// Synthetic QA. Only use lobby controls. Observe play on the default clock.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
assert(process.platform === 'linux' && process.env.FCC_ISOLATED_TEST === '1' && fs.existsSync('/.dockerenv'));
let server, browser;

async function run() {
  const { profiles } = await import('../src/botKit.js');
  const errors = [];
  const url = new URL(process.env.LIVE || pathToFileURL('dist/site/play/index.html'));
  if (!process.env.LIVE) {
    const port = await new Promise((resolve, reject) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        resolve(s.address().port);
      });
      app.on('error', reject);
    });
    url.searchParams.set('server', '127.0.0.1:' + port);
  }
  url.searchParams.set('bench', 'online');
  browser = await chromium.launch({
    headless: true,
    args: ['--disable-audio-input', '--disable-audio-output', '--mute-audio'],
  });
  for (const mode of (process.env.MODES || 'coop,versus,zombies').split(',')) {
    const pages = [];
    const all = (f) => Promise.all(pages.map(f));
    for (const width of [640, 612]) {
      const p = await browser.newPage({
        viewport: { width, height: 382 },
        reducedMotion: 'reduce',
        hasTouch: true,
      });
      pages.push(p);
      p.setDefaultTimeout(180000);
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(0, 130));
      });
      await p.goto(url.href, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__FCC?.state === 'menu');
      await p.locator('#bCreate').waitFor({ state: 'visible' });
      assert.equal(await p.evaluate(() => __FCC.save.quality), 'auto');
    }
    const [host, guest] = pages;
    console.log(mode, 'menus open');
    await host.locator('#bCreate').press('Enter');
    await host.waitForFunction(() => __FCC.net.on);
    await host.selectOption('#botFill', '8');
    await host.selectOption('#botLevel', '1');
    await host.locator('#lbModes [data-m=' + mode + ']').press('Enter');
    await guest.fill('#lbIn2', await host.evaluate(() => __FCC.net.code));
    await guest.keyboard.press('Enter');
    await all((p) =>
      p.waitForFunction(
        () =>
          __FCC.net.on &&
          __FCC.net.mates.size === 7 &&
          document.querySelectorAll('#lbList .bot').length === 6,
      ),
    );
    console.log(mode, 'rosters agreed');
    await host.locator('#bGo').press('Enter');
    await all((p) =>
      p.waitForFunction((m) => __FCC.state === 'play' && __FCC.mode === m, mode === 'coop' ? 'match' : mode),
    );
    console.log('Ordinary', mode, 'two clients, six Regular bots');
    const inspect = (p) =>
      p.evaluate(() => {
        const g = __FCC,
          n = g.net;
        const entries = [...n.mates.values()].filter((m) => Number.isInteger(m.bot) && m.bot >= 0);
        return {
          unassisted: !g.manual && !g.god && n.on && !g.paused && g.state === 'play',
          roles: entries.map((m) => m.bot).sort(),
          observed: entries.map((m) => [m.bot, +m.pos.x.toFixed(1), +m.pos.z.toFixed(1)]),
          stats: [...(n.bench.coach?.states?.values() || [])].map((s) => [
            s.role,
            +s.moves.toFixed(2),
            s.passes,
            s.attempts,
            s.tricks,
            s.hits,
            s.saves,
          ]),
          people: n.mates.size + 1 - entries.length,
        };
      });
    const telemetry = () =>
      all((p) =>
        p.evaluate(() => {
          const g = __FCC,
            n = g.net;
          return [
            g.state,
            g.mode,
            g.paused,
            g.time,
            g.t,
            g.quality,
            n.id,
            n.host,
            n.on,
            n.playing,
            !!g.manual,
            n.mates.size,
            n.bench.active.length,
            n.bench.coach?.clock,
            document.body.dataset.screen,
            g.tick,
          ];
        }),
      );
    console.log('Opening the court', mode);
    const paths = new Map();
    const summary = [];
    for (const t of [0.6, 1.4, 3.3, 5.4, 8.2, 11]) {
      await host
        .waitForFunction((t) => (__FCC.net.bench.coach?.clock || 0) >= t, t, {
          polling: 400,
          timeout: 265000,
        })
        .catch(async (e) => {
          console.log('on timeout', JSON.stringify(await telemetry()), errors.slice(0, 3));
          throw e;
        });
      const [a, b] = await all(inspect);
      if (!a.unassisted || !b.unassisted) assert.fail(JSON.stringify(await telemetry()));
      assert.equal(a.people, 2);
      assert.equal(b.people, 2);
      assert.equal(new Set(b.roles).size, 6);
      assert.deepEqual(a.roles, b.roles);
      assert.equal(a.stats.length, 6);
      for (const [id, x, z] of b.observed) {
        assert(Number.isFinite(x) && Number.isFinite(z));
        if (!paths.has(id)) paths.set(id, new Set());
        paths.get(id).add(x + ',' + z);
      }
      summary.push(a.stats);
      console.log(
        mode,
        t,
        'passes, shots, specials, hits, rescues',
        JSON.stringify([2, 3, 4, 5, 6].map((i) => a.stats.reduce((s, v) => s + v[i], 0))),
      );
      if (process.env.SNAP && [3.3, 8.2].includes(t))
        await guest.screenshot({ path: process.env.SNAP + '/court-' + mode + '-' + t + '.jpg', quality: 92 });
    }
    const last = summary.at(-1);
    assert.equal(paths.size, 6);
    assert(
      [...paths.values()].every((row) => row.size >= 2),
      'Guest sees every bot leave its spawn',
    );
    assert(
      last.every((r) => r[1] > 0.5),
      'Every bot traveled',
    );
    assert(
      last.some((r) => r[2] + r[3] + r[4] + r[5] > 0),
      'At least one court or combat play',
    );
    assert.deepEqual(errors, []);
    console.log('Observed', mode, JSON.stringify(last.map(([i, ...x]) => [profiles[i][0], ...x])));
    await all((p) => p.context().close());
  }
  console.log('PASS ordinary courts');
}
run()
  .catch((e) => {
    console.error(e.stack.slice(0, 650));
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
