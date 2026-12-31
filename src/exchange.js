import { spanish } from './disasterGuide.js';
import { settingsLeague } from './leagueMenu.js';
import { recipe } from './whyData.js';
import { raids } from './leagueData.js';
const el = (id) => document.getElementById(id);
export function validDesign(code) {
  if (typeof code !== 'string' || !/^WHY[0-9A-Z]{46}$/.test(code)) return false;
  const [map, ...w] = Array.from(code.slice(3), (c) => parseInt(c, 36));
  return map < 15 && recipe(w).every((v, i) => v === w[i]);
}
export function collectDesign(g, code) {
  if (!validDesign(code)) return false;
  const a = g.save.league;
  a.library = [...new Set([code, ...(a.library || [])])].filter(validDesign).slice(0, 24);
  g.persist();
  return true;
}
export function shareDesign(net, code, id, received = false) {
  if (net.playing || !net.on || !validDesign(code)) return;
  if (!received && !net.host && id === net.id) {
    net.send({ t: 'design', code });
    return;
  }
  if (!Number.isInteger(id) || id < 0 || id > 7) return;
  const book = (net.designs ??= new Map());
  if (book.get(id) === code) return;
  book.set(id, code);
  if (net.host) net.cast({ t: 'offer', id, code });
  trade(net);
}
export function trade(net) {
  const slot = el('exchange');
  if (!slot) return;
  slot.replaceChildren();
  if (!net.on) return;
  const es = spanish();
  const t = (en, sp) => (es ? sp : en);
  const note = document.createElement('summary');
  note.textContent = t('Workshop exchange • ', 'Intercambio de diseños • ') + (net.designs?.size || 0);
  slot.append(note);
  const library = net.g.save.league?.library || [];
  const choice = document.createElement('select');
  choice.setAttribute('aria-label', t('Design to offer', 'Diseño para compartir'));
  for (const [i, code] of library.entries())
    if (validDesign(code)) choice.add(new Option(i + 1 + ' • ' + raids[parseInt(code[9], 36)], code));
  const button = (parent, label, fn) => {
    const b = document.createElement('button');
    b.className = 'alt';
    b.textContent = label;
    b.onclick = fn;
    parent.append(b);
  };
  if (choice.options.length) {
    slot.append(choice);
    button(slot, t('Offer to room', 'Compartir con la sala'), () => shareDesign(net, choice.value, net.id));
  } else
    slot.append(
      t('Save a Workshop design to offer it here.', 'Guarda un diseño del taller para compartirlo aquí.'),
    );
  for (const [id, code] of net.designs || []) {
    const line = document.createElement('div');
    line.className = 'row';
    const title = document.createElement('span');
    title.textContent = 'P' + (id + 1) + ' • ' + raids[parseInt(code[9], 36)];
    line.append(title);
    button(line, t('Save design', 'Guardar diseño'), (e) => {
      if (collectDesign(net.g, code)) e.currentTarget.textContent = t('Saved', 'Guardado');
    });
    if (net.host)
      button(line, t('Host this', 'Jugar con este diseño'), () => {
        const [place, ...work] = Array.from(code.slice(3), (n) => parseInt(n, 36));
        net.g.tourConfig = settingsLeague({ mode: 62, place, work });
        net.setMode('zombies');
      });
    slot.append(line);
  }
}
