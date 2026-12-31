import { spanish } from './disasterGuide.js';
import { cityFile, loadCity } from './disasterSave.js';
import { writePassport, readPassport, installPassport, undoPassport, canUndo, maxFile } from './passport.js';

export function transfers(files, slot, refresh) {
  const section = document.createElement('section');
  section.id = 'edTransfer';
  files.querySelector('#edReport').after(section);
  const el = (tag, id) => {
    const node = document.createElement(tag);
    node.id = id;
    if (tag === 'button') node.type = 'button';
    section.append(node);
    return node;
  };
  const title = el('strong', 'edSaveTitle');
  const note = el('p', 'edSaveHelp');
  const send = el('button', 'edPack'),
    guest = el('button', 'edGuestPack'),
    select = el('button', 'edRead');
  const file = el('input', 'edSaveFile');
  file.type = 'file';
  file.hidden = true;
  file.accept = '.json,application/json';
  const status = el('p', 'edSaveStatus');
  status.setAttribute('role', 'status');
  const options = el('label', 'edInclude');
  const check = document.createElement('input');
  check.type = 'checkbox';
  options.append(check, document.createElement('span'));
  const accept = el('button', 'edInstall'),
    cancel = el('button', 'edCancel'),
    undo = el('button', 'edUndo');
  const t = (a, b) => (spanish() ? b : a);
  let pending = null,
    city = -1,
    request = 0;
  const preview = (c) =>
    t(
      c.sites.length + ' lots, ' + c.citizens + ' residents, ' + c.wins + ' wins',
      c.sites.length + ' lotes, ' + c.citizens + ' residentes, ' + c.wins + ' victorias',
    );
  const message = (s) => {
    status.textContent = s;
  };
  function reset() {
    pending = null;
    request++;
    check.checked = false;
    file.value = '';
    accept.hidden = cancel.hidden = options.hidden = true;
    message('');
  }
  function paint() {
    if (city !== slot()) {
      city = slot();
      reset();
    }
    title.textContent = t('Take this city with you', 'Llévate tu ciudad');
    note.textContent = t(
      'Keep your checkpoints, unlocks, roads, town and garage in one file. For a rival arena, use the town code below.',
      'Guarda avances, premios, rutas, ciudad y garaje en un archivo. Para un estadio rival, usa el código de abajo.',
    );
    send.textContent = t('Download save', 'Descargar partida');
    guest.textContent = t('Download guest save', 'Descargar visita');
    select.textContent = t('Open save file', 'Abrir partida');
    accept.textContent = t('Restore to City ', 'Restaurar en Ciudad ') + (city + 1);
    cancel.textContent = t('Cancel', 'Cancelar');
    options.lastChild.textContent = t(
      'Also replace my active rig, wreck and all six garage bays',
      'Reemplazar también mi vehículo, los restos y las seis plazas del garaje',
    );
    undo.textContent = t('Undo restore', 'Deshacer restauración');
    try {
      send.disabled = !localStorage.getItem(cityFile(city));
      guest.hidden = !localStorage.getItem(cityFile(city, true));
      undo.hidden = !canUndo(localStorage, city);
    } catch {
      undo.hidden = guest.hidden = true;
      message(t('Browser storage is unavailable.', 'El almacenamiento no está disponible.'));
    }
  }
  function download(other) {
    try {
      const text = writePassport(localStorage, slot(), other);
      const uri = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = uri;
      a.download = 'Whymania-' + (other ? 'guest-' : 'city-') + (slot() + 1) + '.json';
      section.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(uri), 30000);
    } catch {
      message(t('Play a chapter to create a save first.', 'Juega un capítulo para guardar primero.'));
    }
  }
  send.onclick = () => download(false);
  guest.onclick = () => download(true);
  select.onclick = () => {
    reset();
    file.click();
  };
  cancel.onclick = () => {
    reset();
    select.focus();
  };
  file.onchange = async () => {
    const f = file.files?.[0],
      target = slot(),
      token = ++request;
    if (!f) return;
    try {
      if (f.size > maxFile) throw Error();
      const text = await f.text();
      if (request !== token || target !== slot()) return;
      const data = readPassport(text);
      pending = { text, target, old: localStorage.getItem(cityFile(target)) };
      message(
        t('City ', 'Ciudad ') +
          (target + 1) +
          ' · ' +
          preview(loadCity(target)) +
          '. ' +
          t('Incoming save', 'Partida nueva') +
          ' · ' +
          preview(data.city) +
          '. ' +
          t('You can undo until the next save.', 'Puedes deshacer hasta volver a guardar.'),
      );
      accept.hidden = cancel.hidden = options.hidden = false;
      accept.focus();
    } catch {
      if (request === token) {
        reset();
        message(t('Unreadable save. Your city is unchanged.', 'Archivo no válido. Tu ciudad sigue igual.'));
      }
    }
  };
  const done = () => {
    reset();
    paint();
    refresh();
    document.getElementById('scrapLab')?.dispatchEvent(new Event('garage-refresh'));
  };
  accept.onclick = () => {
    if (!pending || slot() !== pending.target) return;
    try {
      if (localStorage.getItem(cityFile(slot())) !== pending.old) {
        reset();
        message(t('City changed. Open the file again.', 'La ciudad cambió. Abre el archivo otra vez.'));
        return;
      }
      installPassport(localStorage, slot(), pending.text, check.checked);
    } catch {
      return message(
        t(
          'Restore unavailable. Check the browser’s free storage.',
          'No se pudo restaurar. Revisa el espacio disponible.',
        ),
      );
    }
    done();
    message(t('City restored.', 'Partida restaurada.'));
    undo.focus();
  };
  undo.onclick = () => {
    try {
      if (!undoPassport(localStorage, slot()))
        return message(
          t(
            'A newer save exists. Your city is unchanged.',
            'Ya hay una partida posterior. Tu ciudad sigue igual.',
          ),
        );
    } catch {
      return message(t('No room to undo.', 'No hay espacio para deshacer.'));
    }
    done();
    message(t('Your previous city is back.', 'Recuperaste la ciudad anterior.'));
    select.focus();
  };
  files.addEventListener('toggle', paint);
  reset();
  paint();
  return paint;
}
