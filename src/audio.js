// FULL COURT CARNAGE audio: everything is synthesised. No samples, no network.
// Short sounds are rendered once in plain JS into AudioBuffers (cheap to replay), music is played by a
// lookahead scheduler, and singing goes through a small glottal source + formant cascade voice model.
const SR = 44100, VSR = 24000, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// audio must never break the game: errors are swallowed, but visible when globalThis.__audioErrors is an array
const oops = e => { const a = globalThis.__audioErrors; if (Array.isArray(a)) a.push(String((e && e.stack) || e)); };
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const nm = s => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };

/* ------------------------------------------------------------------ offline DSP toolkit */
const mk = sec => new Float32Array(Math.ceil(sec * SR));
class SVF {
  constructor(m = 'lp', q = 0.7, sr = SR) { this.m = m; this.k = 1 / q; this.a = this.b = 0; this.sr = sr; this.f(1000); }
  f(hz) { const g = Math.tan(Math.PI * clamp(hz, 15, this.sr * 0.45) / this.sr); this.g = g; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  p(x) {
    const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    return this.m === 'lp' ? v2 : this.m === 'bp' ? v1 * this.k : x - this.k * v1 - v2;
  }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-6.9 * (t - a) / d));
// filtered noise burst
function nz(o, r, { t = 0, d = 0.1, g = 1, f = 2000, to = f, q = 0.7, m = 'lp', a = 0.001, sh = null }) {
  const s0 = (t * SR) | 0, n = Math.min(o.length - s0, ((d + a) * SR) | 0), F = new SVF(m, q);
  for (let i = 0; i < n; i++) {
    const u = i / SR; if ((i & 15) === 0) F.f(to + (f - to) * Math.exp(-5 * u / d));
    o[s0 + i] += F.p(r() * 2 - 1) * g * (sh ? sh(Math.min(1, u / d), u) : env(u, a, d));
  }
}
const WAVE = {
  sin: p => Math.sin(TAU * p), tri: p => 1 - 4 * Math.abs(p - 0.5), saw: p => 2 * p - 1, sq: p => (p < 0.5 ? 1 : -1), pul: p => (p < 0.22 ? 1.4 : -0.4),
};
// pitched burst with exponential pitch drop
function tn(o, { t = 0, d = 0.1, g = 1, f = 200, to = f, k = 0.03, w = 'sin', a = 0.002, sh = null, fn = null, drive = 0 }) {
  const s0 = (t * SR) | 0, n = Math.min(o.length - s0, ((d + a) * SR) | 0), W = WAVE[w]; let p = 0;
  for (let i = 0; i < n; i++) {
    const u = i / SR; p += (fn ? fn(u) : to + (f - to) * Math.exp(-u / k)) / SR; p -= Math.floor(p);
    let x = W(p); if (drive) x = Math.tanh(x * drive);
    o[s0 + i] += x * g * (sh ? sh(Math.min(1, u / d), u) : env(u, a, d));
  }
}
const metal = (o, t, fs, d, g) => fs.forEach((f, i) => tn(o, { t, d: d / (1 + i * 0.35), g: g / (1 + i * 0.45), f, a: 0.0006 }));
const clack = (o, r, t, g = 1, hi = 1) => { nz(o, r, { t, d: 0.022, g: 0.9 * g, f: 3200 * hi, q: 1.2, m: 'bp' }); metal(o, t, [1310 * hi, 2870 * hi, 4320 * hi, 6100 * hi], 0.06, 0.4 * g); tn(o, { t, d: 0.03, g: 0.5 * g, f: 300, to: 140 }); };
function filt(o, m, f, q = 0.7) { const F = new SVF(m, q); F.f(f); for (let i = 0; i < o.length; i++) o[i] = F.p(o[i]); return o; }
function drive(o, k) { const n = Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / n; return o; }
function norm(o, pk = 0.92) {
  let m = 0, i; for (i = 0; i < o.length; i++) { const a = Math.abs(o[i]); if (a > m) m = a; }
  if (m > 0) { m = pk / m; for (i = 0; i < o.length; i++) o[i] *= m; }
  const fo = Math.min(200, o.length); for (i = 0; i < fo; i++) o[o.length - 1 - i] *= i / fo;
  return o;
}
// tiny Schroeder room, mixed in place
function room(o, wet = 0.25, size = 1, fb = 0.72) {
  const L = [1557, 1617, 1491, 1422].map(x => (x * size) | 0), B = L.map(n => new Float32Array(n)), P = [0, 0, 0, 0], Z = [0, 0, 0, 0];
  const ap = new Float32Array(556); let q = 0;
  for (let i = 0; i < o.length; i++) {
    let s = 0; const x = o[i];
    for (let j = 0; j < 4; j++) { const b = B[j], y = b[P[j]]; Z[j] = y * 0.7 + Z[j] * 0.3; b[P[j]] = x + Z[j] * fb; if (++P[j] >= b.length) P[j] = 0; s += y; }
    const y = ap[q]; ap[q] = s + y * 0.5; if (++q >= 556) q = 0;
    o[i] = x + (y - s * 0.5) * wet * 0.4;
  }
  return o;
}
function mixAt(o, v, t, g = 1, rate = VSR / SR) {
  const s0 = Math.max(0, (t * SR) | 0), n = Math.min(o.length - s0, ((v.length - 2) / rate) | 0);
  for (let i = 0; i < n; i++) { const x = i * rate, k = x | 0, fr = x - k; o[s0 + i] += (v[k] + (v[k + 1] - v[k]) * fr) * g; }
}

/* ------------------------------------------------------------------ the voice: glottal pulse + 5 cascaded formants */
const VOW = {
  a: [690, 1120, 2520, 2850, 3300], e: [440, 1720, 2480, 2900, 3400], i: [300, 1950, 2600, 3050, 3450],
  o: [440, 830, 2450, 2800, 3200], u: [330, 680, 2350, 2750, 3200], n: [260, 1300, 2300, 2900, 3300], l: [340, 1050, 2650, 2950, 3300],
  v: [280, 900, 2200, 2800, 3300], ae: [720, 1650, 2500, 2950, 3400], uh: [560, 1150, 2450, 2850, 3300],
};
const DIPH = { oy: ['o', 'i', 0.55], ey: ['e', 'i', 0.6], ay: ['a', 'i', 0.5], ao: ['ae', 'o', 0.5], wa: ['u', 'a', 0.18], mu: ['n', 'u', 0.2] };
const CLEN = { h: 0.075, n: 0.07, l: 0.06, v: 0.06, g: 0.06, y: 0.07, m: 0.07, w: 0.07 };
const BW = [70, 85, 110, 130, 160];
// notes: [{t,d,f,c,v,g?,sc?,bend?}] seconds and Hz. c '~' = slur from previous note.
function renderVoice(notes, o = {}) {
  const { tract = 1, vibR = 5.2, vibD = 38, breath = 0.05, jit = 0.006, tremor = 0.07, rough = 0.05, scoop = 1.1, seed = 5, oq = 0.62, tail = 0.12, glide = 0.018, attack = 0.014 } = o;
  const r = rng(seed), last = notes[notes.length - 1], N = Math.ceil((last.t + last.d + tail) * VSR), out = new Float32Array(N);
  const BL = 24, dt = BL / VSR, F = VOW.a.slice(), A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0], C = [0, 0, 0, 0, 0], y1 = [0, 0, 0, 0, 0], y2 = [0, 0, 0, 0, 0];
  let idx = 0, ph = 0, lf = Math.log2(notes[0].f) - scoop / 12, av = 0, ah = 0, jn = 0, shim = 1, prevU = 0, vph = r(), sounding = false, tp = oq * 0.66, tnn = oq * 0.34;
  const kA = 1 - Math.exp(-dt / attack), kG = 1 - Math.exp(-dt / glide), kF = 1 - Math.exp(-dt / 0.016);
  for (let s = 0; s < N; s += BL) {
    const t = s / VSR;
    while (idx + 1 < notes.length && t >= notes[idx + 1].t) idx++;
    const n = notes[idx], u = t - n.t, nx = notes[idx + 1], on = u >= 0 && u < n.d;
    const slur = n.c === '~', cl = CLEN[n.c] || 0;
    let tv = 0, th = 0, V = n.v, tF;
    const di = DIPH[V]; if (di) { const x = clamp((u / n.d - di[2]) * 5 + 0.5); const a = VOW[di[0]], b = VOW[di[1]]; tF = a.map((q, i) => q + (b[i] - q) * x); } else tF = VOW[V];
    if (on) {
      const rel = nx && nx.c === '~' ? 1 : clamp((n.d - u) / Math.min(0.06, n.d * 0.3));
      tv = (n.g ?? 1) * rel * (n.d > 0.5 ? 0.88 + 0.12 * Math.sin(Math.PI * clamp(u / n.d)) : 1); th = breath * rel;
      if (u < cl) switch (n.c) {
        case 'h': tv *= 0.05; th = 0.42 * Math.min(1, u / 0.02); break;
        case 'n': case 'm': tv *= 0.42; tF = VOW.n; break;
        case 'l': tv *= 0.5; tF = VOW.l; break;
        case 'v': tv *= 0.32; th = 0.12; tF = VOW.v; break;
        case 'w': tv *= 0.5; tF = VOW.u; break;
        case 'y': tv *= 0.7; tF = VOW.i; break;
        case 'g': tv *= 0.06; th = u > 0.04 ? 0.5 : 0; break;
      }
    }
    const tl = Math.log2(n.bend ? n.f * Math.pow(2, n.bend(clamp(u / n.d)) / 12) : n.f);
    if (!sounding && on) lf = tl - (n.sc ?? scoop) / 12;
    sounding = on || av > 0.05;
    // small scoop into each fresh syllable, smooth legato otherwise
    if (on && !slur && u < dt * 1.5 && idx > 0) lf -= Math.min(0.25, (n.sc ?? scoop) * 0.3) / 12;
    lf += (tl - lf) * kG;
    vph += vibR * dt * (1 + 0.06 * Math.sin(t * 1.7)); jn += (r() * 2 - 1 - jn) * 0.25;
    const vd = clamp((u - 0.16) / 0.25) * vibD / 1200 * Math.min(1, n.d / 0.45), vs = Math.sin(TAU * vph);
    const f0 = Math.pow(2, lf + vd * vs) * (1 + jn * jit), trem = 1 + tremor * vs * clamp((u - 0.1) / 0.3);
    const a0 = av, h0 = ah; av += (tv * trem - av) * kA; ah += (th - ah) * kA;
    for (let j = 0; j < 5; j++) {
      F[j] += (tF[j] - F[j]) * kF; const f = Math.min(F[j] * tract, VSR * 0.46), R = Math.exp(-Math.PI * BW[j] * (j ? 1 : 1 + f0 / 500) / VSR);
      C[j] = -R * R; B[j] = 2 * R * Math.cos(TAU * f / VSR); A[j] = 1 - B[j] - C[j];
    }
    const inc = f0 / VSR, e = Math.min(BL, N - s);
    for (let i = 0; i < e; i++) {
      ph += inc; if (ph >= 1) { ph -= 1; shim = 1 + (r() * 2 - 1) * rough; }
      const U = ph < tp ? 0.5 - 0.5 * Math.cos(Math.PI * ph / tp) : ph < tp + tnn ? Math.cos(Math.PI * 0.5 * (ph - tp) / tnn) : 0;
      const k = i / BL, dU = (U - prevU) * shim / inc * 0.16; prevU = U;
      let x = dU * (a0 + (av - a0) * k) + (r() * 2 - 1) * (h0 + (ah - h0) * k) * (0.35 + 0.65 * U);
      for (let j = 0; j < 5; j++) { const y = A[j] * x + B[j] * y1[j] + C[j] * y2[j]; y2[j] = y1[j]; y1[j] = y; x = y; }
      out[s + i] = x;
    }
  }
  return out;
}
const shout = (o, r, t, n, v, f, d, g, opt = {}) => { for (let i = 0; i < n; i++) mixAt(o, renderVoice([{ t: 0, d: d * (0.8 + r() * 0.4), f: f * Math.pow(2, (r() * 2 - 1) * (opt.sp ?? 0.6)), c: opt.c ?? 'h', v, bend: opt.bend, sc: 2 }], { seed: (r() * 1e6) | 0, tract: 0.95 + r() * 0.25, breath: 0.15, rough: 0.12, vibD: 10 }), t + r() * (opt.j ?? 0.05), g * (0.6 + r() * 0.4)); };

