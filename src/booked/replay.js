import { Arena } from './world.js';
import { clamp } from './floor.js';

const styles = `
body.bdScreening #over{visibility:hidden!important}
#bdFilm{position:fixed;width:100vw;max-width:none;height:100dvh;max-height:none;inset:0;border:0;border-radius:0;box-shadow:none;background:linear-gradient(#140b27e8 0%,transparent 23%,transparent 68%,#140b27d6 88%);color:#fff6df;box-sizing:border-box;overflow:auto;padding:max(14px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(15px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));margin:0;font:700 16px/1.19 system-ui,sans-serif}
#bdFilm[open]{display:flex;flex-direction:column;justify-content:space-between;gap:12px}
#bdFilm::backdrop{background:transparent}
#bdFilm [hidden]{display:none!important}
#bdFilm button{font:800 16px/1.13 system-ui,sans-serif;text-transform:none;letter-spacing:normal;border:2px solid #ad879f;border-radius:10px;background:#251630;color:#fff6df;min-width:48px;min-height:46px;box-shadow:none;padding:8px 13px;touch-action:manipulation;margin:0}
#bdFilm button:focus-visible,#bdFilm input:focus-visible{outline:3px solid #56ffd4;outline-offset:2px}
#bdFilm button:hover{border-color:white}
#bdFilm button[aria-pressed=true],#bdFilm #bdRollPlay{background:#ffcd49;color:#241531;border-color:#ffcd49}
#bdFilm header,#bdFilm .transport,#bdFilm .readout{display:flex;justify-content:space-between;align-items:center;gap:8px;max-width:1150px;margin:0 auto;width:100%;padding:0}
#bdFilm .transport{justify-content:center;flex-wrap:wrap}
#bdFilm .readout{font-size:14px;font-variant-numeric:tabular-nums}
#bdFilm .readout strong{color:#80f9c3}
#bdFilm section{max-width:720px;width:100%;margin:0 auto;background:#21152efa;padding:10px 16px 13px;border-radius:15px;box-sizing:border-box}
#bdFilm input{width:100%;padding:0;height:32px;margin:0;display:block;accent-color:#ffcc47;touch-action:none}
#bdFilm h2{font:900 clamp(17px,2.32vw,31px)/1.13 system-ui;margin:0;letter-spacing:-.04em;text-shadow:0 2px 3px #25152b;text-align:left;text-transform:none;color:#fff5dc}
#bdFilm h2 small{display:block;color:#ffcc47;font:800 12px/1.25 system-ui;letter-spacing:.12em}
@media(max-width:550px),(max-height:510px){
 #bdFilm{padding:10px}
 #bdFilm .transport{gap:5px}
 #bdFilm button{font-size:14px;padding:7px;min-height:44px}
 #bdFilm section{padding:7px}
}
@media(max-height:510px){
 #bdFilm section{display:grid;grid-template-columns:minmax(115px,1fr) auto;column-gap:16px}
 #bdFilm .transport{grid-column:2;grid-row:1/3}
 #bdFilm .readout{font-size:12px}
}
`;
export class Replay {
  constructor(game, film, spec, es, opener) {
    this.game = game;
    this.film = film;
    this.opener = opener;
    const t = (this.t = (en, sp) => (es ? sp : en));
    this.es = es;
    this.calm = !!(game.save.calm || matchMedia('(prefers-reduced-motion:reduce)').matches);
    this.title = spec.title;
    const dialog = (this.dialog = document.createElement('dialog'));
    dialog.id = 'bdFilm';
    dialog.lang = es ? 'es' : 'en';
    dialog.setAttribute('aria-labelledby', 'bdFilmName');
    dialog.innerHTML =
      '<style>' +
      styles +
      '</style><header><h2 id="bdFilmName"><small>' +
      t('REPLAY', 'REPETICIÓN') +
      '</small>' +
      this.title +
      '</h2><button id="bdFilmExit">' +
      t('Close', 'Cerrar') +
      '</button></header>' +
      '<section><div class="readout"><strong></strong><time></time></div>' +
      '<input type="range" min="0" step="0.01" aria-label="' +
      t('Play position', 'Posición de la jugada') +
      '">' +
      '<div class="transport"><button id="bdRollPlay"></button><button id="bdHalf">½×</button>' +
      '<button id="bdCam">' +
      t('Wide', 'General') +
      '</button><button id="bdSwap"></button></div></section>';
    document.body.appendChild(dialog);
    const el = (s) => dialog.querySelector(s);
    this.scrub = el('input');
    this.scrub.max = film.length;
    this.time = el('time');
    this.score = el('strong');
    this.play = el('#bdRollPlay');
    this.angle = el('#bdCam');
    this.floor = el('#bdSwap');
    this.floor.hidden = !film.split;
    this.slow = el('#bdHalf');
    this.slow.setAttribute('aria-label', t('Half speed', 'Media velocidad'));
    this.play.onclick = () => {
      if (this.at >= film.length) {
        this.at = 0;
        this.world.ready = false;
      }
      this.run = !this.run;
      this.draw(true);
    };
    this.slow.onclick = () => {
      this.half = !this.half;
      this.draw(true);
    };
    this.angle.onclick = () => {
      this.wide = !this.wide;
      this.world.ready = false;
      this.draw(true);
    };
    this.floor.onclick = () => {
      this.down = !this.down;
      this.world.ready = false;
      this.draw(true);
    };
    this.scrub.oninput = () => {
      this.run = false;
      this.at = Number(this.scrub.value);
      this.world.ready = false;
      this.draw(true);
    };
    el('#bdFilmExit').onclick = () => this.close();
    dialog.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    dialog.onkeydown = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        this.play.click();
      }
      e.stopPropagation();
    };
    opener.onclick = () => this.open();
  }
  open() {
    if (this.active || this.game.state !== 'over') return;
    const first = this.film.frame(0);
    this.world = new Arena(first.kind, this.es, this.game.quality);
    this.wide = this.calm;
    this.down = this.film.split ? this.film.down : Object.values(first.crew).some((p) => p.down);
    this.half = false;
    this.active = true;
    this.run = !this.calm;
    this.at = 0;
    document.body.classList.add('bdScreening');
    this.dialog.showModal();
    this.play.focus();
    this.draw(true);
  }
  draw(force = false) {
    if (!this.active) return;
    const clock = performance.now(),
      dt = force ? 0 : clamp((clock - this.last) * 0.001, 0, 0.125);
    this.last = clock;
    if (!force && !this.run && this.w === innerWidth && this.h === innerHeight) return;
    this.w = innerWidth;
    this.h = innerHeight;
    if (this.run) this.at = Math.min(this.film.length, this.at + dt * (this.half ? 0.5 : 1));
    if (this.at >= this.film.length) this.run = false;
    const snap = this.film.frame(this.at);
    const cast = Object.values(snap.crew).filter((v) => !v.left);
    const p = cast.find((v) => v.down === this.down) || cast[0];
    if (!p) return;
    const w = this.world;
    w.frame(snap, p.id, innerWidth / Math.max(1, innerHeight), dt, this.wide, this.calm, false, this.film);
    const r = this.game.r;
    r.setRenderTarget(null);
    r.clear();
    r.render(w.scene, w.cam);
    const t = this.t;
    this.play.textContent = this.run
      ? t('Pause', 'Pausa')
      : this.at >= this.film.length
        ? t('Again', 'Repetir')
        : t('Play', 'Ver');
    this.floor.textContent = this.down ? t('Upstairs', 'Arriba') : t('Basement', 'Sótano');
    this.slow.setAttribute('aria-pressed', String(this.half));
    this.angle.setAttribute('aria-pressed', String(this.wide));
    this.scrub.value = this.at;
    this.time.textContent = this.at.toFixed(1) + ' / ' + this.film.length.toFixed(1) + ' s';
    const score = snap.goal ? snap.done + ' / ' + snap.goal : snap.score.join(' – ');
    this.score.textContent =
      (snap.gym ? (p.down ? t('Basement', 'Sótano') : t('Upstairs', 'Arriba')) + ' · ' : '') + score;
  }
  close() {
    if (!this.active) return;
    this.active = false;
    this.dialog.close();
    document.body.classList.remove('bdScreening');
    this.world.dispose();
    this.world = null;
    if (this.opener.isConnected) this.opener.focus();
  }
  dispose() {
    this.close();
    this.dialog.remove();
    this.opener.remove();
  }
}
