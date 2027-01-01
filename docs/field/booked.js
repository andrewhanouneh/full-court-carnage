(function () {
  const $ = (id) => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  let es = query.get('lang') === 'es',
    night = query.get('mode') === 'zombies';
  if (!query.has('lang'))
    try {
      es = localStorage.getItem('whymania-lang') === 'es';
    } catch {}
  const t = (a, b) => (es ? b : a);
  const first = games[0];
  const gameForHash = () => games.find((v) => v.kind === location.hash.slice(1));
  let current = gameForHash() || first;
  const words = [...document.querySelectorAll('[data-es]')].map((node) => [node, node.textContent]);
  const list = document.querySelector('.covers');
  const links = games.map((item) => {
    const a = document.createElement('a'),
      img = document.createElement('img'),
      name = document.createElement('strong');
    a.href = '#' + item.kind;
    img.src = 'prints/' + item.kind + '.svg';
    img.width = 320;
    img.height = 225;
    img.alt = '';
    img.loading = 'lazy';
    a.append(img, name);
    list.append(a);
    a.addEventListener('click', (e) => {
      if (e.button || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      current = item;
      update(true);
      // Keep keyboard focus on the selected play, ready to switch floors.
      $(night ? 'night' : 'duel').focus({ preventScroll: true });
      $('doors').scrollIntoView({ block: 'center' });
    });
    return a;
  });
  function update(push = false) {
    const game = current.versions[Number(night)][Number(es)];
    const n = current.n + Number(night),
      last = ['gym', 'heart'].includes(current.kind);
    const path = '../play/index.html?series=' + n + '&lang=' + t('en', 'es');
    const title = t('Double Booked', 'Doble reserva');
    document.documentElement.lang = t('en', 'es');
    document.title = game.name + ' | ' + title + ' | Whymania';
    for (const [node, en] of words) node.textContent = t(en, node.dataset.es);
    $('lang').textContent = t('Español', 'English');
    document.querySelector('.modes').setAttribute('aria-label', t('Game mode', 'Modo de juego'));
    $('duel').setAttribute('aria-pressed', String(!night));
    $('night').setAttribute('aria-pressed', String(night));
    $('art').src = 'prints/' + current.kind + '.svg';
    $('lou').hidden = current.kind !== 'gym';
    $('number').textContent = String(1 + games.indexOf(current)).padStart(2, '0') + ' / ' + games.length;
    $('name').textContent = game.name;
    $('short').textContent = game.hint;
    $('tip').textContent = game.how;
    $('go').href = path;
    $('go').textContent = t('Play ' + game.label, 'Jugar · ' + game.label);
    $('drill').hidden = !last;
    $('drill').href = last ? path + '&last=1' : path;
    $('drill').textContent = t('Last shot ', 'Último tiro ') + (current.kind === 'gym' ? '49–50' : '9–10');
    links.forEach((a, i) => {
      a.lastChild.textContent = games[i].versions[Number(night)][Number(es)].name;
      a.setAttribute('aria-current', String(games[i] === current));
    });
    if (push) {
      const href = new URL(location.href);
      href.hash = current.kind;
      href.searchParams.set('mode', night ? 'zombies' : 'hoops');
      href.searchParams.set('lang', t('en', 'es'));
      try {
        history.replaceState(null, '', href.href);
      } catch {}
    }
  }
  $('duel').onclick = () => {
    night = false;
    update(true);
  };
  $('night').onclick = () => {
    night = true;
    update(true);
  };
  $('lang').onclick = () => {
    es = !es;
    try {
      localStorage.setItem('whymania-lang', t('en', 'es'));
    } catch {}
    update(true);
  };
  addEventListener('hashchange', () => {
    const found = gameForHash();
    if (found) {
      current = found;
      update();
    }
  });
  update();
})();
