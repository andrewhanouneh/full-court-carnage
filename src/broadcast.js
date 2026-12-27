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
    this.panel.hidden = true;
    this.lineup = null;
    this.recording = false;
    this.playing = false;
    this.pending = false;
    this.frames = 0;
    this.last = -1;
  }
  introduce(game) {
    this.lineup = [game.prog.card(), ...[...game.net.mates.values()].map((m) => m.card)];
    this.start = game.t;
    this.index = -1;
  }
  showPlayer(i) {
    this.index = i;
    const player = this.lineup[i];
    const art = $('playerArt');
    drawBanner(art.getContext('2d'), art.width, art.height, player.b);
    $('tvTag').textContent = i === 0 ? 'STARTING LINEUP  /  YOU' : 'STARTING LINEUP  /  ' + (i + 1);
    $('tvName').textContent = player.n;
    $('tvTitle').textContent = 'LV ' + player.l + '   •   ' + player.t;
    this.panel.dataset.mode = 'intro';
    this.panel.hidden = false;
  }
  begin(game) {
    this.reset();
    if (game.save.calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.recording = true;
    this.captureStart = game.t;
    this.start = game.t;
    this.stop = Infinity;
  }
  finish(t, name) {
    if (!this.recording) return;
    this.stop = t + 0.27;
    this.caption = name;
  }
  frame(game) {
    if (game.state !== 'play' || game.paused) return;
    const now = game.t;
    if (this.lineup) {
      const index = Math.floor((now - this.start) / 2.6);
      if (index >= this.lineup.length) {
        this.reset();
        return;
      }
      if (index !== this.index) this.showPlayer(index);
    }
    if (this.recording) {
      if (now - this.start > 3 || game.player.hp <= 0) {
        this.reset();
        return;
      }
      if (now - this.last >= 1 / 25 && this.frames < 60) {
        const frame = (this.pool[this.frames] ??= document.createElement('canvas'));
        if (frame.width !== 320) {
          frame.width = 320;
          frame.height = 180;
        }
        const src = game.canvas,
          w = Math.min(src.width, (src.height * 16) / 9),
          h = (w * 9) / 16;
        frame
          .getContext('2d', { alpha: false })
          .drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 320, 180);
        this.frames++;
        this.last = now;
      }
      if (now >= this.stop) {
        this.recording = false;
        if (this.frames < 3) return;
        this.pending = true;
      }
    }
    if (this.pending && now >= this.stop + 1.65) {
      this.pending = false;
      this.playing = true;
      this.start = now;
      this.duration = Math.max(0.5, (this.stop - this.captureStart) * 2);
      this.panel.dataset.mode = 'replay';
      $('tvTag').textContent = 'REPLAY  /  ½ SPEED';
      $('tvName').textContent = this.caption;
      this.panel.hidden = false;
    }
    if (this.playing) {
      const u = (now - this.start) / this.duration;
      if (u >= 1) {
        this.reset();
        return;
      }
      this.screen.getContext('2d').drawImage(this.pool[Math.floor(u * this.frames)], 0, 0);
      $('filmTime').style.transform = 'scaleX(' + u + ')';
    }
  }
}
