export function streetBand(ctx, bus) {
  const out = bus || ctx.destination;
  const active = new Set();
  const nodes = [];
  let stopped = false;
  let nextTime = null;
  let slot = 0;
  let bar = 0;
  let chorus = 0;
  let heat = 0;
  let seeded = 0x51a7c3d9;

  const rnd = () => {
    seeded = (seeded + 0x6d2b79f5) | 0;
    let t = Math.imul(seeded ^ (seeded >>> 15), 1 | seeded);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const track = (n) => {
    nodes.push(n);
    return n;
  };
  const trackSrc = (s) => {
    active.add(s);
    s.onended = () => active.delete(s);
    return s;
  };

  // Master safety chain: warm sub-cut -> glue compressor -> gentle soft-clipper -> ceiling gain (< 0.33 peak)
  const mixBus = track(ctx.createGain());
  mixBus.gain.value = 0.92;

  const hp = track(ctx.createBiquadFilter());
  hp.type = 'highpass';
  hp.frequency.value = 34;

  const comp = track(ctx.createDynamicsCompressor());
  comp.threshold.value = -16;
  comp.knee.value = 18;
  comp.ratio.value = 3.8;
  comp.attack.value = 0.004;
  comp.release.value = 0.13;

  const shaper = track(ctx.createWaveShaper());
  const curve = new Float32Array(513);
  for (let i = 0; i < 513; i++) {
    const x = i / 256 - 1;
    curve[i] = Math.tanh(x * 1.35) * 0.85;
  }
  shaper.curve = curve;

  const master = track(ctx.createGain());
  master.gain.value = 0.33;

  // Subtle street-corner early reflections (feedback-free, clean release)
  const ambIn = track(ctx.createGain());
  ambIn.gain.value = 0.07;
  const ambLp = track(ctx.createBiquadFilter());
  ambLp.type = 'lowpass';
  ambLp.frequency.value = 2600;
  const dL = track(ctx.createDelay(0.1));
  dL.delayTime.value = 0.023;
  const dR = track(ctx.createDelay(0.1));
  dR.delayTime.value = 0.041;

  mixBus.connect(hp);
  hp.connect(comp);
  comp.connect(shaper);
  shaper.connect(master);
  master.connect(out);

  mixBus.connect(ambIn);
  ambIn.connect(ambLp);
  ambLp.connect(dL);
  ambLp.connect(dR);
  dL.connect(hp);
  dR.connect(hp);

  const mkPan = (v) => {
    if (typeof ctx.createStereoPanner === 'function') {
      const p = track(ctx.createStereoPanner());
      p.pan.value = v;
      p.connect(mixBus);
      return p;
    }
    const g = track(ctx.createGain());
    g.connect(mixBus);
    return g;
  };

  const panTpt = mkPan(0.24);
  const panBsn = mkPan(-0.26);
  const panGtr = mkPan(-0.14);
  const panBas = mkPan(0);
  const panDrm = mkPan(0.1);

  // Custom harmonic tables for acoustic warmth (zero mechanical beeps)
  const mkWave = (amps) => {
    const r = new Float32Array(amps.length + 1);
    const im = new Float32Array(amps.length + 1);
    for (let i = 0; i < amps.length; i++) im[i + 1] = amps[i];
    return ctx.createPeriodicWave(r, im, { disableNormalization: false });
  };
  const waveTpt = mkWave([0.42, 0.95, 1.0, 0.82, 0.62, 0.44, 0.28, 0.16, 0.09]);
  const waveBsn = mkWave([0.85, 0.92, 0.78, 0.48, 0.22, 0.34, 0.18, 0.08, 0.04]);
  const waveBas = mkWave([1.0, 0.48, 0.18, 0.07, 0.03]);
  const waveGtr = mkWave([0.9, 0.55, 0.35, 0.2, 0.11, 0.06, 0.03]);

  // Pink-tinted brush noise buffer (1.4s, generated synchronously)
  const sr = ctx.sampleRate || 44100;
  const nLen = Math.floor(sr * 1.4);
  const noiseBuf = ctx.createBuffer(1, nLen, sr);
  const nd = noiseBuf.getChannelData(0);
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < nLen; i++) {
    const w = rnd() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.03;
    b1 = 0.985 * b1 + w * 0.05;
    b2 = 0.95 * b2 + w * 0.09;
    nd[i] = (b0 + b1 + b2 + w * 0.18) * 1.6;
  }

  const safeT = (t) => Math.max(t, ctx.currentTime + 0.002);

  // Muted Trumpet: Harmon-wah nasal formant, lip breath burst, pitch scoop/fall, subtle vibrato
  const playTrumpet = (t0, midi, dur, vel, bend = 0, style = '') => {
    const t = safeT(t0);
    const ghost = style === 'g' || vel < 0.48;
    const f = mtof(midi);
    const osc = trackSrc(ctx.createOscillator());
    osc.setPeriodicWave(waveTpt);

    if (bend > 0) {
      osc.frequency.setValueAtTime(f * Math.pow(2, -bend / 1200), t);
      osc.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.055, dur * 0.38));
    } else {
      osc.frequency.setValueAtTime(f, t);
      if (bend < 0) {
        const fallStart = t + Math.max(0.04, dur * 0.52);
        osc.frequency.setValueAtTime(f, fallStart);
        osc.frequency.exponentialRampToValueAtTime(f * Math.pow(2, bend / 1200), t + dur + 0.04);
      }
    }

    // Gentle human vibrato on sustained notes
    if (dur > 0.24 && !ghost) {
      const lfo = trackSrc(ctx.createOscillator());
      const lfoG = ctx.createGain();
      lfo.frequency.value = 5.2 + rnd() * 0.6;
      lfoG.gain.setValueAtTime(0.0001, t);
      lfoG.gain.setValueAtTime(0.0001, t + 0.11);
      lfoG.gain.linearRampToValueAtTime(f * (0.007 + heat * 0.004), t + Math.min(dur, 0.28));
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.06);
    }

    // Harmon-mute bandpass formant + warm ceiling lowpass
    const wah = ctx.createBiquadFilter();
    wah.type = 'bandpass';
    wah.Q.value = ghost ? 2.1 : 2.8;
    const baseWah = ghost ? 1150 : 1280 + heat * 360;
    const peakWah = style === 'w' ? baseWah + 720 : baseWah + 340;
    wah.frequency.setValueAtTime(baseWah * 0.82, t);
    wah.frequency.exponentialRampToValueAtTime(peakWah, t + Math.min(0.08, dur * 0.45));
    wah.frequency.exponentialRampToValueAtTime(baseWah * 0.92, t + dur + 0.04);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = ghost ? 2400 : 3900 + heat * 900;

    const env = ctx.createGain();
    const peak = vel * (ghost ? 0.14 : 0.27);
    const atk = style === 's' ? 0.012 : 0.024;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + atk);
    env.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, peak * 0.72),
      t + Math.max(atk + 0.02, dur * 0.78),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.045);

    osc.connect(wah);
    wah.connect(lp);
    lp.connect(env);
    env.connect(panTpt);
    osc.start(t);
    osc.stop(t + dur + 0.06);

    // Subtle brass lip-puff transient
    if (!ghost) {
      const nz = trackSrc(ctx.createBufferSource());
      nz.buffer = noiseBuf;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = 2200;
      nf.Q.value = 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(vel * 0.045, t + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
      nz.connect(nf);
      nf.connect(ng);
      ng.connect(panTpt);
      nz.start(t, rnd() * 0.8, 0.04);
    }
  };

  // Cheeky Bassoon: Hollow double-reed dual formant (490Hz + 1160Hz), woody reed click, playful bends
  const playBassoon = (t0, midi, dur, vel, bend = 0, style = '') => {
    const t = safeT(t0);
    const ghost = style === 'g' || vel < 0.48;
    const f = mtof(midi);
    const osc = trackSrc(ctx.createOscillator());
    osc.setPeriodicWave(waveBsn);

    if (bend > 0) {
      osc.frequency.setValueAtTime(f * Math.pow(2, -bend / 1200), t);
      osc.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.05, dur * 0.35));
    } else {
      osc.frequency.setValueAtTime(f, t);
      if (bend < 0) {
        const fs = t + Math.max(0.035, dur * 0.56);
        osc.frequency.setValueAtTime(f, fs);
        osc.frequency.exponentialRampToValueAtTime(f * Math.pow(2, bend / 1200), t + dur + 0.04);
      }
    }

    const f1 = ctx.createBiquadFilter();
    f1.type = 'peaking';
    f1.frequency.value = 490;
    f1.Q.value = 2.6;
    f1.gain.value = 6.5;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'peaking';
    f2.frequency.value = 1160;
    f2.Q.value = 3.2;
    f2.gain.value = 5.2;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(ghost ? 1200 : 2100 + heat * 350, t);
    lp.frequency.exponentialRampToValueAtTime(1050, t + dur + 0.04);

    const env = ctx.createGain();
    const peak = vel * (ghost ? 0.16 : 0.31);
    const atk = style === 's' ? 0.011 : 0.022;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + atk);
    env.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, peak * 0.78),
      t + Math.max(atk + 0.02, dur * 0.75),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

    osc.connect(f1);
    f1.connect(f2);
    f2.connect(lp);
    lp.connect(env);
    env.connect(panBsn);
    osc.start(t);
    osc.stop(t + dur + 0.065);

    // Tiny double-reed chiff
    const nz = trackSrc(ctx.createBufferSource());
    nz.buffer = noiseBuf;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 1380;
    nf.Q.value = 3;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(vel * 0.032, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    nz.connect(nf);
    nf.connect(ng);
    ng.connect(panBsn);
    nz.start(t, rnd() * 0.8, 0.03);
  };

  // Warm Strummed Jazz Guitar / Banjo-Uke Chords (staggered per-string strum + body resonance)
  const playStrum = (t0, notes, dur, vel, up = false, chuck = false) => {
    const order = up ? [...notes].reverse() : notes;
    const spread = chuck ? 0.007 : 0.013 + rnd() * 0.004;
    const decay = chuck ? 0.055 : Math.max(0.14, dur);

    for (let i = 0; i < order.length; i++) {
      const t = safeT(t0 + i * spread);
      const osc = trackSrc(ctx.createOscillator());
      osc.setPeriodicWave(waveGtr);
      osc.frequency.setValueAtTime(mtof(order[i]) * (1 + (rnd() - 0.5) * 0.0025), t);

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.Q.value = 0.9;
      flt.frequency.setValueAtTime(chuck ? 1500 : 2500 + heat * 600, t);
      flt.frequency.exponentialRampToValueAtTime(chuck ? 360 : 540, t + decay);

      const env = ctx.createGain();
      const peak = vel * (chuck ? 0.075 : 0.082) * (1 - i * 0.06);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + decay + 0.03);

      osc.connect(flt);
      flt.connect(env);
      env.connect(panGtr);
      osc.start(t);
      osc.stop(t + decay + 0.04);
    }

    // Subtle acoustic pick brush
    const pt = safeT(t0);
    const nz = trackSrc(ctx.createBufferSource());
    nz.buffer = noiseBuf;
    const pf = ctx.createBiquadFilter();
    pf.type = 'bandpass';
    pf.frequency.value = chuck ? 2900 : 2100;
    pf.Q.value = 1.4;
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, pt);
    pg.gain.linearRampToValueAtTime(vel * (chuck ? 0.048 : 0.026), pt + 0.005);
    pg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.035);
    nz.connect(pf);
    pf.connect(pg);
    pg.connect(panGtr);
    nz.start(pt, rnd() * 0.8, 0.045);
  };

  // Cheeky Walking Bass (upright wood thump + tuba warmth + occasional grace slide)
  const playBass = (t0, midi, dur, vel, slideFrom = 0, ghost = false) => {
    const t = safeT(t0);
    const f = mtof(midi);
    const osc = trackSrc(ctx.createOscillator());
    osc.setPeriodicWave(waveBas);
    if (slideFrom) {
      osc.frequency.setValueAtTime(mtof(slideFrom), t);
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.048);
    } else {
      osc.frequency.setValueAtTime(f, t);
    }

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(ghost ? 380 : 720 + heat * 180, t);
    lp.frequency.exponentialRampToValueAtTime(210, t + Math.max(0.09, dur * 0.8));

    const env = ctx.createGain();
    const peak = vel * (ghost ? 0.16 : 0.34);
    const rel = ghost ? 0.07 : dur;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.009);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.45), t + rel * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, t + rel + 0.04);

    osc.connect(lp);
    lp.connect(env);
    env.connect(panBas);
    osc.start(t);
    osc.stop(t + rel + 0.055);

    // Subtle finger-on-wood knock
    const kn = trackSrc(ctx.createOscillator());
    const kg = ctx.createGain();
    kn.frequency.setValueAtTime(165, t);
    kn.frequency.exponentialRampToValueAtTime(72, t + 0.025);
    kg.gain.setValueAtTime(0.0001, t);
    kg.gain.linearRampToValueAtTime(vel * (ghost ? 0.06 : 0.09), t + 0.003);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    kn.connect(kg);
    kg.connect(panBas);
    kn.start(t);
    kn.stop(t + 0.036);
  };

  // Brush Drums: swish, tap/rim, hi-hat chick, warm feather kick
  const playBrush = (t0, kind, vel) => {
    const t = safeT(t0);
    if (kind === 'kick') {
      const osc = trackSrc(ctx.createOscillator());
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 230;
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(106, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.075);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.29, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(lp);
      lp.connect(g);
      g.connect(panDrm);
      osc.start(t);
      osc.stop(t + 0.18);
      return;
    }

    const nz = trackSrc(ctx.createBufferSource());
    nz.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    if (kind === 'swish') {
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(3400 + rnd() * 500, t);
      flt.frequency.linearRampToValueAtTime(4600, t + 0.12);
      flt.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.075, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      nz.connect(flt);
      flt.connect(g);
      g.connect(panDrm);
      nz.start(t, rnd() * 0.9, 0.18);
    } else if (kind === 'chick') {
      flt.type = 'highpass';
      flt.frequency.value = 6600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.095, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      nz.connect(flt);
      flt.connect(g);
      g.connect(panDrm);
      nz.start(t, rnd() * 0.9, 0.055);
    } else {
      // Crisp brush snare tap / cheeky rim-pop
      flt.type = 'bandpass';
      flt.frequency.value = kind === 'rim' ? 1950 : 2800;
      flt.Q.value = kind === 'rim' ? 3.4 : 1.7;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * (kind === 'rim' ? 0.11 : 0.09), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'rim' ? 0.048 : 0.085));
      nz.connect(flt);
      flt.connect(g);
      g.connect(panDrm);
      nz.start(t, rnd() * 0.9, 0.1);

      const body = trackSrc(ctx.createOscillator());
      const bg = ctx.createGain();
      body.frequency.setValueAtTime(kind === 'rim' ? 360 : 198, t);
      body.frequency.exponentialRampToValueAtTime(kind === 'rim' ? 240 : 142, t + 0.035);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(vel * 0.055, t + 0.003);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      body.connect(bg);
      bg.connect(panDrm);
      body.start(t);
      body.stop(t + 0.05);
    }
  };

  // Warm voice-led 4-note jazz voicings in F Major
  const CHORDS = {
    F6: [53, 57, 60, 62],
    F7: [53, 57, 60, 63],
    D7: [50, 54, 57, 60],
    Gm7: [55, 58, 62, 65],
    C7: [52, 55, 58, 62],
    C7a: [52, 56, 58, 62],
    A7: [52, 55, 57, 61],
    Bb6: [53, 55, 58, 62],
    Bdim: [53, 56, 59, 62],
    G7: [53, 55, 59, 62],
  };

  // Original 32-bar A1-A2-B-A3 Lead Sheet ("Puddle-Jump Rag" in F Major)
  // Entry: c=[beat1Chord, beat3Chord], b=[q1,q2,q3,q4 bass], m=barMode,
  // t=[[slot,midi,durSlots,vel,bend,style], ...], bs=[[...]]
  const FORM = [
    // --- A1 (Bars 0-7): Sunny Strut & Call-Response ---
    {
      c: ['F6', 'F6'],
      b: [41, 45, 48, 50],
      t: [
        [0, 72, 0.7, 0.85, 35],
        [1, 74, 0.75, 0.76, 0],
        [2, 77, 1.5, 0.94, 50, 'w'],
        [5, 74, 0.55, 0.42, 0, 'g'],
        [6, 72, 0.85, 0.82, -45],
      ],
    },
    {
      c: ['D7', 'D7'],
      b: [50, 48, 45, 42],
      bs: [
        [1, 50, 0.65, 0.82, 0, 's'],
        [2, 54, 0.65, 0.86, 30],
        [3, 57, 0.75, 0.9, 0],
        [4, 60, 1.5, 0.94, 55],
        [6, 57, 0.65, 0.74, -35],
      ],
    },
    {
      c: ['Gm7', 'Gm7'],
      b: [43, 46, 50, 49],
      t: [
        [1, 70, 0.75, 0.82, 40],
        [2, 74, 0.7, 0.86, 0],
        [3, 77, 1.5, 0.92, 45, 'w'],
        [6, 74, 0.8, 0.78, -30],
      ],
    },
    {
      c: ['C7', 'C7'],
      b: [48, 0, 0, 40],
      m: 'stop',
      t: [[0, 76, 0.6, 0.94, -55, 's']],
      bs: [
        [6, 55, 0.55, 0.78, 0, 's'],
        [7, 57, 0.68, 0.88, 35],
      ],
    },
    {
      c: ['F6', 'F6'],
      b: [41, 43, 44, 45],
      t: [
        [0, 69, 0.65, 0.78, 30],
        [1, 72, 0.75, 0.84, 0],
        [2, 74, 0.75, 0.88, 0],
        [3, 77, 1.55, 0.94, 55, 'w'],
        [6, 72, 0.75, 0.74, -40],
      ],
    },
    {
      c: ['A7', 'A7'],
      b: [45, 49, 48, 47],
      bs: [
        [1, 61, 0.58, 0.84, 40, 's'],
        [2, 62, 0.5, 0.44, 0, 'g'],
        [3, 61, 0.6, 0.82, 0],
        [4, 57, 0.8, 0.88, -30],
        [6, 55, 0.85, 0.85, 35],
      ],
    },
    {
      c: ['Bb6', 'Bdim'],
      b: [46, 50, 47, 50],
      t: [
        [0, 74, 0.8, 0.88, 40],
        [2, 77, 1.05, 0.92, -35],
      ],
      bs: [
        [4, 53, 0.65, 0.84, 0, 's'],
        [5, 56, 0.68, 0.88, 35],
        [6, 59, 0.85, 0.92, 40],
      ],
    },
    {
      c: ['C7', 'C7a'],
      b: [48, 43, 45, 40],
      t: [
        [0, 72, 1.35, 0.9, 45, 'w'],
        [3, 70, 0.55, 0.42, 0, 'g'],
        [4, 67, 0.8, 0.82, -55],
      ],
      bs: [[7, 52, 0.58, 0.76, 25]],
    },

    // --- A2 (Bars 8-15): Playful Answer & Breath Break ---
    {
      c: ['F6', 'F6'],
      b: [41, 48, 45, 50],
      t: [
        [0, 72, 0.68, 0.84, 30],
        [1, 77, 0.75, 0.9, 0],
        [2, 81, 1.35, 0.94, 55, 'w'],
        [5, 79, 0.5, 0.44, 0, 'g'],
        [6, 77, 0.85, 0.84, -45],
      ],
    },
    {
      c: ['D7', 'D7'],
      b: [50, 45, 42, 44],
      bs: [
        [1, 60, 0.62, 0.88, 35, 's'],
        [2, 57, 0.62, 0.82, 0],
        [3, 54, 0.68, 0.85, 0],
        [4, 50, 1.25, 0.92, -45],
        [7, 54, 0.58, 0.74, 30],
      ],
    },
    {
      c: ['Gm7', 'Gm7'],
      b: [43, 46, 50, 47],
      t: [
        [0, 67, 0.68, 0.78, 35],
        [1, 70, 0.68, 0.82, 0],
        [2, 74, 1.2, 0.9, 45, 'w'],
        [5, 72, 0.52, 0.42, 0, 'g'],
        [6, 70, 0.82, 0.84, -35],
      ],
    },
    {
      c: ['C7', 'C7'],
      b: [48, 43, 46, 40],
      bs: [
        [0, 55, 0.58, 0.85, 0, 's'],
        [1, 58, 0.58, 0.88, 40],
        [2, 62, 0.9, 0.92, 50],
        [4, 60, 0.7, 0.82, -40],
        [6, 58, 0.7, 0.78, -30],
      ],
    },
    {
      c: ['F6', 'F6'],
      b: [41, 45, 48, 49],
      t: [
        [0, 69, 0.68, 0.84, 30],
        [2, 72, 0.8, 0.88, 0],
        [6, 74, 0.9, 0.9, 45, 'w'],
      ],
      bs: [
        [3, 53, 0.62, 0.84, 25, 's'],
        [4, 57, 0.7, 0.86, 0],
      ],
    },
    {
      c: ['D7', 'D7'],
      b: [50, 48, 45, 44],
      t: [
        [0, 72, 1.35, 0.92, 55, 'w'],
        [3, 69, 0.55, 0.42, 0, 'g'],
        [4, 66, 0.88, 0.84, -50],
      ],
      bs: [
        [6, 50, 0.65, 0.84, 0, 's'],
        [7, 54, 0.62, 0.82, 25],
      ],
    },
    {
      c: ['Gm7', 'C7'],
      b: [43, 46, 48, 40],
      t: [
        [0, 67, 0.68, 0.82, 30],
        [1, 70, 0.68, 0.86, 0],
        [2, 74, 0.78, 0.9, 0],
        [4, 76, 0.9, 0.92, 45, 'w'],
        [6, 79, 0.78, 0.86, -40],
      ],
    },
    {
      c: ['F6', 'F7'],
      b: [41, 0, 45, 48],
      m: 'breath',
      t: [[0, 77, 1.15, 0.94, 35, 'w']],
      bs: [
        [5, 53, 0.58, 0.8, 0, 's'],
        [6, 55, 0.62, 0.86, 25],
        [7, 57, 0.68, 0.9, 35],
      ],
    },

    // --- B (Bars 16-23): Funky Bridge (Bassoon Spotlight & Trumpet Heckles) ---
    {
      c: ['Bb6', 'Bb6'],
      b: [46, 50, 53, 50],
      bs: [
        [0, 58, 1.1, 0.92, 45],
        [2, 62, 0.68, 0.86, 0],
        [3, 65, 1.2, 0.94, 50],
        [6, 62, 0.7, 0.82, -30],
      ],
    },
    {
      c: ['Bb6', 'Bb6'],
      b: [46, 45, 43, 42],
      bs: [[0, 58, 0.88, 0.88, -35]],
      t: [
        [3, 77, 0.52, 0.88, 40, 's'],
        [5, 74, 0.48, 0.44, 0, 'g'],
        [6, 77, 0.75, 0.92, -45, 'w'],
      ],
    },
    {
      c: ['F6', 'F6'],
      b: [41, 45, 48, 50],
      bs: [
        [0, 57, 0.78, 0.88, 30],
        [1, 60, 0.68, 0.85, 0],
        [2, 62, 0.78, 0.9, 0],
        [3, 65, 1.3, 0.94, 45],
        [6, 60, 0.7, 0.8, -30],
      ],
    },
    {
      c: ['F6', 'F6'],
      b: [53, 50, 48, 44],
      t: [
        [1, 81, 0.68, 0.88, 50, 'w'],
        [2, 79, 0.68, 0.84, 0],
        [3, 77, 1.1, 0.9, -65],
      ],
      bs: [
        [6, 57, 0.62, 0.78, 0, 's'],
        [7, 59, 0.62, 0.84, 30],
      ],
    },
    {
      c: ['G7', 'G7'],
      b: [43, 47, 50, 53],
      bs: [
        [0, 62, 1.05, 0.92, 45],
        [2, 65, 0.78, 0.9, 0],
      ],
      t: [
        [3, 71, 0.68, 0.86, 40],
        [4, 74, 0.78, 0.9, 0],
        [6, 77, 0.98, 0.94, 50, 'w'],
      ],
    },
    {
      c: ['G7', 'G7'],
      b: [43, 47, 0, 44],
      m: 'stop2',
      t: [[0, 79, 0.58, 0.94, -55, 's']],
      bs: [
        [5, 59, 0.48, 0.45, 0, 'g'],
        [6, 55, 0.75, 0.9, -40, 's'],
      ],
    },
    {
      c: ['Gm7', 'Gm7'],
      b: [43, 46, 50, 49],
      t: [
        [0, 77, 0.68, 0.88, 35],
        [1, 74, 0.68, 0.84, 0],
        [2, 70, 0.68, 0.86, 0],
        [3, 74, 0.78, 0.88, 40],
        [5, 72, 0.52, 0.44, 0, 'g'],
        [6, 70, 0.85, 0.84, -35],
      ],
    },
    {
      c: ['C7', 'C7a'],
      b: [48, 0, 0, 40],
      m: 'stop',
      t: [
        [0, 67, 0.65, 0.92, -45, 's'],
        [5, 67, 0.52, 0.72, 0],
        [6, 69, 0.62, 0.82, 30],
        [7, 70, 0.68, 0.88, 35],
      ],
      bs: [[0, 52, 0.65, 0.9, -30, 's']],
    },

    // --- A3 (Bars 24-31): Joyful Finale & Cheeky Tag ---
    {
      c: ['F6', 'F6'],
      b: [41, 45, 48, 50],
      t: [
        [0, 72, 0.68, 0.88, 35],
        [1, 74, 0.72, 0.86, 0],
        [2, 77, 1.4, 0.96, 55, 'w'],
        [5, 74, 0.52, 0.44, 0, 'g'],
        [6, 72, 0.85, 0.86, -40],
      ],
    },
    {
      c: ['D7', 'D7'],
      b: [50, 48, 45, 42],
      bs: [
        [0, 57, 0.62, 0.84, 0, 's'],
        [1, 60, 0.68, 0.88, 35],
        [2, 62, 0.78, 0.92, 0],
        [4, 60, 1.1, 0.9, -45],
        [6, 54, 0.68, 0.82, 0],
      ],
    },
    {
      c: ['Gm7', 'Gm7'],
      b: [43, 46, 50, 49],
      t: [
        [1, 74, 0.68, 0.86, 40],
        [2, 77, 0.68, 0.9, 0],
        [3, 79, 1.4, 0.95, 55, 'w'],
        [6, 77, 0.75, 0.84, -40],
      ],
    },
    {
      c: ['C7', 'C7'],
      b: [48, 43, 46, 40],
      bs: [
        [0, 64, 0.68, 0.9, 40],
        [2, 62, 0.68, 0.86, 0],
        [3, 58, 0.78, 0.88, 0],
        [4, 55, 1.1, 0.9, -45],
        [7, 52, 0.58, 0.75, 25],
      ],
    },
    {
      c: ['F6', 'F7'],
      b: [41, 43, 44, 45],
      t: [
        [0, 77, 0.78, 0.92, 40, 'w'],
        [2, 72, 0.68, 0.84, 0],
        [4, 75, 1.2, 0.92, 55, 'w'],
        [6, 72, 0.7, 0.8, -35],
      ],
    },
    {
      c: ['Bb6', 'Bdim'],
      b: [46, 50, 47, 50],
      t: [
        [0, 74, 0.78, 0.9, 35],
        [2, 77, 0.88, 0.92, 0],
        [4, 80, 1.1, 0.94, 50, 'w'],
        [6, 77, 0.75, 0.86, -35],
      ],
      bs: [
        [4, 59, 0.78, 0.86, 30],
        [6, 62, 0.78, 0.88, 0],
      ],
    },
    {
      c: ['F6', 'D7'],
      b: [48, 45, 50, 44],
      t: [
        [0, 81, 0.85, 0.95, 50, 'w'],
        [2, 77, 0.7, 0.86, -35],
      ],
      bs: [
        [4, 62, 0.68, 0.88, 35, 's'],
        [5, 60, 0.58, 0.82, 0],
        [6, 57, 0.75, 0.86, -35],
      ],
    },
    {
      c: ['Gm7', 'C7'],
      b: [43, 0, 48, 0],
      m: 'tag',
      t: [
        [0, 67, 0.58, 0.9, -40, 's'],
        [4, 76, 0.58, 0.94, 45, 's'],
      ],
      bs: [
        [6, 55, 0.54, 0.8, 0, 's'],
        [7, 58, 0.65, 0.88, 40],
      ],
    },
  ];

  const scheduleSlot = (t, bIdx, sIdx, ch, beatDur, h) => {
    const row = FORM[bIdx];
    const mode = row.m || '';
    const vChorus = ch % 3;
    const eighth = beatDur * 0.5;
    const chordName = sIdx < 4 ? row.c[0] : row.c[1];
    const chord = CHORDS[chordName];
    const inStop =
      (mode === 'stop' && sIdx >= 1 && sIdx <= 5) ||
      (mode === 'stop2' && sIdx >= 2 && sIdx <= 5) ||
      (mode === 'breath' && sIdx >= 2 && sIdx <= 3) ||
      (mode === 'tag' && (sIdx === 2 || sIdx === 3 || sIdx >= 5));

    // 1. Brush Drums (swung spang-a-lang, hi-hat chick on 2 & 4, funny stop-time rests)
    const dJit = (rnd() - 0.5) * 0.006;
    if (!inStop) {
      if (sIdx === 0 || sIdx === 4) {
        playBrush(t + dJit, 'kick', 0.66 + h * 0.24);
        playBrush(t + dJit + 0.002, 'swish', 0.55 + h * 0.16);
      } else if (sIdx === 2 || sIdx === 6) {
        playBrush(t + dJit, 'chick', 0.78 + h * 0.18);
        playBrush(t + dJit + 0.003, 'swish', 0.62 + h * 0.14);
        if (vChorus === 2 && sIdx === 6 && bIdx % 4 === 1) {
          playBrush(t + dJit, 'tap', 0.5 + h * 0.2);
        }
      } else if (sIdx === 3 || sIdx === 7) {
        playBrush(t + dJit, 'swish', 0.3 + h * 0.2);
      }
      if (!(sIdx % 2)) {
        const bass = row.b[sIdx / 2];
        if (bass) playBass(t + dJit, bass, beatDur * 0.84, 0.8 + h * 0.14);
        const back = sIdx % 4 === 2;
        playStrum(t + 0.009, chord, beatDur * (back ? 0.25 : 0.46), back ? 0.72 : 0.49, false, back);
      } else if (sIdx === 7 && h > 0.4) playStrum(t, chord, 0.09, 0.38, true, true);
    }
    for (const [notes, fn] of [
      [row.t, playTrumpet],
      [row.bs, playBassoon],
    ]) {
      for (const [s, n, len, vel, bend, style] of notes || []) {
        if (s !== sIdx) continue;
        const swap = vChorus === 1 && bIdx < 16;
        const horn = fn === playTrumpet;
        const instrument = swap ? (horn ? playBassoon : playTrumpet) : fn;
        instrument(
          t + 0.012 * rnd(),
          n + (swap ? (horn ? -12 : 12) : 0),
          len * eighth,
          vel * (0.89 + 0.11 * rnd()),
          bend,
          style,
        );
      }
    }
  };
  return {
    tick(danger) {
      if (stopped) return;
      const now = ctx.currentTime;
      if (nextTime === null || nextTime < now) nextTime = now + 0.025;
      while (nextTime < now + 0.24) {
        heat += (danger - heat) * 0.13;
        const beat = 60 / (128 + heat * 22 + Math.sin((bar * Math.PI) / 4) * 1.4);
        scheduleSlot(nextTime, bar, slot, chorus, beat, heat);
        nextTime += beat * (slot % 2 ? 0.37 : 0.63);
        if (++slot === 8) {
          slot = 0;
          if (++bar === FORM.length) {
            bar = 0;
            chorus++;
          }
        }
      }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const end = ctx.currentTime + 0.04;
      master.gain.linearRampToValueAtTime(0, end);
      for (const src of active) src.stop(end);
      setTimeout(() => nodes.forEach((n) => n.disconnect()), 80);
    },
  };
}
