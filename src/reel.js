import { PerspectiveCamera, WebGLRenderTarget, SRGBColorSpace } from 'three';
import { $ } from './ui.js';
// A short local ring buffer. Never send footage to other players.
export const Reel = {
  courtside(frame, hero) {
    const { r, scene, cam, vm } = this.g;
    if (!this.rigCam) {
      this.rigCam = new PerspectiveCamera(52, 16 / 9, 0.12, 180);
      this.reelTarget = new WebGLRenderTarget(320, 180);
      this.reelTarget.texture.colorSpace = SRGBColorSpace;
      this.pixels = new Uint8Array(320 * 180 * 4);
      this.photo = new ImageData(320, 180);
    }
    const shot = this.rigCam,
      old = r.getRenderTarget(),
      seen = vm.root.visible;
    const a = hero.c.root.rotation.y + Math.sin(this.t * 1.45) * 0.85;
    const scale = hero.c.root.scale.x;
    shot.position.set(
      hero.pos.x + Math.sin(a) * scale * 3.25,
      hero.pos.y + scale * 1.16,
      hero.pos.z + Math.cos(a) * scale * 3.25,
    );
    if (Math.abs(shot.position.x) > 10 || Math.abs(shot.position.z) > 16) return false;
    shot.lookAt(hero.pos.x, hero.pos.y + scale * 1.05, hero.pos.z);
    try {
      vm.root.visible = false;
      r.setRenderTarget(this.reelTarget);
      r.render(scene, shot);
      r.readRenderTargetPixels(this.reelTarget, 0, 0, 320, 180, this.pixels);
    } finally {
      r.setRenderTarget(old);
      vm.root.visible = seen;
    }
    for (let y = 0; y < 180; y++)
      this.photo.data.set(this.pixels.subarray(y * 1280, (y + 1) * 1280), (179 - y) * 1280);
    const ctx = frame.getContext('2d', { alpha: false });
    ctx.putImageData(this.photo, 0, 0);
    ctx.fillStyle = '#15142b';
    ctx.fillRect(5, 5, 94, 16);
    ctx.fillStyle = '#ffd67a';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('COURTSIDE', 12, 17);
    frame.side = true;
    return true;
  },
  film() {
    const g = this.g;
    if (!g.save.clips || g.save.calm || g.paused || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    if (this.t < (this.nextFrame || 0) || g.player.hp <= 0) return;
    this.nextFrame = this.t + 0.105;
    const frames = (this.frames ??= []);
    const frame = frames.length === 18 ? frames.shift() : document.createElement('canvas');
    if (frame.width !== 320) {
      frame.width = 320;
      frame.height = 180;
    }
    const src = g.canvas,
      w = Math.min(src.width, (src.height * 16) / 9),
      h = (w * 9) / 16;
    frame.side = false;
    const angle =
      g.quality === 'high' && g.boss?.hero && this.s.windup - this.t < 0.9 && this.s.windup > this.t;
    if (!angle || !this.courtside(frame, g.boss))
      frame
        .getContext('2d', { alpha: false })
        .drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, 320, 180);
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
    $('tvTag').textContent = this.cuts.at(-1).some((f) => f.side)
      ? 'KILL CAM  /  COURTSIDE'
      : 'KILL CAM  /  YOUR VIEW';
    $('tvName').textContent = 'BENCHED';
  },
  highlights() {
    if (!this.cuts?.length) this.saveShot();
    if (!this.cuts?.length) return;
    const frames = this.cuts.flat(),
      canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    canvas.style.cssText =
      'display:block;margin:8px auto;border:2px solid #ffd23e;border-radius:8px;max-width:100%';
    const play = document.createElement('button');
    play.className = 'alt';
    play.textContent = 'Watch highlights';
    const show = (i) => canvas.getContext('2d').drawImage(frames[i], 0, 0);
    const speed = document.createElement('button');
    let slow = false;
    speed.textContent = 'Replay at ½ speed';
    speed.onclick = () => {
      slow = !slow;
      speed.textContent = slow ? 'Replay at normal speed' : 'Replay at ½ speed';
      play.click();
    };
    let timer;
    play.onclick = () => {
      clearInterval(timer);
      let i = 0;
      timer = setInterval(
        () => {
          if (i >= frames.length || this.g.state !== 'over' || !canvas.isConnected) {
            clearInterval(timer);
            return;
          }
          show(i++);
        },
        slow ? 240 : 120,
      );
    };
    $('ovXp').append(canvas, play, speed);
    show(0);
    if (!this.g.save.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches) play.click();
  },
};
