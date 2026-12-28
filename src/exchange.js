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
  const note = document.createElement('summary');
  note.textContent = 'Workshop exchange • ' + (net.designs?.size || 0);
  slot.append(note);
  const library = net.g.save.league?.library || [];
  const choice = document.createElement('select');
  choice.setAttribute('aria-label', 'Design to offer');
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
    button(slot, 'Offer to room', () => shareDesign(net, choice.value, net.id));
  } else slot.append('Save a Workshop design to offer it here.');
  for (const [id, code] of net.designs || []) {
    const line = document.createElement('div');
    line.className = 'row';
    const title = document.createElement('span');
    title.textContent = 'P' + (id + 1) + ' • ' + raids[parseInt(code[9], 36)];
    line.append(title);
    button(line, 'Save design', (e) => {
      if (collectDesign(net.g, code)) e.currentTarget.textContent = 'Saved';
    });
    if (net.host)
      button(line, 'Host this', () => {
        const [place, ...work] = Array.from(code.slice(3), (n) => parseInt(n, 36));
        net.g.tourConfig = settingsLeague({ mode: 62, place, work });
        net.setMode('zombies');
      });
    slot.append(line);
  }
}
