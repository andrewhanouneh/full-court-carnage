import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
const minify = !process.argv.includes('--dev');
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const face = (fam, pkg, w) => `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`, 'base64')}) format('woff2')}`;
const fonts = `<style>${face('Bowlby One', 'bowlby-one', 400)}${[500, 700, 800].map((w) => face('Barlow Condensed', 'barlow-condensed', w)).join('')}</style>`;
let html = readFileSync('src/index.html', 'utf8').replace('<!--FONTS-->', () => fonts).replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/full-court-carnage.html', html); // one self-contained file, works from disk
// installable web build (also what the desktop and mobile shells wrap)
html = html.replace('</head>', `<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#140a26"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">\n</head>`)
  .replace('</body>', `<script>if('serviceWorker'in navigator&&location.protocol==='https:'&&!window.Capacitor)navigator.serviceWorker.register('sw.js').catch(()=>{})</script>\n</body>`);
writeFileSync('dist/index.html', html);
if (existsSync('public')) cpSync('public', 'dist', { recursive: true });
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
