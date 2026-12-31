// A single ordered delta is reused for all peers on this frame. If a data
// channel skipped a send (back pressure), it receives a fresh full frame.
const object = (x) => x !== null && typeof x === 'object';
const quantize = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);
function delta(a, b) {
  if (a === b) return;
  if (!object(a) || !object(b) || Array.isArray(a) !== Array.isArray(b)) return [b];
  const patch = Object.create(null);
  let changed = false;
  if (Array.isArray(b) && a.length !== b.length) {
    patch.n = b.length;
    changed = true;
  }
  for (const key of Object.keys(b)) {
    const value = delta(a[key], b[key]);
    if (value !== undefined) {
      patch[key] = value;
      changed = true;
    }
  }
  if (!Array.isArray(b))
    for (const key of Object.keys(a))
      if (!Object.hasOwn(b, key)) {
        patch[key] = 0;
        changed = true;
      }
  return changed ? patch : undefined;
}
function apply(a, patch) {
  if (Array.isArray(patch)) return patch[0];
  if (!object(a) || !object(patch)) return a;
  const arr = Array.isArray(a);
  for (const k of Object.keys(patch)) {
    if (arr && k === 'n' && Number.isInteger(patch.n) && patch.n >= 0 && patch.n < 1000) {
      a.length = patch.n;
      continue;
    }
    if (arr && (!/^\d+$/.test(k) || +k > 999)) continue;
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const change = patch[k];
    if (change === 0) delete a[k];
    else a[k] = apply(Object.hasOwn(a, k) ? a[k] : undefined, change);
  }
  return a;
}
export class Wire {
  seq = 0;
  peers = new WeakMap();
  encode(tour) {
    const next = JSON.parse(JSON.stringify(tour.planet, quantize));
    const seq = ++this.seq;
    const full = { ...tour, planet: next, disasterSeq: seq };
    const patch =
      this.prev && seq % 40 !== 1 && next.round === this.prev.round
        ? { ...tour, planet: null, disasterSeq: seq, delta: delta(this.prev, next) || {} }
        : null;
    this.prev = next;
    return (mate) => {
      const recent = this.peers.get(mate) === seq - 1;
      this.peers.set(mate, seq);
      return patch && recent ? patch : full;
    };
  }
  decode(tour) {
    if (!tour.disasterSeq) return tour;
    if (tour.delta) {
      if (tour.disasterSeq !== this.seq + 1 || !this.prev) return null;
      tour.planet = apply(this.prev, tour.delta);
    }
    this.seq = tour.disasterSeq;
    this.prev = tour.planet;
    return tour;
  }
}

// PeerJS's JSON channel rejects one message if its encoded length reaches
// 16,300 bytes. Measure UTF-8 bytes *including* escaping in the second envelope.
// Split only large snapshots. Ordered delivery lets us keep one partial frame.
const encoder = new TextEncoder();
const limit = 15800;
const maxFragments = 48;
export function packets(state) {
  const data = JSON.stringify(state);
  if (data.length < limit && encoder.encode(data).length < limit) return [state];
  const seq = state.t === 'tour' && state.kind === 'end' ? -1 : state.tour.disasterSeq;
  const frames = [];
  for (let pos = 0; pos < data.length;) {
    let n = Math.min(data.length - pos, 12600);
    while (true) {
      // Keep a non-BMP character in one fragment, even on a resized cut.
      if (n > 1 && data.charCodeAt(pos + n - 1) >= 0xd800 && data.charCodeAt(pos + n - 1) <= 0xdbff) n--;
      const fragment = {
        t: 'edition',
        seq,
        i: frames.length,
        body: data.slice(pos, pos + n),
        end: pos + n >= data.length,
      };
      const size = encoder.encode(JSON.stringify(fragment)).length;
      if (size < limit) {
        frames.push(fragment);
        break;
      }
      n = Math.max(1, Math.floor((n * (limit - 100)) / size));
    }
    pos += n;
  }
  // The final record must always fit the receiver. A long closing cascade
  // may be omitted from the last still, never from the authoritative save.
  if (frames.length > maxFragments && seq === -1 && state.finalShow?.fx?.length) {
    const still = { ...state.finalShow, fx: [], stunts: [], wrecks: [], fires: [], corpses: [] };
    return packets({ ...state, finalShow: still });
  }
  return frames;
}
export class Inbox {
  accept(m) {
    if (m.t !== 'edition') return m;
    if (
      !Number.isSafeInteger(m.seq) ||
      !Number.isInteger(m.i) ||
      m.i < 0 ||
      m.i >= maxFragments ||
      typeof m.body !== 'string' ||
      m.body.length > 12600
    )
      return null;
    if (m.i === 0) {
      this.seq = m.seq;
      this.buffer = [];
    }
    if (this.seq !== m.seq || !this.buffer || m.i !== this.buffer.length) {
      this.buffer = null;
      return null;
    }
    this.buffer.push(m.body);
    if (!m.end) return null;
    const body = this.buffer.join('');
    this.buffer = null;
    try {
      const state = JSON.parse(body);
      if (m.seq === -1)
        return state?.t === 'tour' && state.kind === 'end' && (state.finalShow?.edition || state.finalShow?.crew && state.finalShow.job!=null) ? state : null;
      return state?.t === 's' && state.tour?.disasterSeq === m.seq ? state : null;
    } catch {
      return null;
    }
  }
}
