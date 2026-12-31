import { cityFile, civilization } from './disasterSave.js';
import { valid, key as cartKey } from './scrap.js';
import { cleanDesign } from './rigLinks.js';

// The save file is an allowlist of game state. No browser storage enumeration,
// room IDs, player identities, or executable script are included.
const format = 'WHYM-1';
export const maxFile = 96000;
const rack = [cartKey, 'why-wreck', ...Array.from({ length: 6 }, (_, i) => 'why-fleet-' + (i + 1))];
const matches = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cleanRig = (r) => (valid(r) ? cleanDesign(r) : null);
function pack(x) {
  return {
    format,
    city: civilization(x.city),
    garage: Array.from({ length: rack.length }, (_, i) => cleanRig(x.garage?.[i])),
  };
}
export function readPassport(text) {
  if (typeof text !== 'string' || text.length > maxFile) throw new Error('Invalid length');
  const file = JSON.parse(text);
  if (!file || file.format !== format || !file.city || file.garage?.length !== rack.length)
    throw new Error('Wrong file');
  const clean = pack(file);
  if (!matches(file, clean)) throw new Error('Incompatible save data');
  return clean;
}
export function cityPassport(city) {
  const text = JSON.stringify(pack({ city }));
  readPassport(text);
  return text;
}
export function writePassport(storage, slot, guest = false) {
  const read = (k) => {
    const data = storage.getItem(k);
    return data == null ? null : JSON.parse(data);
  };
  const city = read(cityFile(slot, guest));
  if (!city) throw new Error('Empty slot');
  const garage = rack.map((k) => read(k));
  if (garage.some((v) => v != null && !valid(v))) throw new Error('Unknown design');
  const text = JSON.stringify(pack({ city, garage }));
  readPassport(text);
  return text;
}
const restoreKey = (slot) => cityFile(slot) + '-undo-transfer';
function keys(slot, garage) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 2) throw new Error('Choose a city');
  return [cityFile(slot), ...(garage ? rack : [])];
}
function writeAll(storage, names, values) {
  const old = names.map((k) => storage.getItem(k));
  const put = (k, v) => (v === null ? storage.removeItem(k) : storage.setItem(k, v));
  let n = 0;
  try {
    for (; n < names.length; n++) put(names[n], values[n]);
  } catch (error) {
    for (let i = n - 1; i >= 0; i--) put(names[i], old[i]);
    throw error;
  }
}
export function installPassport(storage, slot, text, garage = false) {
  const file = readPassport(text);
  const names = keys(slot, garage);
  const before = names.map((k) => storage.getItem(k));
  const after = [JSON.stringify(file.city)];
  if (garage) for (const d of file.garage) after.push(d ? JSON.stringify(d) : null);
  for (let i = 0; i < before.length; i++)
    if (before[i] !== null) {
      const parsed = JSON.parse(before[i]);
      if (i > 0 && !valid(parsed)) throw new Error('Unrecognized garage item');
    }
  const undo = JSON.stringify({ before, after });
  // If the browser is full, the backup fails first and leaves the city intact.
  writeAll(storage, [restoreKey(slot), ...names], [undo, ...after]);
}
export function undoPassport(storage, slot) {
  const data = JSON.parse(storage.getItem(restoreKey(slot)));
  if (!data || !Array.isArray(data.after) || !Array.isArray(data.before)) return false;
  const names = keys(slot, data.after.length > 1);
  if (
    data.before.length !== names.length ||
    !matches(
      names.map((k) => storage.getItem(k)),
      data.after,
    )
  )
    return false;
  for (let i = 0; i < names.length; i++) {
    const v = data.before[i];
    if (v === null) continue;
    if (typeof v !== 'string' || v.length > maxFile) return false;
    const item = JSON.parse(v);
    if (i > 0 ? !valid(item) : !item || typeof item !== 'object' || Array.isArray(item)) return false;
  }
  writeAll(storage, [...names, restoreKey(slot)], [...data.before, null]);
  return true;
}
export function canUndo(storage, slot) {
  return !!storage.getItem(restoreKey(slot));
}
