import { build } from 'esbuild';
import { readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const fail = (msg) => { console.error(`build: ${msg}`); process.exit(1); };
const assertNotSymlink = (p) => {
  try {
    if (lstatSync(p).isSymbolicLink()) fail(`refusing symlink target: ${p}`);
  } catch (e) {
    if (e && e.code !== 'ENOENT') throw e;
  }
};

const cliArgs = process.argv.slice(2);
if (cliArgs.length > 0) fail(`unexpected CLI arguments: ${cliArgs.join(' ')}`);

const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, '../..');
const r = await build({ entryPoints: [join(here, 'main.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none' });
if (!r || !Array.isArray(r.outputFiles) || r.outputFiles.length === 0) fail('esbuild produced no output files');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const face = (f, p, w) => `@font-face{font-family:'${f}';font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(join(root, `node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`), 'base64')}) format('woff2')}`;
const template = readFileSync(join(here, 'index.html'), 'utf8');
if (!template.includes('<!--FONTS-->')) fail('index.html is missing <!--FONTS-->');
if (!template.includes('<!--BUNDLE-->')) fail('index.html is missing <!--BUNDLE-->');
const html = template
  .replace('<!--FONTS-->', () => `<style>${face('Bowlby One', 'bowlby-one', 400)}${face('Barlow Condensed', 'barlow-condensed', 700)}</style>`)
  .replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
const outPath = join(here, 'dist.html');
assertNotSymlink(outPath);
writeFileSync(outPath, html);
console.log(`dist.html ${(html.length / 1024).toFixed(0)} KB`);
