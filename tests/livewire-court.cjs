// Run only under the isolated Linux release runner. Inputs are scoped to test pages.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');
assert(process.platform === 'linux' && process.env.FCC_ISOLATED_TEST === '1' && fs.existsSync('/.dockerenv'));
const url = process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/site/play/index.html').href;
const errors = [];
const capture = async (p, k) => {
  if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/bench-' + k + '.jpg', quality: 89 });
};
async function play(browser, mode, width) {
  const small = width === 390;
  const p = await browser.newPage({
    viewport: { width, height: small ? 844 : 810 },
    hasTouch: small,
    isMobile: small,
    reducedMotion: small ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(90_000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack?.slice(0, 530));
  });
  await require('./manual-client.cjs')(p);
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__FCC?.state === 'menu');
  await p.evaluate(() => {
    __FCC.manual = true;
    document.querySelector('#bOnline').click();
  });
  const hit = async (sel) => (small ? p.tap(sel) : p.click(sel));
  await hit('#bPractice');
  await p.waitForFunction(() => __FCC.net.mates.size === 3);
  assert.equal(await p.evaluate(() => __FCC.net.peer == null && __FCC.net.links.size === 0), true);
  await p.selectOption('#botLevel', '2');
  await p.selectOption('#botFill', '8');
  await hit('#botShuffle');
  const data = await p.evaluate(() => [
    document.querySelectorAll('#lbList .bot').length,
    new Set([...__FCC.net.mates.values()].map((x) => x.bot)).size,
    document.querySelector('#lobby').scrollWidth <= document.querySelector('#lobby').clientWidth + 1,
  ]);
  assert.deepEqual(data, [7, 7, true]);
  await hit('#lbModes [data-m=' + mode + ']');
  if (small) await hit('#botsLang');
  const seat = '#lbList button[data-seat="1"]';
  const before = await p.evaluate(() => __FCC.net.mates.get(1).bot);
  const seatRole = before === 3 ? 1 : 3;
  const choice = '#botDraft button[data-bot="' + seatRole + '"]';
  if (small) await hit(seat);
  else await p.locator(seat).press('Enter');
  await p.waitForSelector('#botDraft[open]');
  assert.equal(await p.locator('#botDraft .picks button').count(), 8);
  assert.equal(await p.locator('#botDraft .picks .scoutBadge').count(), 8);
  assert.equal(
    await p.evaluate(() => {
      const d = document.querySelector('#botDraft');
      return (
        d.scrollWidth <= d.clientWidth + 1 &&
        [...d.querySelectorAll('button')].every((b) => b.scrollWidth <= b.clientWidth + 1)
      );
    }),
    true,
  );
  await p.focus(choice);
  await capture(p, 'draft-' + mode + '-' + width);
  if (small) await hit(choice);
  else await p.keyboard.press('Enter');
  await p.waitForSelector('#botDraft[open]', { state: 'detached' });
  assert.deepEqual(
    await p.evaluate(() => {
      const n = __FCC.net;
      return [n.mates.get(1).bot, n.mates.get(1).picked, new Set(n.bench.active.map((m) => m.bot)).size];
    }),
    [seatRole, true, 7],
  );
  await p.locator(seat).press('Enter');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#botDraft[open]', { state: 'detached' });
  assert.equal(await p.evaluate(() => __FCC.net.mates.get(1).bot), seatRole);
  await p.focus('#botFill');
  await capture(p, mode + '-' + width);
  if (small) await hit('#botsLang');
  await p.selectOption('#botFill', mode === 'versus' ? '4' : mode === 'zombies' ? '3' : '2');
  await hit('#bGo');
  await p.waitForFunction(() => __FCC.state === 'play');
  console.log('Passed crew selection and starting', mode, width);
  const result = await p.evaluate((mode) => {
    const g = __FCC,
      n = g.net;
    const step = (N) => {
      for (let f = 0; f < N && g.state === 'play'; f++) g.step(0.03);
    };
    step(12);
    const c = n.bench.coach;
    if (!c) throw Error('no coach');
    const m = n.mates.get(1);
    const state = c.states.get(1);
    if (mode === 'zombies') {
      // Stage an actual down and observe rescue. No injected input to teammates.
      g.player.hp = 0;
      g.die('test');
      step(215);
      if (g.player.hp <= 0)
        throw Error(
          'no rescue ' + JSON.stringify([state.job, m.pos, g.player.pos, g.revT, g.downT, g.state]),
        );
      // The other bot may be carrying the ball when it is the only medic.
      // Start it 9 m away and require a real outlet and a timed revive.
      const other = n.mates.get(2);
      other.hp = other.max;
      m.pos.set(-5, 0, 0);
      m.tp.copy(m.pos);
      other.pos.set(4, 0, 0);
      other.tp.copy(other.pos);
      g.player.pos.set(4, 0, 6);
      g.ball.holder = other;
      g.ball.state = 'held';
      n.to(other, { t: 'ball' });
      n.to(m, { t: 'hurt', d: 1000 });
      if (m.hp > 0) throw Error('bot cannot take damage');
      step(10);
      if (g.ball.holder === other || m.hp > 0) throw Error('medic must release before a timed rescue');
      step(180);
      if (m.hp <= 0)
        throw Error(
          'bot cannot be rescued ' +
            JSON.stringify([state.patch, other.pos, m.pos, c.states.get(2).job, other.hp, g.state]),
        );
    } else if (mode === 'versus') {
      n.relay({ t: 'pvp', to: m.id, from: 0, d: 130 });
      if (m.hp > 0 || g.pts !== 2) throw Error('frag not credited');
      step(130);
      if (m.hp <= 0) throw Error('bot cannot respawn');
      // The first-person body is deliberately missing from the host's Mate
      // list. A bot on the host must still be able to net and score against it.
      const home = g.player;
      home.pos.set(0, 0, 0);
      home.hp = 49;
      home.evade = g.shield = 0;
      home.vel.set(0, 0, 0);
      m.pos.set(0, 0, 3);
      m.tp.copy(m.pos);
      m.hp = 100;
      for (const x of n.mates.values())
        if (x !== m) {
          x.pos.set(9, 0, 9);
          x.tp.copy(x.pos);
        }
      const take = (i) => {
        m.nextCourt = 0;
        n.fromClient({ t: 'court', i, o: [0, 1.15, 3], d: [0, 0, -1], power: 1, left: true }, m);
      };
      const prior = [m.pts, g.pts];
      take(8);
      if (!(home.snared > 0 && home.hp < 49 && home.hp > 0 && m.hp === 100))
        throw Error('net failed from agent ' + [home.snared, home.hp, m.hp]);
      take(9);
      if (home.hp > 0 || m.pts !== prior[0] + 2 || g.pts !== prior[1] || m.hp !== 100)
        throw Error('net to board attribution failed');
      step(129);
      if (home.hp <= 0) throw Error('human could not rejoin');
    }
    step(900);
    const states = [...c.states.values()];
    return {
      mode: g.mode,
      state: g.state,
      players: states.map((s) => [
        s.m.name,
        s.moves | 0,
        s.attempts,
        s.hits,
        s.passes,
        s.saves,
        s.m.pts,
        s.m.hp | 0,
        s.m.kills,
      ]),
      score: g.score,
      z: g.z?.round,
      valid: states.every((s) => Number.isFinite(s.moves + s.m.pos.x + s.m.ty + s.m.hp + s.m.pitch)),
    };
  }, mode);
  console.log(JSON.stringify(result));
  assert(result.valid);
  assert(result.players.some((row) => row[1] > 2));
  if (mode === 'coop') assert(result.players.some((row) => row[2] + row[4] > 0));
  if (mode === 'versus') assert(result.players.some((row) => row[3] > 0));
  if (mode === 'zombies') assert(result.players.some((row) => row[5] > 0));
  await p.close();
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-audio-input'],
  });
  try {
    for (const [mode, width] of [
      ['coop', 1280],
      ['zombies', 390],
      ['versus', 1180],
    ])
      await play(browser, mode, width);
    assert.deepEqual(errors, []);
    console.log('PASS court, assists, damage, revive, shots and substitutions UI');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
