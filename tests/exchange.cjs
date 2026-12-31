// Real PeerJS clients with local matchmaking. Run after npm run build using Chrome
// and playwright-core. The server binds to loopback and stops with this test.
const { chromium } = require('playwright-core');
const { PeerServer } = require('peer');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  let server, browser;
  try {
    const port = await new Promise((resolve, reject) => {
      const app = PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, (s) => {
        server = s;
        resolve(s.address().port);
      });
      app.on('error', reject);
    });
    browser = await chromium.launch({
      channel: 'chrome',
      args: [
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--enable-unsafe-swiftshader',
      ],
    });
    const errors = [];
    const url =
      pathToFileURL(process.argv[2] || 'dist/full-court-carnage.html').href + '?server=127.0.0.1:' + port;
    async function client() {
      const page = await browser.newPage({ viewport: { width: 650, height: 410 } });
      page.on('pageerror', (e) => {
        console.error(e);
        errors.push(e.message);
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.error(msg.text().slice(0, 250));
          errors.push(msg.text());
        }
      });
      page.setDefaultTimeout(process.env.FCC_ISOLATED_TEST==='1'?105000:23000);
      if(process.env.MANUAL){
        // Neither page needs an animated arena behind the workshop. Both
        // still use the real lobby, save, exchange, launch and WebRTC path.
        await require('./manual-client.cjs')(page);
        await page.addInitScript(()=>setInterval(()=>{
          const game=window.__FCC;
          if(game?.state==='play')game.step(.032);
        },32));
      }
      await page.goto(process.env.LIVE || url, {waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => window.__FCC?.state === 'menu');
      return page;
    }
    const host = await client(),
      guest = await client();

    console.log('Two workshop clients ready');
    await guest.click('#worldOpen');
    await guest.selectOption('#lpmode', '62');
    await guest.locator('#tileSet button').first().click();
    await guest.getByText('Save to library', { exact: true }).click();
    const design = await guest.evaluate(() => __FCC.save.league.library[0]);
    assert.ok(design);
    await guest.reload();
    await guest.waitForFunction(() => window.__FCC?.state === 'menu');
    await host.click('#worldOpen');
    await host.selectOption('#lpmode', '79');
    await host.click('#whyHost');
    await host.waitForFunction(() => __FCC.net.on);
    const code = await host.evaluate(() => __FCC.net.code);
    if (process.env.LIVE) {
      await guest.goto(new URL('../', process.env.LIVE).href, { waitUntil: 'domcontentloaded' });
      await guest.fill('#keycode', code);
      await guest.locator('form:has(#keycode) button').click();
    } else {
      await guest.click('#bOnline');
      await guest.fill('#lbIn2',code);
      await guest.click('#bJoin');
    }
    await guest.waitForFunction(() => window.__FCC?.net.on && __FCC.tourConfig?.league?.mode === 79);

    console.log('Room joined after reloading the saved library');
    await guest.click('#exchange summary');
    await host.click('#exchange summary');
    await guest.getByText('Offer to room', { exact: true }).click();
    await host.getByText('Save design', { exact: true }).click();
    assert.equal(await host.evaluate(() => __FCC.save.league.library[0]), design);
    await host.getByText('Host this', { exact: true }).click();
    await guest.waitForFunction(() => __FCC.tourConfig?.league?.mode === 62);
    console.log('Saved the offered design and selected Workshop');
    await host.click('#bGo');
    for (const p of [host, guest]) {
      await p.waitForFunction(() => __FCC.mad?.apoc?.mode === 62 && __FCC.mad.t > 0.1);
      assert.equal(
        await p.evaluate(() =>
          __FCC.mad.apoc.c.work
            .map((v) => v.toString(36))
            .join('')
            .toUpperCase(),
        ),
        design.slice(4),
      );
    }
    console.log('Workshop offer, host save, both clients launched same design');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server?.close();
  }
})().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
