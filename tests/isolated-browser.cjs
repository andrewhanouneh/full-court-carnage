// Preload only in a disposable Linux test image with matching Playwright
// binaries. Contain the older channel-specific suites in the same environment
// as mixed rooms. No shared profile, microphone, speakers or system browser.
const fs = require('node:fs');
if (process.platform !== 'linux' || !fs.existsSync('/.dockerenv') || process.env.FCC_ISOLATED_TEST !== '1') {
  throw new Error('Run in the isolated Linux test container');
}
const { chromium } = require('playwright-core');
const start = chromium.launch.bind(chromium);
chromium.launch = ({ channel, executablePath, ...opts } = {}) =>
  start({
    ...opts,
    headless: true,
    args: [
      ...new Set([
        ...(opts.args || []),
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        // Eight clients share one software renderer here. Keep 2D texture
        // painting off its shader queue, leaving the actual 3D frames in WebGL.
        '--disable-accelerated-2d-canvas',
        '--disable-audio-output',
        '--disable-audio-input',
        '--mute-audio',
        '--disable-background-networking',
        '--disable-features=MediaRouter',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
      ]),
    ],
  });
