// Real game clocks, rendering and UI, no save seeds, game writes or scripted
// driving. The guest casts the only vote after the six pilots clear the lawns.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && fs.existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');

let browser, server;
const issues = [];
const snap = async (p, mode, key) => {
  if (process.env.SNAP)
    await p.screenshot({ path: process.env.SNAP + '/crew-' + mode + '-' + key + '.jpg', quality: 88 });
};
async function testRound(base, mode) {
  const pages = [];
  const all = (f) => Promise.all(pages.map(f));
  const inspect = (p) =>
    p.evaluate(() => {
      const g = window.__FCC,
        n = g.net,
        o = g.mad?.orbit,
        q = o?.q;
      return [
        g.state,
        n.on,
        n.id,
        n.mates.size,
        n.bench.active.length,
        !!g.manual,
        !!g.god,
        q?.mode,
        q?.chapter,
        q?.progress,
        q?.goal,
        Number(g.mad?.t?.toFixed(2)),
      ];
    });
  try {
    const url = new URL(base);
    url.searchParams.set('series', mode);
    for (let i = 0; i < 2; i++) {
      const p = await browser.newPage({
        viewport: i ? { width: 390, height: 844 } : { width: 1010, height: 630 },
        reducedMotion: i ? 'reduce' : 'no-preference',
      });
      p.setDefaultTimeout(120000);
      p.on('pageerror', (e) => issues.push(e.message.slice(0, 150)));
      p.on('console', (e) => {
        if (e.type() === 'error' || (e.type() === 'warning' && e.text().startsWith('net ')))
          issues.push(e.text().slice(0, 120));
      });
      pages.push(p);
      await p.goto(url.href, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(
        (m) =>
          window.__FCC?.state === 'menu' &&
          document.querySelector('#festival')?.open &&
          Number(document.querySelector('#lpmode')?.value) === m,
        mode,
      );
      await p.selectOption('#lparm', String(i + 2));
      await p.selectOption('#lpghostJob', String(i));
    }
    const [host, guest] = pages;
    await host.locator('#whyHost').press('Enter');
    await host.waitForFunction(() => __FCC.net.on && __FCC.net.host);
    await host.selectOption('#botFill', '8');
    await host.selectOption('#botLevel', '2');
    await host.selectOption('#botTactics', 'attack');
    await host.locator('#botSub').press('Space');
    await host.waitForFunction(() => __FCC.net.bench.active.length === 7 && __FCC.net.bench.config.sub);
    await guest.locator('#whyJoin').press('Enter');
    await guest.fill('#lbIn2', await host.evaluate(() => __FCC.net.code));
    await guest.keyboard.press('Enter');
    await all((p) =>
      p.waitForFunction(
        () =>
          __FCC.net.on &&
          __FCC.net.mates.size === 7 &&
          document.querySelectorAll('#lbList .lbp.bot').length === 6,
      ),
    );
    console.log(mode, 'Guest replaced one of seven bots, lobby shows six');
    await host.locator('#bGo').press('Enter');
    await all((p) =>
      p.waitForFunction((mode) => {
        const g = __FCC,
          q = g.mad?.orbit?.q;
        return (
          g.state === 'play' &&
          q?.mode === mode &&
          q.undead === (mode === 255) &&
          g.mad.t > 0.25 &&
          Object.values(q.crew).length === 8 &&
          Object.values(q.crew).every((b) => b.signed)
        );
      }, mode),
    );
    const seats = await all((p) =>
      p.evaluate(() =>
        Object.values(__FCC.mad.orbit.q.crew).map((b) => [b.id, b.tool, b.role, b.bot ?? null]),
      ),
    );
    assert.deepEqual(seats[0], seats[1]);
    assert.deepEqual(seats[0].slice(0, 2), [
      [0, 2, 0, null],
      [1, 3, 1, null],
    ]);
    assert.equal(new Set(seats[0].slice(2).map((row) => row[3])).size, 6);
    console.log(mode, 'No movement, shortcuts, god mode or test clock. Waiting for the bots.');
    await snap(guest, mode, 'guest');
    await all((p) =>
      p.waitForFunction(
        () => __FCC.mad?.orbit?.q?.intermission && !document.querySelector('.edPoll')?.hidden,
        undefined,
        { timeout: 300000 },
      ),
    );
    const results = await host.evaluate(() => {
      const o = __FCC.mad.orbit,
        q = o.q,
        bots = Object.values(q.crew).filter((b) => Number.isInteger(b.bot));
      return [
        q.poll[1],
        bots.filter((b) => b.pick != null).length,
        bots.reduce((n, b) => n + b.points, 0),
        [...o.pilots.pilots.values()].filter((s) => s.moves > 0 && s.actions > 0).length,
        q.progress,
        q.goal,
      ];
    });
    console.log(mode, 'Ballot, bot points and pilots acting', JSON.stringify(results));
    assert.equal(results[1], 0);
    assert(results[2] > 0 && results[3] > 0 && results[4] >= results[5]);
    await guest.keyboard.press('2');
    await host.waitForFunction(() => __FCC.mad.orbit.q.crew[1]?.pick === 1);
    await snap(host, mode, 'vote');
    await all((p) =>
      p.waitForFunction(() => __FCC.mad?.orbit?.q?.chapter === 1 && __FCC.mad.orbit.q.round === 2),
    );
    const states = await all((p, i) =>
      p.evaluate(
        ({ i, mode, wanted }) => {
          const g = __FCC,
            n = g.net,
            o = g.mad.orbit,
            q = o.q;
          const save = JSON.parse(localStorage.getItem('why-everything-v1-' + o.slot + (i ? '-guest' : '')));
          return [
            g.state,
            n.on,
            n.id,
            n.bench.active.length,
            Object.values(q.crew).filter((b) => b.signed && !b.left).length,
            save?.records[mode - 254],
            q.forecast?.id === wanted || q.disaster === wanted,
            !!g.manual,
            !!g.god,
          ];
        },
        { i, mode, wanted: results[0] },
      ),
    );
    for (const [i, row] of states.entries())
      assert.deepEqual(row, ['play', true, i, 6, 8, 1, true, false, false]);
    console.log(mode, 'Both saves advanced, only guest voted, eight pilots confirmed');
    await snap(host, mode, 'chapter2');
    await guest.close();
    pages.pop();
    await host.waitForFunction(
      () =>
        __FCC.net.links.size === 0 &&
        Number.isInteger(__FCC.mad.orbit.q.crew[1].bot) &&
        __FCC.net.bench.active.length === 7,
    );
    console.log(mode, 'Sub took over the guest seat');
    assert.deepEqual(issues, []);
  } catch (e) {
    console.error(
      'Route details',
      mode,
      JSON.stringify(await all((p) => inspect(p).catch(() => []))),
      issues,
    );
    throw e;
  } finally {
    await all((p) => p.close());
  }
}
(async () => {
  const url = new URL(process.env.LIVE || pathToFileURL('dist/site/play/index.html').href);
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
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input'],
  });
  for (const n of (process.env.ONLY || '254,255').split(',').map(Number)) await testRound(url, n);
  console.log('PASS unassisted bots, guest vote, saves and substitute');
})()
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
