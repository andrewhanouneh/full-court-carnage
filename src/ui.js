import { portraitFor } from './story.js';
const $ = (id) => document.getElementById(id);
export { $ };
export const UI = {
  feed: [], cap: 0, bannerQ: [],
  show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); document.body.dataset.screen = id || 'play'; },
  score(a, b, q, clock) { set('sYou', a); set('sClown', b); set('sQ', q); set('sClock', clock); },
  hp(v, max) { $('hpFill').style.width = Math.max(0, (v / max) * 100) + '%'; $('hpFill').classList.toggle('low', v / max < 0.35); set('hpNum', Math.max(0, Math.ceil(v))); },
  ammo(name, a, m, note) { set('gunName', name); set('ammoNow', a); set('ammoMax', m); set('gunNote', note || ''); },
  slots(guns, cur) { const h = guns.map((g, i) => (g ? `<i class="${i === cur ? 'on' : ''}">${'1234567890ZXBNM'[i]}</i>` : '')).join(''); if (this._s !== h) $('slots').innerHTML = this._s = h; },
  tokens(n, life, next) { set('tok', n); $('eggFill').style.width = (next ? Math.min(100, ((life - next.prev) / (next.at - next.prev)) * 100) : 100) + '%'; set('eggNext', next ? `Next absurdity in ${Math.max(0, next.at - life)}` : 'Every absurdity unlocked'); },
  lives(n) { set('lives', n === null ? '' : 'Timeouts left: ' + n); },
  heat(h, fire) { const e = $('heat'); e.style.setProperty('--h', h / 5); e.classList.toggle('fire', fire); set('heatTxt', fire ? 'ON FIRE' : h ? `HEAT x${(1 + h * 0.2).toFixed(1)}` : 'HEAT'); },
  streak(txt, ready) { set('streakTxt', txt); $('streak').classList.toggle('ready', !!ready); },
  say(line) {
    const [who, ...r] = String(line || '').split(': ');
    const cleanWho = who || 'Chip';
    $('capWho').textContent = cleanWho;
    $('capTxt').textContent = r.join(': ');
    const face = $('capFace');
    if (face) face.innerHTML = portraitFor(cleanWho);
    const cap = $('cap');
    if (cap) {
      cap.dataset.who = cleanWho;
      cap.classList.add('on');
    }
    this.cap = 4.6;
  },
  add(txt, cls = '') { const d = document.createElement('div'); d.className = 'fd ' + cls; d.textContent = txt; $('feed').prepend(d); this.feed.push({ d, t: 2.6 }); while ($('feed').children.length > 6) $('feed').lastChild.remove(); },
  banner(t, s = '', cls = '', dur = 2.2) { const b = $('banner'); b.className = cls; $('bT').textContent = t; $('bS').textContent = s; void b.offsetWidth; b.classList.add('on'); this.bt = dur; },
  hit(kind) { const e = $('hitm'); e.className = kind; void e.offsetWidth; e.classList.add('go'); },
  dmgDir(a) { const d = document.createElement('div'); d.className = 'dd'; d.style.transform = `rotate(${a}rad)`; $('dirs').append(d); setTimeout(() => d.remove(), 900); },
  /** Blood on the lens: irregular spatters with runs, drawn once and reused. */
  blood(n = 3) {
    this.bl ||= Array.from({ length: 5 }, () => { const e = document.createElement('canvas'); e.width = e.height = 160; const c = e.getContext('2d'), R = Math.random; c.fillStyle = '#8d0b12'; const dot = (x, y, r) => { c.beginPath(); c.ellipse(x, y, r, r * (0.6 + R() * 0.5), R() * 3, 0, 7); c.fill(); }; for (let i = 0; i < 9; i++) dot(70 + R() * 22, 54 + R() * 20, 7 + R() * 9); for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = 22 + R() * 50; dot(80 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8, 0.6 + R() * 3.4 * (1 - d / 90)); } for (let i = 0; i < 3; i++) { const x = 68 + R() * 26, h = 30 + R() * 52; c.fillRect(x, 64, 2 + R() * 1.6, h); dot(x + 1.5, 64 + h, 3); } c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 30, 0, 130); g.addColorStop(0, 'rgba(255,90,90,.28)'); g.addColorStop(0.4, 'rgba(60,0,0,.1)'); g.addColorStop(1, 'rgba(30,0,0,.5)'); c.fillStyle = g; c.fillRect(0, 0, 160, 160); return e.toDataURL(); });
    for (let i = 0; i < n; i++) { const d = document.createElement('img'), r = Math.random, side = r() < 0.75; d.alt = ''; d.src = this.bl[(r() * 5) | 0]; d.className = 'gore'; d.style.left = (side ? (r() < 0.5 ? r() * 18 - 6 : 78 + r() * 18) : 15 + r() * 60) + '%'; d.style.top = (side ? r() * 75 : r() < 0.6 ? r() * 8 - 8 : 78) + '%'; d.style.setProperty('--s', 0.5 + r() * 1.2); $('splats').append(d); setTimeout(() => d.remove(), 2600); }
    while ($('splats').childElementCount > 40) $('splats').firstChild.remove();
  },
  splat() { const d = document.createElement('div'); d.className = 'pie'; d.style.left = 15 + Math.random() * 60 + '%'; d.style.top = 5 + Math.random() * 55 + '%'; d.style.setProperty('--r', Math.random() * 360 + 'deg'); d.style.setProperty('--s', 0.8 + Math.random() * 0.7); $('splats').append(d); setTimeout(() => d.remove(), 3600); },
  meter(on, v = 0, c = 0.8, w = 0.05) {
    const m = $('meter');
    m.classList.toggle('on', on);
    if (!on) { m.classList.remove('sweet'); return; }
    const pct = Math.min(100, Math.max(0, (v / 1.15) * 100));
    const gStart = Math.max(0, ((c - w) / 1.15) * 100);
    const gLen = Math.min(100 - gStart, ((2 * w) / 1.15) * 100);
    $('mFill').style.height = pct + '%';
    const g = $('mGreen');
    g.style.bottom = gStart + '%';
    g.style.height = gLen + '%';
    const af = $('mArcFill'), ag = $('mArcGreen');
    if (af && ag) {
      af.setAttribute('stroke-dasharray', `${pct.toFixed(1)} 100`);
      af.setAttribute('stroke-dashoffset', `${-(100 - pct).toFixed(1)}`);
      ag.setAttribute('stroke-dasharray', `${gLen.toFixed(1)} 100`);
      ag.setAttribute('stroke-dashoffset', `${-(100 - gStart - gLen).toFixed(1)}`);
    }
    m.classList.toggle('sweet', Math.abs(v - c) <= w);
  },
  clutch(on) {
    const el = $('clutchBadge');
    if (el) el.hidden = !on;
  },
  style(st, promoted = false) {
    const box = $('styleBox');
    if (!box) return;
    const on = !!st && (st.score > 0 || st.idx > 0);
    box.hidden = !on;
    if (!on) return;
    box.style.setProperty('--st-c', st.color || '#ffd23f');
    box.classList.toggle('showtime', !!st.showtime);
    set('stLetter', st.rank);
    set('stName', st.name);
    const bar = $('stBar');
    if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, st.progress)) * 100)}%`;
    const logEl = $('stLog');
    if (logEl) {
      const h = (st.log || []).map((it) => `<span class="${it.fresh ? 'fresh' : ''}">${it.label}</span>`).join('');
      if (this._stLog !== h) logEl.innerHTML = this._stLog = h;
    }
    if (promoted) {
      box.classList.remove('slam');
      void box.offsetWidth;
      box.classList.add('slam');
    }
  },
  wheel(open, owned = [], cur = 0, hoverIdx = -1, ammo = [], guns = []) {
    const el = $('wheel');
    if (!el) return;
    el.hidden = !open;
    if (!open) return;
    const avail = [];
    for (let i = 0; i < guns.length; i++) if (owned[i]) avail.push(i);
    if (!avail.length) return;
    const pickIdx = avail.includes(hoverIdx) ? hoverIdx : cur;
    const R = 136;
    const std = avail.filter((i) => !guns[i].court);
    const spec = avail.filter((i) => guns[i].court);
    const place = (list, startDeg, endDeg, isSpec) => list.map((idx, n) => {
      const frac = list.length === 1 ? 0.5 : n / (list.length - 1);
      const deg = startDeg + (endDeg - startDeg) * frac;
      const rad = (deg * Math.PI) / 180;
      const x = Math.cos(rad) * R;
      const y = Math.sin(rad) * R;
      const g = guns[idx];
      const short = (g.name || '').split('•')[0].trim().split(' ').slice(0, 2).join(' ');
      const am = g.id === 'board' ? 'INF' : `${ammo[idx] ?? g.mag}`;
      return `<button type="button" class="wItem${isSpec ? ' spec' : ''}${idx === pickIdx ? ' on' : ''}${idx === cur ? ' cur' : ''}" data-wi="${idx}" style="left:calc(50% + ${x.toFixed(1)}px);top:calc(50% + ${y.toFixed(1)}px)"><span>${short}</span><small>${am}</small></button>`;
    }).join('');
    const html = `<div class="wBg"></div>${place(std, 125, 235, false)}${place(spec, -65, 65, true)}<div class="wMid"><b>${guns[pickIdx]?.name || ''}</b><span>${guns[pickIdx]?.hint || (guns[pickIdx]?.court ? 'Court Special' : 'Primary')}</span></div><div class="wHint">Release Tab to equip</div>`;
    if (this._wh !== html) el.innerHTML = this._wh = html;
  },
  prompt(t) { set('prompt', t || ''); },
  boss(name, v) { const b = $('boss'); b.classList.toggle('on', !!name); if (name) { set('bossName', name); $('bossFill').style.width = Math.max(0, v * 100) + '%'; } },
  cross(spread, ball, ads) { const c = $('cross'); c.style.setProperty('--g', 6 + spread * 420 + 'px'); c.classList.toggle('ball', ball); c.classList.toggle('ads', ads); },
  tick(dt) {
    if (this.cap > 0 && (this.cap -= dt) <= 0) $('cap').classList.remove('on'); if (this.bt > 0 && (this.bt -= dt) <= 0) $('banner').classList.remove('on');
    for (let i = this.feed.length - 1; i >= 0; i--) { const f = this.feed[i]; f.t -= dt; if (f.t <= 0) { f.d.remove(); this.feed.splice(i, 1); } }
  },
  radar(g) {
    const c = $('radar'), x = c.getContext('2d'), W = c.width, r = W / 2; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(r, r, r - 2, 0, 7); x.fillStyle = 'rgba(12,8,28,.62)'; x.fill(); x.clip(); x.translate(r, r); x.rotate(g.player.yaw); const k = r / (g.mad?32:15), P = g.player.pos, X = (v) => (v - P.x) * k, Z = (v) => (v - P.z) * k;
    x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; x.strokeRect(X(-8), Z(-15), 16 * k, 30 * k); x.beginPath(); x.moveTo(X(-8), Z(0)); x.lineTo(X(8), Z(0)); x.stroke();
    const dot = (px, pz, col, s) => { let a = X(px), b = Z(pz); const l = Math.hypot(a, b), m = r - 8; if (l > m) { a *= m / l; b *= m / l; } x.fillStyle = col; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); };
    g.mad?.wild?.radar(x,X,Z);
    const league=g.mad?.apoc;
    if(league){
      const goal=league.s.why
      if(goal?.icon>=0)dot(goal.x,goal.z,'#48ff79',10)
      if(league.downtown)for(const h of league.helpers)if(h.visible)dot(h.position.x,h.position.z,'#ffd54d',6)
      for(const [i,o] of league.tunnels.entries())dot(o.position.x,o.position.z,i<2?'#ff4eaa':'#4affc6',5);
      for(const b of league.towers)if(!league.s.falls[b.i])dot(b.x,b.z,'#ffca4a',4);
      dot(league.s.ride[0],league.s.ride[2],'#fdfcff',6);
      if(league.light.visible)dot(league.light.position.x,league.light.position.z,'#ffcf35',8);
    }
    for (const q of g.pads || []) dot(q.x, q.z, '#1a8f88', 5); dot(0, -13.2, '#2ee6d6', 6); dot(0, 13.2, '#ff2e63', 6); for (const o of g.clowns) dot(o.pos.x, o.pos.z, g.ball.carrier === o ? '#ff9d2e' : '#ff4d6d', o.type === 'boss' ? 10 : 5); for (const m of g.net.mates.values()) dot(m.pos.x, m.pos.z, m.hp > 0 ? '#2ee6d6' : '#ffffff', 6); for (const u of g.pus) dot(u.m.position.x, u.m.position.z, '#ffd23f', 6); if (g.ball.state !== 'held') dot(g.ball.pos.x, g.ball.pos.z, '#ffb020', 6);
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(r, r - 9); x.lineTo(r + 6, r + 7); x.lineTo(r - 6, r + 7); x.fill();
  },
};
const last = {}; function set(id, v) { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }
