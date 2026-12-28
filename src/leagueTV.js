import { streetBand } from './band.js';
import { bossScore } from './score.js';
import radio from './radio.json';
import record from './encore.json';
import original from './voices.json';
import bonus from './bonus.json';
import wrong from './wrongVoices.json';
const voices = original.concat(
  bonus,
  wrong,
  radio.flat().reduce((rows, line, i) => {
    (rows[i >> 2] ??= []).push(line);
    return rows;
  }, []),
);
import { campaign, chapters, missions, raids } from './leagueData.js';
const cache = new WeakMap();
export const Broadcast = {
  label() {
    if (!this.caption) {
      const e = (this.caption = document.createElement('div'));
      e.style.cssText =
        'position:fixed;left:50%;bottom:21%;transform:translateX(-50%);max-width:88vw;width:max-content;pointer-events:none;background:#0b0c1cef;color:#ffdc82;border-left:4px solid #ff5353;padding:8px 14px;font:800 clamp(12px,1.35vw,19px)/1.3 system-ui;z-index:25;text-align:center';
      document.body.append(e);
    }
    return this.caption;
  },
  radioLine(i) {
    return this.line(33 + Math.floor(i / 4), i % 4);
  },
  playScene(index) {
    return this.line(42 + Math.floor(index / 4), index % 4);
  },
  async line(i, phase) {
    const [text, data] = i >= 42 ? record.script[(i - 42) * 4 + phase] : voices[i][phase],
      { ctx, sfxBus } = this.g.audio;
    this.dialogue =
      ([
        'Barry • The Dunk',
        'Barry • The Dunk',
        'Dennis • The Dunk',
        'Dennis • The Dunk',
        'Grandma Radio',
        'Emergency Broadcast',
        'Financial District',
        'Smooth Apocalypse',
        'Absolutely Country',
        'Barry',
        'Dennis',
        'June',
        'Grandma',
      ][i - 33] ||
        raids[i] ||
        ['Conductor', 'Driver', 'Medic'][i - 30]) +
      '  “' +
      text +
      '”';
    this.expires = this.t + 2.6;
    if (!ctx || !sfxBus) return;
    const token = (this.lineId = {});
    this.spoken?.stop();
    try {
      if (!cache.has(ctx)) cache.set(ctx, new Map());
      const clips = cache.get(ctx),
        key = i * 4 + phase;
      if (!clips.has(key))
        clips.set(key, ctx.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer));
      const clip = await clips.get(key);
      if (token !== this.lineId) return;
      const src = (this.spoken = ctx.createBufferSource()),
        gain = ctx.createGain();
      src.buffer = clip;
      this.expires = this.t + Math.max(2.4, clip.duration + 0.25);
      gain.gain.value = 0.64;
      src.connect(gain).connect(sfxBus);
      if ([1, 4, 6, 8, 9].includes(i)) {
        const d = ctx.createDelay(),
          echo = ctx.createGain();
        d.delayTime.value = i === 1 ? 0.065 : 0.16;
        echo.gain.value = 0.12;
        gain.connect(d).connect(echo).connect(sfxBus);
      }
      src.start();
    } catch {
      /* Captions stay active on browsers without AAC decoding. */
    }
  },
  scoreTick() {
    const { audio } = this.g,
      i = this.s.raid;
    if (this.mode >= 155 && audio.ctx && audio.ready && audio.musicBus) {
      this.jukebox(audio);
      return;
    }
    if (i < 0 && this.mode >= 65 && audio.ready && audio.ctx && audio.musicBus) {
      if (!this.band) {
        this.track?.stop();
        this.track = null;
        this.artist = -1;
        audio.playMusic(null);
        this.band = streetBand(audio.ctx, audio.musicBus);
      }
      this.band.tick(Math.min(1, (this.s.why?.heat || 0) * 0.2 + (this.m?.z ? 0.35 : 0)));
      return;
    }
    this.band?.stop();
    this.band = null;
    if (this.artist !== i && audio.ready && audio.ctx) {
      this.artist = i;
      this.track?.stop();
      this.track = null;
      if (i >= 0) {
        audio.playMusic(null);
        this.track = bossScore(audio.ctx, audio.musicBus, i);
      } else if (this.hadScore) audio.playMusic('bigtop');
    }
    if (this.track) {
      this.hadScore = true;
      this.track.tick(this.s.phase);
    }
  },
  offAir() {
    this.stopRecord?.();
    this.rain?.geometry.dispose();
    this.rain?.material.dispose();
    this.band?.stop();
    this.band = null;
    this.track?.stop();
    this.track = null;
    this.caption?.remove();
    this.lineId = null;
    this.spoken?.stop();
  },
  shot(cam) {
    const { s, g, t } = this,
      age = t - this.roll;
    const title = this.label();
    if (this.mode >= 157 && this.mode < 159 && this.sceneCamera(cam, title)) return;
    if (
      age < 2.7 &&
      campaign(this.c) &&
      !g.save.calm &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      if (
        g.input.move().some((n) => Math.abs(n) > 0.08) ||
        g.input.down('fire') ||
        g.input.down('bonus') ||
        s.seats.length
      )
        this.roll = -10;
      else {
        const u = age / 2.7,
          side = s.chapter % 2 ? 1 : -1;
        cam.position.set(side * (10 - 7 * u) * Math.cos(u * 1.7), 9 - 6 * u, 16 - 6 * u);
        cam.lookAt(0, 1.7, -6);
        cam.updateMatrixWorld();
        title.hidden = false;
        title.textContent =
          String(s.chapter + 1).padStart(2, '0') +
          ' / ' +
          chapters[s.chapter].toUpperCase() +
          '   ·   ' +
          missions[s.chapter];
        return;
      }
    }
    if (
      t - this.express < 1.7 &&
      this.metro &&
      !g.save.calm &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const z = 14 - 16 * (t - this.express);
      this.metro.visible = true;
      this.metroCar.position.z = z;
      cam.position.set(3, -16, z + 4);
      cam.lookAt(0, -17, z - 2);
      cam.updateMatrixWorld();
      title.hidden = false;
      title.textContent = 'EXPRESS   /   HEAT CLEARED';
      return;
    }
    if (this.metro) this.metro.visible = false;
    if (this.adUntil > t) {
      title.hidden = false;
      title.textContent = '[ × ]  FREE MOON  •  Skip in ' + Math.ceil(this.adUntil - t) + '  [ × ]';
      return;
    }
    if (
      t - this.intro < 1.7 &&
      g.boss &&
      !g.boss.dead &&
      !g.save.calm &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      if (g.input.down('fire') || g.input.down('bonus') || g.input.move().some(Boolean)) this.intro = -20;
      else {
        const c = g.boss.pos,
          u = t - this.intro;
        cam.position.set(c.x + 4 - 3 * u, c.y + 1.3 + u, c.z + 7 - u);
        cam.lookAt(c.x, c.y + 1.8, c.z);
        cam.updateMatrixWorld();
        title.hidden = false;
        title.textContent = this.mode >= 85 ? this.chiefName() : raids[s.raid] || 'Incoming';
        return;
      }
    }
    this.chase(cam);
    title.hidden = !(t < this.expires);
    if (!title.hidden) title.textContent = this.dialogue;
  },
  epilogue() {
    if (
      !campaign(this.c) ||
      this.s.chapter !== 11 ||
      !this.m.winner ||
      !/Everybody home|League rebuilt|Universe reset/.test(this.m.winner)
    )
      return;
    const g = this.g,
      n = this.s.rescued,
      k = n >= 10 ? 2 : n >= 5 ? 1 : 0,
      canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 264;
    canvas.style.cssText =
      'display:block;margin:6px auto;width:min(100%,500px);max-height:17vh;object-fit:contain';
    document.getElementById('ovXp').prepend(canvas);
    const c = canvas.getContext('2d'),
      start = performance.now();
    function draw(now) {
      if (g.state !== 'over' || !canvas.isConnected) return;
      const u =
        g.save.calm || matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 1
          : Math.max(0, Math.min(1, (now - start) / 5800));
      const rect = (x, y, w, h, col) => {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      };
      const dot = (x, y, r, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      };
      const sky = c.createLinearGradient(0, 0, 0, 264);
      sky.addColorStop(0, '#171234');
      sky.addColorStop(1, ['#8636bc', '#f85742', '#17b79f'][k]);
      rect(0, 0, 960, 264, sky);
      dot(482, 130 - u * 50, 70, '#ffcf65');
      for (let i = 0; i < 32; i++) {
        const x = 30 * i,
          h = (50 + ((i * 37) % 104)) * (k === 1 ? Math.min(1, u * 2) : k ? 1 : 1 - u);
        rect(x, 215 - h, 28, h, '#181933');
        for (let j = 8; j < h; j += 14) rect(x + 7, 215 - j, 12, 5, '#ffc774');
      }
      rect(0, 212, 960, 52, '#0b1023');
      if (!k) {
        c.save();
        c.translate(480, 131);
        c.rotate(8 * u);
        dot(0, 0, 130 * u, '#ff6734');
        dot(0, 0, 105 * u, '#110824');
        for (let j = 0; j < 40; j++) {
          c.rotate(2.4);
          rect(95 * u + j * 7 * (1 - u), 0, 12, 5, '#fff8c5');
        }
        c.restore();
      } else if (k === 1) {
        rect(488, 170 - u * 104, 9, 42 + u * 104, '#ffebda');
        rect(411, 157 - u * 104, 158, 66, '#fff1d4');
        rect(446, 181 - u * 104, 88, 34, '#fa4d24');
        rect(452, 187 - u * 104, 76, 30, '#fff1d4');
        dot(487, 175 - 130 * Math.abs(Math.sin(9 * u)), 22, '#ff7d18');
      } else {
        const x = -280 + 1010 * u;
        rect(x, 115, 300, 82, '#ffad24');
        rect(x + 290, 146, 45, 51, '#ffad24');
        for (let j = 0; j < 10; j++) {
          rect(x + 8 + j * 28, 122, 24, 37, '#172742');
          dot(x + 20 + j * 28, 144 + 3 * Math.sin(j + 40 * u), 9, '#ffddb1');
        }
        for (let j of [49, 274]) {
          dot(x + j, 196, 23, '#111327');
          dot(x + j, 196, 11, '#bec5da');
        }
        for (let j = 0; j < 105; j++)
          rect((j * 97) % 960, (j * 61 + u * 460) % 210, 4, 9, j % 2 ? '#ffdb58' : '#ff68ae');
      }
      c.fillStyle = 'white';
      c.font = 'bold 23px system-ui';
      c.textAlign = 'center';
      c.fillText(
        [
          'THE NEXT UNIVERSE STARTS AT TIP-OFF',
          'THEY BUILT A COURT FROM THE WRECKAGE',
          'THE LAST BUS MADE IT HOME',
        ][k],
        480,
        249,
      );
      if (u < 1) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  },
};
