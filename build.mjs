import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, copyFileSync, existsSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';

const FCC_SERVER_HOST = 'play.whymania.com';
const FCC_API_URL = 'https://api.whymania.com';
const AUDIO_PACKS = ['encore.json', 'radio.json', 'voices.json', 'bonus.json', 'wrongVoices.json'];

const fail = (msg) => { console.error(`build: ${msg}`); process.exit(1); };
const assertNotSymlink = (p) => {
  try {
    if (lstatSync(p).isSymbolicLink()) fail(`refusing symlink target: ${p}`);
  } catch (e) {
    if (e && e.code !== 'ENOENT') throw e;
  }
};
const replaceLast = (text, needle, insert) => {
  const idx = text.lastIndexOf(needle);
  if (idx < 0) fail(`template is missing required token: ${needle}`);
  return text.slice(0, idx) + insert + text.slice(idx);
};
const envScript = (opts) => `<script>${Object.entries(opts).map(([k, v]) => `window.${k}=${JSON.stringify(v)};`).join('')}</script>\n`;

let dev = false;
let demo = false;
let teen = false;
for (const arg of process.argv.slice(2)) {
  if (arg === '--dev') {
    if (dev) fail('duplicate flag: --dev');
    dev = true;
  } else if (arg === '--demo') {
    if (demo) fail('duplicate flag: --demo');
    demo = true;
  } else if (arg === '--teen') {
    if (teen) fail('duplicate flag: --teen');
    teen = true;
  } else {
    fail(`unknown CLI argument: ${arg}`);
  }
}
const minify = !dev;

const inlineVoicePlugin = {
  name: 'inline-voice-bank',
  setup(b) {
    b.onResolve({ filter: /^\.\/voiceBank\.js$/ }, () => ({ path: resolve('src/voiceBank.inline.js') }));
  },
};

const bundleGame = async (plugins = []) => {
  const r = await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    minify,
    write: false,
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
    plugins,
  });
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
};

const face = (fam, pkg, w) => `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`, 'base64')}) format('woff2')}`;
const fonts = `<style>${face('Bowlby One', 'bowlby-one', 400)}${[500, 700, 800].map((w) => face('Barlow Condensed', 'barlow-condensed', w)).join('')}</style>`;
const template = readFileSync('src/index.html', 'utf8');
if (!template.includes('<!--FONTS-->')) fail('src/index.html is missing <!--FONTS-->');
if (!template.includes('<!--BUNDLE-->')) fail('src/index.html is missing <!--BUNDLE-->');
if (!template.includes('</head>')) fail('src/index.html is missing </head>');
if (!template.includes('</body>')) fail('src/index.html is missing </body>');

const withFonts = template.replace('<!--FONTS-->', () => fonts);
const pwaHead = `<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#140a26"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">\n`;
const swScript = `<script>if('serviceWorker'in navigator&&location.protocol==='https:'&&!window.Capacitor)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>\n`;

const [inlineJs, webJs] = await Promise.all([bundleGame([inlineVoicePlugin]), bundleGame()]);

// 1. Standalone zero-network single HTML file (inline audio, NO FCC_SERVER, NO FCC_API)
const standaloneEnv = demo || teen ? envScript({ FCC_EDITION: demo ? 'demo' : 'full', FCC_NO_GORE: teen }) : '';
const standaloneHtml = withFonts.replace('<!--BUNDLE-->', () => `${standaloneEnv}<script>${inlineJs}</script>`);
assertNotSymlink('dist');
mkdirSync('dist', { recursive: true });
assertNotSymlink('dist/full-court-carnage.html');
writeFileSync('dist/full-court-carnage.html', standaloneHtml);

// 2. App-shell installable build (inline audio for Electron/Capacitor/Xbox + self-hosted matchmaker, no web checkout)
let appTemplate = replaceLast(withFonts, '</head>', pwaHead);
appTemplate = replaceLast(appTemplate, '</body>', swScript);
const appEnv = envScript({ FCC_SERVER: FCC_SERVER_HOST, FCC_EDITION: demo ? 'demo' : 'full', FCC_NO_GORE: teen });
const appHtml = appTemplate.replace('<!--BUNDLE-->', () => `${appEnv}<script>${inlineJs}</script>`);
assertNotSymlink('dist/index.html');
writeFileSync('dist/index.html', appHtml);
if (existsSync('public')) cpSync('public', 'dist', { recursive: true });

// 3. Slim hosted Full Playtest web build (lazy audio packs + matchmaker + Cloudflare D1 API)
assertNotSymlink('dist/web');
mkdirSync('dist/web/audio', { recursive: true });
const webEnv = envScript({ FCC_SERVER: FCC_SERVER_HOST, FCC_API: FCC_API_URL, FCC_EDITION: demo ? 'demo' : 'full', FCC_NO_GORE: teen });
const webHtml = appTemplate.replace('<!--BUNDLE-->', () => `${webEnv}<script>${webJs}</script>`);
assertNotSymlink('dist/web/index.html');
writeFileSync('dist/web/index.html', webHtml);
for (const file of AUDIO_PACKS) {
  const srcPath = `src/${file}`;
  if (!existsSync(srcPath)) fail(`missing audio pack: ${srcPath}`);
  const dstPath = `dist/web/audio/${file}`;
  assertNotSymlink(dstPath);
  copyFileSync(srcPath, dstPath);
}

// 4. Slim hosted Retail Demo + Teen/Confetti web build (always demo + no-gore)
assertNotSymlink('dist/demo');
mkdirSync('dist/demo/audio', { recursive: true });
const demoEnv = envScript({ FCC_SERVER: FCC_SERVER_HOST, FCC_API: FCC_API_URL, FCC_EDITION: 'demo', FCC_NO_GORE: true });
const demoHtml = appTemplate.replace('<!--BUNDLE-->', () => `${demoEnv}<script>${webJs}</script>`);
assertNotSymlink('dist/demo/index.html');
writeFileSync('dist/demo/index.html', demoHtml);
for (const file of AUDIO_PACKS) {
  const srcPath = `src/${file}`;
  if (!existsSync(srcPath)) fail(`missing audio pack: ${srcPath}`);
  const dstPath = `dist/demo/audio/${file}`;
  assertNotSymlink(dstPath);
  copyFileSync(srcPath, dstPath);
}

console.log(`dist/index.html ${(appHtml.length / 1024).toFixed(0)} KB | dist/web/index.html ${(webHtml.length / 1024).toFixed(0)} KB | dist/demo/index.html ${(demoHtml.length / 1024).toFixed(0)} KB`);
