// Private PeerJS signalling and independent game clients inside one disposable
// Linux container. No public lobby, browser profile, audio device or saved login.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
assert(process.platform === 'linux' && existsSync('/.dockerenv') && process.env.FCC_ISOLATED_TEST === '1');
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const manual = require('./manual-client.cjs');
const count = Number(process.env.PLAYERS || 2);
assert(Number.isInteger(count) && count >= 2 && count <= 8);
const modes =
  process.env.ALL === '1'
    ? Array.from({ length: 32 }, (_, i) => 317 + i)
    : (process.env.ONLY || '317,318,339,340,325,326,319,320,347,348').split(',').map(Number);
const live = process.env.FCC_PUBLIC_CHECK === '1';
const url = live
  ? new URL('https://whymania.com/play/index.html')
  : pathToFileURL(process.argv[2] || 'dist/site/play/index.html');
const pages = [],
  errors = [];
let browser, server;
const all = (fn, data) => Promise.all(pages.map((p) => p.evaluate(fn, data)));
const wait = (fn, data, timeout = 30000) => Promise.all(pages.map((p) => p.waitForFunction(fn, data, { timeout })));
const tap = async (p, sel) => p.locator(sel).press('Enter');
async function screen(p, key) {
  await p.evaluate(() => __FCC.render());
  if (!process.env.SNAP) return;
  await p.screenshot({ path: process.env.SNAP + '/online-' + count + '-' + key + '.jpg', quality: 90 });
}
async function setup() {
  if (!live)
    await new Promise((yes, no) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        url.searchParams.set('server', '127.0.0.1:' + server.address().port);
        yes();
      });
      app.on('error', no);
    });
  browser = await chromium.launch({ headless: true });
  for (let i = 0; i < count; i++) {
    const small = i === 1;
    const p = await browser.newPage({
      viewport: { width: small ? 390 : i === 0 ? 1200 : 812, height: small ? 844 : 740 },
      isMobile: small,
      hasTouch: small,
      reducedMotion: small ? 'reduce' : 'no-preference',
    });
    pages.push(p);
    p.setDefaultTimeout(65000);
    p.on('pageerror', (e) => {
      errors.push(i + ' ' + e.message);
      console.error(i, e.stack?.slice(0, 460));
    });
    p.on('console', (e) => {
      if (
        (e.type() === 'warning' && e.text().startsWith('net ')) ||
        (e.type() === 'error' && !e.text().includes('favicon'))
      )
        errors.push(i + ' ' + e.text().slice(0, 200));
    });
    await manual(p);
    const u = new URL(url);
    u.searchParams.set('lang', small ? 'es' : 'en');
    u.searchParams.set('series', String(modes[0]));
    if ([317, 318, 339, 340].includes(modes[0])) u.searchParams.set('last', '1');
    await p.goto(u.href, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__FCC?.state === 'menu' && document.querySelector('#festival[open].bdMenu'));
    // Run real network ticks without forcing 8 software GPUs to play every
    // frame. The test explicitly draws all clients for each handoff.
    await p.evaluate(() => {
      const g = __FCC;
      g.quality = 'low';
      window.pace = 1;
      setInterval(() => {
        if (g.state !== 'play' || !window.pace) return;
        g.step(window.pace / 60);
      }, 33);
    });
  }
  const [host] = pages;
  await tap(host, '#whyHost');
  await host.waitForFunction(() => __FCC.net.on && __FCC.net.host);
  const code = await host.evaluate(() => __FCC.net.code);
  await host.selectOption('#botFill', String(Math.max(count, 4)));
  await host.check('#botSub');
  for (const [i, p] of pages.entries()) {
    if (!i) continue;
    await tap(p, '#whyJoin');
    await p.fill('#lbIn2', code);
    await p.press('#lbIn2', 'Enter');
    await p.waitForFunction((n) => __FCC.net.on && __FCC.net.id === n, i, { timeout: 55000 });
  }
  await wait(
    (n) => __FCC.net.mates.size === Math.max(4, n) - 1 && __FCC.net.bench.active.length === Math.max(0, 4 - n),
    count,
  );
  console.log('Connected', count, 'separate clients,', Math.max(0, 4 - count), 'BOTs');
  await screen(host, 'lobby');
  await screen(pages[1], 'movil');
}
async function choose(mode, index) {
  const [host] = pages;
  const last = [317, 318, 339, 340].includes(mode);
  if (index) {
    await tap(host, '#mdRoom');
    await host.waitForSelector('#festival[open].bdMenu');
    await host.selectOption('#bdPick', String((mode - 317) >> 1));
    await tap(host, mode % 2 ? '#bdHoops' : '#bdZed');
    if (last) await host.check('#bdLast');
    await tap(host, '#lpPlay');
  }
  await wait(
    ({ mode, last }) =>
      __FCC.tourConfig?.league?.mode === mode &&
      !!__FCC.tourConfig.league.lastPlay === last &&
      __FCC.net.mode === (mode % 2 ? 'coop' : 'zombies'),
    { mode, last },
  );
  await tap(host, '#bGo');
  await wait(
    (mode) =>
      __FCC.state === 'play' &&
      __FCC.mad?.orbit?.q?.mode === mode &&
      __FCC.mad.orbit.q.ticked &&
      __FCC.mad.orbit.q.crew[__FCC.net.id] &&
      __FCC.mad.orbit.q.t > 0.06,
    mode,
  );
  const rows = await all(() => {
    const g = __FCC,
      m = g.mad,
      o = m.orbit,
      q = o.q;
    g.render();
    return {
      room: [q.mode, q.round, q.kind, q.zed, q.lastPlay],
      lineup: Object.values(q.crew).map((p) => [p.id, p.team, p.down, p.bot, p.profile]),
      mine: q.crew[m.id].id,
      lang: document.getElementById('bdGame').lang,
      calls: g.r.info.render.calls,
    };
  });
  for (const [i, row] of rows.entries()) {
    assert.deepEqual(row.lineup, rows[0].lineup);
    assert.deepEqual(row.room, rows[0].room);
    assert.equal(row.lineup.length, Math.max(count, 4));
    assert.equal(row.lineup.filter((p) => p[3]).length, Math.max(0, 4 - count));
    assert.equal(row.mine, i);
    assert.equal(row.lang, i === 1 ? 'es' : 'en');
    assert(row.calls > 0);
    assert.equal(row.room[0], mode);
    assert.equal(row.room[3], mode % 2 === 0);
    assert.equal(!!row.room[4], last);
  }
  return rows[0];
}

