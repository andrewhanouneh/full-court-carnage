const CH = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], d: [0, 3, 6] };
const cache = new WeakMap();
const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);

function getAssets(ctx) {
  let a = cache.get(ctx);
  if (a) return a;
  const sr = ctx.sampleRate || 44100;
  const noise = ctx.createBuffer(1, sr, sr);
  const d = noise.getChannelData(0);
  for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
  const mkWave = (arr) => ctx.createPeriodicWave(new Float32Array(arr.length), new Float32Array(arr));
  const p = new Float32Array(17);
  for (let k = 1; k < 17; k++) p[k] = Math.sin(k * Math.PI * 0.25) / k;
  a = {
    noise,
    waves: {
      organ: mkWave([0, 1, 0.72, 0.45, 0.34, 0.12, 0.22, 0.08, 0.16]),
      pulse: ctx.createPeriodicWave(new Float32Array(17), p),
      brass: mkWave([0, 1, 0.78, 0.62, 0.48, 0.35, 0.24, 0.16, 0.1, 0.06]),
      metal: mkWave([0, 1, 0.55, 0.85, 0.42, 0.65, 0.35, 0.5, 0.25, 0.35, 0.18, 0.22]),
    },
  };
  cache.set(ctx, a);
  return a;
}

const THEMES = [
  {
    bpm: 136,
    spb: 12,
    div: 4,
    sw: 0,
    root: 62,
    lead: 'bell',
    harm: 'organ',
    bass: 'tri',
    bSt: 'waltz',
    dSt: 'waltz',
    ch: [
      [0, 'm'],
      [5, 'm'],
      [7, '7'],
      [0, 'm'],
      [8, 'M'],
      [5, 'm'],
      [2, '7'],
      [7, '7'],
    ],
    A: [
      0, 7, 4, 4, 12, 4, 8, 8, 2, 10, 7, 2, 12, 5, 4, 16, 8, 4, 20, 12, 2, 22, 10, 2, 24, 11, 4, 28, 7, 4, 32, 14,
      2, 34, 11, 2, 36, 12, 6, 42, 7, 2, 44, 3, 4,
    ],
    B: [
      0, 15, 4, 4, 14, 2, 6, 12, 2, 8, 8, 4, 12, 12, 4, 16, 10, 2, 18, 8, 2, 20, 5, 4, 24, 6, 4, 28, 9, 4, 32, 12,
      4, 36, 14, 4, 40, 13, 2, 42, 11, 2, 44, 7, 4,
    ],
  },
  {
    bpm: 118,
    spb: 16,
    div: 4,
    sw: 0,
    root: 64,
    lead: 'brass',
    harm: 'brass',
    bass: 'saw',
    bSt: 'stomp',
    dSt: 'stomp',
    ch: [
      [0, 'm'],
      [0, 'm'],
      [3, 'M'],
      [5, 'M'],
      [8, 'M'],
      [10, 'M'],
      [0, 'm'],
      [7, '7'],
    ],
    A: [
      0, 0, 3, 4, 7, 3, 8, 7, 2, 10, 10, 2, 12, 7, 4, 16, 0, 3, 20, 3, 3, 24, 5, 2, 26, 3, 2, 28, 0, 4, 32, 10, 4,
      36, 12, 2, 38, 10, 2, 40, 7, 4, 44, 3, 4, 48, 9, 4, 52, 12, 4, 56, 14, 4, 60, 12, 4,
    ],
    B: [
      0, 15, 4, 4, 15, 2, 6, 14, 2, 8, 12, 4, 12, 8, 4, 16, 14, 4, 20, 17, 2, 22, 15, 2, 24, 14, 4, 28, 10, 4, 32,
      12, 6, 38, 10, 2, 40, 7, 4, 44, 3, 4, 48, 7, 3, 52, 11, 3, 56, 14, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 132,
    spb: 16,
    div: 4,
    sw: 0.22,
    root: 58,
    lead: 'brass',
    harm: 'tri',
    bass: 'walk',
    bSt: 'walk',
    dSt: 'jazz',
    ch: [
      [0, 'm7'],
      [5, '7'],
      [0, 'm7'],
      [7, '7'],
      [8, '7'],
      [7, '7'],
      [0, 'm7'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 4, 10, 2, 6, 7, 2, 10, 6, 2, 12, 5, 4, 16, 9, 3, 20, 12, 2, 22, 15, 2, 26, 12, 2, 28, 9, 4, 32, 10,
      2, 34, 12, 2, 38, 15, 4, 42, 12, 2, 44, 10, 2, 48, 11, 3, 52, 14, 2, 54, 17, 3, 58, 15, 2, 60, 11, 4,
    ],
    B: [
      0, 18, 4, 6, 15, 2, 8, 12, 3, 12, 15, 4, 16, 17, 4, 22, 14, 2, 24, 11, 3, 28, 14, 4, 32, 15, 2, 34, 14, 2,
      36, 12, 2, 38, 10, 2, 40, 7, 4, 44, 3, 4, 48, 6, 2, 50, 7, 2, 54, 11, 4, 58, 14, 2, 60, 17, 4,
    ],
  },
  {
    bpm: 148,
    spb: 16,
    div: 4,
    sw: 0,
    root: 60,
    lead: 'calli',
    harm: 'brass',
    bass: 'tri',
    bSt: 'oompah',
    dSt: 'circus',
    ch: [
      [0, 'M'],
      [7, '7'],
      [0, 'M'],
      [5, 'M'],
      [2, 'm'],
      [7, '7'],
      [0, 'M'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 11, 2, 4, 12, 2, 6, 16, 2, 8, 19, 2, 10, 16, 2, 12, 12, 4, 16, 14, 2, 18, 13, 2, 20, 14, 2, 22,
      17, 2, 24, 19, 2, 26, 17, 2, 28, 14, 4, 32, 16, 2, 34, 15, 2, 36, 16, 2, 38, 19, 2, 40, 24, 4, 44, 19, 4, 48,
      21, 2, 50, 19, 2, 52, 17, 2, 54, 16, 2, 56, 14, 4, 60, 12, 4,
    ],
    B: [
      0, 14, 2, 2, 17, 2, 4, 21, 2, 6, 17, 2, 8, 14, 2, 10, 17, 2, 12, 21, 4, 16, 19, 2, 18, 17, 2, 20, 14, 2, 22,
      11, 2, 24, 14, 2, 26, 17, 2, 28, 19, 4, 32, 16, 2, 34, 12, 2, 36, 19, 2, 38, 16, 2, 40, 24, 4, 44, 16, 4, 48,
      14, 2, 50, 16, 2, 52, 17, 2, 54, 18, 2, 56, 19, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 124,
    spb: 16,
    div: 4,
    sw: 0,
    root: 65,
    lead: 'saw',
    harm: 'bell',
    bass: 'acid',
    bSt: 'planet',
    dSt: 'electro',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [10, 'M'],
      [7, 'm'],
      [5, 'm'],
      [0, 'm'],
      [1, 'M'],
      [7, '7'],
    ],
    A: [
      0, 0, 4, 6, 7, 2, 8, 12, 4, 14, 10, 2, 16, 8, 4, 22, 12, 2, 24, 15, 4, 30, 12, 2, 32, 10, 4, 38, 14, 2, 40,
      17, 4, 46, 15, 2, 48, 14, 4, 54, 10, 2, 56, 7, 6,
    ],
    B: [
      0, 12, 3, 4, 17, 3, 8, 15, 2, 10, 12, 2, 12, 8, 4, 16, 12, 3, 20, 15, 3, 24, 12, 2, 26, 10, 2, 28, 7, 4, 32,
      8, 4, 36, 13, 4, 40, 17, 4, 44, 13, 4, 48, 14, 4, 52, 11, 4, 56, 7, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 126,
    spb: 16,
    div: 4,
    sw: 0,
    root: 57,
    lead: 'brass',
    harm: 'pulse',
    bass: 'slap',
    bSt: 'disco',
    dSt: 'disco',
    ch: [
      [0, 'm7'],
      [5, 'm7'],
      [10, '7'],
      [3, 'M'],
      [8, 'M'],
      [5, 'm7'],
      [7, '7'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 15, 2, 6, 19, 4, 10, 15, 2, 12, 12, 2, 14, 10, 2, 16, 17, 2, 18, 20, 2, 22, 24, 4, 26, 20, 2,
      28, 17, 4, 32, 22, 2, 34, 19, 2, 38, 17, 4, 42, 14, 2, 44, 17, 2, 46, 19, 2, 48, 15, 6, 54, 19, 2, 56, 22, 4,
      60, 19, 4,
    ],
    B: [
      0, 20, 4, 4, 24, 2, 6, 20, 2, 8, 15, 4, 12, 12, 4, 16, 17, 4, 20, 20, 2, 22, 17, 2, 24, 12, 4, 28, 15, 4, 32,
      19, 4, 36, 17, 2, 38, 14, 2, 40, 11, 4, 44, 14, 4, 48, 19, 2, 50, 23, 2, 52, 24, 2, 54, 23, 2, 56, 19, 4, 60,
      11, 4,
    ],
  },
  {
    bpm: 134,
    spb: 16,
    div: 4,
    sw: 0,
    root: 66,
    lead: 'ice',
    harm: 'bell',
    bass: 'sine',
    bSt: 'pulse8',
    dSt: 'ice',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [5, 'm7'],
      [7, '7'],
      [3, 'M'],
      [10, 'M'],
      [8, 'M'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 7, 2, 4, 3, 2, 6, 7, 2, 8, 15, 4, 12, 12, 4, 16, 15, 2, 18, 12, 2, 20, 8, 2, 22, 12, 2, 24, 19,
      4, 28, 15, 4, 32, 17, 2, 34, 15, 2, 36, 12, 2, 38, 8, 2, 40, 12, 4, 44, 5, 4, 48, 14, 2, 50, 11, 2, 52, 7, 2,
      54, 11, 2, 56, 17, 4, 60, 11, 4,
    ],
    B: [
      0, 3, 2, 2, 7, 2, 4, 10, 4, 8, 7, 2, 10, 15, 2, 12, 10, 4, 16, 10, 2, 18, 14, 2, 20, 17, 4, 24, 14, 2, 26,
      10, 2, 28, 7, 4, 32, 8, 2, 34, 12, 2, 36, 15, 4, 40, 12, 2, 42, 8, 2, 44, 3, 4, 48, 7, 2, 50, 11, 2, 52, 14,
      2, 54, 17, 2, 56, 19, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 140,
    spb: 16,
    div: 4,
    sw: 0,
    root: 67,
    lead: 'pulse',
    harm: 'bell',
    bass: 'saw',
    bSt: 'pulse8',
    dSt: 'clock',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [5, 'm'],
      [7, '7'],
      [0, 'm'],
      [10, 'M'],
      [8, 'M'],
      [7, '7'],
    ],
    A: [
      0, 0, 2, 2, 7, 1, 3, 12, 1, 4, 10, 2, 6, 7, 2, 8, 3, 2, 10, 7, 2, 12, 12, 2, 14, 7, 2, 16, 8, 2, 18, 12, 1,
      19, 15, 1, 20, 12, 2, 22, 8, 2, 24, 3, 2, 26, 8, 2, 28, 15, 2, 30, 12, 2, 32, 5, 2, 34, 8, 1, 35, 12, 1, 36,
      17, 2, 38, 15, 2, 40, 12, 2, 42, 8, 2, 44, 5, 4, 48, 7, 2, 50, 11, 2, 52, 14, 2, 54, 17, 2, 56, 14, 2, 58,
      11, 2, 60, 7, 4,
    ],
    B: [
      0, 12, 2, 2, 15, 2, 4, 14, 2, 6, 12, 2, 8, 10, 2, 10, 12, 2, 12, 7, 4, 16, 10, 2, 18, 14, 2, 20, 17, 2, 22,
      14, 2, 24, 10, 2, 26, 14, 2, 28, 10, 4, 32, 8, 2, 34, 12, 2, 36, 15, 2, 38, 12, 2, 40, 8, 2, 42, 10, 2, 44,
      12, 4, 48, 14, 2, 50, 11, 2, 52, 14, 2, 54, 17, 2, 56, 19, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 142,
    spb: 12,
    div: 3,
    sw: 0,
    root: 64,
    lead: 'metal',
    harm: 'metal',
    bass: 'metal',
    bSt: 'gallop',
    dSt: 'gallop',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [10, 'M'],
      [0, 'm'],
      [3, 'M'],
      [1, 'M'],
      [0, 'm'],
      [7, '7'],
    ],
    A: [
      0, 7, 2, 2, 7, 1, 3, 12, 3, 6, 10, 2, 8, 7, 1, 9, 3, 3, 12, 8, 2, 14, 8, 1, 15, 12, 3, 18, 15, 2, 20, 12, 1,
      21, 8, 3, 24, 10, 2, 26, 10, 1, 27, 14, 3, 30, 17, 2, 32, 14, 1, 33, 10, 3, 36, 12, 3, 39, 14, 2, 41, 12, 1,
      42, 10, 3, 45, 7, 3,
    ],
    B: [
      0, 15, 3, 3, 14, 2, 5, 12, 1, 6, 10, 3, 9, 7, 3, 12, 13, 3, 15, 12, 2, 17, 10, 1, 18, 8, 3, 21, 5, 3, 24, 7,
      2, 26, 10, 1, 27, 12, 3, 30, 15, 3, 33, 12, 3, 36, 14, 3, 39, 11, 2, 41, 14, 1, 42, 17, 3, 45, 11, 3,
    ],
  },
  {
    bpm: 128,
    spb: 16,
    div: 4,
    sw: 0,
    root: 60,
    lead: 'organ',
    harm: 'organ',
    bass: 'organ',
    bSt: 'pedal',
    dSt: 'organ',
    ch: [
      [0, 'm'],
      [5, 'm'],
      [7, '7'],
      [0, 'm'],
      [8, 'M'],
      [5, 'm'],
      [2, 'd'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 11, 1, 3, 12, 1, 4, 7, 4, 8, 3, 4, 12, 7, 4, 16, 17, 2, 18, 15, 1, 19, 17, 1, 20, 12, 4, 24, 8,
      4, 28, 12, 4, 32, 14, 2, 34, 12, 2, 36, 11, 2, 38, 14, 2, 40, 17, 4, 44, 11, 4, 48, 12, 6, 54, 15, 2, 56, 19,
      4, 60, 12, 4,
    ],
    B: [
      0, 20, 4, 4, 19, 2, 6, 15, 2, 8, 12, 4, 12, 15, 4, 16, 17, 4, 20, 15, 2, 22, 12, 2, 24, 8, 4, 28, 12, 4, 32,
      14, 2, 34, 17, 2, 36, 20, 4, 40, 17, 2, 42, 14, 2, 44, 8, 4, 48, 11, 2, 50, 14, 2, 52, 17, 2, 54, 19, 2, 56,
      23, 4, 60, 19, 4,
    ],
  },
  {
    bpm: 154,
    spb: 16,
    div: 4,
    sw: 0,
    root: 61,
    lead: 'pulse',
    harm: 'pulse',
    bass: 'tri',
    bSt: 'pulse8',
    dSt: 'chip',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [10, 'M'],
      [7, '7'],
      [8, 'M'],
      [10, 'M'],
      [0, 'm'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 15, 2, 4, 19, 2, 6, 15, 2, 8, 14, 2, 10, 12, 2, 12, 7, 4, 16, 15, 2, 18, 12, 2, 20, 15, 2, 22,
      19, 2, 24, 20, 4, 28, 15, 4, 32, 17, 2, 34, 19, 2, 36, 22, 2, 38, 19, 2, 40, 17, 2, 42, 14, 2, 44, 10, 4, 48,
      11, 2, 50, 14, 2, 52, 19, 2, 54, 17, 2, 56, 14, 2, 58, 11, 2, 60, 7, 4,
    ],
    B: [
      0, 20, 3, 3, 19, 1, 4, 15, 2, 6, 12, 2, 8, 15, 2, 10, 19, 2, 12, 20, 4, 16, 22, 3, 19, 20, 1, 20, 17, 2, 22,
      14, 2, 24, 17, 2, 26, 19, 2, 28, 22, 4, 32, 24, 4, 36, 22, 2, 38, 19, 2, 40, 15, 2, 42, 19, 2, 44, 24, 4, 48,
      23, 2, 50, 19, 2, 52, 17, 2, 54, 14, 2, 56, 19, 4, 60, 11, 4,
    ],
  },
  {
    bpm: 168,
    spb: 16,
    div: 4,
    sw: 0,
    root: 62,
    lead: 'metal',
    harm: 'metal',
    bass: 'metal',
    bSt: 'pulse8',
    dSt: 'metal',
    ch: [
      [0, 'm'],
      [8, 'M'],
      [10, 'M'],
      [7, '7'],
      [8, 'M'],
      [10, 'M'],
      [0, 'm'],
      [7, '7'],
    ],
    A: [
      0, 12, 2, 2, 14, 2, 4, 15, 2, 6, 19, 2, 8, 17, 2, 10, 15, 2, 12, 14, 2, 14, 12, 2, 16, 15, 2, 18, 17, 2, 20,
      20, 2, 22, 17, 2, 24, 15, 4, 28, 12, 4, 32, 14, 2, 34, 17, 2, 36, 19, 2, 38, 22, 2, 40, 19, 4, 44, 17, 4, 48,
      19, 2, 50, 17, 2, 52, 14, 2, 54, 11, 2, 56, 14, 4, 60, 19, 4,
    ],
    B: [
      0, 20, 4, 4, 19, 2, 6, 17, 2, 8, 15, 4, 12, 12, 4, 16, 22, 4, 20, 19, 2, 22, 17, 2, 24, 14, 4, 28, 17, 4, 32,
      24, 4, 36, 22, 2, 38, 20, 2, 40, 19, 2, 42, 17, 2, 44, 15, 2, 46, 14, 2, 48, 11, 2, 50, 14, 2, 52, 19, 2, 54,
      23, 2, 56, 24, 4, 60, 19, 4,
    ],
  },
];

function mapMel(arr, len) {
  const m = new Array(len);
  for (let i = 0; i < arr.length; i += 3) m[arr[i]] = [arr[i + 1], arr[i + 2]];
  return m;
}

export function bossScore(ctx, bus, index) {
  const idx = ((Math.floor(Number(index) || 0) % 12) + 12) % 12;
  const s = THEMES[idx];
  const { noise, waves } = getAssets(ctx);
  const nyq = (ctx.sampleRate || 44100) * 0.45;
  const clampF = (f) => Math.max(28, Math.min(nyq, f));

  const mix = ctx.createGain();
  mix.gain.value = 0.46;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 18;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.14;
  const out = ctx.createGain();
  const t0 = ctx.currentTime;
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.linearRampToValueAtTime(0.85, t0 + 0.035);
  mix.connect(comp);
  comp.connect(out);
  if (bus) out.connect(bus);

  const melA = mapMel(s.A, s.spb * 4);
  const melB = mapMel(s.B, s.spb * 4);
  const live = new Set();
  let stopped = false;
  let stopTimer = 0;
  let step = 0;
  let nextT = t0 + 0.03;

  const track = (n) => {
    live.add(n);
    n.onended = () => live.delete(n);
    return n;
  };

  function tone(kind, midi, t, dur, vel, ph) {
    if (live.size > 50) return;
    const f = clampF(m2f(midi));
    const g = ctx.createGain();
    const atk = kind === 'organ' ? 0.012 : kind === 'bell' || kind === 'ice' ? 0.005 : 0.006;
    const d = Math.max(0.035, dur);
    const sus = kind === 'bell' || kind === 'ice' ? 0.18 : kind === 'slap' || kind === 'walk' ? 0.25 : 0.65;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + atk);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vel * sus), t + Math.min(d * 0.65, atk + 0.14));
    g.gain.linearRampToValueAtTime(0.0001, t + d);

    let dest = g;
    if (
      kind === 'saw' ||
      kind === 'acid' ||
      kind === 'brass' ||
      kind === 'metal' ||
      kind === 'slap' ||
      kind === 'walk'
    ) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      const br = 1 + ph * 0.22;
      if (kind === 'acid') {
        flt.Q.value = 5.2;
        flt.frequency.setValueAtTime(clampF(f * 7 * br), t);
        flt.frequency.exponentialRampToValueAtTime(clampF(f * 1.4), t + Math.min(d, 0.22));
      } else if (kind === 'brass') {
        flt.Q.value = 1.4;
        flt.frequency.setValueAtTime(clampF(f * 1.6), t);
        flt.frequency.linearRampToValueAtTime(clampF(f * 5.2 * br), t + 0.03);
        flt.frequency.exponentialRampToValueAtTime(clampF(f * 2.6 * br), t + d);
      } else if (kind === 'metal') {
        flt.Q.value = 2.4;
        flt.frequency.setValueAtTime(clampF(f * 6.5 * br), t);
        flt.frequency.exponentialRampToValueAtTime(clampF(f * 3 * br), t + d);
      } else {
        flt.Q.value = kind === 'slap' ? 3 : 1.2;
        flt.frequency.setValueAtTime(clampF(f * (kind === 'walk' ? 3.2 : 5.5) * br), t);
        flt.frequency.exponentialRampToValueAtTime(clampF(f * 1.6), t + Math.min(d, 0.16));
      }
      flt.connect(g);
      dest = flt;
    }
    g.connect(mix);

    const osc = track(ctx.createOscillator());
    if (kind === 'organ' || kind === 'calli') osc.setPeriodicWave(waves.organ);
    else if (kind === 'pulse') osc.setPeriodicWave(waves.pulse);
    else if (kind === 'brass') osc.setPeriodicWave(waves.brass);
    else if (kind === 'metal') osc.setPeriodicWave(waves.metal);
    else
      osc.type =
        kind === 'sine'
          ? 'sine'
          : kind === 'tri' || kind === 'walk' || kind === 'bell' || kind === 'ice'
            ? 'triangle'
            : 'sawtooth';
    osc.frequency.setValueAtTime(f, t);

    if (kind === 'calli' && d > 0.12) {
      const lfo = track(ctx.createOscillator());
      const lg = ctx.createGain();
      lfo.frequency.value = 6.2;
      lg.gain.value = f * 0.011;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + d + 0.015);
    }

    osc.connect(dest);
    osc.start(t);
    osc.stop(t + d + 0.015);

    if (kind === 'bell' || kind === 'ice') {
      const o2 = track(ctx.createOscillator());
      const g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(clampF(f * (kind === 'ice' ? 2.756 : 3)), t);
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(vel * (kind === 'ice' ? 0.42 : 0.28), t + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(d * 0.7, 0.24));
      o2.connect(g2);
      g2.connect(mix);
      o2.start(t);
      o2.stop(t + Math.min(d, 0.26) + 0.015);
    }
  }

  function drum(type, t, vel, opt) {
    if (live.size > 54) return;
    if (type === 'K' || type === 'T') {
      const o = track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = opt === 'chip' ? 'triangle' : 'sine';
      const f0 = type === 'T' ? clampF(m2f(opt) * 1.45) : opt === 'stomp' ? 128 : opt === 'electro' ? 145 : 165;
      const f1 = type === 'T' ? clampF(m2f(opt)) : opt === 'stomp' ? 42 : opt === 'electro' ? 38 : 48;
      const dur = type === 'T' ? 0.28 : opt === 'electro' ? 0.2 : 0.14;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + (type === 'T' ? 0.05 : 0.075));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(mix);
      o.start(t);
      o.stop(t + dur + 0.015);
      return;
    }
    if (type === 'W') {
      const o = track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(2550, t);
      o.frequency.linearRampToValueAtTime(3050, t + 0.045);
      o.frequency.linearRampToValueAtTime(2750, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.45, t + 0.006);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g);
      g.connect(mix);
      o.start(t);
      o.stop(t + 0.115);
      return;
    }
    if (type === 'B') {
      const o = track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(640, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.55, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g);
      g.connect(mix);
      o.start(t);
      o.stop(t + 0.125);
      return;
    }
    if (type === 'R') {
      const o = track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(opt ? 2100 : 1550, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      o.connect(g);
      g.connect(mix);
      o.start(t);
      o.stop(t + 0.045);
      return;
    }
    const bursts = type === 'C' ? [0, 0.011, 0.023] : [0];
    for (let i = 0; i < bursts.length; i++) {
      const bt = t + bursts[i];
      const src = track(ctx.createBufferSource());
      src.buffer = noise;
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      let dur = 0.032;
      if (type === 'H') {
        flt.type = 'highpass';
        flt.frequency.value = opt === 'ice' ? 9200 : 7200;
      } else if (type === 'O') {
        flt.type = 'highpass';
        flt.frequency.value = 6400;
        dur = 0.14;
      } else if (type === 'C') {
        flt.type = 'bandpass';
        flt.frequency.value = 1450;
        flt.Q.value = 1.6;
        dur = i === 2 ? 0.13 : 0.03;
      } else {
        flt.type = 'bandpass';
        flt.frequency.value = opt === 'chip' ? 2400 : 1850;
        flt.Q.value = 0.9;
        dur = 0.11;
      }
      g.gain.setValueAtTime(0.0001, bt);
      g.gain.linearRampToValueAtTime(vel * (type === 'C' && i < 2 ? 0.7 : 1), bt + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, bt + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(mix);
      src.start(bt);
      src.stop(bt + dur + 0.015);
    }
    if (type === 'S') {
      const o = track(ctx.createOscillator());
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(210, t);
      o.frequency.exponentialRampToValueAtTime(115, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.55, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      o.connect(g);
      g.connect(mix);
      o.start(t);
      o.stop(t + 0.09);
    }
  }

  function scheduleStep(st, t, dur, ph) {
    const spb = s.spb;
    const barTotal = Math.floor(st / spb);
    const bar = barTotal % 8;
    const cyc = Math.floor(barTotal / 8);
    const sub = st % spb;
    const secB = bar >= 4;
    const secStep = (bar % 4) * spb + sub;
    const [cOff, cType] = s.ch[bar];
    const [nOff] = s.ch[(bar + 1) % 8];
    const tri = CH[cType];
    const bRoot = s.root - 24 + cOff;
    const turn = bar === 3 || bar === 7;

    // Drums
    const ds = s.dSt;
    if (ds === 'waltz') {
      if (sub === 0) drum('K', t, 0.34);
      if (sub === 4 || sub === 8) {
        drum('S', t, 0.14);
        drum('R', t, 0.09, sub === 4);
      }
      if (ph >= 1 && sub % 2 === 0) drum('R', t, 0.055, sub % 4 === 0);
      if (ph === 2 && turn && (sub === 10 || sub === 11)) drum('S', t, 0.16);
    } else if (ds === 'stomp') {
      if (sub === 0 || sub === 2 || sub === 8 || sub === 10 || (ph >= 1 && sub === 14))
        drum('K', t, 0.44, 'stomp');
      if (sub === 4 || sub === 12) {
        drum('C', t, 0.28);
        if (ph >= 1) drum('S', t, 0.16);
      }
      if (ph >= 1 && sub % 2 === 0) drum('H', t, 0.065);
      if (ph === 2 && turn && sub >= 12) drum('S', t, 0.15 + (sub - 12) * 0.025);
    } else if (ds === 'jazz') {
      if (sub === 0 || (ph >= 1 && sub === 10)) drum('K', t, 0.28);
      if (sub === 0 || sub === 4 || sub === 6 || sub === 8 || sub === 12 || sub === 14)
        drum('H', t, sub % 4 === 0 ? 0.09 : 0.06);
      if (sub === 4 || sub === 12) drum('R', t, 0.07, 1);
      if ((ph >= 1 && (sub === 6 || sub === 14)) || (turn && sub === 15)) drum('S', t, 0.14);
    } else if (ds === 'circus') {
      if (sub === 0 || sub === 8) drum('K', t, 0.36);
      if (sub === 4 || sub === 12) drum('S', t, 0.22);
      if (sub % 2 === 0) drum('H', t, 0.06);
      if (turn && sub >= (ph === 2 ? 12 : 14)) drum('S', t, 0.18);
    } else if (ds === 'electro') {
      if (sub === 0 || sub === 6 || sub === 10 || (bar % 2 === 1 && sub === 14)) drum('K', t, 0.44, 'electro');
      if (sub === 4 || sub === 12) drum('C', t, 0.22);
      if (sub === 14 && ph >= 1) drum('O', t, 0.09);
      else if (sub % 2 === 0 || ph === 2) drum('H', t, sub % 2 === 0 ? 0.07 : 0.04);
    } else if (ds === 'disco') {
      if (sub % 4 === 0) drum('K', t, 0.4);
      if (sub === 4 || sub === 12) {
        drum('S', t, 0.18);
        drum('C', t, 0.18);
      }
      if (sub % 4 === 2) drum('O', t, 0.1);
      else if (ph >= 1 || sub % 2 === 0) drum('H', t, 0.055);
    } else if (ds === 'ice') {
      if (sub === 0 || sub === 8 || (ph >= 1 && sub === 10)) drum('K', t, 0.34);
      if (sub === 4 || sub === 12) drum('S', t, 0.16);
      if (sub % 4 === 2) drum('R', t, 0.09, 1);
      if (sub % 2 === 0 || ph === 2) drum('H', t, 0.065, 'ice');
    } else if (ds === 'clock') {
      if (sub === 0 || sub === 8 || (ph >= 1 && sub === 10)) drum('K', t, 0.36);
      if (sub === 4 || sub === 12) drum('S', t, 0.18);
      if (sub % 2 === 0 || ph >= 1) drum('R', t, sub % 2 === 0 ? 0.1 : 0.055, sub % 2 === 0);
      if ((bar === 3 && sub === 14) || (bar === 7 && sub === 12) || (ph === 2 && bar === 5 && sub === 14))
        drum('W', t, 0.14);
    } else if (ds === 'gallop') {
      const gal = sub % 3 !== 1;
      if (gal && (ph >= 1 || sub < 9)) drum('K', t, 0.38);
      if (sub === 3 || sub === 9) drum('S', t, 0.24);
      if (sub % 3 === 0 || ph === 2) drum('H', t, sub % 3 === 0 ? 0.09 : 0.045);
    } else if (ds === 'organ') {
      if (sub === 0 || sub === 8) drum('T', t, 0.38, bRoot);
      if ((sub === 4 || sub === 12) && ph >= 1) drum('S', t, 0.18);
      if (sub % 4 === 2 && ph === 2) drum('H', t, 0.06);
      if (turn && (sub === 14 || (ph >= 1 && sub === 15))) drum('B', t, 0.2);
    } else if (ds === 'chip') {
      if (sub === 0 || sub === 6 || sub === 8 || (ph >= 1 && sub === 14)) drum('K', t, 0.36, 'chip');
      if (sub === 4 || sub === 12) drum('S', t, 0.2, 'chip');
      if (sub % 2 === 0 || ph === 2) drum('H', t, 0.06);
      if (turn && sub >= 13 && ph >= 1) drum('S', t, 0.15, 'chip');
    } else {
      if (
        ph === 2
          ? sub % 2 === 0 || sub >= 12
          : ph === 1
            ? sub % 2 === 0
            : sub === 0 || sub === 2 || sub === 8 || sub === 10 || sub === 14
      )
        drum('K', t, 0.38);
      if (sub === 4 || sub === 12) drum('S', t, 0.24);
      if (sub === 0 && bar % 2 === 0) drum('O', t, 0.11);
      else if (sub % 2 === 0) drum('H', t, 0.075);
    }

    // Bass
    const bs = s.bSt;
    if (bs === 'waltz') {
      if (sub === 0) tone(s.bass, bRoot, t, dur * 3.6, 0.28, ph);
      else if (ph === 2 && sub === 8) tone(s.bass, bRoot + 7, t, dur * 2.5, 0.2, ph);
    } else if (bs === 'stomp') {
      if (sub === 0 || sub === 2 || sub === 8 || sub === 10 || (ph >= 1 && sub % 2 === 0)) {
        tone(s.bass, bRoot + (sub === 14 ? 7 : 0), t, dur * 1.7, 0.26, ph);
      }
    } else if (bs === 'walk') {
      if (sub % 4 === 0) {
        const w =
          sub === 0
            ? bRoot
            : sub === 4
              ? bRoot + tri[1]
              : sub === 8
                ? bRoot + tri[2]
                : s.root - 24 + nOff + (nOff > cOff ? -1 : 1);
        tone(s.bass, w, t, dur * 3.4, 0.28, ph);
      } else if (ph >= 1 && sub === 14) {
        tone(s.bass, bRoot + 7, t, dur * 1.4, 0.18, ph);
      }
    } else if (bs === 'oompah') {
      if (sub === 0) tone(s.bass, bRoot, t, dur * 3.2, 0.3, ph);
      else if (sub === 8) tone(s.bass, bRoot + 7, t, dur * 3.2, 0.26, ph);
      else if (ph >= 1 && (sub === 4 || sub === 12)) tone(s.bass, bRoot + 12, t, dur * 1.6, 0.17, ph);
    } else if (bs === 'planet') {
      if (sub === 0 || sub === 3 || sub === 6 || sub === 10 || sub === 12 || (ph >= 1 && sub === 14)) {
        const o = sub === 6 || sub === 14 ? 12 : sub === 10 ? 10 : sub === 12 ? 7 : 0;
        tone(s.bass, bRoot + o, t, dur * 1.9, 0.3, ph);
      }
    } else if (bs === 'disco') {
      if (sub % 2 === 0 || (ph === 2 && sub === 15)) {
        tone(s.bass, bRoot + (sub % 4 === 2 ? 12 : 0), t, dur * 1.55, 0.28, ph);
      }
    } else if (bs === 'gallop') {
      if (sub % 3 !== 1) tone(s.bass, bRoot + (sub >= 9 && ph >= 1 ? 7 : 0), t, dur * 1.2, 0.26, ph);
    } else if (bs === 'pedal') {
      if (sub === 0) tone(s.bass, bRoot, t, dur * (ph >= 1 ? 7.5 : 15), 0.26, ph);
      else if (ph >= 1 && sub === 8) tone(s.bass, bRoot + (ph === 2 ? 12 : 7), t, dur * 7.5, 0.24, ph);
    } else {
      if (sub % 2 === 0 || (ph === 2 && sub >= 12)) {
        tone(s.bass, bRoot + (sub === 14 ? 7 : sub % 4 === 2 && ph >= 1 ? 12 : 0), t, dur * 1.6, 0.25, ph);
      }
    }

    // Harmony / Accompaniment & Phase Arp
    const hBase = s.root - 12 + cOff;
    if (ds === 'waltz' && (sub === 4 || sub === 8)) {
      for (let i = 0; i < 3; i++) tone(s.harm, hBase + tri[i], t, dur * 2.2, 0.055, ph);
    } else if (ds === 'circus' && sub % 4 === 2) {
      for (let i = 0; i < 3; i++) tone(s.harm, hBase + tri[i], t, dur * 1.4, 0.055, ph);
    } else if (ds === 'organ' && (sub === 0 || (ph >= 1 && sub === 8))) {
      for (let i = 0; i < 3; i++) tone(s.harm, hBase + tri[i], t, dur * 7.2, 0.06, ph);
    } else if (ds === 'jazz' && (sub === 6 || sub === 14 || (ph >= 1 && sub === 0))) {
      for (let i = 0; i < Math.min(3, tri.length); i++) tone(s.harm, hBase + 12 + tri[i], t, dur * 1.8, 0.055, ph);
    } else if (ds === 'disco' && sub % 4 === 2 && ph >= 1) {
      for (let i = 0; i < 3; i++) tone(s.harm, hBase + 12 + tri[i], t, dur * 1.1, 0.05, ph);
    } else if (
      ph >= 1 &&
      (ds === 'chip' ||
        ds === 'ice' ||
        ds === 'clock' ||
        ds === 'electro' ||
        ds === 'metal' ||
        ds === 'gallop' ||
        ds === 'stomp')
    ) {
      if (ph === 2 || sub % 2 === 0) {
        const arpNote = hBase + 12 + tri[sub % tri.length] + (ph === 2 && sub % 4 === 3 ? 12 : 0);
        tone(s.harm, arpNote, t, dur * 1.15, ph === 2 ? 0.085 : 0.065, ph);
      }
    }

    // Lead Melody + Variation + Phase 2 Harmony
    const ev = (secB ? melB : melA)[secStep];
    if (ev) {
      const lift = secB && cyc % 2 === 1 && ph >= 1 ? 12 : 0;
      const note = s.root + ev[0] + lift;
      const lDur = dur * ev[1] * 0.92;
      tone(s.lead, note, t, lDur, 0.21 + ph * 0.015, ph);
      if (ph === 2 && (secB || ev[1] >= 3)) {
        const harmOff = cType === 'M' ? 4 : cType === 'm' || cType === 'm7' ? 3 : 7;
        tone(s.lead, note - 12 + harmOff, t, lDur * 0.85, 0.075, ph);
      }
    }
  }

  return {
    tick(phase) {
      if (stopped || !ctx || ctx.state === 'suspended' || ctx.state === 'closed') return;
      const ph = Math.max(0, Math.min(2, phase | 0));
      const now = ctx.currentTime;
      if (nextT < now - 0.2) nextT = now + 0.025;
      const bpm = s.bpm * (1 + ph * 0.065);
      const baseDur = 60 / bpm / s.div;
      let count = 0;
      while (nextT < now + 0.11 && count < 6) {
        const odd = step % 2 === 1;
        const stepDur = s.sw ? baseDur * (odd ? 1 - s.sw : 1 + s.sw) : baseDur;
        scheduleStep(step, Math.max(now + 0.005, nextT), stepDur, ph);
        nextT += stepDur;
        step++;
        count++;
      }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      try {
        const cur = Math.max(0.0001, out.gain.value);
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(cur, t);
        out.gain.linearRampToValueAtTime(0.0001, t + 0.065);
      } catch (_) {}
      live.forEach((n) => {
        try {
          n.stop(t + 0.07);
        } catch (_) {}
      });
      if (stopTimer) clearTimeout(stopTimer);
      stopTimer = setTimeout(() => {
        stopTimer = 0;
        live.clear();
        try {
          mix.disconnect();
        } catch (_) {}
        try {
          comp.disconnect();
        } catch (_) {}
        try {
          out.disconnect();
        } catch (_) {}
      }, 95);
    },
  };
}