/* ------------------------------------------------------------------ sound effects */
const sad = (o, t, m, d, last) => { const f = mtof(m); tn(o, { t, d, g: 0.5, w: 'saw', a: 0.03, fn: u => f * (1 + (last ? 0.022 * Math.sin(TAU * 5.5 * u) - 0.05 * u : 0)) * (1 - 0.06 * Math.exp(-u / 0.04)), sh: (x, u) => Math.min(1, u / 0.03) * clamp((1 - x) * 6) }); };
const brass = (o, t, m, d, g = 0.3) => { const f = mtof(m); for (const c of [1, 1.006, 0.5]) tn(o, { t, d, g: g / 2, w: 'saw', f: f * c, sh: (x, u) => Math.min(1, u / 0.015) * clamp((1 - x) * 5) * (0.7 + 0.3 * Math.exp(-u * 8)) }); };
const bell = (o, t, f, d, g) => { [1, 2.756, 5.404, 2].forEach((k, i) => tn(o, { t, d: d / (1 + i * 0.8), g: g * [1, 0.45, 0.2, 0.3][i], f: f * k, a: 0.001 })); };
const laughV = (r, base, n, tract, sp) => { const ns = []; let t = 0.01, f = base; for (let i = 0; i < n; i++) { const d = sp * (0.85 + r() * 0.3) * (i === n - 1 ? 2.1 : 1), x = i / n; ns.push({ t, d: d * 0.8, f: f * (i % 4 === 3 ? 1.5 : 1), c: 'h', v: r() < 0.25 ? 'ae' : 'a', sc: 3, bend: z => 3 - 6 * z }); t += d; f *= 0.95 + r() * 0.06 - x * 0.02; } return renderVoice(ns, { tract, breath: 0.12, rough: 0.2, jit: 0.02, vibD: 0, seed: (r() * 1e6) | 0 }); };
const gun = (r, { len, crack, cd, body, sub, bd, tail, td, hp = 3500, dr = 2.6, tg = 0.3 }) => {
  const o = mk(len);
  nz(o, r, { d: 0.006, g: 1.5, f: hp, m: 'hp', a: 0.0002 });                                   // transient
  nz(o, r, { d: cd, g: 1.5, f: crack * (0.92 + r() * 0.16), to: crack * 0.3, q: 0.9, m: 'bp', a: 0.0004 }); // crack
  nz(o, r, { d: cd * 1.5, g: 0.9, f: 7000, to: 500, a: 0.0005 });
  tn(o, { d: bd, g: 1.5, f: body * (0.95 + r() * 0.1), to: sub, k: bd * 0.16, a: 0.001 });     // body
  drive(o, dr); nz(o, r, { t: 0.012, d: td, g: tg, f: tail, to: 180, a: 0.012 });               // tail
  return drive(norm(room(o, 0.35, 1.1, 0.7)), 2.2);
};
const FX = {
  pistol: r => { const o = gun(r, { len: 0.55, crack: 2100, cd: 0.07, body: 330, sub: 62, bd: 0.13, tail: 2600, td: 0.38 }); clack(o, r, 0.075, 0.1, 1.2); return o; },
  smg: r => gun(r, { len: 0.32, crack: 2800, cd: 0.045, body: 380, sub: 85, bd: 0.08, tail: 3200, td: 0.2, dr: 2.2, tg: 0.22 }),
  shotgun: r => { const o = gun(r, { len: 1, crack: 1300, cd: 0.15, body: 230, sub: 40, bd: 0.32, tail: 3000, td: 0.6, hp: 2200, dr: 3.8, tg: 0.5 }); clack(o, r, 0.42, 0.22, 0.8); clack(o, r, 0.55, 0.26, 1); return o; },
  rail: r => {
    const o = mk(1.3); nz(o, r, { d: 0.01, g: 1.4, f: 4000, m: 'hp' });
    tn(o, { d: 0.5, g: 0.7, f: 4200, to: 110, k: 0.05, w: 'saw' }); tn(o, { d: 0.55, g: 0.5, w: 'sq', fn: u => (3100 * Math.exp(-u / 0.06) + 90) * (1 + 0.3 * Math.sin(TAU * 73 * u)) });
    tn(o, { d: 0.5, g: 1.3, f: 160, to: 34, k: 0.07 }); drive(o, 2.4);
    for (let i = 0; i < 16; i++) nz(o, r, { t: 0.06 + r() * 0.6, d: 0.012 + r() * 0.02, g: 0.35 * r(), f: 3000 + r() * 4000, q: 3, m: 'bp' });
    tn(o, { t: 0.02, d: 1.1, g: 0.13, f: 1870, to: 620, k: 0.5 }); return room(o, 0.45, 1.3, 0.8);
  },
  launcher: r => { const o = mk(0.7); tn(o, { d: 0.26, g: 1.4, f: 340, to: 62, k: 0.045 }); nz(o, r, { d: 0.14, g: 1.2, f: 2200, to: 200 }); nz(o, r, { d: 0.3, g: 1.2, f: 210, q: 7, m: 'bp' }); drive(o, 2); nz(o, r, { t: 0.04, d: 0.5, g: 0.22, f: 900, to: 3800, q: 1.5, m: 'bp', a: 0.09 }); return room(o, 0.3); },
  explosion: r => {
    const o = mk(2.4); nz(o, r, { d: 0.012, g: 1.6, f: 2500, m: 'hp' }); nz(o, r, { d: 0.6, g: 1.8, f: 7500, to: 130, a: 0.002 }); tn(o, { d: 1.1, g: 1.7, f: 125, to: 27, k: 0.13 }); drive(o, 3.2);
    const w = [0, 0, 0].map(() => 5 + r() * 14); nz(o, r, { t: 0.05, d: 2.1, g: 1.5, f: 700, to: 70, a: 0.05, sh: (x, u) => Math.exp(-3.6 * x) * (0.6 + 0.4 * Math.sin(w[0] * u) * Math.sin(w[1] * u + w[2])) });
    for (let i = 0; i < 26; i++) nz(o, r, { t: 0.15 + r() * r() * 1.6, d: 0.02 + r() * 0.04, g: 0.28 * r(), f: 900 + r() * 3600, q: 2, m: 'bp' });
    return room(o, 0.5, 1.5, 0.82);
  },
  reload: r => { const o = mk(0.85); nz(o, r, { d: 0.1, g: 0.25, f: 1800, to: 3500, m: 'bp', a: 0.04 }); clack(o, r, 0.06, 0.7, 0.8); nz(o, r, { t: 0.28, d: 0.09, g: 0.4, f: 2600, q: 2, m: 'bp', a: 0.05 }); clack(o, r, 0.36, 0.9, 0.9); clack(o, r, 0.6, 0.8, 1.15); clack(o, r, 0.68, 1.1, 1); return room(o, 0.12, 0.5); },
  empty: r => { const o = mk(0.12); clack(o, r, 0.001, 0.8, 1.4); return o; },
  swap: r => { const o = mk(0.32); nz(o, r, { d: 0.18, g: 0.6, f: 900, to: 3200, q: 1.2, m: 'bp', a: 0.06 }); clack(o, r, 0.17, 0.8, 1.05); return o; },
  hit: r => { const o = mk(0.16); nz(o, r, { d: 0.05, g: 1, f: 1500 + r() * 500, to: 500, q: 1.1, m: 'bp' }); tn(o, { d: 0.1, g: 1, f: 520, to: 130, k: 0.02 }); tn(o, { d: 0.05, g: 0.25, f: 1900, to: 1500 }); return drive(o, 2); },
  headshot: r => { const o = mk(0.5); nz(o, r, { d: 0.04, g: 1, f: 2600, m: 'bp' }); tn(o, { d: 0.1, g: 0.9, f: 600, to: 120, k: 0.02 }); drive(o, 2); bell(o, 0.004, 2093, 0.42, 0.55); bell(o, 0.05, 3136, 0.36, 0.3); return o; },
  kill: r => { const o = mk(0.6); nz(o, r, { d: 0.09, g: 1, f: 3500, to: 300 }); tn(o, { d: 0.2, g: 1.2, f: 260, to: 48, k: 0.04 }); drive(o, 2.4); [0, 0.07, 0.14].forEach((t, i) => tn(o, { t: 0.03 + t, d: 0.2, g: 0.32, f: [523, 784, 1175][i], w: 'tri' })); for (let i = 0; i < 9; i++) nz(o, r, { t: 0.05 + r() * 0.3, d: 0.02, g: 0.2, f: 5000 + r() * 4000, q: 4, m: 'bp' }); return o; },
  honk: (r, v) => {
    const o = mk(0.62), b = [262, 233, 294, 208][v & 3], h = (t, d, k) => { for (const c of [1, 1.012]) tn(o, { t, d, g: 0.6, w: 'pul', fn: u => b * k * c * (1 + 0.1 * Math.exp(-u / 0.018) + 0.035 * Math.sin(TAU * 31 * u)) * (1 - 0.1 * clamp(u / d)), sh: (x, u) => Math.min(1, u / 0.006) * clamp((1 - x) * 4) }); };
    h(0, 0.19, 1); h(0.25, 0.27, 0.8); const a = o.slice(), c = o.slice(); filt(a, 'bp', 720, 3.2); filt(c, 'bp', 1650, 4); for (let i = 0; i < o.length; i++) o[i] = a[i] * 1.7 + c[i] * 1.3 + o[i] * 0.16;
    nz(o, r, { t: 0.19, d: 0.06, g: 0.12, f: 1500, m: 'bp' }); return drive(o, 1.8);
  },
  squeak: r => { const o = mk(0.34), k = 0.9 + r() * 0.25; const s = (t, d, a, b) => tn(o, { t, d, g: 0.7, w: 'tri', fn: u => k * (a + (b - a) * Math.sin(Math.PI * u / d)) * (1 + 0.03 * Math.sin(TAU * 48 * u)), sh: x => Math.sin(Math.PI * clamp(x)) ** 0.5 }); s(0, 0.11, 1100, 1900); s(0.15, 0.15, 1300, 900); nz(o, r, { d: 0.3, g: 0.07, f: 3500, m: 'bp', a: 0.03 }); return o; },
  laugh: (r, v) => { const p = [[250, 9, 1.18, 0.125], [150, 7, 0.86, 0.17], [390, 11, 1.38, 0.098], [205, 8, 1.05, 0.145]][v & 3], l = laughV(r, ...p), o = mk(l.length / VSR + 0.35); mixAt(o, l, 0, 1); return room(o, 0.4, 1.2, 0.75); },
  bounce: r => { const o = mk(0.3), k = 0.95 + r() * 0.1; tn(o, { d: 0.17, g: 1.2, f: 210 * k, to: 82 * k, k: 0.022 }); tn(o, { d: 0.1, g: 0.3, f: 470 * k, to: 400 * k }); tn(o, { d: 0.06, g: 0.13, f: 930 * k }); nz(o, r, { d: 0.018, g: 0.9, f: 1900, to: 700 }); return room(o, 0.2, 1, 0.6); },
  rim: r => { const o = mk(0.95), k = 0.96 + r() * 0.08; metal(o, 0, [388, 641, 1023, 1487, 2210, 3140].map(f => f * k), 0.75, 0.6); metal(o, 0.002, [392, 655].map(f => f * k), 0.6, 0.35); nz(o, r, { d: 0.02, g: 1, f: 2500, m: 'bp' }); tn(o, { d: 0.12, g: 0.8, f: 200, to: 95 }); for (let i = 0; i < 5; i++) metal(o, 0.07 + i * 0.045, [1023 * k, 2210 * k], 0.06, 0.12 / (i + 1)); return o; },
  swish: r => { const o = mk(0.55); const h = (t, d, g, f, to) => nz(o, r, { t, d, g, f, to, q: 0.9, m: 'bp', sh: x => Math.sin(Math.PI * Math.min(1, Math.pow(x, 0.45))) ** 2 }); h(0, 0.2, 1, 6200, 3000); h(0.09, 0.3, 0.8, 4200, 1700); nz(o, r, { t: 0.11, d: 0.03, g: 0.7, f: 2400, q: 1.4, m: 'bp' }); for (let i = 0; i < 6; i++) nz(o, r, { t: 0.13 + i * 0.035, d: 0.014, g: 0.25 / (i + 1), f: 3600, q: 3, m: 'bp' }); return o; },
  dunk: r => {
    const o = mk(1.5); nz(o, r, { d: 0.1, g: 1.4, f: 5000, to: 250 }); tn(o, { d: 0.5, g: 1.7, f: 190, to: 38, k: 0.06 }); drive(o, 2.8); metal(o, 0, [262, 388, 641, 1023, 1487, 2210], 1, 0.5);
    for (let i = 0; i < 9; i++) metal(o, 0.1 + i * (0.05 + i * 0.004), [600 + r() * 90, 1450, 2300], 0.07, 0.26 * Math.pow(0.8, i)); nz(o, r, { t: 0.1, d: 0.3, g: 0.35, f: 4500, to: 2000, m: 'bp', a: 0.03 }); return room(o, 0.4, 1.4, 0.8);
  },
  buzzer: r => { const o = mk(1.35), h = (x, u) => Math.min(1, u / 0.012) * clamp((1 - x) * 14); for (const f of [185, 233.5, 277.6, 371, 93]) for (const c of [1, 1.007]) tn(o, { d: 1.05, g: 0.3, w: 'saw', f: f * c, sh: h }); drive(o, 1.6); filt(o, 'lp', 3800); return room(o, 0.5, 1.5, 0.8); },
  whistle: r => { const o = mk(0.75), b = (t, d) => { tn(o, { t, d, g: 0.6, fn: u => 2350 + 130 * Math.sin(TAU * 37 * u), sh: (x, u) => Math.min(1, u / 0.012) * clamp((1 - x) * 9) * (0.72 + 0.28 * Math.sin(TAU * 37 * u + 1)) }); tn(o, { t, d, g: 0.3, fn: u => 2790 + 90 * Math.sin(TAU * 37 * u), sh: x => clamp((1 - x) * 9) * clamp(x * 30) }); nz(o, r, { t, d, g: 0.4, f: 3000, q: 2, m: 'bp', sh: x => clamp((1 - x) * 9) * clamp(x * 30) }); }; b(0, 0.14); b(0.2, 0.46); return o; },
  pickup: () => { const o = mk(0.42); [440, 554.4, 659.3, 987.8].forEach((f, i) => { tn(o, { t: i * 0.045, d: 0.2, g: 0.5, f, w: 'tri' }); tn(o, { t: i * 0.045, d: 0.12, g: 0.15, f: f * 2 }); }); return o; },
  token: () => { const o = mk(0.75); bell(o, 0, 1318.5, 0.25, 0.5); bell(o, 0.055, 1760, 0.3, 0.55); bell(o, 0.11, 2217.5, 0.55, 0.6); return o; },
  buy: r => { const o = mk(1.1); clack(o, r, 0, 0.8, 0.8); nz(o, r, { t: 0.05, d: 0.12, g: 0.5, f: 1200, to: 2600, m: 'bp', a: 0.04 }); clack(o, r, 0.16, 1, 0.7); bell(o, 0.19, 2093, 0.8, 0.7); bell(o, 0.195, 2637, 0.7, 0.45); for (let i = 0; i < 8; i++) bell(o, 0.3 + r() * 0.35, 3000 + r() * 2500, 0.1, 0.1); return o; },
  denied: () => { const o = mk(0.42), h = (x, u) => Math.min(1, u / 0.005) * clamp((1 - x) * 8); tn(o, { d: 0.14, g: 0.5, f: 185, w: 'sq', sh: h }); tn(o, { t: 0.17, d: 0.23, g: 0.5, f: 131, w: 'sq', sh: h }); return filt(o, 'lp', 1800); },
  streak: r => { const o = mk(1.15); [62, 65, 69, 74].forEach((m, i) => brass(o, i * 0.085, m, 0.1, 0.4)); for (const m of [62, 69, 74, 78, 81]) brass(o, 0.34, m, 0.6, 0.28); filt(o, 'lp', 5200); tn(o, { t: 0.34, d: 0.4, g: 0.9, f: 160, to: 48 }); nz(o, r, { t: 0.34, d: 0.7, g: 0.3, f: 5000, m: 'hp' }); return room(o, 0.35, 1.2); },
  hurt: r => { const o = mk(0.45); tn(o, { d: 0.16, g: 1, f: 170, to: 55 }); nz(o, r, { d: 0.05, g: 0.8, f: 1100, m: 'bp' }); mixAt(o, renderVoice([{ t: 0, d: 0.24, f: 175 + r() * 40, c: '', v: 'uh', sc: 4, bend: x => 3 - 8 * x }], { breath: 0.2, rough: 0.25, vibD: 0, seed: (r() * 1e5) | 0 }), 0.01, 0.9); return o; },
  death: r => { const o = mk(2.6); sad(o, 0.12, 58, 0.36); sad(o, 0.5, 57, 0.36); sad(o, 0.88, 56, 0.36); sad(o, 1.26, 55, 1.15, true); const L = o.slice(), F = new SVF('bp', 2.2); for (let i = 0; i < o.length; i++) { if (!(i & 15)) { const u = i / SR; F.f(650 + 500 * Math.sin(TAU * (u < 1.26 ? 2.63 : 5.5) * (u - 0.12))); } o[i] = F.p(L[i]) * 1.6 + L[i] * 0.18; } tn(o, { d: 0.45, g: 1, f: 140, to: 36 }); nz(o, r, { d: 0.25, g: 0.8, f: 2500, to: 150 }); return room(o, 0.4, 1.3); },
  step: r => { const o = mk(0.11); nz(o, r, { d: 0.05, g: 0.7, f: 700 + r() * 500, to: 260 }); tn(o, { d: 0.05, g: 0.6, f: 130 + r() * 30, to: 70 }); if (r() < 0.4) tn(o, { t: 0.015, d: 0.05, g: 0.05, f: 2300, to: 2900, w: 'tri' }); return o; },
  jump: r => { const o = mk(0.3); nz(o, r, { d: 0.22, g: 0.5, f: 500, to: 2200, m: 'bp', a: 0.05 }); tn(o, { d: 0.18, g: 0.35, fn: u => 180 + 1500 * u, w: 'tri' }); return o; },
  land: r => { const o = mk(0.26); tn(o, { d: 0.16, g: 1, f: 150, to: 48 }); nz(o, r, { d: 0.08, g: 0.7, f: 1300, to: 250 }); tn(o, { t: 0.03, d: 0.06, g: 0.06, f: 2100, to: 2700, w: 'tri' }); return o; },
  pie: r => { const o = mk(0.7); nz(o, r, { d: 0.09, g: 1.4, f: 1500, to: 300 }); tn(o, { d: 0.12, g: 0.9, f: 260, to: 70 }); for (let i = 0; i < 14; i++) { const t = 0.03 + r() * r() * 0.5, f = 300 + r() * 700; tn(o, { t, d: 0.05, g: 0.34 * (1 - t), fn: u => f * (1 + 14 * u) }); nz(o, r, { t, d: 0.03, g: 0.3 * (1 - t), f: f * 2, q: 3, m: 'bp' }); } return o; },
  charge: () => { const o = mk(1.05); tn(o, { d: 1, g: 0.3, w: 'saw', fn: u => 110 * Math.pow(2, 3 * u), sh: x => clamp(x * 8) * clamp((1 - x) * 20) * (0.4 + 0.6 * x) }); tn(o, { d: 1, g: 0.5, fn: u => 220 * Math.pow(2, 3 * u) * (1 + 0.02 * Math.sin(TAU * (6 + 22 * u) * u)), sh: x => clamp(x * 8) * clamp((1 - x) * 20) * (0.4 + 0.6 * x) }); return filt(o, 'lp', 4200); },
  perfect: r => { const o = mk(1.3); [76, 80, 83, 88, 92, 95].forEach((m, i) => bell(o, i * 0.04, mtof(m), 0.9, 0.4)); nz(o, r, { d: 0.8, g: 0.12, f: 8000, m: 'hp', a: 0.1 }); for (const m of [64, 71, 76]) tn(o, { t: 0.1, d: 0.8, g: 0.2, f: mtof(m), w: 'tri' }); return o; },
  crowd: r => { const o = mk(3), sw = x => clamp(x * 7) * Math.pow(1 - x, 0.8); nz(o, r, { d: 2.8, g: 1, f: 1000, q: 0.9, m: 'bp', sh: sw }); nz(o, r, { d: 2.8, g: 0.7, f: 2100, q: 1, m: 'bp', sh: sw }); shout(o, r, 0, 12, 'a', 250, 1.7, 0.4, { j: 0.5, sp: 0.9, bend: x => 4 * x - 7 * x * x }); shout(o, r, 0.1, 3, 'u', 540, 1, 0.3, { j: 0.6, bend: x => 7 * x }); for (let i = 0; i < 110; i++) nz(o, r, { t: 0.1 + r() * 2.5, d: 0.012, g: 0.4 * r(), f: 1200 + r() * 1200, q: 1.5, m: 'bp' }); return room(o, 0.5, 1.6, 0.8); },
  boo: r => { const o = mk(2.4); shout(o, r, 0, 13, 'u', 150, 1.6, 0.6, { c: 'v', j: 0.35, sp: 0.55, bend: x => 1 - 5 * x }); nz(o, r, { d: 2.2, g: 0.35, f: 420, q: 1, m: 'bp', sh: x => clamp(x * 5) * (1 - x) }); return room(o, 0.5, 1.6, 0.8); },
  horn: () => { const o = mk(1.7), b = (t, d) => { for (const f of [466, 587, 698, 233]) for (const c of [1, 1.009]) tn(o, { t, d, g: 0.24, w: 'saw', fn: u => f * c * (1 - 0.12 * Math.exp(-u / 0.02) - (u > d - 0.08 ? (u - d + 0.08) * 1.6 : 0)), sh: (x, u) => Math.min(1, u / 0.01) * clamp((1 - x) * 12) }); }; b(0, 0.13); b(0.19, 0.13); b(0.38, 0.9); drive(o, 1.7); filt(o, 'lp', 5500); return room(o, 0.3, 1.2); },
  slowmo_in: r => { const o = mk(1); tn(o, { d: 0.95, g: 0.5, w: 'saw', fn: u => 420 * Math.exp(-u * 3) + 34, sh: x => 1 - x }); tn(o, { d: 0.95, g: 0.9, fn: u => 260 * Math.exp(-u * 3.4) + 32, sh: x => 1 - x }); nz(o, r, { d: 0.9, g: 0.5, f: 5000, to: 160, q: 1.2, m: 'bp', sh: x => 1 - x }); filt(o, 'lp', 2600); return room(o, 0.4, 1.5); },
  slowmo_out: r => { const o = mk(0.7), s = x => x * x * clamp((1 - x) * 14); tn(o, { d: 0.55, g: 0.5, w: 'saw', fn: u => 40 * Math.exp(u * 4.6), sh: s }); tn(o, { d: 0.55, g: 0.8, fn: u => 50 * Math.exp(u * 4), sh: s }); nz(o, r, { d: 0.55, g: 0.8, f: 200, to: 6000, q: 1, m: 'bp', sh: s }); tn(o, { t: 0.54, d: 0.12, g: 0.6, f: 180, to: 60 }); return filt(o, 'lp', 5000); },
  duck: (r, v) => { const o = mk(0.75), n = 2 + (v % 2); for (let i = 0; i < n; i++) mixAt(o, renderVoice([{ t: 0, d: 0.15, f: 235 * (1 - i * 0.04), c: '', v: 'ae', sc: 5, bend: x => 3 - 7 * x }], { tract: 1.42, rough: 0.5, jit: 0.05, breath: 0.2, vibD: 0, oq: 0.32, seed: 3 + i + v }), i * 0.21, 1); const a = filt(o.slice(), 'bp', 1450, 2); for (let i = 0; i < o.length; i++) o[i] = o[i] * 0.5 + a[i] * 1.2; return drive(o, 2.5); },
  moo: r => { const o = mk(1.9); mixAt(o, renderVoice([{ t: 0.02, d: 1.5, f: 128 + r() * 14, c: 'm', v: 'mu', sc: 3, bend: x => 5 * Math.sin(Math.PI * Math.min(1, x * 1.15)) - 3 * x }], { tract: 0.72, rough: 0.22, jit: 0.015, breath: 0.12, vibR: 6, vibD: 14, oq: 0.5, seed: 9 }), 0, 1); drive(norm(o), 1.8); return room(o, 0.3, 1.4); },
  goose: (r, v) => { const o = mk(0.95), h = (t, d, f) => mixAt(o, renderVoice([{ t: 0, d, f, c: '', v: 'ao', sc: 7, bend: x => 4 * Math.sin(Math.PI * x) - 4 * x }], { tract: 1.12, rough: 0.45, jit: 0.03, breath: 0.2, vibD: 0, oq: 0.3, seed: 2 + v }), t, 1); h(0, 0.3, 330); h(0.4, 0.36, 300); return room(drive(norm(o), 2.2), 0.25); },
  unlock: r => { const o = mk(2.1); [[0, 67], [0.13, 67], [0.26, 71], [0.39, 74]].forEach(([t, m]) => { brass(o, t, m, 0.13, 0.4); brass(o, t, m - 12, 0.13, 0.25); }); for (const m of [55, 67, 71, 74, 79, 83]) brass(o, 0.56, m, 1.1, 0.27); filt(o, 'lp', 5200); tn(o, { t: 0.56, d: 0.5, g: 0.9, f: 150, to: 44 }); nz(o, r, { t: 0.56, d: 1.2, g: 0.3, f: 4500, m: 'hp' }); [91, 95, 98, 103].forEach((m, i) => bell(o, 0.6 + i * 0.08, mtof(m), 0.8, 0.25)); return room(o, 0.4, 1.4); },
  click: r => { const o = mk(0.06); tn(o, { d: 0.03, g: 0.8, f: 1700, to: 900, k: 0.008 }); nz(o, r, { d: 0.008, g: 0.6, f: 4000, m: 'bp' }); return o; },
  glass: r => { const o = mk(1.3); nz(o, r, { d: 0.06, g: 1.2, f: 3500, m: 'hp' }); for (let i = 0; i < 46; i++) { const t = i < 12 ? r() * 0.02 : r() * r() * 0.9, f = 2200 + r() * 6500; tn(o, { t, d: 0.05 + r() * 0.22, g: 0.3 * (1 - t) * r(), f, a: 0.0005 }); } for (let i = 0; i < 14; i++) nz(o, r, { t: 0.1 + r() * 0.8, d: 0.02, g: 0.25 * r(), f: 5000, m: 'hp' }); return o; },
  boing: r => { const o = mk(0.95), k = 0.92 + r() * 0.16; for (const c of [1, 2.02]) tn(o, { d: 0.85, g: 0.6 / c, w: c === 1 ? 'tri' : 'sin', fn: u => k * c * (150 + 190 * Math.exp(-u * 2)) * (1 + 0.42 * Math.exp(-u * 3.2) * Math.sin(TAU * (17 - 6 * u) * u)) }); tn(o, { d: 0.05, g: 0.6, f: 700, to: 200 }); return o; },
  zamboni: r => { const o = mk(2.6), s = x => clamp(x * 6) * clamp((1 - x) * 5); tn(o, { d: 2.5, g: 0.7, w: 'saw', fn: u => 44 + 7 * Math.sin(u * 2.4), sh: x => s(x) }); tn(o, { d: 2.5, g: 0.5, w: 'sq', fn: u => 88 + 14 * Math.sin(u * 2.4), sh: (x, u) => s(x) * (0.5 + 0.5 * Math.sin(TAU * 22 * u)) }); nz(o, r, { d: 2.5, g: 0.6, f: 420, sh: (x, u) => s(x) * (0.4 + 0.6 * Math.abs(Math.sin(TAU * 11 * u))) }); drive(o, 2); filt(o, 'lp', 1300); for (const t of [0.35, 0.95, 1.55]) tn(o, { t, d: 0.3, g: 0.35, f: 1040, w: 'tri', sh: x => clamp(x * 30) * clamp((1 - x) * 30) }); return o; },
  thunder: r => { const o = mk(3.8); for (let i = 0; i < 12; i++) nz(o, r, { t: r() * 0.3, d: 0.05 + r() * 0.08, g: 1.3 * r(), f: 4500, to: 500 }); nz(o, r, { t: 0.04, d: 1, g: 1.6, f: 3000, to: 110, a: 0.02 }); const a = r() * 6; nz(o, r, { t: 0.1, d: 3.5, g: 3, f: 260, to: 60, sh: (x, u) => clamp(x * 9) * Math.exp(-2.6 * x) * (0.55 + 0.45 * Math.sin(5 * u + a) * Math.sin(8.3 * u)) }); tn(o, { t: 0.03, d: 1.4, g: 1, f: 90, to: 28, k: 0.2 }); drive(o, 1.7); return room(o, 0.5, 1.6, 0.84); },
  ping: () => { const o = mk(0.24); bell(o, 0, 1568, 0.22, 0.6); bell(o, 0.025, 2349, 0.18, 0.35); return o; },
  shove: r => { const o = mk(0.24); tn(o, { d: 0.12, g: 1.1, f: 210, to: 56, k: 0.03 }); nz(o, r, { d: 0.15, g: 0.8, f: 1400, to: 420, m: 'bp', q: 1.1 }); return drive(o, 1.8); },
  pa_chip: () => { const o = mk(0.2); brass(o, 0, 79, 0.075, 0.45); brass(o, 0.08, 84, 0.1, 0.5); return filt(o, 'bp', 1400, 1.1); },
  pa_barb: () => { const o = mk(0.22); tn(o, { t: 0, d: 0.08, g: 0.5, w: 'saw', f: 622, to: 587 }); tn(o, { t: 0.085, d: 0.11, g: 0.5, w: 'saw', f: 494, to: 440 }); return filt(o, 'bp', 1100, 1.5); },
  pa_bubbe: () => { const o = mk(0.22); tn(o, { t: 0, d: 0.09, g: 0.45, fn: u => 1680 + 90 * Math.sin(TAU * 32 * u) }); bell(o, 0.07, 1397, 0.14, 0.42); return o; },
  clutch_tick: r => { const o = mk(0.18); tn(o, { d: 0.11, g: 1.1, f: 96, to: 42, k: 0.025 }); clack(o, r, 0.008, 0.5, 1.5); return o; },
  pyro: r => { const o = mk(1.1); tn(o, { d: 0.38, g: 0.36, w: 'sin', fn: u => 620 + 2600 * u * u, sh: x => clamp(x * 8) * clamp((1 - x) * 2.5) }); nz(o, r, { t: 0.36, d: 0.55, g: 1.2, f: 3800, to: 220, a: 0.005 }); tn(o, { t: 0.36, d: 0.38, g: 0.9, f: 150, to: 42, k: 0.08 }); for (let i = 0; i < 16; i++) nz(o, r, { t: 0.42 + r() * 0.55, d: 0.018 + r() * 0.025, g: 0.4 * r(), f: 2800 + r() * 4400, q: 3, m: 'bp' }); return room(o, 0.4, 1.3, 0.72); },
  rank_up: () => { const o = mk(0.65); [64, 68, 71, 76].forEach((m, i) => brass(o, i * 0.065, m, 0.22, 0.38)); bell(o, 0.2, mtof(88), 0.4, 0.38); return room(o, 0.28, 1.1); },
  showtime: r => { const o = mk(1.45); [60, 64, 67, 72, 76].forEach((m, i) => brass(o, i * 0.055, m, 0.9, 0.34)); [72, 76, 79, 84, 88].forEach((m, i) => bell(o, 0.26 + i * 0.04, mtof(m), 0.95, 0.36)); tn(o, { t: 0.25, d: 0.45, g: 0.8, f: 140, to: 44 }); nz(o, r, { t: 0.25, d: 0.9, g: 0.28, f: 5200, m: 'hp' }); return room(o, 0.45, 1.4, 0.78); },
  stamp: r => { const o = mk(0.32); tn(o, { d: 0.16, g: 1.4, f: 145, to: 38, k: 0.028 }); nz(o, r, { d: 0.05, g: 1.1, f: 1900, to: 420, m: 'bp' }); clack(o, r, 0.012, 0.7, 0.7); return drive(o, 2.1); },
  oop: r => { const o = mk(0.45); tn(o, { d: 0.36, g: 0.6, w: 'tri', fn: u => 280 + 880 * u * (1.2 - u * 0.4) }); nz(o, r, { d: 0.28, g: 0.55, f: 700, to: 3200, m: 'bp', q: 1.2, a: 0.04 }); bell(o, 0.18, 1318, 0.22, 0.32); return o; },
};
export const SFX_NAMES = Object.keys(FX);
const LEVEL = { pistol: 0.72, smg: 0.55, shotgun: 0.92, rail: 0.85, launcher: 0.8, explosion: 1, reload: 0.42, empty: 0.35, swap: 0.3, hit: 0.5, headshot: 0.62, kill: 0.62, honk: 0.5, squeak: 0.32, laugh: 0.6, bounce: 0.55, rim: 0.55, swish: 0.7, dunk: 0.95, buzzer: 0.55, whistle: 0.35, pickup: 0.4, token: 0.38, buy: 0.5, denied: 0.4, streak: 0.55, hurt: 0.6, death: 0.7, step: 0.22, jump: 0.3, land: 0.42, pie: 0.65, charge: 0.4, perfect: 0.45, crowd: 0.6, boo: 0.55, horn: 0.5, slowmo_in: 0.6, slowmo_out: 0.55, duck: 0.5, moo: 0.6, goose: 0.55, unlock: 0.6, click: 0.3, glass: 0.5, boing: 0.5, zamboni: 0.55, thunder: 0.9, ping: 0.36, shove: 0.58, pa_chip: 0.28, pa_barb: 0.28, pa_bubbe: 0.3, clutch_tick: 0.42, pyro: 0.48, rank_up: 0.52, showtime: 0.62, stamp: 0.68, oop: 0.48 };
const VARS = { pistol: 3, smg: 4, shotgun: 3, rail: 2, explosion: 3, hit: 4, honk: 4, squeak: 3, laugh: 4, bounce: 3, rim: 3, step: 5, hurt: 3, duck: 2, goose: 2, boing: 2, glass: 2, land: 2, pie: 3, crowd: 2, kill: 2 };
const JIT = { pistol: 0.04, smg: 0.05, shotgun: 0.04, explosion: 0.1, hit: 0.1, honk: 0.1, squeak: 0.12, laugh: 0.08, bounce: 0.05, rim: 0.04, step: 0.1, boing: 0.08, pie: 0.08, duck: 0.08, goose: 0.06, headshot: 0.02, moo: 0.05 };
const PUMP = { shotgun: 0.7, explosion: 0.4, dunk: 0.45, rail: 0.6, buzzer: 0.5, thunder: 0.55, death: 0.3, unlock: 0.5, launcher: 0.75 };

