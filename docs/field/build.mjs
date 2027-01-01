import { readFileSync, writeFileSync, statSync, mkdirSync, existsSync } from 'node:fs';
import {
  disasters,
  firstDisaster,
  arenas,
  instruments,
  mutations,
  haunting,
} from '../../src/disasterData.js';
import { brief, terrain, enMoves, esMoves } from '../../src/disasterGuide.js';
import { tip } from '../../src/disasterTips.js';
import { events as classic, first as start } from '../../src/infinityData.js';
import { skills, callNames } from '../../src/botKit.js';
import { acts } from '../../src/disasterBoss.js';
import assert from 'node:assert/strict';
import { program } from './booked.mjs';
const folder = 'docs/field/';
const url = '../';
const toFile = 'dist/site/field/index.html';
mkdirSync('dist/site/field', { recursive: true });
const read = (p) => readFileSync(p, 'utf8');
function art(path) {
  assert(existsSync('site/img/field/' + path), 'Missing illustration ' + path);
  return '../img/field/' + path;
}
const logo = read('site/brand/whymania-wordmark-cream.svg');
const mark = read('site/brand/whymania-icon.svg');
const both = (cb) => [false, true].map(cb);
const events = [];
const note = {
  254: [
    'Follow the gold trail. At each ring use L or GO while riding your mower. Three lawns pay for the start of a city.',
    'Sigue el camino dorado. En cada aro, pulsa L o IR sin bajar de la podadora. Tres jardines pagan el inicio de la ciudad.',
  ],
  286: [
    'Rescue staff, grow food on the roof and hold the tills. Save your receipt for the Membership Inspector.',
    'Rescata empleados, cultiva en el techo y defiende las cajas. Guarda el recibo para el inspector.',
  ],
  287: [
    'Watch your fuel at the tolls. Any damage you take in one town follows you to the next.',
    'Vigila el combustible en los peajes. Los daños del vehículo te siguen de un pueblo a otro.',
  ],
  288: [
    'Outrun a hungry street. Cure the neighborhood, flatten it or take over the homeowners association.',
    'Huye de una calle hambrienta. Cura el barrio, demuélelo o dirige la asociación de vecinos.',
  ],
  289: [
    'Seal the oxygen leaks before you fix the engines. Keep a path open to the escape pods.',
    'Sella las fugas de oxígeno antes de arreglar los motores. Deja un camino libre para las cápsulas de escape.',
  ],
  290: [
    'A boss arrives every tenth day. On day 48 look up. By day 100 the moon itself is undead.',
    'Cada diez días llega un jefe. El día 48 mira hacia arriba. Para el día 100 la propia luna será zombi.',
  ],
  291: [
    'Choose a lot with K. Use L to build, B to propose laws and X to vote. The siege tests your own streets.',
    'Elige el terreno con K. Usa L para construir, B para proponer leyes y X para votar. El asedio pone a prueba tus calles.',
  ],
  293: [
    'Park together. Press 8 beside a driver to co-build. With scrap aboard, use Tools / Weld to preview a free part. Test it at the wall, wind tunnel or press.',
    'Pulsa 8 junto al piloto para construir en equipo. Con chatarra, abre Kit / Soldar para probar una pieza gratis. Pasa por el muro, el túnel de viento o la prensa.',
  ],
};
for (const [i, d] of disasters.entries()) {
  const id = i + firstDisaster;
  if (d.kind === 'zombies' && d.type !== 'campaign') continue;
  const group = { war: 2, party: 1, boss: 0, city: 3, lab: 3, campaign: 2, roulette: 1, carrier: 1 }[d.type];
  const pair = d.type !== 'campaign';
  const text = note[id] || both((es) => brief(d, es));
  assert(text.every(Boolean) && group !== undefined);
  if (pair) assert(disasters[i + 1].kind === 'zombies');
  const image = art('gallery/mode-' + id + '.jpg');
  events.push({
    id,
    title: d.title,
    group,
    pair,
    text,
    image,
    acts: d.type === 'boss' ? acts[d.index] : null,
    stops: d.type === 'war' ? 15 : d.type === 'campaign' ? [7, 8, 6, 6, 100][d.index] : null,
  });
}
assert.deepEqual(
  events.flatMap((e) => (e.pair ? [e.id, e.id + 1] : [e.id])),
  Array.from({ length: 63 }, (_, i) => i + 254),
);
const kit = [instruments, mutations, haunting].map((group, i) =>
  group.map((name, k) => [
    name,
    ...both((es) =>
      i === 2
        ? tip({ ghost: true, role: k }, es)
        : tip({ tool: i === 0 ? k : 0, nextPower: i === 1 ? k : 0 }, es)
            .split('\n')
            [i].split(' • ')[1],
    ),
  ]),
);
assert(kit.flat().every((r) => r.every(Boolean)));
const maps = arenas.map((a, i) => [
  a[0],
  terrain(i, false),
  terrain(i, true),
  art('atlas/mode-' + (254 + i) + '.jpg'),
]);
const draft = {
  games: disasters.flatMap((d, i) => {
    const row = [i + firstDisaster, d.title];
    return i === 1 ? [row, ...[225, 226, 239, 240].map((n) => [n, classic[n - start][0]])] : [row];
  }),
  race: disasters.flatMap((d, i) =>
    d.type === 'party' && d.kind === 'match' && ![0, 3, 8, 11, 14].includes(d.index)
      ? [firstDisaster + i]
      : [],
  ),
  skill: skills,
  calls: callNames,
};
const material = { events, maps, kit, moves: [enMoves, esMoves], draft, url };
const output = read(folder + 'field.html')
  .replace('@style@', () => read(folder + 'field.css'))
  .replace('@client@', () => read(folder + 'field.js'))
  .replace('@wordmark@', () => logo)
  .replace('@icon@', () => mark)
  .replace('@hero@', '../img/disaster.jpg')
  .replace('@frontpage@', () => art('times.png'))
  .replace('@data@', () => JSON.stringify(material).replaceAll('<', '\\u003c'))
  .replaceAll('@url@', url);
writeFileSync(toFile, output);
program();
console.log(
  'Built bilingual guide',
  events.length,
  'entries',
  maps.length,
  'worlds',
  kit.map((k) => k.length),
  'items',
  statSync(toFile).size,
  'bytes',
);
