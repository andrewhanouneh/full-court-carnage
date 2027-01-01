// Preload only in a disposable Linux test image with matching Playwright
// binaries. Contain the older channel-specific suites in the same environment
// as mixed rooms. No shared profile, microphone, speakers or system browser.
const fs = require('node:fs');
if (process.platform !== 'linux' || !fs.existsSync('/.dockerenv') || process.env.FCC_ISOLATED_TEST !== '1') {
  throw new Error('Run in the isolated Linux test container');
}
const { chromium } = require('playwright-core');
const publicCheck = process.env.FCC_PUBLIC_CHECK === '1';
// WebRTC peers on the same Docker bridge use ephemeral .local candidates.
const allowed = ['localhost', '127.0.0.1', '*.local', '*.local.', ...(publicCheck ? ['whymania.com', 'play.whymania.com'] : [])];
const start = chromium.launch.bind(chromium);
chromium.launch = async ({ channel, executablePath, ...opts } = {}) => {
  const browser = await start({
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
        '--host-resolver-rules=MAP * ~NOTFOUND, ' + allowed.map(host => 'EXCLUDE ' + host).join(', '),
        '--disable-features=MediaRouter',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
      ]),
    ],
  });
  // A site build contains the public analytics endpoint. Exercise the
  // original artifact without counting a test game as a real visitor.
  const create = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await create(options);
    await context.route('https://api.whymania.com/api/ping', (r) =>
      r.fulfill({status:204, headers:{'access-control-allow-origin':'*'}}));
    return context;
  };
  return browser;
};
