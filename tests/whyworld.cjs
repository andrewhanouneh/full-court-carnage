const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1160, height: 760 } }),
      errors = [];
    page.setDefaultTimeout(17000);
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.stack?.slice(0, 340));
    });
    await page.goto(process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/site/play/index.html').href);
    await page.waitForFunction(() => window.__FCC?.state === 'menu');
    await page.click('#worldOpen');
    await page.selectOption('#lpmode', '62');
    await page.locator('#tileSet button').first().click();
    const code = await page.inputValue('#blueprintCode');
    assert.equal(code.length, 49);
    await page.fill('#blueprintCode', 'bad');
    await page.click('#readCode');
    assert.match(await page.textContent('#response'), /Invalid/);
    await page.fill('#blueprintCode', code);
    await page.click('#readCode');
    assert.match(await page.textContent('#response'), /loaded/);
    await page.selectOption('#lpmode', '17');
    await page.click('#lpPlay');
    await page.waitForFunction(() => __FCC.state === 'play' && __FCC.mad?.t > 0.15);
    await page.evaluate(() => {
      let g = __FCC;
      g.god = true;
      g.manual = true;
      g.paused = false;
    });
    const pictures = await page.evaluate(async () => {
      const g = __FCC,
        m = g.mad,
        a = m.apoc,
        s = a.s,
        q = s.why,
        p = g.player,
        images = {};
      function snap(label, x, y, z, X, Y, Z) {
        g.vm.root.visible = false;
        g.cam.position.set(x, y, z);
        g.cam.lookAt(X, Y, Z);
        g.cam.fov = 58;
        g.cam.updateProjectionMatrix();
        g.render();
        if (g.r.getContext().getError()) throw Error(label);
        images[label] = g.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
      }
      snap('whyworld', 2, 3.4, 10, -11, 3, -3);
      p.pos.set(-7, 0, -9);
      a.send(8);
      if (q.task !== 19) throw Error('vendor ' + q.task);
      for (let i = 0; i < 6; i++) {
        m.s.t++;
        p.pos.set(q.x, 0, q.z);
        a.whyTick(0.03);
      }
      if (q.done[0] !== 19) throw Error('stock');
      for (let i = 0; i < 24; i++) {
        q.icon = i;
        a.showGoal();
        if (!a.currentPrize?.root.children.length) throw Error('prop ' + i);
      }
      for (let i = 0; i < 18; i++) {
        s.boss = 12 + i;
        const c = g.spawn('boss', p.pos.clone().set(0, 0, -4));
        g.boss = c;
        c.rise = 0;
        c.yv = 0;
        m.s.t += 6;
        if (c.variant !== 212 + i) throw Error('boss ' + i);
        for (let hp of [1, 0.5, 0.2]) {
          c.hp = c.max * hp;
          s.attack = 0;
          a.mobTick(0.03);
          a.sceneTick(0.03);
          m.s.t++;
        }
        if (s.phase !== 2 || !s.alerts.length) throw Error('phase ' + i);
        await a.line(12 + i, 2);
        if (!a.spoken?.buffer) throw Error('voice ' + i);
        g.fx.clear();
        snap('rogue' + i, 1, 2, 1, 0, 1.4, -4);
        g.killClown(c, { by: 0 });
        g.clearClowns();
        s.alerts = [];
      }
      for (let k = 18; k <= 41; k++) {
        a.contract(k, 0);
        m.s.t++;
        a.tick(0.03);
        a.whyAct(0, 0);
        if (!a.hud().length) throw Error('contract ' + k);
      }
      return images;
    });
    if (process.env.SNAP)
      for (const [key, val] of Object.entries(pictures))
        fs.writeFileSync(process.env.SNAP + '/' + key + '.jpg', Buffer.from(val, 'base64'));
    console.log('Store job, 24 pickup models, 24 contracts, 18 bosses and workshop import passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