/* ------------------------------------------------------------------ drum kit and plucked / struck instruments */
const KIT = {
  kick: r => { const o = mk(0.32); nz(o, r, { d: 0.006, g: 0.7, f: 3500 }); tn(o, { d: 0.28, g: 1.4, f: 190, to: 47, k: 0.028 }); return drive(o, 2); },
  snare: r => { const o = mk(0.3); tn(o, { d: 0.11, g: 0.9, f: 290, to: 175, k: 0.015 }); nz(o, r, { d: 0.2, g: 0.9, f: 1900, m: 'hp' }); nz(o, r, { d: 0.05, g: 0.8, f: 3500, m: 'bp' }); return drive(o, 1.8); },
  gsnare: r => { const o = mk(0.42); tn(o, { d: 0.16, g: 1, f: 250, to: 150, k: 0.02 }); nz(o, r, { d: 0.3, g: 1, f: 1400, m: 'hp' }); room(o, 1.5, 1.3, 0.8); for (let i = 0; i < o.length; i++) o[i] *= i / SR < 0.24 ? 1 : Math.exp(-(i / SR - 0.24) * 60); return drive(o, 1.6); },
  clap: r => { const o = mk(0.3); [0, 0.011, 0.021, 0.03].forEach((t, i) => nz(o, r, { t, d: i === 3 ? 0.17 : 0.018, g: 0.9, f: 1500, q: 1.3, m: 'bp' })); return o; },
  hands: r => { const o = mk(0.28); for (let i = 0; i < 9; i++) nz(o, r, { t: r() * 0.026, d: 0.035 + r() * 0.05, g: 0.5 + r() * 0.5, f: 900 + r() * 1300, q: 1.8, m: 'bp', a: 0.0008 }); return room(o, 0.3, 0.8); },
  hat: r => { const o = mk(0.07); nz(o, r, { d: 0.05, g: 1, f: 7500, m: 'hp' }); return o; },
  ohat: r => { const o = mk(0.34); nz(o, r, { d: 0.3, g: 1, f: 6500, m: 'hp' }); metal(o, 0, [5400, 7900, 9100], 0.2, 0.15); return o; },
  crash: r => { const o = mk(1.7); nz(o, r, { d: 1.6, g: 1, f: 4200, m: 'hp' }); metal(o, 0, [3150, 4870, 6230, 7990], 1, 0.12); return o; },
  tom: r => { const o = mk(0.4); tn(o, { d: 0.36, g: 1.2, f: 210, to: 92, k: 0.05 }); nz(o, r, { d: 0.03, g: 0.4, f: 1800 }); return drive(o, 1.6); },
  rimc: r => { const o = mk(0.07); tn(o, { d: 0.04, g: 0.9, f: 1700 }); tn(o, { d: 0.03, g: 0.7, f: 820 }); return o; },
  shaker: r => { const o = mk(0.09); nz(o, r, { d: 0.05, g: 1, f: 6200, q: 1, m: 'bp', a: 0.018 }); return o; },
  tamb: r => { const o = mk(0.22); nz(o, r, { d: 0.12, g: 0.6, f: 8000, m: 'hp' }); metal(o, 0, [6100, 7300, 8800, 10100], 0.18, 0.25); return o; },
  sleigh: r => { const o = mk(0.26); for (let i = 0; i < 12; i++) metal(o, r() * 0.035, [4300 + r() * 3800, 7200 + r() * 2500], 0.12 + r() * 0.1, 0.16); nz(o, r, { d: 0.05, g: 0.1, f: 7000, m: 'hp' }); return o; },
  brush: r => { const o = mk(0.22); nz(o, r, { d: 0.16, g: 0.7, f: 3200, q: 0.6, m: 'bp', a: 0.02 }); return o; },
  cowbell: () => { const o = mk(0.25); tn(o, { d: 0.2, g: 0.5, f: 562, w: 'sq' }); tn(o, { d: 0.2, g: 0.5, f: 845, w: 'sq' }); return filt(o, 'bp', 1200, 1.2); },
  wood: () => { const o = mk(0.1); tn(o, { d: 0.07, g: 1, f: 920, to: 880 }); tn(o, { d: 0.03, g: 0.4, f: 2400 }); return o; },
  hey: r => { const o = mk(0.6); shout(o, r, 0, 7, 'ey', 215, 0.3, 0.6, { j: 0.025, sp: 0.45, bend: x => 2 - 6 * x * x }); return room(o, 0.5, 1.3); },
  oompf: r => { const o = mk(0.3); tn(o, { d: 0.25, g: 1, f: 88, to: 55 }); return o; },
};
// Karplus-Strong string; returns data plus its true period so playback can be tuned exactly
function string(m, { br = 0.5, dec = 0.996, len = 1.2, pick = 0.2, dr = 0, chord = [0], seed = 3 }) {
  const out = mk(len), r = rng(seed + m);
  for (const iv of chord) {
    const f = mtof(m + iv), P = SR / f, N = Math.floor(P - 0.5), fr = P - N, b = new Float32Array(N), damp = Math.pow(dec, 220 / f);
    let z = 0; for (let i = 0; i < N; i++) { z += (r() * 2 - 1 - z) * (0.25 + br * 0.75); b[i] = z; }
    const c = b.slice(), pk = Math.max(1, (N * pick) | 0); for (let i = 0; i < N; i++) b[i] = c[i] - c[(i + pk) % N] * 0.7;
    // fractional averaging filter: total loop delay = N + fr (0.5..1.5) samples
    let p = 0, x1 = 0, x2 = 0; const w1 = fr <= 1 ? fr : 2 - fr, w0 = fr <= 1 ? 1 - fr : 0, w2 = fr <= 1 ? 0 : fr - 1;
    for (let i = 0; i < out.length; i++) { const x = b[p]; out[i] += x; b[p] = damp * (w0 * x + w1 * x1 + w2 * x2); x2 = x1; x1 = x; if (++p >= N) p = 0; }
  }
  if (dr) { norm(out, 1); drive(out, dr); filt(out, 'lp', 3400); filt(out, 'hp', 75); }
  return norm(out);
}
const PLUCK = {
  uke: m => string(m, { br: 0.45, dec: 0.988, len: 0.9, pick: 0.35 }), guitar: m => string(m, { br: 0.7, dec: 0.996, len: 1.6, pick: 0.15 }),
  twang: m => { const o = string(m, { br: 1, dec: 0.997, len: 1.8, pick: 0.08 }); for (let i = 0; i < o.length; i++) o[i] *= 0.78 + 0.22 * Math.sin(TAU * 5.6 * i / SR); return o; },
  banjo: m => string(m, { br: 1, dec: 0.984, len: 0.7, pick: 0.1 }), upright: m => { const o = string(m, { br: 0.12, dec: 0.99, len: 1.1, pick: 0.3 }); tn(o, { d: 0.7, g: 0.6, f: mtof(m) }); return norm(o); },
  harp: m => string(m, { br: 0.3, dec: 0.998, len: 2.2, pick: 0.45 }), pizz: m => string(m, { br: 0.25, dec: 0.96, len: 0.5, pick: 0.3 }),
  chug: m => string(m, { br: 0.55, dec: 0.93, len: 0.26, pick: 0.12, dr: 7, chord: [0, 7, 12] }), power: m => string(m, { br: 0.8, dec: 0.9985, len: 2, pick: 0.12, dr: 9, chord: [0, 7, 12] }),
  bell: m => { const o = mk(1.6); bell(o, 0, mtof(m), 1.5, 0.6); return norm(o); }, box: m => { const o = mk(1.2), f = mtof(m); tn(o, { d: 1.1, g: 1, f }); tn(o, { d: 0.4, g: 0.35, f: f * 3.01 }); tn(o, { d: 0.08, g: 0.3, f: f * 6.2 }); return norm(o); },
  vibes: m => { const o = mk(2), f = mtof(m); tn(o, { d: 1.9, g: 1, f, sh: (x, u) => Math.exp(-3 * x) * (0.8 + 0.2 * Math.sin(TAU * 5 * u)) }); tn(o, { d: 0.5, g: 0.25, f: f * 4 }); tn(o, { d: 0.05, g: 0.2, f: f * 9.6 }); return norm(o); },
  marimba: m => { const o = mk(0.6), f = mtof(m); tn(o, { d: 0.5, g: 1, f }); tn(o, { d: 0.12, g: 0.35, f: f * 3.93 }); return norm(o); },
  ep: m => { const o = mk(1.9), f = mtof(m); let p = 0; for (let i = 0; i < o.length; i++) { const u = i / SR; p += f / SR; o[i] = Math.sin(TAU * p + 1.3 * Math.exp(-u * 4) * Math.sin(TAU * p) + 0.35 * Math.exp(-u * 14) * Math.sin(TAU * p * 13)) * Math.exp(-u * 2.2) * Math.min(1, u / 0.003); } return norm(o); },
};
// sustained instruments, played live with oscillators
const WT = {
  clar: [1, 0.06, 0.62, 0.05, 0.34, 0.05, 0.2, 0.06, 0.12, 0.05, 0.06, 0.03], reed: [1, 0.8, 0.62, 0.55, 0.42, 0.3, 0.26, 0.18, 0.14, 0.1, 0.08, 0.05],
  calli: [1, 0.42, 0.1, 0.16, 0.03, 0.05], organ: [1, 0.8, 0.7, 0.5, 0.1, 0.45, 0, 0.4], tuba: [1, 0.7, 0.42, 0.22, 0.1, 0.05], str: [1, 0.55, 0.38, 0.3, 0.22, 0.17, 0.13, 0.1, 0.08, 0.06], flute: [1, 0.2, 0.06, 0.02],
};
const SYN = {
  clar: { w: 'clar', a: 0.022, r: 0.05, vib: 5.4, vd: 16, cut: 4200, v: 0.32, ch: 'rev', scoop: -60 },
  acc: { w: 'reed', det: [-7, 7], a: 0.018, r: 0.045, cut: 3600, v: 0.1, ch: 'rev' },
  calli: { w: 'calli', det: [0, 9], a: 0.012, r: 0.05, vib: 6.2, vd: 14, v: 0.2, ch: 'rev', chiff: 1 },
  tuba: { w: 'tuba', a: 0.015, r: 0.05, cut: 1100, v: 0.5, ch: 'dry', s: 0.7, d: 0.15 },
  sbass: { w: 'sawtooth', sub: 1, a: 0.003, r: 0.03, cut: 420, env: 2200, ed: 0.09, q: 5, v: 0.34, ch: 'dry' },
  reese: { w: 'sawtooth', det: [-16, 0, 14], a: 0.005, r: 0.04, cut: 520, env: 900, ed: 0.2, q: 2, v: 0.22, ch: 'dry' },
  lead: { w: 'sawtooth', det: [-9, 8], a: 0.008, r: 0.08, cut: 2600, env: 2600, ed: 0.18, q: 1.5, vib: 5.5, vd: 12, v: 0.15, ch: 'dly' },
  sq: { w: 'square', det: [-5, 6], a: 0.004, r: 0.05, cut: 3000, v: 0.09, ch: 'dly' },
  arp: { w: 'sawtooth', a: 0.003, r: 0.05, cut: 900, env: 3200, ed: 0.08, q: 4, s: 0.35, d: 0.08, v: 0.13, ch: 'dly' },
  pad: { w: 'sawtooth', det: [-11, 10], a: 0.25, r: 0.5, cut: 1100, v: 0.05, ch: 'rev' },
  spad: { w: 'triangle', det: [-8, 8], a: 0.6, r: 0.9, v: 0.1, ch: 'rev' },
  brass: { w: 'sawtooth', det: [-5, 5], a: 0.025, r: 0.06, cut: 900, env: 3400, ed: 0.3, vib: 5.2, vd: 8, v: 0.15, ch: 'rev' },
  trp: { w: 'sawtooth', a: 0.018, r: 0.05, cut: 1800, env: 3400, ed: 0.25, vib: 5.8, vd: 16, v: 0.2, ch: 'rev', scoop: -50 },
  organ: { w: 'organ', a: 0.01, r: 0.06, vib: 6, vd: 9, v: 0.12, ch: 'rev' },
  str: { w: 'str', det: [-8, 7], a: 0.09, r: 0.2, vib: 5.3, vd: 12, cut: 3200, v: 0.09, ch: 'rev' },
  steel: { w: 'triangle', det: [-3, 3], a: 0.03, r: 0.25, vib: 5.6, vd: 24, cut: 3400, v: 0.24, ch: 'rev', scoop: -180, st: 0.09 },
  ther: { w: 'sine', a: 0.09, r: 0.25, vib: 5.8, vd: 34, v: 0.3, ch: 'dly', scoop: -250, st: 0.07 },
  whis: { w: 'sine', a: 0.03, r: 0.07, vib: 5.2, vd: 24, v: 0.24, ch: 'dly', scoop: -80, chiff: 1 },
  flute: { w: 'flute', a: 0.03, r: 0.08, vib: 5, vd: 14, v: 0.24, ch: 'rev', chiff: 1 },
};
const PLV = { uke: 0.36, guitar: 0.34, twang: 0.4, banjo: 0.32, upright: 0.6, harp: 0.34, pizz: 0.45, chug: 0.4, power: 0.32, bell: 0.2, box: 0.28, vibes: 0.32, marimba: 0.42, ep: 0.24 };
const PLCH = { twang: 'dly', bell: 'dly', box: 'rev', vibes: 'rev', harp: 'rev', power: 'rev', uke: 'rev', ep: 'rev' };
const DRV = { kick: 0.72, snare: 0.5, gsnare: 0.62, clap: 0.42, hands: 0.5, hat: 0.17, ohat: 0.18, crash: 0.28, tom: 0.5, rimc: 0.28, shaker: 0.2, tamb: 0.2, sleigh: 0.3, brush: 0.25, cowbell: 0.22, wood: 0.3, hey: 0.6, oompf: 0.6 };

