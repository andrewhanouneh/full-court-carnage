const $ = (id) => document.getElementById(id);
export { $ };
export const UI = {
  feed: [], cap: 0, bannerQ: [],
  show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); document.body.dataset.screen = id || 'play'; },
  score(a, b, q, clock) { set('sYou', a); set('sClown', b); set('sQ', q); set('sClock', clock); },
  hp(v, max) { $('hpFill').style.width = Math.max(0, (v / max) * 100) + '%'; $('hpFill').classList.toggle('low', v / max < 0.35); set('hpNum', Math.max(0, Math.ceil(v))); },
  ammo(name, a, m, note) { set('gunName', name); set('ammoNow', a); set('ammoMax', m); set('gunNote', note || ''); },
  slots(guns, cur) { const h = guns.map((g, i) => (g ? `<i class="${i === cur ? 'on' : ''}">${i + 1}</i>` : '')).join(''); if (this._s !== h) $('slots').innerHTML = this._s = h; },
  tokens(n, life, next) { set('tok', n); $('eggFill').style.width = (next ? Math.min(100, ((life - next.prev) / (next.at - next.prev)) * 100) : 100) + '%'; set('eggNext', next ? `Next absurdity in ${Math.max(0, next.at - life)}` : 'Every absurdity unlocked'); },
  lives(n) { set('lives', 'Timeouts left: ' + n); },
  heat(h, fire) { const e = $('heat'); e.style.setProperty('--h', h / 5); e.classList.toggle('fire', fire); set('heatTxt', fire ? 'ON FIRE' : h ? `HEAT x${(1 + h * 0.2).toFixed(1)}` : 'HEAT'); },
  streak(txt, ready) { set('streakTxt', txt); $('streak').classList.toggle('ready', !!ready); },
  say(line) { const [who, ...r] = line.split(': '); $('capWho').textContent = who; $('capTxt').textContent = r.join(': '); $('cap').classList.add('on'); this.cap = 4.6; },
  add(txt, cls = '') { const d = document.createElement('div'); d.className = 'fd ' + cls; d.textContent = txt; $('feed').prepend(d); this.feed.push({ d, t: 2.6 }); while ($('feed').children.length > 6) $('feed').lastChild.remove(); },
  banner(t, s = '', cls = '', dur = 2.2) { const b = $('banner'); b.className = cls; $('bT').textContent = t; $('bS').textContent = s; void b.offsetWidth; b.classList.add('on'); this.bt = dur; },
  hit(kind) { const e = $('hitm'); e.className = kind; void e.offsetWidth; e.classList.add('go'); },
  dmgDir(a) { const d = document.createElement('div'); d.className = 'dd'; d.style.transform = `rotate(${a}rad)`; $('dirs').append(d); setTimeout(() => d.remove(), 900); },
  splat() { const d = document.createElement('div'); d.className = 'pie'; d.style.left = 15 + Math.random() * 60 + '%'; d.style.top = 5 + Math.random() * 55 + '%'; d.style.setProperty('--r', Math.random() * 360 + 'deg'); d.style.setProperty('--s', 0.8 + Math.random() * 0.7); $('splats').append(d); setTimeout(() => d.remove(), 3600); },
  meter(on, v = 0, c = 0.8, w = 0.05) { const m = $('meter'); m.classList.toggle('on', on); if (on) { $('mFill').style.height = Math.min(100, (v / 1.15) * 100) + '%'; const g = $('mGreen'); g.style.bottom = ((c - w) / 1.15) * 100 + '%'; g.style.height = ((2 * w) / 1.15) * 100 + '%'; } },
  prompt(t) { set('prompt', t || ''); },
  boss(name, v) { const b = $('boss'); b.classList.toggle('on', !!name); if (name) { set('bossName', name); $('bossFill').style.width = Math.max(0, v * 100) + '%'; } },
  cross(spread, ball, ads) { const c = $('cross'); c.style.setProperty('--g', 6 + spread * 420 + 'px'); c.classList.toggle('ball', ball); c.classList.toggle('ads', ads); },
  tick(dt) {
    if (this.cap > 0 && (this.cap -= dt) <= 0) $('cap').classList.remove('on'); if (this.bt > 0 && (this.bt -= dt) <= 0) $('banner').classList.remove('on');
    for (let i = this.feed.length - 1; i >= 0; i--) { const f = this.feed[i]; f.t -= dt; if (f.t <= 0) { f.d.remove(); this.feed.splice(i, 1); } }
  },
  radar(g) {
    const c = $('radar'), x = c.getContext('2d'), W = c.width, r = W / 2; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(r, r, r - 2, 0, 7); x.fillStyle = 'rgba(12,8,28,.62)'; x.fill(); x.clip(); x.translate(r, r); x.rotate(g.player.yaw); const k = r / 15, P = g.player.pos, X = (v) => (v - P.x) * k, Z = (v) => (v - P.z) * k;
    x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; x.strokeRect(X(-8), Z(-15), 16 * k, 30 * k); x.beginPath(); x.moveTo(X(-8), Z(0)); x.lineTo(X(8), Z(0)); x.stroke();
    const dot = (px, pz, col, s) => { let a = X(px), b = Z(pz); const l = Math.hypot(a, b), m = r - 8; if (l > m) { a *= m / l; b *= m / l; } x.fillStyle = col; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); };
    dot(0, -13.2, '#2ee6d6', 6); dot(0, 13.2, '#ff2e63', 6); for (const o of g.clowns) dot(o.pos.x, o.pos.z, g.ball.carrier === o ? '#ff9d2e' : '#ff4d6d', o.type === 'boss' ? 10 : 5); if (g.ball.state !== 'held') dot(g.ball.pos.x, g.ball.pos.z, '#ffb020', 6);
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(r, r - 9); x.lineTo(r + 6, r + 7); x.lineTo(r - 6, r + 7); x.fill();
  },
};
const last = {}; function set(id, v) { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }
