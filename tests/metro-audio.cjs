const { chromium } = require('playwright-core'),
  { buildSync } = require('esbuild');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--disable-audio-output'] });
  try {
    const p = await b.newPage();
    await p.addScriptTag({
      content: buildSync({
        entryPoints: ['src/band.js'],
        bundle: true,
        write: false,
        format: 'iife',
        globalName: 'Band',
      }).outputFiles[0].text,
    });
    console.log(
      await p.evaluate(
        async (clips) => {
          const c = new OfflineAudioContext(2, 24000 * 190, 24000);
          const signal = (clip, min) => {
            const channel = clip.getChannelData(0);
            let peak = 0,
              total = 0;
            for (const v of channel) {
              peak = Math.max(peak, Math.abs(v));
              total += v * v;
            }
            if (!(peak > 0.01 && peak < 1.2 && total / channel.length > 1e-7 && clip.duration > min))
              throw Error([peak, total, clip.duration]);
            return peak;
          };
          if (clips.length !== 184) throw Error(clips.length);
          for (const [line, data] of clips) {
            try {
              signal(
                await c.decodeAudioData(Uint8Array.from(atob(data), (x) => x.charCodeAt(0)).buffer),
                0.35,
              );
            } catch (e) {
              throw Error(line + e);
            }
          }
          const band = Band.streetBand(c, c.destination);
          band.tick(0);
          const ticks = [];
          for (let i = 1; i < 1900; i++)
            ticks.push(
              c.suspend(i / 10).then(() => {
                band.tick(i / 1900);
                return c.resume();
              }),
            );
          const result = await c.startRendering();
          await Promise.all(ticks);
          band.stop();
          return { clips: clips.length, peak: signal(result, 189) };
        },
        [...require('../src/encore.json').tracks, ...require('../src/encore.json').script].concat(
          ['voices', 'bonus', 'wrongVoices', 'radio'].flatMap((x) => require('../src/' + x + '.json').flat()),
        ),
      ),
    );
  } finally {
    await b.close();
  }
})();