/* ------------------------------------------------------------------ Player: one running piece of music */
// block-rate automation is plenty for vibrato and filter sweeps
const krate = p => { try { p.automationRate = 'k-rate'; } catch { /* optional */ } };
class Player {
  constructor(ga, bus, g = 1) {
    this.ga = ga; this.ctx = ga.ctx; this.bus = bus; this.live = new Set(); this.cap = ga.offline ? Infinity : 110; this.chs = {}; this.dead = false;
    this.out = this.ctx.createGain(); this.out.gain.value = g; this.out.connect(bus);
  }
  ch(name, pan = 0) {
    const k = name + '|' + pan; if (this.chs[k]) return this.chs[k];
    const c = this.ctx, g = c.createGain(); let e = g;
    if (pan && c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = pan; g.connect(e); }
    e.connect(this.out); const nodes = [g, e];
    if (name !== 'dry') { const s = c.createGain(); s.gain.value = 0.3; e.connect(s); s.connect(this.wet()); nodes.push(s); }
    if (name === 'dly') { const s = c.createGain(); s.gain.value = 0.28; e.connect(s); s.connect(this.dly()); nodes.push(s); }
    this.extra = (this.extra || []).concat(nodes); return (this.chs[k] = g);
  }
  wet() { if (!this._w) { const c = this.ctx, v = c.createConvolver(); v.buffer = this.ga.ir(2, 2.6); v.connect(this.out); this._w = v; } return this._w; }
  dly() {
    if (!this._d) { const c = this.ctx, d = c.createDelay(1.5), f = c.createGain(), l = c.createBiquadFilter(); d.delayTime.value = this.dt || 0.33; f.gain.value = 0.42; l.frequency.value = 2600; d.connect(l); l.connect(f); f.connect(d); l.connect(this.out); this._d = d; this._df = f; this._dl = l; }
    return this._d;
  }
  reg(src, nodes) { this.live.add(src); src.onended = () => { this.live.delete(src); for (const n of nodes) try { n.disconnect(); } catch { /* gone */ } }; }
  smp(b, t, { v = 1, rate = 1, ch = 'dry', pan = 0, d = 0 } = {}) {
    if (this.live.size > this.cap) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v;
    s.connect(g); g.connect(this.ch(ch, pan)); this.reg(s, [s, g]); s.start(t); if (d) { g.gain.setValueAtTime(v, t + d); g.gain.setTargetAtTime(0, t + d, 0.03); s.stop(t + d + 0.2); }
  }
  // play any instrument: drum name, pluck name or synth preset
  note(i, t, m, d, v = 1, o = {}) {
    if (KIT[i]) return this.smp(this.ga.buf('k:' + i, () => norm(KIT[i](rng(hash(i))))), t, { v: v * DRV[i], rate: o.rate || 1, ch: o.ch || (i === 'clap' || i === 'snare' ? 'rev' : 'dry'), pan: o.pan || 0 });
    if (PLUCK[i]) { const b = this.ga.buf('p:' + i + m, () => PLUCK[i](m)); return this.smp(b, t, { v: v * PLV[i], ch: o.ch || PLCH[i] || 'dry', pan: o.pan || 0, d: o.ring ? 0 : d }); }
    const S = SYN[i]; if (!S || this.live.size > this.cap) return;
    const c = this.ctx, f = mtof(m), end = t + d + S.r * 3, g = c.createGain(), ns = [g]; let head = g; const pk = v * S.v;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + Math.min(S.a, d * 0.6)); if (S.s) g.gain.setTargetAtTime(pk * S.s, t + S.a, S.d); g.gain.setTargetAtTime(0, t + Math.max(d, S.a), S.r * 0.5);
    g.connect(this.ch(o.ch || S.ch, o.pan || 0));
    if (S.cut) { const l = c.createBiquadFilter(); krate(l.frequency); l.Q.value = S.q || 0.5; const cu = Math.min(14000, S.cut * (o.br || 1)); l.frequency.setValueAtTime(cu + (S.env || 0) * (o.br || 1), t); if (S.env) l.frequency.setTargetAtTime(cu, t, S.ed); l.connect(g); head = l; ns.push(l); }
    let lg = null; if (S.vib && d > 0.18) { const l = c.createOscillator(); lg = c.createGain(); l.frequency.value = S.vib; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(S.vd, t + Math.min(0.35, d)); l.connect(lg); l.start(t); l.stop(end); ns.push(l, lg); }
    const det = S.det || [0], os = det.map(x => [f, x, S.w]); if (S.sub) os.push([f / 2, 0, 'square']);
    os.forEach(([fr, dt, w], k) => {
      const q = c.createOscillator(); krate(q.frequency); krate(q.detune); if (WT[w]) q.setPeriodicWave(this.ga.wave(w)); else q.type = w;
      q.frequency.setValueAtTime(o.from ? mtof(o.from) * fr / f : fr, t); if (o.from) q.frequency.exponentialRampToValueAtTime(fr, t + Math.min(0.12, d * 0.5));
      q.detune.value = dt; if (S.scoop && !o.from) { q.detune.setValueAtTime(dt + S.scoop, t); q.detune.linearRampToValueAtTime(dt, t + (S.st || 0.05)); } if (lg) lg.connect(q.detune);
      if (o.bend) q.frequency.exponentialRampToValueAtTime(fr * Math.pow(2, o.bend / 12), t + d);
      q.connect(head); q.start(t); q.stop(end); ns.push(q); if (!k) this.reg(q, ns); else { this.live.add(q); q.onended = () => this.live.delete(q); }
    });
    if (S.chiff) this.smp(this.ga.buf('chiff', () => { const b = mk(0.08); nz(b, rng(2), { d: 0.06, g: 1, f: 3200, m: 'bp', a: 0.008 }); return norm(b); }), t, { v: pk * 0.3, ch: 'dry' });
  }
  fade(sec) { const t = this.ctx.currentTime, g = this.out.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); } g.linearRampToValueAtTime(0.0001, t + sec); }
  kill(sec = 0.3) {
    if (this.dead) return; this.dead = true; this.fade(sec);
    setTimeout(() => { for (const s of this.live) try { s.stop(); } catch { /* not started */ } this.live.clear(); for (const n of [this.out, this._w, this._d, this._df, this._dl, ...(this.extra || [])]) try { n && n.disconnect(); } catch { /* gone */ } }, sec * 1000 + 60);
  }
}

