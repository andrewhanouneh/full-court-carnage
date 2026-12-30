import { drawBanner } from './cosmetics.js';
import { $ } from './ui.js';

// Copy just the dunk, never a second game simulation or a network stream.
export class Broadcast {
  constructor() {
    this.panel = $('broadcast');
    this.screen = $('film');
    this.pool = [];
    this.reset();
  }
  reset() {
    if (this.panel) this.panel.hidden = true;
    this.lineup = null;
    this.recording = false;
    this.playing = false;
    this.pending = false;
    this.frames = 0;
    this.last = -1;
  }
  introduce(game) {
    if (!game || !Number.isFinite(game.t)) {
      this.reset();
      return;
    }
    const mates = game.net?.mates && typeof game.net.mates.values === 'function' ? [...game.net.mates.values()] : [];
    const lineup = [game.prog?.card?.(), ...mates.map((m) => m?.card)].filter((c) => c && typeof c === 'object');
    if (!lineup.length) {
      this.reset();
      return;
    }
    this.lineup = lineup;
    this.start = game.t;
    this.index = -1;
  }
  showPlayer(i) {
    if (!this.lineup || !Number.isInteger(i) || i < 0 || i >= this.lineup.length) return;
    this.index = i;
    const player = this.lineup[i];
    const art = $('playerArt');
    const artCtx = art?.getContext?.('2d');
    if (artCtx && art.width > 0 && art.height > 0) drawBanner(artCtx, art.width, art.height, player.b);
    const tag = $('tvTag');
    if (tag) tag.textContent = i === 0 ? 'STARTING LINEUP  /  YOU' : 'STARTING LINEUP  /  ' + (i + 1);
    const nameEl = $('tvName');
    if (nameEl) nameEl.textContent = player.n ?? '';
    const titleEl = $('tvTitle');
    if (titleEl) titleEl.textContent = 'LV ' + (player.l ?? 1) + '   •   ' + (player.t ?? '');
    if (this.panel) {
      this.panel.dataset.mode = 'intro';
      this.panel.hidden = false;
    }
  }
  begin(game) {
    this.reset();
    if (!game || !Number.isFinite(game.t)) return;
    const reduced = typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)')?.matches;
    if (game.save?.calm || reduced) return;
    this.recording = true;
    this.captureStart = game.t;
    this.start = game.t;
    this.stop = Infinity;
    this.caption = '';
  }
  finish(t, name) {
    if (!this.recording || !Number.isFinite(t)) return;
    this.stop = t + 0.27;
    this.caption = typeof name === 'string' ? name : String(name ?? '');
  }
  frame(game) {
    if (!game || game.state !== 'play' || game.paused || !Number.isFinite(game.t)) return;
    const now = game.t;
    if (this.lineup) {
      if (now < this.start) {
        this.reset();
        return;
      }
      const index = Math.floor((now - this.start) / 2.6);
      if (index < 0 || index >= this.lineup.length) {
        this.reset();
        return;
      }
      if (index !== this.index) this.showPlayer(index);
    }
    if (this.recording) {
      if (now < this.start || now - this.start > 3 || (game.player?.hp ?? 0) <= 0) {
        this.reset();
        return;
      }
      if (now - this.last >= 1 / 25 && this.frames < 60) {
        const src = game.canvas;
        if (src && Number.isFinite(src.width) && Number.isFinite(src.height) && src.width > 0 && src.height > 0) {
          const frame = (this.pool[this.frames] ??= document.createElement('canvas'));
          if (frame.width !== 320) {
            frame.width = 320;
            frame.height = 180;
          }
          const ctx = frame.getContext?.('2d', { alpha: false });
          if (ctx) {
            const w = Math.min(src.width, (src.height * 16) / 9),
              h = (w * 9) / 16;
            ctx.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 320, 180);
            this.frames++;
            this.last = now;
          }
        }
      }
      if (now >= this.stop) {
        this.recording = false;
        if (this.frames < 3) return;
        this.pending = true;
      }
    }
    if (this.pending && now >= this.stop + 1.65) {
      this.pending = false;
      if (this.frames <= 0) {
        this.reset();
        return;
      }
      this.playing = true;
      this.start = now;
      this.duration = Math.max(0.5, (this.stop - this.captureStart) * 2);
      if (this.panel) this.panel.dataset.mode = 'replay';
      const tag = $('tvTag');
      if (tag) tag.textContent = 'REPLAY  /  ½ SPEED';
      const nameEl = $('tvName');
      if (nameEl) nameEl.textContent = this.caption ?? '';
      if (this.panel) this.panel.hidden = false;
    }
    if (this.playing) {
      if (this.frames <= 0 || !Number.isFinite(this.duration) || this.duration <= 0) {
        this.reset();
        return;
      }
      const u = (now - this.start) / this.duration;
      if (!Number.isFinite(u) || u < 0 || u >= 1) {
        this.reset();
        return;
      }
      const frame = this.pool[Math.min(this.frames - 1, Math.floor(u * this.frames))];
      const ctx = this.screen?.getContext?.('2d');
      if (ctx && frame) ctx.drawImage(frame, 0, 0);
      const bar = $('filmTime');
      if (bar) bar.style.transform = 'scaleX(' + u + ')';
    }
  }
}
