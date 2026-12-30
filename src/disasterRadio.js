import { streetBand } from './band.js';
import { bossScore } from './score.js';
import { getTrackData } from './voiceBank.js';
import { ads } from './disasterData.js';

const library = new WeakMap();
export const stations = [
  'WHY FM • Director’s mix',
  'Smooth Apocalypse',
  'Absolutely Country',
  'Street Brass',
  'Commentary only',
  'Music only',
  'Off',
];
const breaks = [0, 28, 32, 16, 20, 0, 0];
const intros = [10, 4, 22, 29, 18, 19, 5, 25, 0];
const endings = [6, 12, 6, 11, 6, 13, 21, 27, 23];
export class Booth {
  constructor(m) {
    this.m = m;
    this.audio = m.g.audio;
    this.station = 0;
    this.after = 0;
    this.seen = new Set();
    try {
      this.station = Number(localStorage.getItem('why-disaster-station')) || 0;
    } catch {}
    if (!stations[this.station]) this.station = 0;
  }
  line(i, t) {
    if (this.station >= 5 || this.m.g.paused || i == null) return;
    this.m.apoc.radioLine(i);
    this.after = t + 3.25;
  }
  next(t) {
    this.station = (this.station + 1) % stations.length;
    try {
      localStorage.setItem('why-disaster-station', String(this.station));
    } catch {}
    this.m.apoc.spoken?.stop();
    this.m.apoc.expires = t;
    this.line(breaks[this.station], t);
  }
  tune(index, ctx) {
    const token = (this.token = {});
    if (!library.has(ctx)) library.set(ctx, []);
    const buffers = library.get(ctx);
    buffers[index] ??= getTrackData(index).then((data) => {
      if (!data) throw new Error('missing track');
      return ctx.decodeAudioData(Uint8Array.from(atob(data), (v) => v.charCodeAt(0)).buffer);
    });
    buffers[index]
      .then((clip) => {
        if (this.token !== token || !this.mix) return;
        const source = (this.source = ctx.createBufferSource());
        source.buffer = clip;
        source.connect(this.mix);
        source.loop = true;
        source.start();
      })
      .catch(() => {
        if (this.token === token) this.failed = true;
      });
  }
  stop() {
    this.token = null;
    this.source?.stop();
    this.source = null;
    this.track?.stop();
    this.track = null;
    this.mix?.disconnect();
    this.mix = null;
    this.now = null;
  }
  cue(q, b, t) {
    if (q.round !== this.round) {
      this.round = q.round;
      this.lastAd = q.nextAd;
      this.phase = -1;
      this.lastEvent = q.events;
      this.ko = b.ko;
      this.wasGhost = b.ghost;
      this.pulse = 0;
    }
    let i;
    if (q.boss.hp && q.boss.phase !== this.phase) {
      this.phase = q.boss.phase;
      i = [intros[q.boss.id], 2, 17, 7][this.phase];
    } else if (!q.boss.hp && this.phase >= 0) {
      this.phase = -1;
      i = endings[q.boss.id];
    } else if (b.ghost !== this.wasGhost) {
      this.wasGhost = b.ghost;
      i = b.ghost ? 22 : 6;
    } else if (this.lastEvent !== q.events) {
      this.lastEvent = q.events;
      i = [16, 30, 23, 20, 31, 27, 25, 11, 22, 21, 2, 5][q.disaster];
    } else if (q.nextAd !== this.lastAd && q.ads >= 0) {
      this.lastAd = q.nextAd;
      const spot = this.station === 1 ? 28 : this.station === 2 ? 32 : [16, 20, 24, 28, 32][q.ads % 5];
      i = spot + (q.ads % 4);
      this.tag = ads[q.ads];
      this.tagAt = t + 4;
    } else if (b.ko >= this.ko + 4) {
      this.ko = b.ko;
      i = [6, 8, 13, 19][Math.floor(b.ko / 4) % 4];
    }
    if (i !== undefined && this.after <= t) this.line(i, t);
  }
  tick(q, b, t) {
    this.cue(q, b, t);
    const audio = this.audio,
      ctx = audio?.ctx;
    if (!audio?.ready || !ctx || !audio.musicBus) return;
    const channel = this.station;
    const type =
      channel === 6 || channel === 4
        ? 'off'
        : channel === 1
          ? '0'
          : channel === 2
            ? '1'
            : channel === 3
              ? 'band'
              : q.boss.hp
                ? 'boss' + q.boss.id
                : 'band';
    if (this.now !== type) {
      this.stop();
      this.now = type;
      audio.playMusic(null);
      if (type === 'off') return;
      this.mix = ctx.createGain();
      this.mix.connect(audio.musicBus);
      if (type === 'band') this.track = streetBand(ctx, this.mix);
      else if (type.startsWith('boss')) this.track = bossScore(ctx, this.mix, q.boss.id);
      else this.tune(+type, ctx);
    }
    if (!this.mix) return;
    this.track?.tick(type === 'band' ? q.intensity : q.boss.phase);
    const vol = type === '0' || type === '1' ? 0.49 : 0.72;
    this.mix.gain.setTargetAtTime(this.m.apoc.expires > t ? 0.2 : vol, ctx.currentTime, 0.12);
    if (channel >= 5) return;
    if (this.shots !== b.shots && b.shots > 0 && t > this.pulse) {
      audio.sfx(['explosion', 'jump', 'buy', 'kick'][b.tool % 4]);
      this.pulse = t + 0.17;
    }
    if (this.isHit > b.hp && this.isHit - b.hp > 5) audio.sfx('hit');
    this.shots = b.shots;
    this.isHit = b.hp;
  }
  dispose() {
    this.stop();
    this.m.apoc.spoken?.stop();
    this.m.apoc.lineId = null;
  }
}