/* ------------------------------------------------------------------ generative music */
const CH = { m: [0, 3, 7], M: [0, 4, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], M9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], o: [0, 3, 6], s: [0, 5, 7] };
const CELLS = [[3, 3, 2, 4, 4], [2, 2, 2, 2, 4, 4], [6, 2, 4, 4], [4, 2, 2, 4, 4], [3, 3, 3, 3, 4], [2, 1, 1, 4, 2, 2, 4], [4, 4, 8], [6, 6, 4], [1, 1, 2, 2, 2, 4, 4], [2, 4, 2, 4, 4]];
const LONG = [[8, 8], [12, 4], [6, 6, 4], [16], [8, 4, 4], [4, 12]];
// builds a 4 bar phrase (form a b a c) that walks the scale and lands on chord tones
function phrase(r, root, scale, chords, { lo = 0, hi = 14, cells = CELLS, rest = 0.12 } = {}) {
  const A = cells[(r() * cells.length) | 0], B = cells[(r() * cells.length) | 0], bars = [A, B, A, cells[(r() * cells.length) | 0]], out = {}, L = scale.length;
  const pit = d => root + scale[((d % L) + L) % L] + 12 * Math.floor(d / L); let d = 2 + ((r() * 5) | 0); const mem = [];
  bars.forEach((cell, b) => {
    const [cr, ct] = chords[b % chords.length], tones = CH[ct].map(x => (root + cr + x) % 12); let s = 0;
    cell.forEach((len, k) => {
      if (b === 2 && mem[k] != null) d = mem[k] + (r() < 0.3 ? 1 : 0); else d += [-2, -1, -1, 1, 1, 2, 3, -3][(r() * 8) | 0];
      if (d < lo) d = lo + 1; if (d > hi) d = hi - 2;
      if (s % 8 === 0) for (const j of [0, 1, -1, 2, -2]) if (tones.includes(pit(d + j) % 12)) { d += j; break; }
      if (b === 0) mem[k] = d; if (!(k && r() < rest)) out[b * 16 + s] = [pit(d), len]; s += len;
    });
  });
  return out;
}
const MIN = [0, 2, 3, 5, 7, 8, 10], HMIN = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], LYD = [0, 2, 4, 6, 7, 9, 11], PHD = [0, 1, 4, 5, 7, 8, 10], PENT = [0, 3, 5, 7, 10];
const FILL = { 8: 1, 10: 1, 12: 1, 13: 0.8, 14: 1, 15: 0.9 };
// c: {b bar, s step 0..15, q step seconds, x intensity, r rng, n(inst,midi,steps,vel,opt), k(drum,vel,opt), mel(key,...)}
const TRACKS = {
  menu: { bpm: 126, step(c) {
    const { b, s, x, n, k } = c, pr = [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M'], [0, 'm'], [3, 'M'], [5, 'm'], [7, 'M']][b % 8], rt = 43 + (pr[0] > 7 ? pr[0] - 12 : pr[0]), sec = (b >> 3) % 4;
    if (s % 4 === 0) k('kick'); if (s % 8 === 4) { k('snare'); k('clap', 0.6); } if (s % 4 === 2) k('ohat', 0.8); k('hat', s % 2 ? 0.5 : 0.8, { pan: 0.2 }); if (b % 8 === 0 && !s) k('crash');
    if (b % 8 === 7 && FILL[s]) k('tom', FILL[s], { rate: 1.5 - s * 0.05 });
    if ([0, 3, 6, 8, 11, 14].includes(s)) n('sbass', rt - 12 + (s === 14 ? 12 : 0), 2, 1);
    if (sec !== 0 && [0, 3, 6, 10].includes(s)) n('chug', rt, 1.5, 0.75);
    if (s % 8 === 2 || s % 8 === 6) for (const i of CH[pr[1]]) n('acc', 55 + ((rt + i) % 12), 1.2, 0.7);
    const M = c.mel('m' + ((b >> 4) % 3), r => phrase(r, 67, HMIN, [[0, 'm'], [0, 'm'], [8, 'M'], [7, 'M']], { hi: 11 })), e = M[(b % 4) * 16 + s];
    if (e) { n('calli', e[0] + 12 * (sec === 3), e[1] * 0.85, 1); if (sec >= 2) n('brass', e[0] - 12, e[1] * 0.8, 0.9); }
    if (!s && sec >= 1) for (const i of CH[pr[1]]) n('pad', 55 + ((rt + i) % 12), 15, 0.8);
  } },
  bigtop: { bpm: 152, step(c) {
    const { b, s, x, n, k, r } = c, sec = (b >> 3) % 4, pr = [[0, 'm'], [7, 7], [0, 'm'], [7, 7], [5, 'm'], [0, 'm'], [2, 'o'], [7, 7]][b % 8], rt = 38 + (pr[0] > 6 ? pr[0] - 12 : pr[0]);
    const heavy = sec !== 1;
    if (heavy ? s % 4 === 0 : s % 8 === 0) k('kick'); if (x > 0.5 && [6, 14].includes(s)) k('kick', 0.8); if (s % 8 === 4) { k('snare'); if (x > 0.4) k('clap', 0.5); }
    if (s % 2 === 0 || x > 0.6) k('hat', s % 4 === 2 ? 1 : 0.5, { pan: 0.25 }); if (s % 4 === 2 && x > 0.3) k('ohat', 0.7); if (b % 8 === 0 && !s) k('crash');
    if (b % 8 === 7 && FILL[s]) k(s > 12 ? 'snare' : 'tom', FILL[s], { rate: 1.6 - s * 0.05 });
    if (s % 8 === 0) n('tuba', rt + (s ? 7 - (rt > 42 ? 12 : 0) : 0), 3, 1);
    if (s % 8 === 4) for (const i of CH[pr[1]].slice(0, 3)) n('calli', 57 + ((rt + i - 57 + 120) % 12), 1.6, 0.55, { pan: -0.3 });
    if (heavy && x > 0.2) { if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) n('chug', rt, 1.4, 0.55 + x * 0.35); n('sbass', rt - (rt > 40 ? 12 : 0) + (s % 4 === 2 ? 12 : 0), 0.9, s % 2 ? 0.5 : 0.8); }
    if (sec === 3) { const run = [12, 11, 10, 9, 10, 11, 12, 14, 15, 14, 13, 12, 11, 12, 14, 11]; n('calli', 62 + run[(s + (b % 2) * 3) % 16] + (b % 4 > 1 ? 3 : 0), 0.8, 0.85); if (x > 0.6 && s % 2 === 0) n('sq', 50 + run[s], 1, 0.8); }
    else { const M = c.mel('b' + ((b >> 4) % 4), r2 => phrase(r2, 74, HMIN, [[0, 'm'], [7, 7], [0, 'm'], [7, 7]], { lo: -2, hi: 9, rest: 0.05 })), e = M[(b % 4) * 16 + s]; if (e) { n('calli', e[0], e[1] * 0.7, 1.1); if (x > 0.7) n('calli', e[0] + 12, e[1] * 0.4, 0.4, { pan: 0.4 }); if (sec === 2) n('lead', e[0] - 12, e[1] * 0.8, 0.8); } }
    if (x > 0.8 && s % 8 === 6 && r() < 0.4) k('cowbell', 0.9);
  } },
  boss: { bpm: 174, step(c) {
    const { b, s, x, n, k } = c, sec = (b >> 3) % 4, pr = [0, 0, 1, 0, 0, 0, 6, 5][b % 8], rt = 36 + pr;
    if (sec === 1 ? s === 0 || s === 10 : [0, 3, 6, 8, 11].includes(s) || (x > 0.6 && s % 2 === 0)) k('kick'); if (s % 8 === 4) { k('snare', 1.1); k('gsnare', 0.4); }
    k('hat', s % 4 === 0 ? 1 : 0.55, { pan: -0.2 }); if (b % 4 === 0 && !s) k('crash'); if (b % 8 === 7 && s >= 8) k('tom', 1, { rate: 1.7 - s * 0.06 });
    if (sec !== 1) { if ([0, 1, 2, 4, 6, 7, 8, 10, 12, 13, 14].includes(s)) n('chug', rt + (s === 10 ? 1 : s === 14 ? 3 : 0), 1, 0.95); } else if (s === 0) n('power', rt, 15, 1);
    if (s % 2 === 0) n('reese', rt - (rt > 40 ? 12 : 0), 1.8, 1);
    // evil calliope, tritones and minor thirds
    const ar = [0, 3, 6, 3, 7, 6, 3, 1, 0, 3, 6, 9, 8, 6, 3, 1]; if (s % 2 === 0 || x > 0.5) n('calli', 72 + ar[(s + b * 3) % 16], 0.8, sec === 1 ? 0.6 : 0.8, { pan: s % 4 < 2 ? -0.4 : 0.4 });
    if (sec >= 2) { const M = c.mel('z' + ((b >> 4) % 2), r => phrase(r, 60, PHD, [[0, 'm'], [0, 'm'], [1, 'M'], [0, 'm']], { hi: 10, cells: LONG.concat(CELLS.slice(0, 4)) })), e = M[(b % 4) * 16 + s]; if (e) { n('brass', e[0], e[1] * 0.9, 1.1); n('lead', e[0] + 12, e[1] * 0.9, 0.8); } }
    if (!s) for (const i of [0, 7, 12, sec % 2 ? 15 : 13]) n('organ', rt + 24 + i, 14, 0.5);
  } },
  canyon: { bpm: 122, step(c) {
    const { b, s, x, n, k, r } = c, sec = (b >> 3) % 4, pr = [[0, 'm'], [0, 'm'], [10, 'M'], [0, 'm'], [3, 'M'], [10, 'M'], [8, 'M'], [7, 'M']][b % 8], rt = 40 + (pr[0] > 7 ? pr[0] - 12 : pr[0]);
    if (s % 8 === 0 || (x > 0.45 && s === 6) || (x > 0.7 && s === 10)) k('kick'); if (s % 8 === 4) k('snare'); else if (s % 2 === 0 || x > 0.35) k('snare', s % 2 ? 0.14 : 0.24, { ch: 'dry' }); // train beat
    if (s % 4 === 2) k('tamb', 1, { pan: 0.3 }); if (x > 0.5 && s % 8 === 4) k('hands', 0.7); if (b % 8 === 0 && !s) k('crash', 0.7);
    if ([0, 4, 8, 12].includes(s)) n('sbass', rt - 12 + (s === 8 ? 7 : s === 12 ? 12 : 0), 2.6, 0.95); if (x > 0.5 && [6, 14].includes(s)) n('sbass', rt - 12, 1.5, 0.8);
    const pick = CH[pr[1]].concat([12]), pa = [0, 2, 1, 2, 3, 2, 1, 2]; if (s % 2 === 0) n('banjo', rt + 12 + pick[pa[s / 2]], 2, 0.75, { pan: -0.35 }); if (x > 0.65 && s % 2) n('banjo', rt + 24 + pick[pa[(s >> 1) % 8]], 1, 0.4, { pan: 0.35 });
    const M = c.mel('c' + ((b >> 4) % 3), q => phrase(q, 64, PENT, [[0, 'm'], [0, 'm'], [10, 'M'], [0, 'm']], { lo: -2, hi: 8, rest: 0.2 })), e = M[(b % 4) * 16 + s];
    if (e) { if (sec === 1 || sec === 3) n('whis', e[0] + 12, e[1] * 0.92, 1); if (sec !== 1) n('twang', e[0] - 12, e[1] * 1.4, 1); if (sec === 3) n('trp', e[0], e[1] * 0.85, 0.6); }
    if (!s && b % 2 === 0) n('power', rt, 14, 0.3 + x * 0.35);
  } },
  pier: { bpm: 116, step(c) {
    const { b, s, x, n, k } = c, sec = (b >> 3) % 4, pr = [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M'], [5, 'm'], [8, 'M'], [10, 'M'], [7, 'm']][b % 8], rt = 45 + (pr[0] > 5 ? pr[0] - 12 : pr[0]);
    if (s % 4 === 0) k('kick', s % 8 ? 0.85 : 1); if (s % 8 === 4) k('gsnare'); if (s % 4 === 2) k('ohat', 0.75); if (x > 0.35) k('hat', s % 2 ? 0.5 : 0.8, { pan: 0.2 }); if (b % 8 === 0 && !s) k('crash');
    if (b % 8 === 7 && [8, 11, 12, 14].includes(s)) k('tom', 1, { rate: 1.6 - s * 0.05, pan: (s - 11) / 8 });
    if (s % 2 === 0) n('sbass', rt - 12 + (s % 8 === 6 ? 12 : 0), 1.6, 0.95);
    if (!s) for (const i of CH[pr[1]]) n('pad', 57 + ((rt + i - 57 + 120) % 12), 15.5, 1.1);
    const tn3 = CH[pr[1]], ap = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2][s]; if (sec !== 0 || x > 0.5) n('arp', rt + 24 + (ap === 3 ? 12 : tn3[ap]), 0.9, 0.8, { pan: s % 2 ? 0.4 : -0.4, br: 0.6 + x });
    if (sec >= 1) { const M = c.mel('p' + ((b >> 4) % 3), r => phrase(r, 69, MIN, [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], { hi: 9, cells: LONG.concat(CELLS) })), e = M[(b % 4) * 16 + s]; if (e) { n('lead', e[0], e[1] * 0.92, 1.15); if (sec === 3) n('lead', e[0] + 12, e[1] * 0.9, 0.55); } }
  } },
  moon: { bpm: 104, step(c) {
    const { b, s, x, n, k, r } = c, sec = (b >> 3) % 4, pr = [[0, 'M9'], [0, 'M9'], [2, 'M'], [2, 'M'], [9, 'm9'], [7, 'M'], [5 + 1, 'm'], [2, 'M']][b % 8], rt = 41 + (pr[0] > 6 ? pr[0] - 12 : pr[0]);
    if (s === 0 || s === 10 || (x > 0.5 && s === 6)) k('kick'); if (s === 8) k('gsnare', 0.9); if (s % 2 === 0) k('shaker', s % 4 ? 0.7 : 1, { pan: 0.3 }); if (x > 0.45) k('hat', s % 4 === 2 ? 1 : 0.5, { pan: -0.3 }); if (x > 0.7 && s % 4 === 0) k('kick', 0.7);
    if (s === 0 || s === 6 || s === 10 || (x > 0.4 && s === 14)) n('reese', rt - (rt > 40 ? 12 : 0), s ? 2.5 : 5, 1);
    if (!s) for (const i of CH[pr[1]]) n('spad', rt + 24 + (i % 12), 15.5, 0.8);
    const t = CH[pr[1]]; if (s % 2 === 0 || x > 0.55) n('box', rt + 36 + t[(s * 3 + b) % t.length] + (s % 6 === 4 ? 12 : 0), 2, s % 4 ? 0.5 : 0.8, { ch: 'dly', pan: Math.sin(s * 2.4) * 0.5 });
    if (sec !== 0) { const M = c.mel('o' + ((b >> 4) % 3), q => phrase(q, 65, LYD, [[0, 'M'], [0, 'M'], [2, 'M'], [2, 'M']], { hi: 10, cells: LONG })), e = M[(b % 4) * 16 + s]; if (e) { n('ther', e[0], e[1] * 0.95, 0.9, { from: c.lastM }); c.set('lastM', e[0]); } }
    if (r() < 0.02) n('sq', 84 + ((r() * 12) | 0), 1, 0.5, { bend: 12, pan: r() * 1.4 - 0.7 });
  } },
  shop: { bpm: 100, swing: 0.28, step(c) {
    const { b, s, x, n, k } = c, pr = [[0, 'M9'], [9, 'm7'], [2, 'm9'], [7, 7], [4, 'm7'], [9, 'm7'], [2, 'm9'], [7, 7]][b % 8], rt = 41 + (pr[0] > 7 ? pr[0] - 12 : pr[0]);
    if (s === 0 || s === 10) k('kick', 0.6); if (s % 8 === 4) k('brush', 1); if (s % 4 === 3) k('rimc', s === 11 ? 0.9 : 0.45, { pan: 0.25 }); k('shaker', s % 2 ? 0.4 : 0.8, { pan: -0.3 });
    if (s % 4 === 0) n('upright', rt + [0, CH[pr[1]][1], 7, b % 2 ? 10 : 9][s / 4], 3.6, 0.95);
    if (s === 2 || s === 9 || (b % 2 && s === 14)) for (const i of CH[pr[1]].slice(1)) n('ep', 53 + ((rt + i - 53 + 120) % 12), s === 2 ? 5 : 3, 0.8);
    const M = c.mel('s' + ((b >> 3) % 4), r => phrase(r, 65, MAJ, [[0, 'M'], [9, 'm'], [2, 'm'], [7, 'M']], { lo: 1, hi: 10, rest: 0.3 })), e = M[(b % 4) * 16 + s];
    if (e) { if ((b >> 3) % 2) n('flute', e[0] + 12, e[1] * 0.8, 0.8); else n('vibes', e[0] + 12, e[1] * 1.5, 0.95); }
    if (x > 0.7 && s % 8 === 4) k('hands', 0.35);
  } },
};