// Eight renderers can keep the key held through a complete crossing.
// Walk back with normal input, and confirm every client sees the stop.
async function parkAtHatch(mobile) {
  const move = async (direction, stop) => {
    const key = direction < 0 ? 'KeyA' : 'KeyD';
    await mobile.keyboard.down(key);
    try {
      await mobile.waitForFunction(
        ([dir, gap]) => {
          const q = __FCC.mad.orbit.q;
          return (q.gym.hatches[0].x - q.crew[1].x) * dir <= gap;
        },
        [direction, stop],
        { polling: 25 },
      );
    } finally {
      await mobile.keyboard.up(key);
    }
    const released = await mobile.evaluate(() => __FCC.mad.orbit.q.t);
    await mobile.waitForFunction(
      (t) => {
        const q = __FCC.mad.orbit.q;
        return q.t >= t + 0.25 && Math.abs(q.crew[1].vx) < 0.25;
      },
      released,
      { polling: 30 },
    );
  };
  const atRest = (inside) =>
    wait((inRange) => {
      const q = __FCC.mad.orbit.q,
        p = q.crew[1],
        h = q.gym.hatches[0];
      const reached = inRange ? Math.hypot(p.x - h.x, p.z - h.z) <= 2.2 : p.x < h.x - 2.2;
      return reached && Math.abs(p.vx) < 0.25;
    }, inside);
  if (count === 8) {
    await move(-1, -2.75);
    await atRest(false);
    await pages[0].evaluate(() => __FCC.render());
    assert.match(await pages[0].textContent('#bdCue'), /Wait for your teammate at 1/);
    console.log('PASS ran past hatch 1 without giving a false signal');
  }
  for (let i = 0; i < 3; i++) {
    const gap = await mobile.evaluate(() => {
      const q = __FCC.mad.orbit.q;
      return q.gym.hatches[0].x - q.crew[1].x;
    });
    if (Math.abs(gap) <= 1.8) break;
    await move(Math.sign(gap), 1.2);
  }
  await atRest(true);
}

