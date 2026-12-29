import { checkpointKey, globeSave, district, runs } from './orbitWorld.js';
export function archives(card, selectors) {
  const panel = document.createElement('details');
  panel.innerHTML =
    '<summary>Planet saves & trophy room</summary><p aria-live="polite"></p><div class="row"></div>';
  card.prepend(panel);
  const status = panel.querySelector('p'),
    row = panel.querySelector('div'),
    key = () => checkpointKey(+selectors.mode.value);
  const read = (suffix = '') => JSON.parse(localStorage.getItem(key() + suffix));
  const report = () => {
    const n = +selectors.mode.value;
    panel.hidden = n < 205||n>=213;
    if (panel.hidden) return;
    try {
      const v = read();
      status.textContent =
        runs[n - 205][0] +
        ' • ' +
        (v
          ? 'Day ' +
            v.day +
            ' • $' +
            v.gold +
            ' • ' +
            v.medals +
            ' KOs • ' +
            v.route +
            ' deliveries • ' +
            v.vault +
            ' vaults • trophies: ' +
            (v.trophies.map((i) => district[i]).join(', ') || 'none')
          : 'No local planet yet') +
        (read('-guest') ? ' • Guest copy available' : '');
    } catch {
      status.textContent = 'Browser storage unavailable';
    }
  };
  function replace(data) {
    if (
      !data ||
      data.format !== 1 ||
      data.towns?.length !== 14 ||
      !Array.isArray(data.towns) ||
      !data.towns.every((o) => o && [0, 1, 2].includes(o.side))
    )
      throw Error('Choose a valid Planet save.');
    const v = globeSave(data);
    if (read()) localStorage.setItem(key() + '-backup', JSON.stringify(read()));
    localStorage.setItem(key(), JSON.stringify(v));
    report();
  }
  const button = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = async () => {
      try {
        await fn();
      } catch (e) {
        status.textContent = e.message;
      }
    };
    row.append(b);
  };
  button('Export planet', () => {
    const city = read();
    if (!city) throw Error('Start a planet or adopt a guest copy first.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ mode: +selectors.mode.value, city })], { type: 'application/json' }),
    );
    a.download = key() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json';
  file.hidden = true;
  row.append(file);
  file.onchange = async () => {
    const f = file.files[0];
    file.value = '';
    if (!f || f.size > 32000) {
      status.textContent = 'Choose a Planet JSON file under 32 KB.';
      return;
    }
    try {
      const data = JSON.parse(await f.text());
      if (data.mode !== +selectors.mode.value) throw Error('Select the matching event first.');
      replace(data.city);
    } catch (e) {
      status.textContent = e.message;
    }
  };
  button('Import save', () => file.click());
  button('Adopt guest copy', () => replace(read('-guest')));
  button('New planet', () => replace(globeSave()));
  button('Undo replacement', () => replace(read('-backup')));
  panel.ontoggle = report;
  panel.refresh = report;
  panel.id = 'planetFiles';
}
export async function cinema(g, promise) {
  const mad = g.mad;
  if (!mad || mad.apoc?.mode < 159 || !mad.apoc || !g.clipOk()) return;
  await promise;
  const clip = g.clipLast;
  if (g.mad !== mad || g.state !== 'over' || !clip?.blob?.size) return;
  const el = document.createElement('details');
  el.innerHTML =
    '<summary>Watch the last play • silent</summary><video muted controls playsinline style="width:100%;max-height:32vh"></video>';
  const v = el.querySelector('video');
  v.muted = true;
  const url = URL.createObjectURL(clip.blob);
  v.src = url;
  el.ontoggle = () => {
    if (!el.open) v.pause();
  };
  mad.dropClip = () => {
    v.pause();
    v.removeAttribute('src');
    URL.revokeObjectURL(url);
    el.remove();
  };
  document.getElementById('ovXp').append(el);
}