/* ------------------------------------------------------------------ composed tunes */
class Tune {
  constructor(id, bpm, beats, tail = 1) { this.id = id; this.map = Array.isArray(bpm) ? bpm : [[0, bpm]]; this.beats = beats; this.tail = tail; this.ev = []; this.vox = []; this.syll = []; const G = 16; this.G = G; this.tab = [0]; for (let i = 0; i < (beats + 16) * G; i++) this.tab.push(this.tab[i] + 60 / this.bpmAt((i + 0.5) / G) / G); }
  bpmAt(b) { const m = this.map; let i = 0; while (i + 1 < m.length && m[i + 1][0] <= b) i++; const a = m[i], z = m[i + 1]; return z ? a[1] + (z[1] - a[1]) * (b - a[0]) / (z[0] - a[0]) : a[1]; }
  T(b) { const x = clamp(b * this.G, 0, this.tab.length - 2), i = x | 0; return this.tab[i] + (this.tab[i + 1] - this.tab[i]) * (x - i); }
  B(t) { let a = 0, z = this.tab.length - 1; while (z - a > 1) { const m = (a + z) >> 1; if (this.tab[m] <= t) a = m; else z = m; } return (a + clamp((t - this.tab[a]) / (this.tab[z] - this.tab[a]))) / this.G; }
  get duration() { return this.T(this.beats) + this.tail; }
  e(b, i, m, d = 0.5, v = 1, o) { this.ev.push({ b, i, m, d, v, o }); return this; }
  // "e5:1 g#5:.5 r:1" ; + joins chord notes; returns the end beat
  line(b, i, str, v = 1, o = {}) { let d = 1; for (const k of str.trim().split(/\s+/)) { const [n, l] = k.split(':'); if (l) d = +l; if (n !== 'r') for (const p of n.split('+')) { const m = nm(p) + (o.tr || 0); this.e(b, i, m, d * (o.leg || 0.92), v, o); if (o.third) this.e(b, i, below(m, o.third, o.steps || 2), d * (o.leg || 0.92), v * 0.75, { ...o, pan: -(o.pan || 0) }); } b += d; } return b; }
  drums(b0, b1, step, pat, v = 1, o) { const p = pat.split(' '); let i = 0; for (let b = b0; b < b1 - 1e-6; b += step, i++) { const x = p[i % p.length]; if (x !== '.') for (const y of x.split('+')) { const [n, g] = y.split('*'); this.e(b, n, 0, 0.1, v * (g ? +g : 1), o); } } return this; }
  // sung phrase: "e3:1:Ha e3:1.5:va" ; '~' slurs onto the previous syllable
  sing(b, str, opt = {}, key = this.vox.length) {
    const ns = []; let d = 1, end = b; const S = [];
    for (const k of str.trim().split(/\s+/)) {
      const [n, l, w] = k.split(':'); if (l) d = +l;
      if (n !== 'r') {
        const t0 = this.T(end), t1 = this.T(end + d), sl = w === '~', [c, v, text] = sl ? ['~', ns[ns.length - 1].v, ''] : SYL[w], lead = sl ? 0 : (CLEN[c] || 0) * 0.65, m = nm(n) + (opt.tr || 0);
        ns.push({ t: Math.max(0, t0 - lead), end: t1, c, v, f: mtof(m), g: opt.g ?? 1, bend: opt.bend, sc: opt.sc });
        if (sl) S[S.length - 1].dur = t1 - S[S.length - 1].t; else S.push({ t: Math.max(0, t0 - lead), dur: t1 - t0 + lead, text, midi: m });
      } else if (ns.length) ns[ns.length - 1].cut = this.T(end);
      end += d;
    }
    const s0 = ns[0].t; ns.forEach((n, i) => { const nx = ns[i + 1]; const e = nx && Math.abs(nx.t - n.end) < 0.09 ? nx.t : n.end; n.d = e - n.t - (nx && nx.c === '~' ? 0 : Math.min(0.03, (e - n.t) * 0.12)); n.t -= s0; delete n.end; });
    S.forEach((s, i) => { if (S[i + 1]) s.dur = Math.min(s.dur, S[i + 1].t - s.t); });
    this.vox.push({ t: s0, notes: ns, opt, key: this.id + key }); if (!opt.back) this.syll.push(...S); return end;
  }
}
const SYL = { Ha: ['h', 'a', 'Ha'], va: ['v', 'a', 'va'], na: ['n', 'a', 'na'], gi: ['g', 'i', 'gi'], la: ['l', 'a', 'la'], oy: ['', 'oy', 'oy'], Oy: ['', 'oy', 'oy!'], hey: ['h', 'ey', 'hey!'], ho: ['h', 'o', 'ho'], ay: ['', 'ay', 'ay'], ah: ['', 'a', 'ah'], ha: ['h', 'a', 'ha'], oo: ['', 'u', 'ooh'], li: ['l', 'i', 'li'] };
const pcs = (root, sc) => sc.map(x => (root + x) % 12);
const below = (m, set, n) => { while (n > 0) { m--; if (set.includes(m % 12)) n--; } return m; };
const chordEv = (T, b, i, ms, d, v, o) => ms.forEach((m, j) => T.e(b + (o && o.strum ? j * o.strum : 0), i, m, d, v, o));
const GRANDPA = { tract: 0.96, vibR: 5.1, vibD: 42, breath: 0.075, jit: 0.007, tremor: 0.09, rough: 0.09, scoop: 1.5, seed: 11 };

