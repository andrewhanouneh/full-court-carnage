// Follow the public route from the ticket to Chapter 2. Keep the normal RAF,
// damage and network clocks. This script only observes __FCC and supplies
// in-page input, including a virtual controller in an isolated browser context.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const url = process.env.LIVE
  ? new URL('../', process.env.LIVE).href
  : pathToFileURL('dist/site/index.html').href;
const errors = [];
const snap = async (p, k) => {
  if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP + '/ed-' + k + '.jpg', quality: 90 });
};
async function open(browser, width, small = false) {
  const p = await browser.newPage({
    viewport: { width, height: small ? 844 : 720 },
    reducedMotion: small ? 'reduce' : 'no-preference',
    hasTouch: small,
    isMobile: small,
  });
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => {
    const detail = e.stack?.slice(0, 240) || e.message;
    errors.push(detail);
    console.log('ERROR', detail);
  });
  await p.addInitScript(() => {
    window.testController = {
      connected: true,
      mapping: 'standard',
      id: 'Test controller',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.testController] });
  });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  assert.equal(await p.inputValue('#tourSelect'), '254');
  assert.equal(await p.locator('#tourSelect option').count(), 332);
  await p.evaluate(() => document.getElementById('whyworld').scrollIntoView());
  await p.waitForFunction(() => document.querySelector('img[src$="disaster.jpg"]')?.naturalWidth > 0);
  await snap(p, 'ticket' + width);
  await p.focus('#enter');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.getElementById('festival')?.open);
  assert.equal(await p.inputValue('#lpmode'), '254');
  assert(
    await p.evaluate(
      () =>
        document.getElementById('festival').scrollWidth <=
        document.getElementById('festival').clientWidth + 1,
    ),
  );
  await snap(p, 'setup' + width);
  return p;
}
const click = async (p, s) => p.locator(s).evaluate((el) => el.click());
async function play(p) {
  await p.focus('#lpPlay');
  await p.keyboard.press('Enter');
  await p.waitForFunction(
    () => window.__FCC?.state === 'play' && __FCC.mad?.orbit?.q?.crew?.[0]?.goal && __FCC.mad.t > 0.25,
  );
  assert(await p.evaluate(() => !__FCC.manual && !__FCC.god));
}
async function button(p, i) {
  await p.evaluate((i) => (testController.buttons[i].pressed = true), i);
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await p.evaluate((i) => (testController.buttons[i].pressed = false), i);
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}
async function desktop(browser) {
  const p = await open(browser, 1180);
  await p.focus('#lparm');
  const before = +(await p.inputValue('#lparm'));
  await button(p, 15);
  assert.equal(+(await p.inputValue('#lparm')), (before + 1) % 18, 'D-pad selection');
  await button(p, 14);
  assert.equal(+(await p.inputValue('#lparm')), before);
  await click(p, '#edGearGuide summary');
  for (let i = 0; i < 18; i++) {
    await p.selectOption('#lparm', String(i));
    await p.selectOption('#lpmutation', String(i % 14));
    await p.selectOption('#lpghostJob', String(i % 8));
    const labels = await p.locator('#edGearGuide p').allTextContents();
    assert(labels.length === 4 && labels.every((s) => s.length > 23 && !s.includes('undefined')));
  }
  await p.selectOption('#lparm', '4');
  await p.selectOption('#lpslot', '0');
  await p.selectOption('#lpmutation', '0');
  await p.selectOption('#lpghostJob', '0');
  assert.match(await p.innerText('#edGearGuide p:first-child'), /building in two/);
  await click(p, '#edGearGuide summary');
  await play(p);
  await p.keyboard.press('q');
  await p.waitForFunction(() => !document.querySelector('#edTray').hidden);
  await soloCommands(p);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'edClose');
  await snap(p, 'shortcuts');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelector('#edTray').hidden);
  await p.keyboard.press('c');
  await p.waitForFunction(() => __FCC.mad.orbit.angle === 2);
  await p.keyboard.press('c');
  await p.keyboard.press('j');
  await p.waitForFunction(() => __FCC.mad.orbit.q.crew[0].tool === 5);
  await p.keyboard.down('h');
  await p.waitForFunction(() => __FCC.mad.orbit.q.crew[0].shots > 0);
  await p.keyboard.up('h');
  await p.evaluate(() => {
    window.testController.buttons[14].pressed = true;
  });
  await p.waitForFunction(() => __FCC.mad.orbit.q.crew[0].tool === 6);
  await p.evaluate(() => {
    window.testController.buttons[14].pressed = false;
    window.testController.axes[0] = 1;
  });
  const start = await p.evaluate(() => __FCC.mad.orbit.q.crew[0].x);
  await p.waitForFunction((x) => __FCC.mad.orbit.q.crew[0].x > x + 0.52, start);
  await p.evaluate(() => {
    window.testController.axes[0] = 0;
  });
  const was = await p.evaluate(() => __FCC.mad.orbit.q.crew[0].nextPower);
  await button(p, 4);
  await p.waitForFunction(() => document.activeElement.id === 'edClose');
  // Left from close goes to camera. Up from there reaches Power.
  await button(p, 14);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'edWatch');
  await button(p, 12);
  assert(
    await p
      .locator('#edTray .edGrid button:visible')
      .last()
      .evaluate((e) => e === document.activeElement),
  );
  await button(p, 0);
  await p.waitForFunction((v) => __FCC.mad.orbit.q.crew[0].nextPower === (v + 1) % 14, was);
  assert(await p.evaluate(() => document.querySelector('#edTray').hidden));
  assert.equal(await p.evaluate(() => __FCC.mad.orbit.q.crew[0].tool), 6);
  console.log('Desktop menu, hotkeys, tray, gamepad and isolated controller commands passed');
  await snap(p, 'driving');
  const result = await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const held = new Set();
        const key = (code, down) => {
          if (held.has(code) === down) return;
          if (down) held.add(code);
          else held.delete(code);
          dispatchEvent(
            new KeyboardEvent(down ? 'keydown' : 'keyup', {
              code,
              key: code.slice(-1).toLowerCase(),
              bubbles: true,
              cancelable: true,
            }),
          );
        };
        function loop() {
          const o = __FCC.mad.orbit,
            q = o.q,
            b = q.crew[0],
            p = b.goal;
          if (q.intermission || q.round > 1 || q.finished) {
            for (const code of held) key(code, false);
            return resolve([q.progress, q.city.records[0], b.coins, b.points]);
          }
          const x = p.x - b.x,
            z = p.z - b.z;
          const close = Math.hypot(x, z) < p.reach - 0.25;
          key('KeyD', !close && x > 0.48);
          key('KeyA', !close && x < -0.48);
          key('KeyW', !close && z < -0.48);
          key('KeyS', !close && z > 0.48);
          if (close) {
            key('KeyL', true);
            key('KeyL', false);
          }
          if (o.t - q.start > 75) {
            for (const code of held) key(code, false);
            reject(new Error('Navigation stalled ' + JSON.stringify([q.progress, b.x, b.z, p])));
            return;
          }
          requestAnimationFrame(loop);
        }
        loop();
      }),
  );
  assert.equal(result[1], 1);
  assert(result[2] > 50);
  assert(result[3] >= 60);
  await p.waitForFunction(
    () => document.querySelector('.edPoll') && !document.querySelector('.edPoll').hidden,
  );
  await p.keyboard.press('3');
  await p.waitForFunction(() => document.querySelectorAll('.edChoices button')[2].ariaPressed === 'true');
  const pick = await p.evaluate(() => __FCC.mad.orbit.q.poll[2]);
  await snap(p, 'poll');
  await p.waitForFunction(() => __FCC.mad.orbit.q.chapter === 1);
  assert.equal(await p.evaluate(() => __FCC.mad.orbit.q.forecast?.id), pick);
  await snap(p, 'chapter');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(
    () =>
      document.querySelector('#festival')?.open &&
      document.querySelector('#lpPlay').textContent.includes('Continue'),
  );
  await play(p);
  assert.equal(await p.evaluate(() => __FCC.mad.orbit.q.chapter), 1);
  console.log('Chapter one clear, auto-save, reload and continue passed', result);
  await p.close();
}
async function soloCommands(p) {
  const buttons = p.locator('#edTray .edGrid button');
  assert.equal(await p.locator('#edTray .edGrid button:visible').count(), 15);
  assert.deepEqual(
    await buttons.evaluateAll((all) => all.filter((b) => b.hidden).map((b) => b.firstChild.textContent)),
    ['Y', 'T'],
  );
}

