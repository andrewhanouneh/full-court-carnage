// Exercise the real replay renderer from a late campaign, including cuts
// across three rounds. Only the chapter completion and wildcard are staged.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const { writeFile } = require('node:fs/promises');
const assert = require('node:assert/strict');
const url = process.env.LIVE || pathToFileURL(process.argv[2] || 'dist/index.html').href;
const snap = process.env.SNAP;
async function report(browser, phone) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1190, height: 850 },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: phone ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  page.setDefaultTimeout(40000);
  const shot = async (name) => {
    if (snap)
      await page.screenshot({
        type: 'jpeg',
        quality: 90,
        path: snap + '/' + name + (phone ? '390' : '1190') + '.jpg',
      });
  };
  await page.addInitScript(() =>
    localStorage.setItem(
      'why-everything-v1-0',
      JSON.stringify({ records: [0, 0, 0, 0, 0, 0, 97], seed: 514 }),
    ),
  );
  await page.goto(url + '?series=290');
  await page.waitForFunction(() => window.__FCC && document.querySelector('#festival')?.open);
  await page.evaluate(() => {
    __FCC.quality = 'low';
    __FCC.manual = true;
    document.querySelector('#lpPlay').click();
  });
  await page.waitForFunction(() => __FCC.state === 'play');
  const list = await page.evaluate(() => {
    const g = __FCC,
      o = g.mad.orbit;
    const step = (nt) => {
      for (let j = 0; j < nt; j++) g.step(0.04);
    };
    g.god = true;
    const chapters = [];
    for (let i = 0; i < 3; i++) {
      const q = o.q,
        b = q.crew[0];
      chapters.push(q.chapter);
      if (q.chapter !== 97 + i) throw Error('wrong day ' + chapters);
      step(84);
      b.v = 29;
      if (i === 1) b.revives++;
      step(87);
      if (i === 2) {
        o.sim.bossHit(b, 30);
        q.boss.hp = 0;
      }
      o.sim.score(b, q.goal);
      step(8);
      if (i < 2) {
        for (let n = 0; n < 170 && o.q === q; n++) step(1);
        if (o.q === q) throw Error('no transition');
      }
    }
    for (let n = 0; n < 140 && g.state === 'play'; n++) step(1);
    if (g.state !== 'over') throw Error('missed the end');
    return o.tv.archive
      .clips()
      .map((c) => [c.title, c.frames.length, c.round, new Set(c.frames.map((f) => f.q.round)).size]);
  });
  assert(list.length >= 2 && list.length <= 3);
  assert(list.every(([, n, r, s]) => n > 1 && s === 1));
  assert(list.some(([, n, r]) => r === 2));
  assert.equal(await page.locator('#ovStats b').count(), 4);
  await shot('edition');
  const activate = async (selector) => {
    const loc = page.locator(selector);
    if (phone) await loc.tap();
    else {
      await loc.focus();
      await page.keyboard.press('Enter');
    }
  };
  // Simulate a compositor that resumes eight seconds after the encoder
  // saw its first image. Leave the phone path on the unmodified clock.
  if (!phone && process.env.STALL) {
    await page.evaluate(() => {
      const schedule = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => schedule((now) => {
        if (window.savedTracks) window.replayDelay = 8000;
        cb(now + (window.replayDelay || 0));
      });
    });
  }
  await activate('#edition20 button');
  const modal = '#reel20';
  await page.waitForFunction(
    () => document.querySelector('#reel20')?.open && __FCC.mad.orbit.tv.renderer?.info.render.calls > 0,
  );
  const picks = page.locator('#reel20 nav select');
  assert.equal(await picks.locator('option').count(), list.length + 1);
  for (let n = 1; n <= list.length; n++) {
    await picks.selectOption(String(n));
    const active = await page.evaluate(() => {
      const s = document.querySelector('#reel20 input');
      s.value = Math.floor(+s.max * 0.62);
      s.dispatchEvent(new Event('input'));
      return document.querySelector('#reel20 button').textContent;
    });
    assert.equal(active, 'Play');
    await page.selectOption('#reel20 > div:first-child select:first-of-type', String(n % 4));
    await page.waitForFunction(
      (n) => __FCC.mad.orbit.tv.world.tag?.split('-')[1] === String(n),
      list[n - 1][2],
    );
  }
  await shot('reel');
  assert(await page.locator(modal).evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await activate('#reel20 nav button');
  await page.waitForFunction(() => document.querySelector('#reel20 a')?.href.startsWith('data:image/png'));
  const out = await page.evaluate(() => {
    const canvas = document.querySelector('#reel20 figure canvas');
    const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(60, 420, 950, 525).data;
    const colors = new Set();
    for (let i = 0; i < pixels.length; i += 580)
      colors.add((pixels[i] << 16) + (pixels[i + 1] << 8) + pixels[i + 2]);
    return [canvas.width, canvas.height, colors.size, document.querySelector('#reel20 a').download];
  });
  assert.deepEqual(out.slice(0, 2), [1080, 1350]);
  assert(out[2] > 45, 'Blank shot: ' + out[2]);
  assert.match(out[3], /290\.png/);
  if (snap)
    await writeFile(
      snap + '/times' + (phone ? '390' : '1190') + '.png',
      Buffer.from((await page.getAttribute('#reel20 a', 'href')).split(',')[1], 'base64'),
    );
  await shot('paper');
  assert(await page.locator(modal).evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await activate('#reel20 figure button');
  assert.equal(await page.locator('#reel20 a').getAttribute('href'), null);
  if (process.env.CLIP) {
    await activate('#makeClip');
    assert(await page.locator('#reel20 input').isDisabled());
    await activate('#makeClip');
    assert(await page.locator('#reel20 input').isEnabled());
    assert(!await page.isVisible('#saveClip'));
    await page.evaluate(() => {
      const real = HTMLCanvasElement.prototype.captureStream;
      HTMLCanvasElement.prototype.captureStream = function (...args) {
        window.clipLayer = this;
        window.savedTracks = real.call(this, ...args);
        return window.savedTracks;
      };
    });
    await activate('#makeClip');
    await page.locator('#saveClip').waitFor({state:'visible',timeout:62000});
    if (snap) await writeFile(snap+'/cut'+(phone?390:1190)+'.webm',
      Buffer.from((await page.evaluate(async()=>new Promise(resolve=>{
        const r=new FileReader()
        r.onload=()=>resolve(r.result)
        r.readAsDataURL(__FCC.mad.orbit.tv.editor.file)
      }))).split(',')[1], 'base64'));
    const video = await page.evaluate(async () => {
      const clip = __FCC.mad.orbit.tv.editor.file;
      const movie = document.createElement('video');
      movie.muted = true;
      movie.playsInline = true;
      const source = URL.createObjectURL(clip);
      try {
        await new Promise((resolve,reject) => {
          const timeout = setTimeout(()=>reject(Error('No decoded video')),15000);
          movie.onloadeddata = () => {clearTimeout(timeout);resolve()};
          movie.onerror = () => reject(Error('Clip did not decode'));
          movie.src = source;
        });
        const c = document.createElement('canvas');
        c.width = 96; c.height = 54;
        const ctx = c.getContext('2d');
        const measure = (layer)=>{
        ctx.drawImage(layer,0,0,96,54);
        const d = ctx.getImageData(3,7,90,40).data;
        const palette = new Set();
        for(let i=0;i<d.length;i+=16)palette.add(d[i]*256+d[i+1]);
        return palette.size;
        };
        // loadeddata may fire before a video frame reaches the compositor.
        // Inspect the stage and the first real presented frames instead.
        const snapshots=[measure(clipLayer)];
        await new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(Error('No moving video '+snapshots)),16000);
          movie.onended=()=>{ clearTimeout(timeout); resolve() };
          const sample=(_now,meta)=>{
            snapshots.push(measure(movie));
            if(snapshots.length<7)movie.requestVideoFrameCallback(sample);
            else{clearTimeout(timeout);movie.pause();resolve()}
          };
          movie.requestVideoFrameCallback(sample);
          movie.play().catch(reject);
        });
        return [movie.videoWidth,movie.videoHeight,window.savedTracks.getAudioTracks().length,window.savedTracks.active,clip.size,snapshots,clip.type];
      } finally {URL.revokeObjectURL(source)}
    });
    if (!phone && process.env.STALL) assert.equal(await page.evaluate(() => window.replayDelay), 8000);
    assert.deepEqual(video.slice(0,4),[960,540,0,false]);
    assert(video[4]>5000 && video[5].length>=4 && video[5].every(n=>n>30), 'Empty or blank clip '+video);
    const downloaded=page.waitForEvent('download');
    await activate('#saveClip');
    const download=await downloaded;
    assert.match(download.suggestedFilename(),/^Why-TV-290\.(webm|mp4)$/);
    assert.equal(await download.failure(),null);
    console.log('Silent video and local download verified',video.join(' '));
    await activate('#makeClip');
  }
  await activate('#reel20 div:first-child > button:last-of-type');
  if(process.env.CLIP) assert(await page.evaluate(()=>!savedTracks.active&&!__FCC.mad.orbit.tv.editor));
  await page.waitForFunction(() => !document.querySelector('#reel20') && !__FCC.mad.orbit.tv.renderer);
  assert.deepEqual(errors, []);
  console.log('Replay, newsroom and clean exit', phone ? '390' : '1190', list.length, out);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-audio-input', '--disable-audio-output', '--enable-unsafe-swiftshader'],
  });
  try {
    if (!process.env.MOBILE_ONLY) await report(browser, false);
    await report(browser, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