const TUNES = {
  // Traditional. Melody follows the usual published setting (A, B and C sections), moved to E Phrygian dominant.
  hava() {
    const T = new Tune('hava', [[0, 118], [20, 130], [36, 148], [52, 164], [60, 174], [76, 200], [77, 122], [80, 114], [80.01, 190], [81, 122], [84, 114], [84.01, 166], [88, 184], [92, 184]], 92, 1.4);
    const A1 = 'e3:1:Ha e3:1.5:va g#3:.5:na f3:.5:gi e3:.5:la g#3:1:Ha g#3:1.5:va b3:.5:na a3:.5:gi g#3:.5:la', A2 = 'a3:1:Ha a3:1.5:va c4:.5:na b3:.5:gi a3:.5:la g#3:1:la f3:.25:la e3:.25:~ f3:.5:~ e3:2:la';
    const B1 = 'g#3:.5:la g#3:1:la f3:.5:la e3:.5:la e3:.5:la e3:1:oy f3:.5:la f3:1:la e3:.5:la d3:.5:la d3:.5:la d3:1:oy', B2 = 'd3:1:la f3:.75:la e3:.25:la d3:.5:la d3:.5:la a3:1:oy g#3:1:la f3:.25:la e3:.25:~ f3:.5:~ e3:2:la';
    const C1 = 'a3:2:Oy a3:2:Oy a3:1:la a3:1:la a3:1:la a3:1:la', C2 = 'a3:.5:la a3:.5:la c4:.75:la b3:.25:la a3:.5:la c4:.5:la b3:.5:la a3:.5:la', C3 = 'b3:.5:la b3:.5:la d4:.75:la c4:.25:la b3:.5:la d4:.5:la c4:.5:la b3:.5:la';
    const G = GRANDPA; let b = 4;
    for (let i = 0; i < 2; i++) { b = T.sing(b, A1, G); b = T.sing(b, A2, G); }
    b = T.sing(b, B1, G); b = T.sing(b, B2, G); b = T.sing(b, C1, G); b = T.sing(b, C2, G); b = T.sing(b, C2, G); b = T.sing(b, C3, G); b = T.sing(b, C3, G);
    b = T.sing(b, 'b3:.5:la b3:.5:la e4:2.9:Oy r:.1', G); b = T.sing(b, 'e3:.5:la e3:.5:la e4:2.9:hey r:.1', G);
    T.sing(b, 'r:.5 e3:.5:Ha e3:.5:va e3:.5:na c4:.5:gi b3:.5:~ a3:.5:~ g#3:.5:~ a3:2.6:la', G); T.sing(91, 'e4:1:hey', { ...G, bend: x => -3 * x * x });
    // friends join the last section
    for (const [s, tr, sd, pan] of [[41, 0, 31, -0.45], [57, 12, 77, 0.45]]) { const o = { tract: tr ? 1.16 : 1.02, vibD: 24, breath: 0.09, rough: 0.08, seed: sd + s, back: 1, tr, pan, g: 0.9 }; T.sing(60, C2, o); T.sing(64, C2, o); T.sing(68, C3, o); T.sing(72, C3, o); T.sing(84, 'r:.5 e3:.5:Ha e3:.5:va e3:.5:na c4:.5:gi b3:.5:~ a3:.5:~ g#3:.5:~ a3:2.6:la', o); }
    // harmony: [beat, bass root, chord]
    const E = [40, [56, 59, 64]], D = [38, [57, 62, 65]], Am = [45, [57, 60, 64]], Bd = [38, [57, 62, 65]], prog = []; const put = (at, seq) => seq.forEach(([c, len]) => { prog.push([at, c, len]); at += len; });
    put(0, [[E, 4]]); for (const o of [4, 20]) put(o, [[E, 8], [D, 4], [E, 1], [D, 1], [E, 2]]); put(36, [[E, 4], [D, 4], [D, 4], [E, 1], [D, 1], [E, 2]]); put(52, [[Am, 8], [Am, 8], [Bd, 8]]);
    for (const [at, [bs, ch], len] of prog) for (let q = 0; q < len; q++) {
      const g = at + q, fast = g >= 52; T.e(g, 'upright', g % 2 && !fast ? bs + (bs > 42 ? -5 : 7) : bs, 0.8, 1); if (fast || !(g % 2)) T.e(g, 'tuba', bs - (bs > 44 ? 12 : 0), 0.5, 0.55);
      if (fast) chordEv(T, g + 0.5, 'acc', ch, 0.3, 1.05); else if (g % 2) chordEv(T, g, 'acc', ch, 0.45, 1); else if (g >= 20) chordEv(T, g + 0.5, 'acc', ch, 0.25, 0.7);
      if (!(g % 4) && g < 52) chordEv(T, g, 'acc', ch, len > 3 ? 3.4 : 0.8, 0.3);
    }
    for (const [at, bs, ch] of [[77, 40, [56, 59, 62, 64]], [81, 40, [56, 59, 64, 68]]]) { chordEv(T, at, 'acc', ch, 2.8, 1); T.e(at, 'upright', bs, 2.8, 1); T.e(at, 'tuba', bs, 2.6, 0.8); T.e(at, 'crash', 0, 1, 0.8); for (let i = 0; i < 24; i++) T.e(at + i * 0.12, 'tamb', 0, 0.1, 0.4 + i * 0.03); }
    for (const q of [0, 1, 2, 3]) { T.e(84 + q, 'upright', q < 2 ? 40 : 35, 0.8, 1); chordEv(T, 84.5 + q, 'acc', [56, 59, 62], 0.3, 1.1); }
    chordEv(T, 88, 'acc', [57, 60, 64, 69], 2.5, 1.1); T.e(88, 'tuba', 33, 2.4, 0.9); T.e(88, 'upright', 33, 2, 1); chordEv(T, 91, 'acc', [57, 60, 64, 69, 76], 0.7, 1.4); T.e(91, 'tuba', 33, 0.6, 1); T.e(91, 'upright', 33, 0.8, 1.2);
    // clarinet: intro run, answers, then doubling an octave up, and trills
    T.line(0, 'clar', 'b4:.5 c5 b4 g#4 a4 g#4 f4 e4', 0.8, { pan: 0.35 });
    T.line(10.5, 'clar', 'b4:.25 c5 b4 a4 g#4:.5', 0.5, { pan: 0.35 }); T.line(18, 'clar', 'e5:.25 f5 e5 d5 c5 b4 a4 g#4', 0.75, { pan: 0.35 });
    const mel = s => s.replace(/:[A-Za-z~]+/g, ''); T.line(20, 'clar', mel(A1), 0.7, { tr: 24, pan: 0.35 }); T.line(28, 'clar', mel(A2), 0.7, { tr: 24, pan: 0.35 }); T.line(34, 'clar', 'e5:.25 f5 g#5 a5 b5 a5 g#5 f5', 0.6, { pan: 0.35 });
    T.line(36, 'clar', 'g#5:.5 b5:1 a5:.5 g#5:.25 f5 g#5:.5 e5:1 f5:.5 a5:1 g#5:.5 f5:.25 e5 f5:.5 d5:1', 0.6, { pan: 0.35 }); T.line(44, 'clar', mel(B2), 0.65, { tr: 24, pan: 0.35 }); T.line(50, 'clar', 'e5:.25 g#5 b5 c6 b5 g#5 b5 g#5', 0.65, { pan: 0.35 });
    T.line(52, 'clar', 'a5:1.5 b5:.25 a5 c6:2 b5:.5 a5 g#5 a5 b5 c6 d6 e6', 0.65, { pan: 0.35 }); const H = pcs(9, HMIN);
    for (const [at, s] of [[60, C2], [64, C2], [68, C3], [72, C3]]) { T.line(at, 'clar', mel(s), 0.7, { tr: 24, pan: 0.35 }); T.line(at, 'acc', mel(s), 0.9, { tr: 12, third: H, pan: -0.3 }); }
    for (const at of [77, 81]) for (let i = 0; i < 20; i++) T.e(at + i * 0.14, 'clar', i % 2 ? 77 : 76, 0.13, 0.55 + i * 0.01, { pan: 0.35 });
    T.line(84.5, 'clar', 'e5:.5 e5 e5 c6 b5 a5 g#5 a5:2.5', 0.8, { pan: 0.35 }); T.line(90.5, 'clar', 'e5:.125 g#5 b5 d6 a6:.8', 0.8, { pan: 0.35 });
    // claps, tambourine, drum and shouts
    T.drums(4, 20, 1, '. hands', 0.8); T.drums(20, 36, 1, 'oompf*.6 hands', 0.95); T.drums(36, 52, 1, 'oompf hands'); T.drums(36, 52, 0.5, 'tamb*.5 tamb', 0.8, { pan: -0.3 }); T.drums(52, 60, 1, 'kick*.7 hands'); T.drums(60, 76, 1, 'kick*.8+hands kick*.6+hands'); T.drums(68, 76, 0.5, '. hands*.6'); T.drums(60, 76, 0.5, 'tamb*.7 tamb', 1, { pan: -0.3 });
    T.drums(84, 88, 0.5, 'kick*.8+hands hands*.7'); T.drums(88, 91, 1, 'kick+hands+crash*.6 hands hands*.8'); for (let i = 0; i < 12; i++) T.e(89.4 + i * 0.125, 'snare', 0, 0.1, 0.1 + i * 0.045); T.drums(91, 92, 1, 'kick+hands+crash+hey*1.2');
    T.e(19, 'hey', 0, 1, 0.55); T.e(35, 'hey', 0, 1, 0.6); T.e(51, 'hey', 0, 1, 0.7); T.e(59.5, 'hey', 0, 1, 0.7); T.e(76.02, 'hands', 0, 1, 1);
    return T;
  },
  hula() {
    const T = new Tune('hula', 104, 40, 0.95), G = [55, 59, 62, 67], E7 = [56, 59, 62, 64], A7 = [57, 61, 64, 67], D7 = [57, 60, 62, 66], C = [55, 60, 64, 67], Cm = [55, 60, 63, 67];
    const pr = [[G, 43, 4], [E7, 40, 4], [A7, 45, 4], [D7, 38, 4], [G, 43, 4], [E7, 40, 4], [A7, 45, 2], [D7, 38, 2], [C, 48, 2], [Cm, 48, 2], [G, 43, 2], [D7, 38, 2], [G, 43, 2], [G, 43, 2]]; let b = 0;
    pr.forEach(([c, bs, len], ix) => { for (let q = 0; q < len; q++) { if (ix === 13 && q) break; chordEv(T, b + q, 'uke', c.map(m => m + 12), 0.45, 0.75, { strum: 0.02, pan: -0.25 }); chordEv(T, b + q + 0.58, 'uke', c.map(m => m + 12).reverse(), 0.35, 0.5, { strum: 0.015, pan: -0.25 }); if (q % 2) chordEv(T, b + q + 0.8, 'uke', c.map(m => m + 12), 0.2, 0.4, { pan: -0.25 }); } T.e(b, 'upright', bs, 1.6, 1); if (len > 2) T.e(b + 2, 'upright', bs + (bs > 43 ? -5 : 7), 1.6, 0.9); b += len; });
    T.line(0, 'steel', 'b4:1.5 d5:.5 g5:2 g#5:1 e5 d5:1.5 b4:.5 c#5:1.5 e5:.5 g5:1 a5 f#5:4', 1, { pan: 0.25, leg: 1 }); T.line(16, 'steel', 'b4:1.5 d5:.5 b5:2 g#5:1 e5 d5 b4 c#5 e5 f#5 a5 g5:2 eb5 d5:1 b4 a4 f#4 g4:1 r:1 g5:2', 1, { pan: 0.25, leg: 1 });
    T.line(4, 'marimba', 'r:.5 b4 e5 g#5 r:2 r:.5 a4 c#5 e5 r:2', 0.6); T.line(13, 'vibes', 'a5:.5 f#5 d5 a4 b4 d5', 0.7);
    T.drums(0, 38, 0.5, 'sleigh sleigh*.55', 0.9, { pan: 0.4 }); T.drums(8, 38, 1, 'oompf*.7 rimc*.6'); T.drums(16, 38, 0.5, 'shaker*.6 shaker', 1, { pan: -0.4 }); T.e(38, 'sleigh', 0, 1, 1.3); T.line(38, 'bell', 'g5:.25 b5 d6 g6:1.2', 0.9);
    const S = { tract: 0.84, vibD: 12, breath: 0.12, rough: 0.12, scoop: 2, seed: 4, bend: x => 2 - 6 * x }; T.sing(13, 'd3:.6:ho d3:.6:ho c3:1.1:ho', S); T.sing(37.4, 'd3:.6:ho d3:.6:ho g2:1.3:ho', S);
    return T;
  },
  mariachi() {
    const T = new Tune('mariachi', 196, 60, 1.2), C = [55, 60, 64], G = [55, 59, 65], F = [57, 60, 65], K = pcs(0, MAJ); let b = 0;
    [[C, 36, 2], [G, 43, 4], [C, 36, 2], [F, 41, 2], [C, 36, 2], [G, 43, 2], [C, 36, 2], [F, 41, 1], [G, 43, 1], [C, 36, 2]].forEach(([c, bs, bars]) => { for (let q = 0; q < bars; q++) { if (b < 57) { T.e(b, 'upright', bs + (q % 2 ? (bs > 40 ? -5 : 7) : 0), 0.9, 1.1); T.e(b, 'tuba', bs, 0.6, 0.4); for (const [o, v] of [[0.5, 0.5], [1, 0.9], [2, 0.9], [2.5, 0.5]]) chordEv(T, b + o, 'guitar', c.concat(c[0] + 12), 0.4, 0.7 * v, { strum: 0.03, pan: -0.3 }); T.drums(b, b + 3, 1, 'hands*.3 shaker shaker'); } b += 3; } });
    T.line(0, 'trp', 'g4:.5 g4 c5:1 e5 g5:2 e5:1 f5:.5 e5 d5:1 b4 g4:2 r:1 g4:.5 g4 b4:1 d5 f5:2 d5:1 e5:.5 d5 c5:1 e5 c5:3', 0.95, { third: K, pan: 0.3 });
    T.line(24, 'trp', 'a5:1.5 g5:.5 f5:1 a5:2 c6:1 g5:1.5 f5:.5 e5:1 g5:3 f5:.5 g5 f5 e5 d5 b4 g5:1 f5 d5 e5:.5 f5 e5 d5 c5:1 e5:3', 0.95, { third: K, pan: 0.3 });
    T.line(48, 'trp', 'a5:1 f5 a5 b5 g5 b5 c6:2 g5:1 c6:1', 1.05, { third: K, pan: 0.3 }); T.line(12, 'str', 'g4:3 b4 d5 c5', 0.9, { pan: -0.4 }); T.line(24, 'str', 'c5:6 e5:6 d5:6 c5:6', 0.9, { pan: -0.4 });
    chordEv(T, 57, 'guitar', [48, 55, 60, 64, 67, 72], 2.5, 1, { strum: 0.05, ring: 1 }); T.e(57, 'upright', 36, 2, 1.2); T.e(57, 'crash', 0, 1, 0.6); T.e(57, 'hey', 0, 1, 0.8);
    const S = { tract: 1.08, vibR: 6.5, vibD: 60, scoop: 3, seed: 8, breath: 0.08, g: 0.8 }; T.sing(20.5, 'g4:1:ay e4:1:ay g4:2.5:ay', S); T.sing(45, 'c4:.8:ha c4:.8:ha e4:1:ha', S); return T;
  },
  opera() {
    const T = new Tune('opera', [[0, 88], [20, 92], [24, 78], [28, 66], [30, 66]], 30, 1.6), F = [53, 57, 60, 65], Bb = [53, 58, 62, 65], C7 = [52, 58, 60, 64], Dm = [53, 57, 62, 65];
    [[F, 41], [Bb, 46], [C7, 48], [F, 41], [Dm, 50], [Bb, 46], [C7, 48]].forEach(([c, bs], i) => { const b = i * 4; chordEv(T, b, 'str', c, 3.9, 0.9); T.e(b, 'pizz', bs, 0.8, 1.1); T.e(b + 2, 'pizz', bs - 5, 0.8, 1); for (let q = 0; q < 8; q++) T.e(b + q / 2, 'harp', c[[0, 1, 2, 3, 2, 1, 3, 2][q]] + 12, 0.6, 0.6, { pan: -0.3 }); });
    chordEv(T, 28, 'str', [41, 53, 57, 60, 65, 69], 2.4, 1.3); T.e(28, 'tuba', 41, 2.2, 0.7); T.e(28, 'crash', 0, 1, 0.8); for (let i = 0; i < 16; i++) T.e(26 + i / 8, 'tom', 0, 0.1, 0.15 + i * 0.03, { rate: 0.6 });
    const S = { tract: 1.2, vibR: 5.9, vibD: 85, tremor: 0.12, breath: 0.03, rough: 0.02, scoop: 1.6, seed: 21, jit: 0.003, oq: 0.7 };
    T.sing(0, 'r:1 c5:1:ah f5:1.5:~ a5:.5:~ g5:1:la f5:.5:~ d5:.5:~ f5:1.8:ah', S); T.sing(8, 'e5:1:la g5:.5:~ bb5:.5:~ a5:.5:li g5:.5:~ e5:.5:~ g5:.5:~ f5:2.6:ah', S);
    T.sing(16, 'a5:.5:ha r:.5 a5:.5:ha r:.5 a5:.5:ha f5:.5:ha d5:1:ha d5:.5:la f5:.5:~ bb5:2.8:ah', S); T.sing(24, 'c5:.5:ah d5:.25:~ e5:.25:~ f5:.25:~ g5:.25:~ a5:.25:~ bb5:.25:~ c6:1.5:~ bb5:.25:~ g5:.25:~ f5:2.6:la', S);
    T.line(4, 'flute', 'r:3 d6:.25 c6 bb5 a5', 0.6, { pan: 0.4 }); T.line(14, 'flute', 'a5:.5 c6 f6:1', 0.6, { pan: 0.4 }); return T;
  },
  polka() {
    const T = new Tune('polka', [[0, 128], [32, 140], [48, 152]], 48, 0.9), K = pcs(7, MAJ), G = [55, 59, 62], D = [54, 57, 60], C = [55, 60, 64]; let b = 0;
    for (const [c, bs, n] of [[G, 43, 4], [D, 38, 8], [G, 43, 4], [G, 43, 4], [C, 36, 4], [D, 38, 4], [G, 43, 4], [C, 36, 4], [G, 43, 4], [D, 38, 4], [G, 43, 2]]) { for (let q = 0; q < n; q++) { T.e(b + q, 'tuba', q % 2 ? bs + (bs > 40 ? -5 : 7) : bs, 0.45, 1); chordEv(T, b + q + 0.5, 'acc', c, 0.22, 1.1, { pan: -0.25 }); } b += n; }
    T.line(0, 'acc', 'd5:.25 e5 d5 b4 g4:.5 b4 d5 g5 b5 g5 a5:.25 b5 a5 f#5 d5:.5 f#5 a5:1 d5 c5:.25 d5 c5 a4 f#4:.5 a4 c5 e5 d5 c5 b4:.25 c5 d5 e5 f#5 g5 a5 b5 g5:1 r', 1.5, { third: K, pan: 0.2 });
    const p2 = 'b5:.5 b5 a5:.25 g5 f#5 g5 d5:.5 g5 b5:1 c6:.5 c6 b5:.25 a5 g5 a5 e5:.5 g5 c6:1 a5:.25 b5 c6 a5 f#5:.5 a5 d5:.25 e5 f#5 g5 a5 b5 c6 a5 g5:.5 b5 d6 b5 g5:1 d5:.5 f5'; T.line(16, 'clar', p2, 0.9, { pan: 0.3 }); T.line(16, 'acc', p2, 0.9, { third: K, pan: 0.2 });
    T.line(32, 'clar', 'e5:.25 g5 c6 g5 e6:.5 c6 g5:.25 c6 e6 c6 g6:1 d5:.25 g5 b5 g5 d6:.5 b5 g5:.25 b5 d6 b5 g6:1 a5:.25 c6 a5 f#5 d5:.5 a5 c6:.25 b5 a5 g5 f#5 e5 d5 f#5 g5:.5 d5 g5:1', 0.95, { pan: 0.3 }); T.line(32, 'acc', 'e5:1 g5 e5 c5 d5 g5 d5 b4 c5 a4 f#4 a4', 1.2, { third: K });
    T.drums(0, 46, 0.5, 'kick*.6 snare*.35 kick*.6 snare*.45'); T.drums(16, 46, 1, '. hands*.6'); T.e(15, 'hey', 0, 1, 0.6); T.e(31, 'hey', 0, 1, 0.6); T.drums(46, 47, 0.5, 'kick snare'); T.e(47, 'hey', 0, 1, 1); chordEv(T, 47, 'acc', [55, 59, 62, 67, 71], 0.6, 1.5); T.e(47, 'tuba', 31, 0.6, 1.1); T.e(47, 'crash', 0, 1, 0.5); return T;
  },
  elevator() {
    const T = new Tune('elevator', 112, 36, 1.5), pr = [[[52, 57, 60, 64], 41], [[53, 57, 60, 64], 38], [[53, 58, 62, 65], 43], [[52, 58, 62, 64], 36], [[52, 57, 60, 67], 41], [[54, 57, 60, 62], 38], [[53, 58, 62, 65], 43], [[52, 58, 62, 64], 36]];
    pr.forEach(([c, bs], i) => { const b = i * 4; [[0, 1.4], [1.5, 0.45], [2, 1.4], [3.5, 0.45]].forEach(([o, d], j) => T.e(b + o, 'upright', bs + (j === 2 ? 7 : j === 3 ? 7 : 0), d, 0.9)); for (const o of i % 2 ? [0.5, 1.5, 3] : [0, 1, 2.5]) chordEv(T, b + o, 'ep', c, 0.7, 0.8, { pan: -0.2 }); });
    T.line(0, 'flute', 'r:.5 c5 e5 a5 g5:1.5 e5:.5 f5:1 a4:1.5 r:1.5 bb4:.5 d5 f5 a5:1.5 g5:.5 g5:.5 e5 c5 d5 e5:2', 0.85, { pan: 0.2 }); T.line(16, 'vibes', 'a5:.5 c6 r a5 g5:1 e5 f#5:.5 a5 r c6 d6:2 bb5:.5 a5 g5 f5 d5:1 f5 e5:.5 g5 bb5 d6 c6:2', 0.95, { pan: 0.2, ring: 1 });
    T.drums(0, 32, 0.5, 'shaker shaker*.5', 1, { pan: 0.35 }); T.drums(0, 32, 0.5, 'rimc . . rimc . . rimc . . . rimc . . rimc . .', 0.7, { pan: -0.35 }); T.drums(0, 32, 2, 'kick*.35'); chordEv(T, 32, 'ep', [53, 57, 60, 64, 67], 3.5, 0.9); T.e(32, 'upright', 41, 3, 1); T.e(34, 'bell', 88, 1.5, 1.4, { ring: 1 }); return T;
  },
  spooky() {
    const T = new Tune('spooky', [[0, 138], [36, 138], [45, 112], [48, 112]], 48, 1.6), Dm = [50, 57, 62, 65], A7 = [49, 57, 61, 67], Gm = [50, 58, 62, 67], Eb = [51, 58, 63, 67];
    [Dm, Dm, A7, A7, Gm, Dm, Eb, A7, Dm, A7, Gm, Gm, Eb, A7, A7].forEach((c, i) => { const b = i * 3; T.e(b, 'pizz', c[0] - 12, 0.9, 1.3); chordEv(T, b + 1, 'pizz', c.slice(1), 0.5, 0.7); chordEv(T, b + 2, 'pizz', c.slice(1), 0.5, 0.6); if (i > 7) chordEv(T, b, 'organ', c, 2.8, 0.55); T.e(b, 'oompf', 0, 1, 0.5); T.e(b + 2, 'wood', 0, 1, i % 2 ? 0.7 : 0.4, { rate: i % 2 ? 0.8 : 1 }); });
    T.line(0, 'box', 'd5:.5 f5 a5 f5 d6:1 c#6:.5 d6 a5:2 g5:.5 e5 c#5 e5 bb5:1 a5:.5 g5 e5:2 g5:.5 bb5 d6 bb5 g6:1 f6:.5 e6 d6:1 a5 eb5:.5 g5 bb5 g5 eb6:1 c#6:.5 e6 a5:2', 1.1, { pan: 0.25, ring: 1 }); T.line(24, 'ther', 'd5:2 a5:1 g5:1.5 f5:.5 e5:1 bb5:3 a5:1 g5 d5 eb5:2 g5:1 bb5:2 a5:1 c#5:3', 1, { leg: 1 });
    T.line(24, 'box', 'd6:1 a5 f5 c#6 a5 g5 d6 bb5 g5 d6 bb5 g5', 0.6, { pan: -0.35 }); chordEv(T, 45, 'organ', [38, 50, 57, 62, 65, 69], 2.8, 1.1); T.e(45, 'pizz', 38, 1, 1.4); T.e(45, 'crash', 0, 1, 0.5);
    T.sing(45.4, 'd3:.6:ha d3:.6:ha a2:1.2:ha', { tract: 0.8, vibD: 20, breath: 0.15, rough: 0.2, seed: 6, bend: x => 2 - 5 * x }); return T;
  },
  spacewaltz() {
    const T = new Tune('spacewaltz', [[0, 132], [42, 132], [48, 104]], 48, 2), D = [57, 62, 66, 69], Bm = [59, 62, 66, 69], E = [56, 59, 64, 68], A = [57, 61, 64, 69], G = [55, 59, 62, 66], Em = [55, 59, 64, 67];
    [[D, 38], [D, 38], [E, 40], [E, 40], [G, 43], [A, 45], [D, 38], [A, 45], [Bm, 35], [Bm, 35], [E, 40], [G, 43], [Em, 40], [A, 45], [D, 38]].forEach(([c, bs], i) => { const b = i * 3; T.e(b, 'upright', bs, 2, 0.9); chordEv(T, b + 1, 'harp', c, 0.8, 0.6, { strum: 0.03, pan: -0.3 }); chordEv(T, b + 2, 'harp', c, 0.8, 0.5, { strum: 0.03, pan: -0.3 }); if (i % 2 === 0) chordEv(T, b, 'spad', c, i === 14 ? 4 : 5.8, 0.6); T.e(b + 1, 'shaker', 0, 1, 0.7); T.e(b + 2, 'shaker', 0, 1, 0.5); });
    T.line(0, 'ther', 'a4:2 d5:1 f#5:3 g#5:2 f#5:1 e5:3 b5:2 a5:1 g5 e5 c#5 f#5:2 d5:1 e5:3', 1, { leg: 1 }); T.line(24, 'ther', 'd5:1 f#5 b5 a5:3 g#5:2 b5:1 d6:3 b5:1 g5 e5 c#5:2 e5:1 d5:5', 1, { leg: 1 }); T.line(24, 'str', 'f#5:6 e5:3 b4 g4 a4 f#4:5', 0.8, { pan: 0.35 });
    T.line(3, 'box', 'r:1 a5:.5 d6 f#6:1 r:3 r:1 b5:.5 e6 g#6:1', 0.6, { ch: 'dly', pan: 0.4 }); T.line(18, 'box', 'f#6:.5 e6 d6 a5 f#5 d5 e5 a5 c#6 e6 a6:1', 0.6, { ch: 'dly', pan: 0.4 }); T.line(42, 'box', 'd5:.5 f#5 a5 d6 f#6 a6 d7:2', 0.8, { ch: 'dly', pan: 0.4, ring: 1 }); return T;
  },
};
const TUNE_CACHE = {};
const getTune = id => { if (!TUNES[id]) return null; if (!TUNE_CACHE[id]) { const T = TUNES[id](); for (const e of T.ev) { e.t = T.T(e.b); e.s = Math.max(0.03, T.T(e.b + e.d) - e.t); } T.ev.sort((a, b) => a.t - b.t); T.vox.sort((a, b) => a.t - b.t); T.syll.sort((a, b) => a.t - b.t); T.syll.forEach((s, i) => { const n = T.syll[i + 1]; if (n) s.dur = Math.min(s.dur, n.t - s.t); }); TUNE_CACHE[id] = T; } return TUNE_CACHE[id]; };
const TUNE_GAIN = { hava: 0.8, hula: 0.95, mariachi: 0.75, opera: 0.85, polka: 0.75, elevator: 1, spooky: 1, spacewaltz: 1 };
function loudness(v) { let s = 0, n = 0; for (let i = 0; i < v.length; i += 3) { const x = v[i] * v[i]; if (x > 1e-7) { s += x; n++; } } return Math.sqrt(s / Math.max(1, n)); }