async function play(mode, index) {
  const [host, mobile] = pages;
  const row = await choose(mode, index);
  if (mode === 317) {
    // No edits to the host state. The guest starts underneath the first panel.
    await mobile.tap('#bdGame [data-key="job"]');
    await wait(() => __FCC.mad.s.planet.gym?.offer?.runner === 1);
    await all(() => {
      window.pace = 0;
      __FCC.render();
    });
    const warnings = await all(() => [
      !!document.querySelector('#bdOffer:not([hidden]) svg'),
      document.querySelector('#bdOffer span')?.textContent,
    ]);
    for (const [shown, line] of warnings) assert(shown && line.includes('Lou') && line.includes('1'));
    await Promise.all([screen(host, 'warning'), screen(mobile, 'aviso')]);
    await host.keyboard.press('KeyL');
    await all(() => {
      window.pace = 1;
    });
    await wait(() => __FCC.mad.s.planet.gym.seats === 7 && __FCC.mad.s.planet.score[0] === 51);
    await screen(mobile, 'bell');
  } else if (mode === 318) {
    // Get there before the call. The defender can plant as soon as it is made.
    await parkAtHatch(mobile);
    await all(() => {
      window.pace = 0;
      __FCC.render();
    });
    assert.match(await host.textContent('#bdCue'), /Trick now/);
    assert.match(await mobile.textContent('#bdCue'), /Espera la señal/);
    await Promise.all([screen(host, 'lined-up'), screen(mobile, 'listo')]);
    await host.keyboard.press('KeyK');
    await all(() => {
      window.pace = 1;
    });
    await wait(() => __FCC.mad.s.planet.gym?.offer?.runner === 0);
    await mobile.tap('#bdGame [data-key="act"]');
    await wait(() => __FCC.mad.s.planet.gym?.drop?.phase === 'choice');
    await all(() => {
      window.pace = 0;
    });
    await Promise.all([screen(host, 'decision'), screen(mobile, 'ascensor')]);
    await host.locator('#bdCall button').last().click();
    await all(() => {
      window.pace = 1;
    });
    await wait(() => __FCC.mad.s.planet.gym.seats === 7 && __FCC.mad.s.planet.score[0] === 49);
  } else if (mode === 339 || mode === 340) {
    await host.keyboard.press('KeyK');
    await host.keyboard.down('KeyW');
    await host.waitForFunction(() => __FCC.mad.s.planet.crew[0].z < 0.72);
    await host.keyboard.up('KeyW');
    await host.keyboard.press('KeyH');
    await wait(() => __FCC.mad.s.planet.finished);
    const score = await host.evaluate(() => __FCC.mad.s.planet.score);
    assert(score[0] + score[1] > 19, 'one scoring play');
  } else {
    const first = await host.evaluate(() => __FCC.mad.s.planet.t);
    await mobile.tap('#bdGame [data-key="job"]');
    await host.keyboard.press('KeyJ');
    await wait((t) => __FCC.mad.s.planet.t > t + 0.46, first);
    if (mode === 325 || mode === 326 || index === 0) {
      await Promise.all([screen(host, mode + '-home'), screen(mobile, mode + '-away')]);
    }
    await all(() => {
      __FCC.render();
    });
    // The long trials' full clocks are exercised in the local rules suite.
    // End this transport round after a genuine exchange using the normal
    // full-time path. No snapshots, guest scores or outgoing packets injected.
    await host.evaluate(() => {
      const sim = __FCC.mad.orbit.sim;
      if (!sim.q.finished) sim.finishScore();
    });
  }
  await all(() => {
    window.pace = 3;
  });
  await wait(() => __FCC.state === 'over' && document.getElementById('bdPhoto'));
  const final = await all(() => {
    const q = __FCC.mad.s.planet;
    return [
      q.round,
      q.finished,
      q.winner,
      q.winners,
      q.score,
      q.gym?.seats ?? null,
      document.querySelector('#ovPaper svg') !== null,
      document.querySelectorAll('#bdGame').length,
    ];
  });
  for (const result of final) assert.deepEqual(result, final[0]);
  assert.equal(final[0][0], row.room[1]);
  assert(final[0][1] && final[0][6]);
  assert.equal(final[0][7], 0);
  console.log('PASS peers', mode, row.room[2], final[0][4].join('-'), final[0][5] ?? '');
  assert.deepEqual(errors, []);
  await all(() => {
    window.pace = 1;
  });
  await Promise.all(pages.map((p) => tap(p, '#bAgain')));
  await wait(() => document.body.dataset.screen === 'lobby');
}
// One rival catches a teammate the other side sent flying. Both people
// must ask to replay the loose ball, and the invitation is good only once.
async function rivalry() {
  const [host, , flyer, anchor] = pages;
  await choose(319, 1);
  await anchor.keyboard.down('KeyW');
  await anchor.waitForFunction(() => __FCC.mad.orbit.q.crew[3].z < -10.16);
  await anchor.keyboard.up('KeyW');
  await host.keyboard.press('KeyK');
  await wait(() => __FCC.mad.orbit.q.hand?.flyer === 2);
  await anchor.keyboard.press('KeyK');
  await wait(() => __FCC.mad.orbit.q.hand?.anchor === 3);
  assert.equal(await host.evaluate(() => __FCC.mad.orbit.q.hand.joined), false);
  await flyer.keyboard.press('KeyK');
  await wait(() => __FCC.mad.orbit.q.hand?.open);
  await anchor.keyboard.press('KeyL');
  await flyer.keyboard.press('KeyL');
  await wait(() => __FCC.mad.orbit.q.score[0] === 3);
  await host.evaluate(() => __FCC.mad.orbit.sim.finishScore());
  await wait(() => __FCC.mad.orbit.q.finished);
  await all(() => {
    __FCC.render();
  });
  assert.equal(await host.locator('#bdCall button').count(), 0);
  await tap(flyer, '#bdCall button');
  await wait(() => __FCC.mad.orbit.q.crew[2].yes);
  assert.equal(await host.evaluate(() => !!__FCC.mad.orbit.q.paired), false);
  await tap(anchor, '#bdCall button');
  await wait(() => __FCC.mad.orbit.q.paired);
  await wait(() => __FCC.state === 'over' && document.getElementById('bdPhoto'));
  await Promise.all(pages.map((p) => tap(p, '#bAgain')));
  await wait(() => document.body.dataset.screen === 'lobby');
  await tap(host, '#bGo');
  await wait(() => __FCC.state === 'play' && __FCC.mad.orbit?.q.warm > 0);
  await Promise.all([screen(flyer, 'swing'), screen(anchor, 'rematch')]);
  await wait(() => __FCC.state === 'play' && __FCC.mad.orbit?.q.t > 4.6);
  await wait(() => __FCC.mad.orbit.q.warm === 0 && __FCC.mad.orbit.q.score.join('-') === '0-0');
  assert.equal(await host.evaluate(() => __FCC.bookPair), null);
  await host.evaluate(() => __FCC.mad.orbit.sim.finishScore());
  await all(() => {
    window.pace = 3;
  });
  await wait(() => __FCC.state === 'over');
  await all(() => {
    window.pace = 1;
  });
  await Promise.all(pages.map((p) => tap(p, '#bAgain')));
  await wait(() => document.body.dataset.screen === 'lobby');
  console.log('PASS two rivals joined, low finish for three, mutual consent and scoreless rematch');
}
// Lose the host at the horn or while watching the saved play. The mid-round
// disconnect below still requires a return to the lobby without a result.
async function confirmedResult(when) {
  assert.equal(count, 2);
  assert.equal(modes[0], 317);
  assert(['horn', 'replay'].includes(when));
  const [host, guest] = pages;
  await choose(317, 0);
  await host.keyboard.press('KeyL');
  await wait(() => __FCC.mad.orbit.q.finished && __FCC.mad.orbit.q.gym.seats === 7);
  if (when === 'horn') {
    await host.close();
    await guest.waitForFunction(() => !__FCC.net.on && __FCC.state === 'play' && __FCC.mad?.orbit?.hostLeft);
  }
  await guest.waitForFunction(() => __FCC.mad.orbit.q.after >= 3.05);
  await guest.evaluate(() => __FCC.render());
  await guest.waitForSelector('#bdWatch');
  const before = await guest.evaluate(() => [
    __FCC.save.games,
    __FCC.mad.s.planet.score,
    __FCC.mad.s.planet.gym.seats,
  ]);
  assert.deepEqual(before.slice(1), [[51, 50], 7]);
  assert((await guest.getAttribute('#ovPaper image', 'href')).startsWith('data:image/jpeg'));
  await guest.tap('#bdWatch');
  await guest.waitForSelector('#bdFilm[open]');
  if (when === 'replay') await host.close();
  await guest.waitForFunction(() => !__FCC.net.on && __FCC.mad?.orbit?.hostLeft);
  await guest.tap('#bdSwap');
  await guest.tap('#bdFilmExit');
  assert.deepEqual(
    await guest.evaluate(() => [__FCC.save.games, __FCC.mad.s.planet.score, __FCC.mad.s.planet.gym.seats]),
    before,
  );
  assert.match(await guest.textContent('#ovS'), /Sala cerrada/);
  assert.match(await guest.textContent('#ovT'), /51.*50/);
  const [download] = await Promise.all([guest.waitForEvent('download'), guest.tap('#bdPhoto')]);
  assert(download.suggestedFilename().endsWith('.png'));
  await screen(guest, 'after-' + when);
  await guest.tap('#bAgain');
  await guest.waitForSelector('#festival[open].bdMenu');
  assert.equal(await guest.inputValue('#lpmode'), '317');
  assert.deepEqual(errors, []);
  console.log('PASS confirmed result survives host exit at', when);
}
(async () => {
  try {
    await setup();
    if (process.env.CLOSE) {
      await confirmedResult(process.env.CLOSE);
      return;
    }
    for (const [index, mode] of modes.entries()) await play(mode, index);
    if (count === 4 && modes.includes(319)) await rivalry();
    const host = pages[0];
    // Substitution in a running round keeps the departing seat a visible bot.
    await choose(325, 1);
    const guest = pages.pop();
    const leftAt = Date.now();
    await guest.close();
    await wait((i) => __FCC.mad.orbit.q.crew[i].bot, count - 1);
    assert.equal(await host.evaluate(() => __FCC.net.links.size), count - 2);
    console.log('PASS player replaced by a BOT', count, 'clients', Date.now() - leftAt, 'ms');
    if (pages.length > 1) {
      pages.shift();
      await host.close();
      await wait(() => !__FCC.net.on && document.body.dataset.screen === 'lobby');
    }
    assert.deepEqual(errors, []);
    console.log('PASS departure', count);
  } catch (err) {
    console.error('Errors', errors.slice(0, 5));
    for (const [i, p] of pages.entries()) {
      if (p.isClosed()) continue;
      console.error(
        'Seat',
        i,
        JSON.stringify(
          await p
            .evaluate(() => {
              const g = window.__FCC,
                n = g?.net,
                q = g?.mad?.orbit?.q;
              return [
                g?.state,
                document.body.dataset.screen,
                n?.id,
                n?.on,
                n?.mates?.size,
                n?.up?.peerConnection?.iceConnectionState,
                g?.tourConfig?.league?.mode,
                q?.mode,
                q?.t,
                q?.score,
                q?.gym?.offer?.n,
                q?.gym?.drop?.phase,
                q?.gym?.seats,
                q?.crew?.[1]?.x,
                document.getElementById('bdCue')?.textContent?.slice(0, 65),
                document.getElementById('lbMsg')?.textContent?.slice(0, 80),
              ];
            })
            .catch(() => []),
        ),
      );
      if (i < 2 && process.env.SNAP)
        await p.screenshot({ path: process.env.SNAP + '/peer-error-' + i + '.jpg' }).catch(() => {});
    }
    throw err;
  } finally {
    await browser?.close();
    if (server) server.close();
  }
})()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e.stack);
    process.exit(1);
  });