async function squadCommands(browser) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(85000);
  p.on('pageerror', (e) => errors.push(e.message));
  const ticket = new URL('play/index.html?series=255&bench=practice&team=8&level=2&order=mix', url);
  await p.goto(ticket.href, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__FCC?.net?.bench?.active?.length === 7);
  await p.tap('#bGo');
  await p.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.orbit?.q?.crew?.[0]?.goal);
  await p.tap('#edActions');
  const controls = p.locator('#edTray .edGrid button:visible');
  await controls.last().waitFor();
  assert.equal(await controls.count(), 17);
  const order = controls.nth(15), rally = controls.nth(16);
  assert.equal(await order.locator('b').innerText(), 'Y');
  assert.equal(await rally.locator('b').innerText(), 'T');
  const title = await order.innerText();
  await order.tap();
  await p.waitForFunction(() => __FCC.net.bench.config.tactics === 'cover');
  assert.notEqual(await order.innerText(), title);
  await snap(p, 'squad-tray');
  await rally.tap();
  await p.waitForFunction(() => __FCC.net.bench.ping?.id === 0 && document.getElementById('edTray').hidden);
  assert(await p.evaluate(() => !__FCC.manual && !__FCC.god && !__FCC.net.peer));
  console.log('Touch orders and backup with seven Zombie teammates passed');
  await p.close();
}
async function phone(browser) {
  const p = await open(browser, 390, true);
  await click(p, '#edVersion');
  assert.equal(await p.inputValue('#lpmode'), '255');
  await click(p, '#edVersion');
  assert.equal(await p.inputValue('#lpmode'), '254');
  await click(p, '#edPreset > summary');
  await click(p, '#edLanguage');
  assert.match(await p.innerText('#lpHint'), /podadora/);
  await click(p, '#edGearGuide summary');
  await p.selectOption('#lparm', '12');
  assert.match(await p.innerText('#edGearGuide p:first-child'), /de tu lado/);
  await p.locator('#edGearGuide').scrollIntoViewIfNeeded();
  await snap(p, 'armory');
  await click(p, '#edGearGuide summary');
  await p.selectOption('#lpmode', '292');
  assert.match(await p.innerText('#lpHint'), /edificio/);
  await p.selectOption('#lpslot', '1');
  await click(p, '#edPark summary');
  await p.selectOption('#epLayout', '3');
  await p.selectOption('#epMap', '7');
  await p.selectOption('#epTile', '8');
  const grid = p.locator('#edPark .epField button');
  assert.equal(await grid.count(), 63);
  await grid.first().focus();
  await p.keyboard.press('Enter');
  await p.keyboard.press('ArrowRight');
  assert.equal(await grid.nth(1).evaluate((e) => document.activeElement === e), true);
  await p.keyboard.press('Enter');
  await click(p, '#epBack');
  assert.equal(await grid.nth(1).textContent(), '');
  await grid.nth(42).evaluate((el) => el.click());
  await p.selectOption('#epTile', '6');
  await grid.nth(21).evaluate((el) => el.click());
  await click(p, '#epChange');
  assert.equal(await p.inputValue('#lpworld'), '13');
  await p.locator('#epChange').scrollIntoViewIfNeeded();
  await snap(p, 'arena');
  await click(p, '#edFiles summary');
  await click(p, '#edExport');
  const code = await p.inputValue('#edTown');
  assert(code.startsWith('TOWN1-'));
  await p.selectOption('#lpslot', '2');
  await p.fill('#edTown', 'test');
  await click(p, '#edImport');
  assert.match(await p.innerText('#edResult'), /could not/);
  await p.fill('#edTown', code);
  await click(p, '#edImport');
  assert.match(await p.innerText('#edResult'), /ready/);
  await p.selectOption('#lpworld', '14');
  await play(p);
  const info = await p.evaluate(() => {
    const o = __FCC.mad.orbit;
    return [o.q.mode, o.q.custom, o.q.map, o.q.field.map((a) => a.k), o.view.world.still];
  });
  assert.deepEqual(info, [292, 2, 7, [8, 6, 8], true]);
  await snap(p, 'touch');
  await p.locator('#madTouch [data-a="act"]').tap();
  await p.waitForFunction(() => __FCC.mad.orbit.q.city.sites.length > 0);
  await p.locator('#madTouch [data-a="change"]').tap();
  await p.waitForFunction(() => __FCC.mad.orbit.q.crew[0].tool !== 0);
  await p.locator('#edActions').tap();
  await p.waitForFunction(() => !document.querySelector('#edTray').hidden);
  await soloCommands(p);
  await snap(p, 'tray390');
  assert.match(await p.locator('#edNotes').innerText(), /edificio/);
  await p.locator('#edTray .edGrid button').nth(2).tap();
  await p.waitForFunction(() => __FCC.mad.orbit.q.crew[0].rig.active);
  assert(await p.evaluate(() => document.querySelector('#edTray').hidden));
  console.log(
    '390px ticket, custom arena, visiting code, actual touch input, reduced motion and city lots passed',
  );
  await p.close();
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--mute-audio', '--disable-audio-input', '--disable-audio-output'],
  });
  try {
    if (!process.env.SQUAD_ONLY && !process.env.MOBILE_ONLY) await desktop(browser);
    if (!process.env.SQUAD_ONLY && !process.env.DESKTOP_ONLY) await phone(browser);
    if (!process.env.MOBILE_ONLY && !process.env.DESKTOP_ONLY) await squadCommands(browser);
    assert.deepEqual(errors, []);
    console.log('INPUT PASSED');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 900));
  process.exitCode = 1;
});