/* ------------------------------------------------------------------ public class */
export class GameAudio {
  constructor(opts = {}) { this.ctx = null; this.ready = false; this.vol = { master: 0.9, music: 0.6, sfx: 0.9 }; this.bufs = new Map(); this.voices = []; this.last = {}; this.rr = {}; this.x = 0.5; this.ducked = false; this.talk = false; this.tunes = new Set(); this.track = null; if (opts.ctx) this.init(opts.ctx); }

  init(ctx) {
    try {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!ctx && !AC) return;
      const c = (this.ctx = ctx || new AC({ latencyHint: 'interactive' })); this.offline = typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext;
      const G = () => c.createGain(); this.master = G(); this.sfxBus = G(); this.musicBus = G(); this.pump = G(); this.tuneBus = G();
      const cp = c.createDynamicsCompressor(); cp.threshold.value = -15; cp.knee.value = 10; cp.ratio.value = 4; cp.attack.value = 0.004; cp.release.value = 0.16;
      const trim = G(); trim.gain.value = 0.37; const sh = c.createWaveShaper(), cu = new Float32Array(2049); // soft ceiling just under full scale
      for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cu[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } sh.curve = cu;
      this.musicBus.connect(this.pump); this.pump.connect(this.master); this.tuneBus.connect(this.master); this.sfxBus.connect(this.master); this.master.connect(cp); cp.connect(trim); trim.connect(sh); sh.connect(c.destination);
      const rv = c.createConvolver(), rs = G(); rv.buffer = this.ir(0.9, 4); rs.gain.value = 0.13; this.sfxBus.connect(rs); rs.connect(rv); rv.connect(this.master);
      this.ready = true; this.apply(true); if (c.state === 'suspended' && !this.offline) c.resume().catch(() => {});
      if (!this.offline) { this.timer = setInterval(() => this.tick(), 40); this.warm(); if (globalThis.speechSynthesis) try { speechSynthesis.getVoices(); } catch { /* optional */ } }
      if (this.want) { const w = this.want; this.want = null; this.playMusic(w); }
    } catch (e) { oops(e); this.ready = false; }
  }
  // stereo noise impulse response
  ir(sec, k) { const key = 'ir' + sec; if (!this.bufs.has(key)) { const sr = this.ctx.sampleRate, n = (sec * sr) | 0, b = this.ctx.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), r = rng(ch * 99 + 1); let z = 0; for (let i = 0; i < n; i++) { const x = i / n; z += (r() * 2 - 1 - z) * (0.75 - 0.6 * x); d[i] = z * Math.exp(-x * k * 1.8) * Math.min(1, i / 300); } } this.bufs.set(key, b); } return this.bufs.get(key); }
  wave(w) { const key = 'w' + w; if (!this.bufs.has(key)) { const a = WT[w], n = a.length + 1, re = new Float32Array(n), im = new Float32Array(n); a.forEach((x, i) => { im[i + 1] = x; }); this.bufs.set(key, this.ctx.createPeriodicWave(re, im)); } return this.bufs.get(key); }
  buf(key, make, sr = SR) { let b = this.bufs.get(key); if (!b) { const d = make(); b = this.ctx.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); this.bufs.set(key, b); } return b; }
  fx(name, v) { return this.buf('s:' + name + v, () => { const o = norm(FX[name](rng(hash(name) + v * 7919), v)); let e = o.length; while (e > 500 && Math.abs(o[e - 1]) < 0.0008) e--; return o.slice(0, e); }); }
  // render sounds in the background, one per tick, most urgent first
  warm() {
    const q = []; const first = ['pistol', 'smg', 'shotgun', 'hit', 'bounce', 'honk', 'step', 'explosion', 'swish', 'rim', 'kill', 'click'];
    for (const n of [...first, ...SFX_NAMES.filter(s => !first.includes(s))]) for (let v = 0; v < (VARS[n] || 1); v++) q.push(() => this.fx(n, v));
    for (const k in KIT) q.unshift(() => this.buf('k:' + k, () => norm(KIT[k](rng(hash(k)))))); const go = () => { const f = q.shift(); if (!f) return; try { f(); } catch (e) { oops(e); /* skip */ } setTimeout(go, 25); }; setTimeout(go, 60);
  }
  setVolumes(v = {}) { for (const k of ['master', 'music', 'sfx']) if (Number.isFinite(v[k])) this.vol[k] = clamp(v[k]); if (this.ready) this.apply(); }
  apply(now) {
    const t = this.ctx.currentTime, set = (p, v, k = 0.08) => (now ? p.setValueAtTime(v, t) : (p.cancelScheduledValues(t), p.setTargetAtTime(v, t, k))), V = this.vol, d = (this.ducked ? 0.3 : 1) * (this.talk ? 0.65 : 1);
    set(this.master.gain, V.master); set(this.sfxBus.gain, V.sfx * (this.ducked ? 0.7 : 1)); set(this.musicBus.gain, V.music * d * (this.tunes.size ? 0 : 1) * 1.0, 0.18); set(this.tuneBus.gain, Math.min(1, V.music * 1.45) * (this.talk ? 0.75 : 1));
  }
  duck(on) { this.ducked = !!on; if (this.ready) this.apply(); }
  setIntensity(x) { this.x = clamp(+x || 0); }

  sfx(name, { gain = 1, pan = 0, rate = 1 } = {}) {
    if (!this.ready || !FX[name]) return;
    try {
      const c = this.ctx, t = c.currentTime; if (!this.offline && t - (this.last[name] ?? -1) < 0.018) return; this.last[name] = t;
      if (!(gain > 0)) return; const same = this.voices.filter(v => v.name === name); if (same.length >= 5) this.steal(same[0]); if (this.voices.length >= 30) this.steal(this.voices[0]);
      const nv = VARS[name] || 1; this.rr[name] = ((this.rr[name] ?? Math.floor(Math.random() * nv)) + 1) % nv;
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.fx(name, this.rr[name]); s.playbackRate.value = clamp(rate * (1 + (Math.random() * 2 - 1) * (JIT[name] || 0)), 0.1, 8); g.gain.value = Math.min(2, gain) * LEVEL[name] * 1.9;
      s.connect(g); let e = g; if (c.createStereoPanner) { e = c.createStereoPanner(); e.pan.value = clamp(+pan || 0, -1, 1); g.connect(e); } e.connect(this.sfxBus);
      const v = { name, s, g }; this.voices.push(v); s.onended = () => { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); try { s.disconnect(); g.disconnect(); e.disconnect(); } catch { /* gone */ } }; s.start(t);
      if (PUMP[name]) { const p = this.pump.gain; p.cancelScheduledValues(t); p.setTargetAtTime(PUMP[name], t, 0.008); p.setTargetAtTime(1, t + 0.12, 0.22); }
    } catch (e) { oops(e); /* never let audio break the game */ }
  }
  steal(v) { const i = this.voices.indexOf(v); if (i >= 0) this.voices.splice(i, 1); try { const t = this.ctx.currentTime; v.g.gain.setTargetAtTime(0, t, 0.01); v.s.stop(t + 0.05); } catch { /* ended */ } }

  playMusic(track) {
    track = TRACKS[track] ? track : null; if (!this.ready) { this.want = track; return; } if (track === this.track) return;
    this.track = track; if (this.mus) { this.mus.P.kill(1.3); this.mus = null; } if (!track) return;
    try {
      const d = TRACKS[track], P = new Player(this, this.musicBus, 0.0001), t = this.ctx.currentTime; P.out.gain.setValueAtTime(0.0001, t); P.out.gain.linearRampToValueAtTime(0.62, t + 1); const q = 15 / d.bpm; P.dt = q * 3;
      this.mus = { d, P, q, i: 0, t: t + 0.08, r: rng((Math.random() * 1e9) | 0), mem: {} }; if (this.offline) this.runMusic(this.ctx.length / this.ctx.sampleRate); else this.tick();
    } catch (e) { oops(e); this.mus = null; }
  }
  runMusic(until) {
    const M = this.mus, now = this.ctx.currentTime; if (!M) return; if (M.t < now - 0.3) { const k = Math.ceil((now - M.t) / M.q); M.i += k; M.t += k * M.q; } // woke from a background tab
    while (M.t < until) {
      const { P, d, q, r, mem } = M, i = M.i, s = i % 16, b = (i / 16) | 0, t = Math.max(M.t + (s % 2 ? (d.swing || 0) * q : 0), now), cyc = b >> 6;
      const c = { b, s, q, x: this.x, r, lastM: mem.lastM, set: (k, v) => { mem[k] = v; }, n: (i2, m, st, v, o) => P.note(i2, t, m, st * q, v, o), k: (i2, v = 1, o) => P.note(i2, t, 0, 0, v * (0.94 + r() * 0.08), o), mel: (k, f) => (mem[k + cyc] ||= f(rng((r() * 1e9) | 0))) };
      try { d.step(c); } catch (e) { oops(e); /* skip a step rather than stall */ } M.i++; M.t += q;
    }
  }
  tick() { const now = this.ctx.currentTime; if (this.ctx.state !== 'running') return; if (this.mus && !this.tunes.size) this.runMusic(now + 0.2); else if (this.mus) { this.mus.t = Math.max(this.mus.t, now + 0.05); } for (const p of [...this.tunes]) this.runTune(p, now + 0.35); }

  playTune(id) {
    const T = getTune(id); if (!T) return { stop() {}, duration: 0, beat: () => 0, syllables: [], bpm: 0 };
    const h = { id, stop() {}, duration: T.duration, syllables: T.syll.map(({ t, dur, text, midi }) => ({ t, dur, text, midi })), beat: t => { const b = T.B(Math.max(0, t || 0)); return b - Math.floor(b); }, beats: t => T.B(Math.max(0, t || 0)) };
    if (!this.ready) return h;
    try {
      const P = new Player(this, this.tuneBus, TUNE_GAIN[id] || 0.9); P.dt = Math.min(0.5, 60 / T.map[0][1] * 0.75); const p = { T, P, t0: this.ctx.currentTime + (this.offline ? 0 : 0.06), i: 0, v: 0 };
      this.tunes.add(p); this.apply(); h.stop = () => { if (!this.tunes.delete(p)) return; P.kill(0.25); this.apply(); }; p.stop = h.stop;
      if (this.offline) this.runTune(p, Infinity); else { let k = 0; const pre = () => { if (P.dead || k >= T.vox.length) return; try { this.vox(T.vox[k++]); } catch (e) { oops(e); /* sync path will retry */ } setTimeout(pre, 12); }; this.tick(); setTimeout(pre, 5); }
    } catch (e) { oops(e); /* silent fallback keeps the cutscene running */ }
    return h;
  }
  vox(v) { return this.buf('v:' + v.key, () => { const o = renderVoice(v.notes, v.opt), k = 0.17 / Math.max(1e-6, loudness(o)); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k * 1.1); return o; }, VSR); }
  runTune(p, until) {
    const { T, P, t0 } = p, now = this.ctx.currentTime;
    while (p.i < T.ev.length && t0 + T.ev[p.i].t < until) { const e = T.ev[p.i++], t = t0 + e.t; if (t > now - 0.08) try { P.note(e.i, Math.max(t, now), e.m, e.s, e.v, e.o); } catch (e) { oops(e); /* skip */ } }
    while (p.v < T.vox.length && t0 + T.vox[p.v].t < until) { const v = T.vox[p.v++], t = t0 + v.t; try { const b = this.vox(v), late = Math.max(0, this.ctx.currentTime - t), s = this.ctx.createBufferSource(), g = this.ctx.createGain(); if (late > b.duration) continue; s.buffer = b; g.gain.value = v.opt.back ? 0.34 : 1.15; s.connect(g); g.connect(P.ch('rev', v.opt.pan || 0)); P.reg(s, [s, g]); s.start(t + late, late); } catch (e) { oops(e); /* skip */ } }
    if (!this.offline && now > t0 + T.duration + 0.3) p.stop();
  }

  say(text, { who = 'announcer' } = {}) {
    if (!this.ready || this.offline) return;
    try {
      const S = globalThis.speechSynthesis, U = globalThis.SpeechSynthesisUtterance; if (!S || !U || !text) return; S.cancel(); const v = this.vol.master * this.vol.sfx; if (v <= 0.01) return;
      const u = new U(String(text)), all = S.getVoices() || [], en = all.filter(x => /^en/i.test(x.lang)), male = /(daniel|david|guy|alex\b|fred|james|george|ryan|arthur|rocko|reed|grandpa|google uk english male|\bmale)/i, fem = /(female|samantha|zira|victoria|karen|moira|tessa|fiona|susan|hazel|aria|jenny)/i;
      const pick = en.find(x => male.test(x.name) && !/female/i.test(x.name)) || en.find(x => !fem.test(x.name)) || en[0]; if (pick) u.voice = pick; u.lang = pick ? pick.lang : 'en-US';
      const P = { announcer: [0.55, 1.08], clown: [1.7, 1.2], grandpa: [0.5, 0.85], santa: [0.35, 0.9], boss: [0.2, 0.8], vendor: [0.9, 1.15] }[who] || [0.7, 1]; u.pitch = P[0]; u.rate = P[1]; u.volume = clamp(v);
      const id = (this.talkId = (this.talkId || 0) + 1), done = () => { if (this.talkId === id) { this.talk = false; this.apply(); } }; u.onend = u.onerror = done; this.talk = true; this.apply(); setTimeout(done, 1200 + String(text).length * 110); S.speak(u);
    } catch (e) { oops(e); this.talk = false; }
  }
}
export const TRACK_NAMES = Object.keys(TRACKS), TUNE_NAMES = Object.keys(TUNES);
export const _dev = { renderVoice, getTune, FX, KIT, PLUCK, SYN, norm, rng, loudness, VSR, SR, LEVEL };
