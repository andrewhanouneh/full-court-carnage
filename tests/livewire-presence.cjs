// Pause only the guest simulation for longer than the normal timeout. Peers
// still use the real data channel, wall clock, presence timer and teardown.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
let browser, server;
async function test() {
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
  const errors = [];
  for (const mode of (process.env.MODES || 'coop,versus,zombies').split(',')) {
    const pages = [];
    for (const width of [720, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 660 }, reducedMotion: 'reduce' });
      p.setDefaultTimeout(50000);
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)));
      p.on('console', (e) => {
        if (e.type() === 'error' || (e.type() === 'warning' && e.text().startsWith('net ')))
          errors.push(e.text().slice(0, 112));
      });
      await require('./manual-client.cjs')(p);
      pages.push(p);
      await p.goto(url.href, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__FCC?.state === 'menu');
      await p.locator('#bCreate').waitFor({ state: 'visible' });
    }
    const [host, guest] = pages;
    await host.locator('#bCreate').press('Enter');
    await host.waitForFunction(() => __FCC.net.on);
    await host.selectOption('#botFill', '8');
    if (!(await host.isChecked('#botSub'))) await host.locator('#botSub').press('Space');
    await host.locator('#lbModes [data-m=' + mode + ']').press('Enter');
    await guest.fill('#lbIn2', await host.evaluate(() => __FCC.net.code));
    await guest.keyboard.press('Enter');
    for (const p of pages)
      await p.waitForFunction(
        () => __FCC.net.on && __FCC.net.mates.size === 7 && __FCC.net.bench.active.length === 6,
      );
    await host.locator('#bGo').press('Enter');
    for (const p of pages)
      await p.waitForFunction(
        (m) => __FCC.state === 'play' && __FCC.mode === m,
        mode === 'coop' ? 'match' : mode,
      );
    // Model a cold start with no guest JavaScript timers or motion packets.
    // Keep serving the transport so the underlying channel stays connected.
    if (mode === 'versus') await guest.evaluate(() => __FCC.net.presence.stop());
    await host.evaluate(() => {
      window.playerSeat = __FCC.net.mates.get(1);
      window.since = performance.now();
      // Run the actual transport timeout while keeping the arena at
      // tipoff. A live firefight can generate a defeat acknowledgement
      // even when no guest movement or keepalive is being sent.
      window.tickCourt = () => __FCC.step(0.02);
      window.ticker = setInterval(
        () => (__FCC.mode === 'versus' ? __FCC.net.tick(0) : window.tickCourt()),
        100,
      );
    });
    if (mode === 'versus') {
      await host.waitForFunction(() => performance.now() - window.since > 22200, undefined, { polling: 400 });
      const opening = await host.evaluate(() => {
        const n = __FCC.net;
        clearInterval(window.ticker);
        window.ticker = setInterval(window.tickCourt, 100);
        return [
          n.links.size,
          n.mates.get(1) === window.playerSeat,
          performance.now() - window.playerSeat.last > 20000,
        ];
      });
      assert.deepEqual(
        opening,
        [1, true, true],
        'During a cold start the same silent guest must keep its seat',
      );
      console.log('Held a cold start with no packets for 22s', mode);
      await guest.evaluate(() => __FCC.net.presence.start());
    }
    // Confirm the start allowance has actually ended before checking
    // the separate idle guest heartbeat.
    const frozen = await guest.evaluate(() => {
      for (let i = 0; i < 30; ++i) __FCC.step(0.05);
      return __FCC.tick;
    });
    await host.waitForFunction(() => window.playerSeat.openingUntil === 0);
    await host.evaluate(() => {
      window.since = performance.now();
    });
    await host.waitForFunction(() => performance.now() - window.since > 22200, undefined, { polling: 400 });
    const results = await host.evaluate(() => {
      const n = __FCC.net,
        x = n.mates.get(1);
      return [
        n.links.size,
        n.bench.active.length,
        x === window.playerSeat,
        n.links.get(x.conn) === x,
        x.last - window.since > 18000,
        n.playing,
        n.on,
        n.mates.size,
      ];
    });
    assert.deepEqual(results, [1, 6, true, true, true, true, true, 7]);
    assert.deepEqual(await guest.evaluate(() => [__FCC.net.on, __FCC.tick]), [true, frozen]);
    console.log('Retained the same guest without a movement frame for 22s', mode);
    await guest.evaluate(() => {
      __FCC.player.pos.set(2.75, 1, 1.5);
      __FCC.player.vel.set(0, 0, 0);
      __FCC.step(0.05);
      __FCC.step(0.05);
    });
    await host.waitForFunction(() => Math.abs(window.playerSeat.tp.x - 2.75) < 0.25);
    await guest.evaluate(() => __FCC.net.close());
    await host.waitForFunction(() => __FCC.net.links.size === 0 && __FCC.net.bench.active.length === 7);
    assert.deepEqual(
      await host.evaluate(() => {
        clearInterval(window.ticker);
        const n = __FCC.net;
        return [
          n.on,
          n.host,
          __FCC.state,
          n.mates.size,
          Number.isInteger(n.mates.get(1).bot),
          n.mates.get(1) !== window.playerSeat,
        ];
      }),
      [true, true, 'play', 7, true, true],
    );
    console.log('Movement resumed and a real departure activated exactly one sub', mode);
    await Promise.all(pages.map((p) => p.context().close()));
  }
  assert.deepEqual(errors, []);
  console.log('PASS court heartbeat and departure');
}
test()
  .catch((e) => {
    console.error(e.stack.slice(0, 625));
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
