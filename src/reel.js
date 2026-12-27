import { $ } from './ui.js';
// A short local ring buffer. Never send footage to other players.
export const Reel = {
  film() {
    const g = this.g;
    if (!g.save.clips || g.save.calm || g.paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (this.t < (this.nextFrame || 0) || g.player.hp <= 0) return;
    this.nextFrame = this.t + 0.105;
    const frames = (this.frames ??= []);
    const frame = frames.length === 18 ? frames.shift() : document.createElement('canvas');
    if (frame.width !== 256) {
      frame.width = 256;
      frame.height = 144;
    }
    const src = g.canvas,
      w = Math.min(src.width, (src.height * 16) / 9),
      h = (w * 9) / 16;
    frame
      .getContext('2d', { alpha: false })
      .drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 256, 144);
    frames.push(frame);
    if (this.mark && this.t >= this.mark) {
      this.mark = 0;
      this.saveShot();
    }
  },
  saveShot() {
    if (!this.frames?.length) return;
    const cuts = (this.cuts ??= []);
    if (cuts.length >= 3) cuts.shift();
    cuts.push(this.frames);
    this.frames = [];
  },
  replayDeath() {
    const g = this.g,
      tv = g.tv;
    if (!this.frames?.length || g.save.calm || !g.save.clips) return;
    this.saveShot();
    tv.reset();
    tv.pool = this.cuts.at(-1).map((f) => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      c.getContext('2d').drawImage(f, 0, 0, 320, 180);
      return c;
    });
    tv.frames = tv.pool.length;
    tv.playing = true;
    tv.start = g.t;
    tv.duration = 2.35;
    tv.panel.dataset.mode = 'replay';
    tv.panel.hidden = false;
    $('tvTag').textContent = 'KILL CAM  /  YOUR VIEW';
    $('tvName').textContent = 'BENCHED';
  },
  highlights() {
    if (!this.cuts?.length) this.saveShot();
    if (!this.cuts?.length) return;
    const frames = this.cuts.flat(),
      canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 144;
    canvas.style.cssText =
      'display:block;margin:8px auto;border:2px solid #ffd23e;border-radius:8px;max-width:100%';
    const play = document.createElement('button');
    play.className = 'alt';
    play.textContent = 'Watch highlights';
    const show = (i) => canvas.getContext('2d').drawImage(frames[i], 0, 0);
    let timer;
    play.onclick = () => {
      clearInterval(timer);
      let i = 0;
      timer = setInterval(() => {
        if (i >= frames.length || this.g.state !== 'over' || !canvas.isConnected) {
          clearInterval(timer);
          return;
        }
        show(i++);
      }, 120);
    };
    $('ovXp').append(canvas, play);
    show(0);
    play.click();
  },
};
