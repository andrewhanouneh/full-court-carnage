import assert from 'node:assert/strict';
import { civilization, cityFile, exportCity, importCity, loadCity } from '../src/disasterSave.js';
import { machinePlans } from '../src/rigLinks.js';
import { key } from '../src/scrap.js';
import {
  writePassport,
  readPassport,
  installPassport,
  undoPassport,
  canUndo,
  maxFile,
} from '../src/passport.js';
class Memory {
  constructor() {
    this.data = new Map();
    this.count = Infinity;
  }
  getItem(k) {
    return this.data.get(k) ?? null;
  }
  setItem(k, v) {
    if (this.count-- === 0) throw Error('storage unavailable');
    this.data.set(k, String(v));
  }
  removeItem(k) {
    if (this.count-- === 0) throw Error('storage unavailable');
    this.data.delete(k);
  }
}
const d = machinePlans.find((p) => p[1].kit.length === 48)[1];
const lots = Array.from({ length: 36 }, (_, i) => [1, (i % 25) - 12, (i % 21) - 10, 3, 99, i % 8]);
const city = civilization({
  sites: lots,
  archive: lots,
  rivals: lots,
  trophyRig: d,
  rivalRig: d,
  blueprint: d,
  citizens: 101,
  funds: 5062,
  titles: 33,
  marks: 32768,
  wins: 123,
  records: [10, 14, 13, 11, 7, 10, 97],
  seed: 2121,
  road: Array.from({ length: 8 }, () => ({ plan: d, hp: d.kit.map((_, i) => i) })),
});
const source = new Memory(),
  store = new Memory();
source.setItem('other-game', 'DO-NOT-INCLUDE');
source.setItem('fcc-credit', 'DO-NOT-INCLUDE');
for (const k of [key, 'why-wreck', ...Array.from({ length: 6 }, (_, i) => 'why-fleet-' + (i + 1))])
  source.setItem(k, JSON.stringify(d));
source.setItem(cityFile(2), JSON.stringify(city));
const file = writePassport(source, 2);
assert(!file.includes('DO-NOT-INCLUDE'));
assert(file.length < maxFile);
assert.deepEqual(readPassport(file).city, city);
assert.equal(readPassport(file).garage.length, 8);
for (const bad of [
  '',
  file.slice(0, 140),
  '{}',
  file.replace('WHYM-1', 'FUTURE'),
  file.replace('"life":', '"NOPE":') + '?',
  file.replace('"funds":5062', '"funds":-5'),
  file.replace('"kit":[25', '"kit":[999'),
  file.replace('{"format"', '{"extra":1,"format"'),
  file + ' '.repeat(maxFile),
]) {
  assert.throws(() => installPassport(store, 1, bad, true));
  assert.equal(store.data.size, 0);
}
for (let i = 0; i <= 9; i++) {
  const db = new Memory();
  db.setItem(cityFile(1), JSON.stringify(civilization({ wins: 7 })));
  db.setItem(key, JSON.stringify(machinePlans[3][1]));
  const before = new Map(db.data);
  db.count = i;
  assert.throws(() => installPassport(db, 1, file, true));
  assert.deepEqual(db.data, before, 'rollback at write ' + i);
}
store.setItem(key, JSON.stringify(machinePlans[2][1]));
const before = new Map(store.data);
installPassport(store, 0, file);
assert.equal(store.getItem(key), before.get(key));
assert(canUndo(store, 0));
assert(undoPassport(store, 0));
assert.deepEqual(store.data, before);
installPassport(store, 1, file, true);
assert.deepEqual(JSON.parse(store.getItem('why-fleet-6')), d);
assert.deepEqual(readPassport(writePassport(store, 1)).city, city);
assert(undoPassport(store, 1));
assert.deepEqual(store.data, before);
installPassport(store, 1, file);
store.setItem(cityFile(1), JSON.stringify(civilization({ wins: 99 })));
assert(!undoPassport(store, 1));
assert.equal(JSON.parse(store.getItem(cityFile(1))).wins, 99);
globalThis.localStorage = store;
const code = exportCity(city);
assert(importCity(0, code));
assert.deepEqual(loadCity(0).rivalRig, d);
assert.equal(loadCity(0).funds, 50);
console.log(
  'Verified full campaign transfer',
  file.length,
  'bytes, rival code',
  code.length,
  'bytes, ten interrupted writes, garage opt-in, undo and later save protection',
);
