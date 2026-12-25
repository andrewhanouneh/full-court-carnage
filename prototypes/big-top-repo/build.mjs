import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, '../..');
const r = await build({ entryPoints: [join(here, 'main.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const face = (f, p, w) => `@font-face{font-family:'${f}';font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(join(root, `node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`), 'base64')}) format('woff2')}`;
const html = readFileSync(join(here, 'index.html'), 'utf8')
  .replace('<!--FONTS-->', () => `<style>${face('Bowlby One', 'bowlby-one', 400)}${face('Barlow Condensed', 'barlow-condensed', 700)}</style>`)
  .replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
writeFileSync(join(here, 'dist.html'), html);
console.log(`dist.html ${(html.length / 1024).toFixed(0)} KB`);
