// Two stock game clients, browser time and real controls. No clock changes,
// renderer settings, state edits, mock guests, staged positions or score writes.
const { existsSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
assert(process.platform === 'linux' && existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');

let server, browser;
const live = process.env.FCC_PUBLIC_CHECK === '1';
const play = live
  ? new URL('https://whymania.com/play/index.html')
  : pathToFileURL(process.argv[2] || 'dist/site/play/index.html');
async function run(mode) {
  const pages = [],
    errors = [];
  const watch = (fn) => Promise.all(pages.map((p) => p.waitForFunction(fn)));
  const shot = async (p, key) => {
    if (process.env.SNAP)
      await p.screenshot({ path: process.env.SNAP + '/real-' + mode + '-' + key + '.jpg', quality: 93 });
  };
  try {
    for (const i of [0, 1]) {
      const p = await browser.newPage({
        isMobile: !!i,
        hasTouch: !!i,
        reducedMotion: i ? 'reduce' : 'no-preference',
        viewport: i ? { width: 390, height: 844 } : { width: 1030, height: 690 },
      });
      p.setDefaultTimeout(240000);
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('console', (m) => {
        if (m.type() === 'error' || (m.type() === 'warning' && m.text().startsWith('net ')))
          errors.push(m.text().slice(0, 210));
      });
      pages.push(p);
      const url = new URL(play);
      url.searchParams.set('lang', i ? 'es' : 'en');
      url.searchParams.set('series', mode);
      url.searchParams.set('last', '1');
      await p.goto(url.href, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('#festival[open].bdMenu');
      assert(await p.isChecked('#bdLast'));
    }
    const [host, guest] = pages;
    await host.locator('#whyHost').press('Enter');
    await host.waitForFunction(() => __FCC.net.host && __FCC.net.on);
    await host.selectOption('#botFill', '4');
    await guest.tap('#whyJoin');
    await guest.fill('#lbIn2', await host.evaluate(() => __FCC.net.code));
    await guest.press('#lbIn2', 'Enter');
    await watch(() => __FCC.net.on && __FCC.net.mates.size === 3 && __FCC.net.bench.active.length === 2);
    console.log('Real clock', mode, 'both players joined');
    await host.locator('#bGo').press('Enter');
    await watch(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.ticked && __FCC.mad.orbit.q.t > 0.04);
    for (const p of pages) assert(!(await p.evaluate(() => !!__FCC.manual || !!document.pointerLockElement)));
    const first = await host.evaluate(() => __FCC.mad.orbit.q.t);
    console.log('Real clock', mode, 'both on court at', first.toFixed(3));
    if (mode === 317) {
      await host.keyboard.press('KeyL');
    } else if (mode === 318) {
      // Follow the live hints. Calling first lets the defender claim the hatch
      // while the other player is still moving over from the free throw line.
      assert.match(await host.textContent('#bdCue'), /Wait for your teammate at 1/);
      assert.match(await guest.textContent('#bdCue'), /Ve a 1/);
      await guest.keyboard.down('KeyA');
      await guest.waitForFunction(() => __FCC.mad.orbit.q.crew[1].x < -3.02);
      await guest.keyboard.up('KeyA');
      await host.waitForFunction(() => document.querySelector('#bdCue')?.textContent.includes('Trick now'));
      await guest.waitForFunction(() => document.querySelector('#bdCue')?.textContent.includes('Espera la señal'));
      console.log('Both players lined up at hatch 1');
      await host.keyboard.press('KeyK');
      await guest.waitForFunction(() => __FCC.mad.orbit.q.gym.offer?.runner === 0);
      await guest.tap('#bdGame [data-key="act"]');
      await host.waitForFunction(() => document.querySelector('#bdCall button') || __FCC.mad?.orbit?.q?.finished);
      assert(await host.isVisible('#bdCall button:last-of-type'), 'The slam must beat the defender');
      await host.locator('#bdCall button').last().click();
    } else throw Error('Unexpected event');
    await watch(() => __FCC.mad?.s?.planet?.finished);
    const snap = await host.evaluate(() => __FCC.mad.s.planet);
    console.log('Real clock', mode, 'horn', snap.score, snap.gym.seats);
    assert.equal(snap.mode, mode);
    assert(snap.lastPlay);
    assert.equal(snap.gym.seats, 7);
    assert.deepEqual(snap.score, mode === 317 ? [51, 50] : [49, 50]);
    if (mode === 318) assert.equal(snap.gym.last.pick, 2);
    await watch(() => __FCC.state === 'over' && document.querySelector('#bdWatch'));
    for (const [i, p] of pages.entries()) {
      const v = await p.evaluate(() => {
        const g = __FCC,
          q = g.mad.s.planet;
        return {
          manual: g.manual,
          connected: g.net.on && g.net.mates.size === 3,
          score: q.score,
          crew: q.winners,
          seat: q.gym.seats,
          round: q.round,
          photo: document.querySelector('#ovPaper image')?.getAttribute('href')?.length,
          lang: document.querySelector('#bdFilm')?.lang,
        };
      });
      assert(v.connected && !v.manual && v.round === snap.round);
      assert.deepEqual(v.score, snap.score);
      assert.deepEqual(v.crew, snap.winners);
      assert.equal(v.seat, snap.gym.seats);
      assert(v.photo > 5000);
      assert.equal(v.lang, i ? 'es' : 'en');
      await shot(p, 'finish-' + i);
    }
    await guest.tap('#bdWatch');
    await guest.waitForSelector('#bdFilm[open]');
    assert.equal(await guest.evaluate(() => __FCC.mad.orbit.replay.run), false);
    await guest.tap('#bdRollPlay');
    await guest.waitForFunction(() => __FCC.mad.orbit.replay.at > 0.15);
    await guest.tap('#bdSwap');
    await shot(guest, 'switch');
    await guest.tap('#bdFilmExit');
    assert.deepEqual(errors, []);
    console.log('PASS real clock', mode, first.toFixed(3), snap.t.toFixed(3), snap.score, snap.gym.seats);
  } catch (e) {
    for (const [i, p] of pages.entries()) {
      console.error(
        'seat',
        i,
        await p
          .evaluate(() => {
            const g = window.__FCC,
              q = g?.mad?.s?.planet;
            return [
              g?.state,
              document.body.dataset.screen,
              g?.net.on,
              g?.net?.mates.size,
              g?.net?.id,
              q?.mode,
              q?.t,
              q?.score,
              q?.gym?.seats,
              q?.gym?.last?.pick,
              q?.gym?.drop?.phase,
              q?.crew[1]?.x,
            ];
          })
          .catch(() => []),
      );
      await shot(p, 'failure-' + i).catch(() => {});
    }
    console.error(errors.slice(0, 3));
    throw e;
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
(async () => {
  if (!live)
    await new Promise((yes, no) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        play.searchParams.set('server', '127.0.0.1:' + s.address().port);
        yes();
      });
      app.on('error', no);
    });
  browser = await chromium.launch({ headless: true });
  for (const mode of (process.env.ONLY || '317,318').split(',').map(Number)) await run(mode);
})()
  .catch((e) => {
    console.error(e.stack);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server?.close();
    process.exit(process.exitCode || 0);
  });
