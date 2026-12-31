import { cityFile, civilization, snapshotCity } from './disasterSave.js';
import { disasterFor } from './disasterData.js';
import { spanish } from './disasterGuide.js';
import { cityPassport, installPassport } from './passport.js';
import { settingsLeague } from './leagueMenu.js';
import { readLoadout } from './disasterMenu.js';

// The departing host's peer ID is never reused. A guest has enough verified
// game state to start a new room at the same campaign checkpoint.
export function guestCheckpoint(game) {
  const q = game?.q,
    id = game?.m?.id;
  if (!game?.live || game.m?.host || !q?.edition || !q.ticked || q.finished || !q.crew?.[id]?.signed)
    return null;
  const spec = disasterFor(q.mode);
  if (!spec) return null;
  const city = civilization(snapshotCity(q));
  if (id && city.road[id]) {
    const car = city.road[id];
    city.road[id] = city.road[0];
    city.road[0] = car;
  }
  const index = q.type === 'war' ? (q.undead ? 1 : 0) : q.type === 'campaign' ? 2 + q.index : -1;
  const chapter = index >= 0 ? city.records[index] + 1 : 0;
  return {
    title: spec.title,
    mode: q.mode,
    kind: spec.kind === 'match' ? 'coop' : spec.kind,
    rate: q.rate,
    world: q.custom === 1 ? 13 : q.custom === 2 ? 14 : q.forced + 1,
    slot: game.slot,
    chapter,
    city: cityPassport(city),
  };
}

export function secondChance(net, info) {
  const parent = document.getElementById('lbOut');
  if (!info || !parent || net.on) return;
  const es = spanish(),
    t = (a, b) => (es ? b : a);
  const card = document.createElement('div');
  card.id = 'roomReturn';
  card.style.cssText =
    'margin:6px 0 13px;padding:12px;border-radius:12px;background:#163847;color:#fff;text-align:left;font:600 14px/1.45 system-ui';
  const style = document.createElement('style');
  style.textContent = `
 #roomReturn button{border:1px solid #9bbacd;border-radius:9px;color:#fcfbff;background:#233953}
 #roomReturn #roomRehost{background:#8af9dc;border-color:transparent;color:#102337}
 #roomReturn #roomDismiss{border:0;text-decoration:underline;background:none}
 #roomReturn button:disabled{opacity:.48}
 #roomReturn button:focus-visible,#roomReturn select:focus-visible,#roomReturn input:focus-visible{outline:3px solid #fff2a0;outline-offset:3px}
 #roomReturn #roomConsent{width:19px;height:19px;vertical-align:middle;margin:3px 5px 4px 0;accent-color:#74f1c9}
 #roomReturn label{padding:6px 0}
 #roomReturn select{width:100%}
 #roomReturn p{font:500 14px/1.5 system-ui;color:#e2efff;margin:6px 0 10px}
 #roomReturn strong{font:750 16px/1.4 system-ui;color:#fcdf82}
 `;
  const title = document.createElement('strong');
  title.textContent =
    info.title +
    (info.chapter
      ? t(' · Chapter ', ' · Capítulo ') + info.chapter
      : t(' · Restart event', ' · Reiniciar evento'));
  const text = document.createElement('p');
  text.textContent = info.chapter
    ? t(
        'Restart this chapter with your guest save. Share a new code to bring friends back.',
        'Reinicia el capítulo con tu partida de invitado. Comparte un código nuevo para reunir al equipo.',
      )
    : t(
        'Take your guest city into a new match. The clock and score reset.',
        'Lleva la ciudad invitada a otra partida. El reloj y el marcador se reinician.',
      );
  const city = document.createElement('select');
  city.id = 'roomCity';
  city.style.cssText =
    'font:inherit;min-height:40px;background:#10213c;color:white;padding:5px;margin:0 6px 6px 0;max-width:100%';
  city.setAttribute('aria-label', t('Save destination', 'Guardar en'));
  const notice = document.createElement('div');
  notice.setAttribute('role', 'status');
  const check = document.createElement('input');
  check.type = 'checkbox';
  check.id = 'roomConsent';
  const confirm = document.createElement('label');
  confirm.style.display = 'block';
  confirm.append(
    check,
    ' ' +
      t(
        'Replace this city. You can undo until the next save.',
        'Reemplazar esta ciudad. Podrás deshacer hasta volver a guardar.',
      ),
  );
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px';
  function action(label, id, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.textContent = label;
    b.onclick = fn;
    b.style.cssText = 'font:750 14px/1.3 system-ui;min-height:42px;padding:8px;flex:1 1 105px;margin:0';
    buttons.append(b);
    return b;
  }
  let old;
  function ready() {
    host.disabled = practice.disabled = old === undefined || (old !== null && !check.checked);
  }
  function refresh() {
    const selected = city.value;
    const storage = localStorage;
    old = undefined;
    city.replaceChildren();
    let slot = -1;
    for (let i = 0; i < 3; i++) {
      const v = storage.getItem(cityFile(i));
      if (slot < 0 && v === null) slot = i;
      city.add(
        new Option(
          t('City ', 'Ciudad ') +
            (i + 1) +
            (v === null ? t(' · Empty', ' · Vacía') : t(' · In use', ' · En uso')),
          i,
        ),
      );
    }
    city.value = selected || String(slot >= 0 ? slot : info.slot);
    old = storage.getItem(cityFile(+city.value));
    check.checked = false;
    confirm.hidden = old === null;
    confirm.style.display = confirm.hidden ? 'none' : 'block';
    ready();
  }
  function go(local) {
    const slot = +city.value;
    if (old === undefined || (old !== null && !check.checked)) return;
    try {
      if (localStorage.getItem(cityFile(slot)) !== old) {
        refresh();
        notice.textContent = t(
          'The save changed. Check the destination again.',
          'Cambió la partida. Revisa el destino.',
        );
        return;
      }
      const cfg = settingsLeague({
        ...readLoadout(),
        mode: info.mode,
        rate: info.rate,
        world: info.world,
        slot,
      });
      if (!cfg) throw new Error('Unknown match');
      installPassport(localStorage, slot, info.city, false);
      card.remove();
      net.status('');
      if (local) net.bench.practice(cfg, info.kind);
      else {
        net.g.tourConfig = cfg;
        net.mode = info.kind;
        net.create();
      }
    } catch {
      notice.textContent = t(
        'Couldn’t restore here. Try a different slot or check browser storage.',
        'No se pudo restaurar. Prueba otro archivo o revisa el almacenamiento.',
      );
    }
  }
  const host = action(t('Host again', 'Crear sala'), 'roomRehost', () => go(false));
  const practice = action(t('Continue offline', 'Seguir sin conexión'), 'roomPractice', () => go(true));
  action(t('Dismiss', 'Cerrar'), 'roomDismiss', () => card.remove());
  city.onchange = refresh;
  check.onchange = ready;
  card.append(style, title, text, city, confirm, notice, buttons);
  parent.prepend(card);
  try {
    refresh();
  } catch {
    ready();
    notice.textContent = t('Browser storage is unavailable.', 'Almacenamiento no disponible.');
  }
}
