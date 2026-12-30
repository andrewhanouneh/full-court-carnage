import { archives } from './orbitFiles.js';
import { pairs, combos } from './complaintData.js';
import { kitNames, recipe, triggers, responses, rideFor, isTown } from './whyData.js';
import { raids, modes, places } from './leagueData.js';
import { $ } from './ui.js';
import { collectDesign } from './exchange.js';
const pets = ['No companion', 'Lantern fish', 'Nugget King', 'Pepperoni'];
const decor = ['Arcade', 'Sunset', 'Moonlight', 'Disco'];
export function works(g, panel, selectors, stats, refresh) {
  const card = document.createElement('section');
  card.id = 'whyWorks';
  card.innerHTML = `<div class="row" id="seriesTabs"></div><details id="studio"><summary>Workshop • Create a challenge</summary><div class="mdFields" id="instructions"></div><p>Tap a square to cycle between empty, wall, turret, fence, lift and hoop.</p><div id="tileSet"></div><label>Room blueprint<input id="blueprintCode" maxlength="54" spellcheck="false"></label><button id="readCode">Load blueprint</button><output id="response" role="status"></output></details><details id="flat"><summary>My apartment</summary><canvas width="660" height="216" style="width:100%" id="gallery"></canvas><div class="row" id="collect"></div><p id="cab"></p></details>`;
  $('lpTop').after(card);
  archives(card, selectors);
  let w = recipe(stats.blueprint);
  const validPlace = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n < places.length ? n : 0;
  };
  const normStats = () => {
    stats.inventory = Array.isArray(stats.inventory)
      ? [...new Set(stats.inventory.filter((x) => Number.isInteger(x) && x >= 0 && x < pets.length))]
      : [];
    if (!stats.inventory.includes(0)) stats.inventory.unshift(0);
    stats.room = Number.isInteger(stats.room) && stats.room >= 0 && stats.room < decor.length ? stats.room : 0;
    stats.pet =
      Number.isInteger(stats.pet) && stats.pet >= 0 && stats.pet < pets.length && stats.inventory.includes(stats.pet)
        ? stats.pet
        : 0;
    stats.cups = Array.isArray(stats.cups) ? stats.cups.filter((n) => Number.isInteger(n) && n >= 0) : [];
    if (!Number.isFinite(stats.xp) || stats.xp < 0) stats.xp = 0;
    if (!Number.isFinite(stats.used)) stats.used = 0;
  };
  normStats();
  function button(id, label, callback) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = callback;
    $(id).append(b);
    return b;
  }
  for (const [name, r] of [
    ['Infinity War',254],['Undead War',255],['Crash Lab',293],['100 days',290],['Derby',235],['Dead Derby',236],['Infinity',213],['Dead Air',214],['My city',252],['Siege',253],['Planet', 205],
    ['Dead Planet', 206],
    ['Mech', 212],
    ['Butterfly', 189],
    ['Nightfall', 190],
    ['Complaint', 159],
    ['Undead', 174],
    ['Dennis', 197],
    ['Open City', 155],
    ['Midnight', 156],
    ['Moon Heist', 157],
    ['Dead Tour', 158],
    ['WHY', 134],
    ['Games', 85],
    ['Mall', 97],
    ['Bosses', 122],
    ['Story', 135],
    ['Lab', 136],
    ['Whyopolis', 137],
    ['Dead Shift', 139],
    ['Metro', 81],
    ['Tram', 84],
    ['Wrong City', 65],
    ['Dead End', 79],
    ['Titans', 80],
    ['City', 17],
    ['Olympics', 63],
    ['PVP', 42],
    ['Undead', 52],
    ['Create', 62],
  ])
    button('seriesTabs', name, () => select(r));
  button('seriesTabs', 'Daily complaint', () =>
    select(159 + ((Math.floor(Date.now() / 86400000) * 17) % 30)),
  );
  const lab = document.createElement('details');
  lab.innerHTML = '<summary>Fusion lab • Three slots and weather</summary>';
  const fusionFields = [0, 1, 2, 3].map((i) => {
    const label = document.createElement('label'),
      el = document.createElement('select');
    label.textContent = i === 3 ? 'Hot dog weather' : 'Slot ' + (i + 1);
    const opts =
      i === 3
        ? [
            'Rain',
            'Lift',
            'Hail',
            'Slow',
            'Ice',
            'Cash',
            'Magnet',
            'Meteors',
            'Springs',
            'Vortex',
            'Wind',
            'Rewind',
          ]
        : pairs.map((p, k) => p + ' = ' + combos[k]);
    opts.forEach((name, k) => el.add(new Option(name, k)));
    el.value = String(stats.tuning?.[i] ?? [0, 3, 7, 1][i]);
    label.append(el);
    lab.append(label);
    el.onchange = () => {
      stats.tuning = fusionFields.map((e) => +e.value);
      g.persist();
      refresh();
    };
    return el;
  });
  card.append(lab);
  const history = document.createElement('details'),
    heading = document.createElement('summary');
  heading.textContent = 'WHY News • Museum of disasters';
  history.append(heading);
  for (const title of stats.editions?.length
    ? stats.editions
    : ['Finish a Complaint event to print the first edition.']) {
    const row = document.createElement('p');
    row.textContent = title;
    history.append(row);
  }
  card.append(history);
  function select(r) {
    selectors.mode.value = r;
    if (isTown(r)) selectors.place.value = 5;
    if (r >= 17 && r !== 62) selectors.boss.value = 12 + (r % 12);
    refresh();
    $('studio').open = r === 62;
  }
  const inputs = [];
  for (const [j, [name, items]] of [
    ['Gravity', ['Normal', 'Moon', 'Heavy', 'Float']],
    ['Mod A', kitNames],
    ['Mod B', kitNames],
    ['When', triggers],
    ['Then', responses],
    ['Boss 1', raids],
    ['Boss 2', raids],
    ['Boss 3', raids],
    ['Boss trait', ['Normal', 'Fast', 'Armored', 'Huge']],
    ['Court', ['Normal', 'Bounce', 'Burning', 'Ice']],
  ].entries()) {
    const l = document.createElement('label'),
      el = document.createElement('select');
    l.textContent = name;
    l.append(el);
    $('instructions').append(l);
    items.forEach((x, i) => el.add(new Option(x, i)));
    inputs.push(el);
    el.onchange = () => {
      const next = w.slice();
      next[j] = +el.value;
      w = recipe(next);
      sync();
    };
  }
  const tiles = Array.from({ length: 35 }, (_, j) =>
    button('tileSet', '', () => {
      w[10 + j] = (w[10 + j] + 1) % 6;
      sync();
    }),
  );
  button('studio', 'Save to library', () => {
    $('response').textContent = collectDesign(g, $('blueprintCode').value)
      ? 'Saved • Offer this design from the room lobby'
      : 'Invalid blueprint';
  });
  function sync(save = true) {
    inputs.forEach((el, i) => (el.value = w[i]));
    tiles.forEach((b, i) => {
      const v = w[10 + i];
      b.textContent = ['·', 'Wall', 'Gun', 'Zap', 'Lift', 'Hoop'][v];
      b.style.background = ['#302345', '#9886ad', '#cf2054', '#8745e6', '#058878', '#a66109'][v];
      b.setAttribute('aria-label', 'Square ' + (i + 1) + ' ' + b.textContent);
    });
    $('blueprintCode').value =
      'WHY' +
      [validPlace(selectors.place.value), ...w]
        .map((x) => x.toString(36))
        .join('')
        .toUpperCase();
    if (save) {
      stats.blueprint = w.slice();
      g?.persist?.();
    }
  }
  $('blueprintCode').onchange = (e) => e.stopPropagation();
  $('blueprintCode').onfocus = (e) => e.target.select();
  $('readCode').onclick = () => {
    const code = $('blueprintCode').value.trim().toUpperCase();
    const [place, ...data] = [...code.slice(3)].map((x) => parseInt(x, 36));
    if (!/^WHY[0-9A-Z]{46}$/.test(code) || !places[place] || recipe(data).some((x, i) => x !== data[i])) {
      $('response').textContent = 'Invalid code • check all 49 characters';
      return;
    }
    w = data;
    selectors.place.value = place;
    selectors.mode.value = 62;
    sync();
    refresh();
    $('response').textContent = 'Blueprint loaded';
  };
  $('studio').ontoggle = () => {
    if ($('studio').open && selectors.mode.value !== '62') select(62);
  };
  selectors.place.addEventListener('change', () => sync(false));
  function apartment() {
    normStats();
    const c = $('gallery')?.getContext?.('2d');
    if (c) {
      const paint = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      paint(0, 0, 660, 216, ['#47247b', '#a13759', '#162348', '#153e48'][stats.room]);
      paint(0, 173, 660, 43, '#231130');
      for (let i = 0; i < 3; i++) {
        paint(26 + i * 69, 23, 63, 90, '#14304e');
        for (let k = 0; k < 7; k++) paint(29 + i * 69 + k * 8, 107 - 6 * k, 6, 5 * k + 2, '#ffd27b');
      }
      paint(28, 137, 210, 45, '#ec2959');
      paint(47, 122, 171, 39, '#ff6552');
      for (let i = 0; i < 3; i++) {
        paint(300, 59 + i * 60, 330, 6, '#ffdcaa');
      }
      stats.cups.slice(0, 30).forEach((n, i) => {
        const x = 312 + (i % 10) * 32,
          y = 23 + Math.floor(i / 10) * 60;
        paint(x, y, 24, 17, '#ffbf27');
        paint(x + 10, y + 17, 5, 14, '#ffdf50');
        paint(x + 3, y + 30, 20, 6, '#ef8834');
        c.fillStyle = '#2a133c';
        c.font = 'bold 12px sans-serif';
        c.fillText(n + 1, x + 4, y + 13);
      });
    }
    $('collect').replaceChildren();
    const tickets = () => Math.max(0, Math.floor(stats.xp / 20) - stats.used);
    button('collect', 'Decor • ' + decor[stats.room], () => {
      stats.room = (stats.room + 1) % decor.length;
      g?.persist?.();
      apartment();
    });
    pets.forEach((name, i) =>
      button('collect', stats.inventory.includes(i) ? name : name + ' • 3', () => {
        if (!stats.inventory.includes(i)) {
          if (tickets() < 3) return;
          stats.used += 3;
          stats.inventory.push(i);
        }
        stats.pet = i;
        g?.persist?.();
        apartment();
      }),
    );
    button('collect', 'Prize wheel • Free daily', () => {
      const day = Math.floor(Date.now() / 86400000);
      if (stats.wheel === day) return;
      stats.wheel = day;
      stats.used -= 1 + Math.floor(Math.random() * 5);
      g?.persist?.();
      apartment();
    }).disabled = stats.wheel === Math.floor(Date.now() / 86400000);
    $('cab').textContent =
      tickets() +
      ' tickets • ' +
      pets[stats.pet] +
      ' • ' +
      stats.cups.length +
      '/30 trophies • 20 XP earns a ticket';
  }
  $('flat').ontoggle = apartment;
  sync(false);
  return {
    select,
    values: () => ({
      fusions: fusionFields.slice(0, 3).map((e) => +e.value),
      recipe: +fusionFields[3].value,
      pet: Number.isInteger(stats.pet) && stats.pet >= 0 && stats.pet < pets.length ? stats.pet : 0,
      work: w.slice(),
    }),
    update(c) {
      if (!c || typeof c !== 'object') return;
      lab.hidden = c.mode < 159;
      $('flat').hidden = c.mode < 17;
      $('studio').open = c.mode === 62;
      if (c.mode === 62 && c.work != null) {
        w = recipe(c.work);
        sync(false);
      }
      if (rideFor[c.mode] != null) selectors.ride.value = c.ride;
      selectors.ride.disabled = c.mode === 4 || rideFor[c.mode] != null;
      if (isTown(c.mode)) {
        selectors.place.value = c.place;
        selectors.boss.value = c.boss;
      }
      selectors.place.disabled = isTown(c.mode) || [0, 16].includes(c.mode);
      selectors.boss.disabled = isTown(c.mode) || [0, 16, 62].includes(c.mode);
      selectors.boss.value = c.boss;
    },
  };
}
