(function start() {
  'use strict';
  const $ = (s) => document.getElementById(s);
  const facts = JSON.parse($('library').textContent);
  const { events, maps, moves, kit, url } = facts;
  const nodes = [...document.querySelectorAll('[data-es]')].map((e) => [e, e.textContent, e.dataset.es]);
  let es = 0,
    group = 0,
    input = 0;
  try {
    es = +(localStorage.getItem('whymania-lang') === 'es');
  } catch {}
  const bi = (a, b) => (es ? b : a);
  const labels = [
    ['Boss fights', 'Jefes'],
    ['Party games', 'Fiesta'],
    ['Campaigns', 'Campañas'],
    ['Build together', 'Construcción'],
  ];
  const intro = [
    [
      'Four acts per boss. Follow the gold trail and use L or GO at a weak point.',
      'Cuatro actos por jefe. Sigue el camino dorado y pulsa L o IR en el punto débil.',
    ],
    [
      'Pick a short round. Both versions work in a room.',
      'Elige una ronda corta. Las dos versiones funcionan en una sala.',
    ],
    [
      'Two Infinity War routes and five dedicated Zombies campaigns. Finish a chapter before leaving.',
      'Dos rutas de Infinity War y cinco campañas de zombis. Termina el capítulo antes de salir.',
    ],
    [
      'The city runs on its host’s save. The test track has free parts.',
      'La ciudad se basa en la partida del anfitrión. Las piezas son gratis en la pista de pruebas.',
    ],
    [
      'Every link opens its own event setup. You can play alone or host a room.',
      'Cada enlace abre la configuración de un evento. Juega en solitario o crea una sala.',
    ],
  ];
  const more = {
    295: 'duck pato rubber',
    260: 'pins boliche bolos',
    286: 'inspector membership receipt',
    290: 'moon luna whale',
    255: 'zombies',
    254: 'mower podadora historia story',
    293: 'garage rig car vehicle dinosaur parts taller coche dinosaurio vehiculo',
    291: 'mayor alcalde ciudad city',
    301: 'cart carrito',
    303: 'cake pastel boda wedding',
    309: 'toilet baño',
    272: 'brain team cerebro',
    307: 'space planet planeta orbital',
  };
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, '')
      .replace(/[^\da-z]+/g, ' ')
      .trim();
  const el = (name, cls, s) => {
    const node = document.createElement(name);
    if (cls) node.className = cls;
    if (s != null) node.textContent = s;
    return node;
  };
  const label = (node, name) => node.setAttribute('aria-label', name);
  function play(e, z) {
    const n = e.id + Number(z && e.pair);
    const a = el('a', 'button', z ? bi('Zombies', 'Zombis') : bi('Play', 'Jugar'));
    a.href = url + 'play/index.html?series=' + n;
    a.target = '_blank';
    a.rel = 'noopener';
    a.dataset.id = n;
    label(a, a.textContent + ' · ' + e.title + bi(' (new tab)', ' (pestaña nueva)'));
    return a;
  }
  function card(e) {
    const node = el('article', 'card' + (e.image ? '' : ' party'));
    if (e.image) {
      const fig = el('figure');
      const img = el('img');
      img.alt = '';
      img.src = e.image;
      img.loading = 'lazy';
      img.width = 896;
      img.height = 560;
      const t =
        e.group === 1
          ? labels[1][es]
          : e.stops
            ? e.stops + ' ' + (e.id === 290 ? bi('days', 'días') : bi('chapters', 'capítulos'))
            : e.acts
              ? bi('Boss', 'Jefe') + ' ' + String(1 + (e.id - 295) / 2).padStart(2, '0')
              : e.id === 291
                ? bi('Shared city', 'Ciudad compartida')
                : bi('Test track', 'Pista de pruebas');
      fig.append(img, el('span', 'meta', t));
      node.append(fig);
    } else node.append(el('span', 'ticker', labels[e.group][es].toUpperCase() + ' / ' + String(e.id)));
    const body = el('div', 'body');
    const h = el('h3', null, e.title);
    h.lang = 'en';
    body.append(h, el('p', '', e.text[es]));
    if (e.acts) {
      const more = el('details'),
        list = el('ol');
      list.lang = 'en';
      more.append(el('summary', '', bi('Reveal all four acts', 'Ver los cuatro actos')));
      e.acts.forEach((a) => list.append(el('li', '', a)));
      more.append(list);
      body.append(more);
    }
    const actions = el('div', 'actions');
    if (e.pair) actions.append(play(e, false));
    actions.append(play(e, true));
    body.append(actions);
    node.append(body);
    return node;
  }
  function render() {
    const query = normalize($('query').value);
    const hit = events.filter((e) => {
      if (!query) return group === 4 || e.group === group;
      const key = normalize(
        [
          e.id,
          e.pair ? e.id + 1 : '',
          e.title,
          ...e.text,
          ...(e.acts || []),
          more[e.id] || '',
          ...labels[e.group],
          'zombies zombis undead',
        ].join(' '),
      );
      return query.split(' ').every((word) => key.includes(word));
    });
    for (const b of $('switches').children)
      b.setAttribute('aria-pressed', String((query ? 4 : group) === +b.dataset.type));
    $('context').textContent = query
      ? hit.length +
        ' ' +
        (hit.length === 1 ? bi('game found', 'juego encontrado') : bi('games found', 'juegos encontrados'))
      : intro[group][es];
    $('games').replaceChildren(...hit.map(card));
    if (!hit.length) {
      const empty = el('div', 'empty');
      const clear = el('button', '', bi('Show all games', 'Ver todos los juegos'));
      clear.onclick = () => {
        group = 4;
        $('query').value = '';
        render();
        $('query').focus();
      };
      empty.append(
        el('h3', '', bi('No games matched.', 'No hay coincidencias.')),
        el('p', '', bi('Try a boss, map clue or event number.', 'Prueba con un jefe o un número de evento.')),
        clear,
      );
      $('games').append(empty);
    }
  }
  $('query').addEventListener('input', render);
  for (const b of $('switches').children)
    b.onclick = () => {
      group = +b.dataset.type;
      $('query').value = '';
      render();
    };
  const commands = [
    ['Move', 'Moverse', 'WASD', 'Left stick|Palanca izq.', 'Left stick|Palanca izq.'],
    ['Objective', 'Objetivo', 'L', 'GO|IR', 'View|Vista'],
    ['Fire', 'Disparar', 'H', 'FIRE|TIRO', 'RT'],
    ['Next weapon', 'Cambiar arma', 'J', 'NEXT|OTRA', 'D-pad left|Cruceta izq.'],
    ['Board or leave', 'Subir o bajar', 'R', 'RIDE|SUBIR', 'X'],
    ['Jump', 'Saltar', 'Space|Espacio', 'JUMP|SALTA', 'A'],
    [
      'Cycle and use',
      'Cambiar y usar',
      'K + E',
      'CYCLE + USE|CICLO + USAR',
      'D-pad right + RB|Cruceta der. + RB',
    ],
    ['Tools', 'Herramientas', 'Q', 'TOOLS|KIT', 'LB'],
    ['Call bots', 'Pedir ayuda', 'T', 'Tools|Kit', 'LB'],
    ['Team orders', 'Órdenes', 'Y', 'Tools|Kit', 'LB'],
    [
      'Vote at a stop',
      'Votar en una parada',
      '1 / 2 / 3',
      'Tap your pick|Toca tu opción',
      'Left / View / Right|Izq. / Vista / Der.',
    ],
  ];
  function showControls() {
    for (const b of $('inputs').children) b.setAttribute('aria-pressed', String(input === +b.dataset.input));
    $('keys').replaceChildren(
      ...commands.flatMap((r) => {
        const v = r[input + 2].split('|');
        return [el('dt', '', r[es]), el('dd', '', v[es] || v[0])];
      }),
    );
    $('moves').replaceChildren(
      ...moves[es].flatMap((s, i) => [el('dt', '', s), el('dd', '', '1234567890ZXBNM'[i])]),
    );
  }
  for (const b of $('inputs').children)
    b.onclick = () => {
      input = +b.dataset.input;
      showControls();
    };
  function select(el, items, i) {
    el.replaceChildren(...items.map(([n], j) => new Option(n, String(j))));
    el.selectedIndex = i;
  }
  const saved = [3, 4, 5];
  const fields = [
    ['Weapon', 'Arma'],
    ['Power', 'Poder'],
    ['Ghost job', 'Rol de fantasma'],
  ];
  function loadout() {
    $('loadout').replaceChildren(
      ...kit.map((list, i) => {
        const wrap = el('div'),
          l = el('label'),
          s = el('select'),
          p = el('p');
        p.setAttribute('aria-live', 'polite');
        l.append(el('span', '', fields[i][es]), s);
        wrap.append(l, p);
        select(s, list, saved[i]);
        s.onchange = () => {
          saved[i] = s.selectedIndex;
          p.textContent = list[saved[i]][es + 1];
        };
        s.onchange();
        return wrap;
      }),
    );
  }
  $('shuffle').onclick = () => {
    for (const [i, k] of kit.entries())
      saved[i] = (saved[i] + 1 + Math.floor(Math.random() * (k.length - 1))) % k.length;
    loadout();
  };
  const planets = $('planets');
  select(planets, maps, 3);
  function atlas() {
    const entry = maps[planets.selectedIndex];
    $('hazard').textContent = entry[es + 1];
    $('land').src = entry[3];
    $('land').alt = entry[0];
  }
  planets.onchange = atlas;
  const orders = ['mix', 'cover', 'attack', 'rally', 'hold'];
  const presets = facts.draft;
  const options = (el, rows, first) => {
    const preferred = el.value || String(first);
    el.replaceChildren(...rows.map(([value, name]) => new Option(name, value)));
    el.value = preferred;
  };
  function draft() {
    options($('draftGame'), presets.games, 254);
    options(
      $('draftN'),
      Array.from({ length: 7 }, (_, i) => [i + 1, String(i + 1)]),
      3,
    );
    options(
      $('draftLevel'),
      presets.skill.map((v, i) => [i, v[es]]),
      1,
    );
    options(
      $('draftOrder'),
      presets.calls.map((v, i) => [orders[i], v[es]]),
      'mix',
    );
    const game = $('draftGame').value,
      bots = +$('draftN').value;
    const classic = +game < 254;
    const free = classic || presets.race.includes(+game);
    $('draftOrder').disabled = free;
    $('draftHint').textContent = classic
      ? +game < 239
        ? bi(
            'Shoot until the armor cracks. Jump one rope, then two. A clean jump hits nearby zombies.',
            'Dispara hasta romper la armadura. Salta una cuerda y luego dos. Un salto limpio golpea a los zombis cercanos.',
          )
        : bi(
            'Press L on a lit pad to launch a bot or a stunt double. Jump first for 25 extra points.',
            'Pulsa L en una plataforma encendida para lanzar un bot o un doble. Salta antes para ganar 25 puntos más.',
          )
      : free
        ? bi('Rivals race independently in this game.', 'En esta partida cada rival corre por su cuenta.')
        : bi(
            'You + ' + bots + ' bot' + (bots === 1 ? '' : 's') + '. T calls them over. Y switches tactics.',
            'Tú y ' +
              bots +
              ' bot' +
              (bots === 1 ? '' : 's') +
              '. Pulsa T para reunirlos y pulsa Y para cambiar de táctica.',
          );
    const params = new URLSearchParams({
      series: game,
      bench: 'practice',
      team: bots + 1,
      level: $('draftLevel').value,
      order: free ? 'mix' : $('draftOrder').value,
    });
    $('startDraft').href = url + 'play/index.html?' + params;
  }
  for (const selector of document.querySelectorAll('.draftSheet select')) selector.onchange = draft;
  function draw() {
    document.documentElement.lang = bi('en', 'es');
    for (const [node, en, t] of nodes) node.textContent = bi(en, t);
    $('toggle').textContent = bi('Español', 'English');
    label($('toggle'), bi('Leer la guía en español', 'Read the guide in English'));
    label(document.querySelector('nav'), bi('Guide', 'Guía'));
    label($('switches'), bi('Event groups', 'Tipos de evento'));
    label($('inputs'), bi('Controls', 'Controles'));
    $('query').placeholder = bi('Try “duck” or “bowling”', 'Prueba “pato” o “bolos”');
    render();
    showControls();
    loadout();
    atlas();
    draft();
  }
  $('toggle').onclick = () => {
    es = 1 - es;
    try {
      localStorage.setItem('whymania-lang', bi('en', 'es'));
      localStorage.setItem('why-disaster-guide', bi('en', 'es'));
    } catch {}
    draw();
  };
  draw();
})();
