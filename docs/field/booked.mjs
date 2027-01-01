import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FIRST, plays, scheduled, card } from '../../src/booked/program.js';
import { strategy } from '../../src/booked/playbook.js';
import { poster } from '../../src/booked/posters.js';
import { lift } from '../../src/booked/portraits.js';

const guide = 'dist/site/double-booked/';
const read = (f) => readFileSync('docs/field/' + f, 'utf8');
const json = (v) => JSON.stringify(v).replaceAll('<', '\\u003c');

export function program() {
  mkdirSync(guide + 'prints', { recursive: true });
  const data = plays.map(([kind], i) => {
    const n = FIRST + 2 * i;
    const versions = [n, n + 1].map((mode) =>
      [false, true].map((es) => {
        const spec = card(mode, es),
          how = strategy(kind, spec.zed, es);
        assert(how.length > 45);
        return { name: spec.title, label: spec.label, hint: spec.hint, how };
      }),
    );
    writeFileSync(guide + 'prints/' + kind + '.svg', poster(kind));
    return { kind, n, versions };
  });
  const html = read('booked.html')
    .replace('@art@', () => lift())
    .replace('@style@', () => read('booked.css'))
    .replace('@games@', () => json(data))
    .replace('@client@', () => read('booked.js'));
  assert(!html.includes('@games@'));
  writeFileSync(guide + 'index.html', html);

  // Keep all event numbers, bilingual copy and the play links in lockstep
  // with the actual league config. The source homepage still works directly.
  const home = 'dist/site/index.html';
  const page = readFileSync('site/index.html', 'utf8');
  const choices = scheduled.map(([title, kind, hint], i) => {
    const es = card(FIRST + i, true);
    return [title, kind, hint, es.title + ' · ' + es.label, es.hint];
  });
  assert(page.includes('/* @double-booked@ */'));
  const updated = page.replace('/* @double-booked@ */', () => 'bookList.push(...' + json(choices) + ')');
  writeFileSync(home, updated);
  console.log('Built Double Booked', data.length, 'courts,', choices.length, 'room options');
}
