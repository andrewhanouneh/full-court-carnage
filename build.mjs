import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, copyFileSync, existsSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';

const FCC_SERVER_HOST = 'play.whymania.com';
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

let dev = false;
for (const arg of process.argv.slice(2)) {
  if (arg === '--dev') {
    if (dev) fail('duplicate flag: --dev');
    dev = true;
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
const serverScript = `<script>window.FCC_SERVER=${JSON.stringify(FCC_SERVER_HOST)};</script>\n`;
const pwaHead = `<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#140a26"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">\n`;
const swScript = `<script>if('serviceWorker'in navigator&&location.protocol==='https:'&&!window.Capacitor)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>\n`;

const [inlineJs, webJs] = await Promise.all([bundleGame([inlineVoicePlugin]), bundleGame()]);

// 1. Standalone zero-network single HTML file (inline audio, no hardcoded FCC_SERVER)
const standaloneHtml = withFonts.replace('<!--BUNDLE-->', () => `<script>${inlineJs}</script>`);
assertNotSymlink('dist');
mkdirSync('dist', { recursive: true });
assertNotSymlink('dist/full-court-carnage.html');
writeFileSync('dist/full-court-carnage.html', standaloneHtml);

// 2. App-shell installable build (inline audio for Electron/Capacitor/Xbox + self-hosted matchmaker)
let appTemplate = replaceLast(withFonts, '</head>', pwaHead);
appTemplate = replaceLast(appTemplate, '</body>', swScript);
const appHtml = appTemplate.replace('<!--BUNDLE-->', () => `${serverScript}<script>${inlineJs}</script>`);
assertNotSymlink('dist/index.html');
writeFileSync('dist/index.html', appHtml);
if (existsSync('public')) cpSync('public', 'dist', { recursive: true });

// 3. Slim hosted web build (lazy-fetched audio packs + self-hosted matchmaker)
assertNotSymlink('dist/web');
mkdirSync('dist/web/audio', { recursive: true });
const webHtml = appTemplate.replace('<!--BUNDLE-->', () => `${serverScript}<script>${webJs}</script>`);
assertNotSymlink('dist/web/index.html');
writeFileSync('dist/web/index.html', webHtml);
for (const file of AUDIO_PACKS) {
  const srcPath = `src/${file}`;
  if (!existsSync(srcPath)) fail(`missing audio pack: ${srcPath}`);
  const dstPath = `dist/web/audio/${file}`;
  assertNotSymlink(dstPath);
  copyFileSync(srcPath, dstPath);
}

console.log(`dist/index.html ${(appHtml.length / 1024).toFixed(0)} KB | dist/web/index.html ${(webHtml.length / 1024).toFixed(0)} KB`);
