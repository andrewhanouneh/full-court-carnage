/** Keyboard + mouse (pointer lock with graceful fallback), gamepad and touch, folded into named actions. */
const KEYS = { KeyK:'job',KeyL:'act',KeyH:'bonus',KeyJ:'change', KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'slide', ControlLeft: 'slide', KeyR: 'reload', KeyE: 'use', KeyG: 'streak', KeyQ: 'whistle', KeyF: 'dunk', KeyV: 'dunk', KeyP: 'pause', Escape: 'pause', Tab: 'wheel', KeyT: 'lastGun', KeyY: 'inspect', Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Digit4: 'w3', Digit5: 'w4', Digit6: 'w5', Digit7: 'w6', Digit8: 'w7', Digit9: 'w8', Digit0: 'w9', KeyZ:'w10', KeyX:'w11', KeyB:'w12', KeyN:'w13', KeyM:'w14' };
export class Input {
  constructor(el) {
    this.el = el; this.held = new Map(); this.edge = new Set(); this.dx = this.dy = 0; this.ax = this.ay = 0; this.active = false; this.locked = false; this.free = false; this.touch = false; this.pad = false; this.edgeTurn = [0, 0]; this.onLock = () => {}; this.onKey = () => {}; this.wheel = 0;
    addEventListener('keydown', (e) => { this.setPad(false); this.onKey(e); if (!this.active) return; const a = KEYS[e.code]; if (!a) return; if (e.code !== 'Escape') e.preventDefault(); if (!e.repeat) this.set(a, true); });
    addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) this.set(a, false); });
    addEventListener('blur', () => this.held.clear());
    addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    el.addEventListener('mousedown', (e) => { if (!this.active || this.touch) return; this.setPad(false); if (!this.locked && !this.free) this.lock(); e.preventDefault(); this.set(e.button === 2 ? 'alt' : e.button === 1 ? 'streak' : 'fire', true); });
    addEventListener('mouseup', (e) => this.set(e.button === 2 ? 'alt' : e.button === 1 ? 'streak' : 'fire', false));
    addEventListener('mousemove', (e) => {
      if (!this.active || this.touch || !(this.locked || this.free)) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.dx += e.movementX; this.dy += e.movementY;
      if (this.free && !this.locked) { const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1, f = (v) => (Math.abs(v) > 0.72 ? Math.sign(v) * (Math.abs(v) - 0.72) / 0.28 : 0); this.edgeTurn = [f(x), f(y) * 0.5]; }
    });
    el.addEventListener('wheel', (e) => { if (this.active) { e.preventDefault(); this.wheel += Math.sign(e.deltaY); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (this.locked) { this.free = false; this.ever = true; } this.onLock(this.locked); });
    document.addEventListener('pointerlockerror', () => this.fail());
    this.touchSetup();
  }
  lock() { if (this.locked) return; try { const p = this.el.requestPointerLock?.(); if (p?.catch) p.catch(() => this.fail()); if (!this.el.requestPointerLock) this.fail(); } catch { this.fail(); } }
  /** Lock refused. If it has never worked (sandboxed page) fall back to free look; otherwise wait for a click. */
  fail() { if (!this.ever) this.free = true; }
  unlock() { this.edgeTurn = [0, 0]; try { document.exitPointerLock?.(); } catch { /* not supported */ } }
  set(a, on) { if (on) { if (!this.held.get(a)) this.edge.add(a); this.held.set(a, true); } else this.held.delete(a); }
  down(a) { return !!this.held.get(a) || !!this.padHeld?.has(a); }
  hit(a) { return this.edge.has(a); }
  end() { this.edge.clear(); this.dx = this.dy = 0; this.wheel = 0; }
  move() { let x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0) + this.ax + (this.px || 0), y = (this.down('fwd') ? 1 : 0) - (this.down('back') ? 1 : 0) + this.ay + (this.py || 0); const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  poll(dt) {
    if (this.free && !this.locked) { this.dx += this.edgeTurn[0] * dt * 1100; this.dy += this.edgeTurn[1] * dt * 700; }
    let g; try { g = [...(navigator.getGamepads?.() || [])].find((x) => x && x.connected && x.mapping === 'standard'); } catch { /* blocked by policy */ }
    this.px = this.py = 0; this.nav = null; if (!g) { if (this.gp) { this.gp = null; this.onPadLost?.(); } this.padHeld = null; return; } this.gp = g;
    const z = (v) => (Math.abs(v) < 0.14 ? 0 : v); this.px = z(g.axes[0]); this.py = -z(g.axes[1]);
    const lx = z(g.axes[2]), ly = z(g.axes[3]); this.dx += lx * Math.abs(lx) * dt * 1500; this.dy += ly * Math.abs(ly) * dt * 1000;
    this.navPoll(g, dt); const map = { 0: 'jump', 1: 'slide', 2: 'reload', 3: 'swap', 4: 'whistle', 5: 'use', 6: 'alt', 7: 'fire', 9: 'pause', 10: 'sprint', 11: 'dunk', 12: 'streak',13:'bonus',14:'change',15:'job',8:'act' }, now = new Set();
    g.buttons.forEach((b, i) => { if (map[i] && (b.pressed || b.value > 0.4)) now.add(map[i]); }); for (const a of now) if (!this.padHeld?.has(a)) this.edge.add(a);
    if (now.size || lx || ly || this.px || this.py) this.setPad(true, g.id); this.padHeld = now;
  }
  /** Menu navigation from D-pad, left stick and face buttons, with key-repeat. */
  navPoll(g, dt) {
    const b = (i) => g.buttons[i]?.pressed, X = g.axes[0] || 0, Y = g.axes[1] || 0; let d = b(12) || Y < -0.6 ? 'up' : b(13) || Y > 0.6 ? 'down' : b(14) || X < -0.6 ? 'left' : b(15) || X > 0.6 ? 'right' : b(0) ? 'ok' : b(1) ? 'back' : b(9) ? 'start' : '';
    if (d !== this.navLast) { this.navLast = d; this.navT = 0.42; this.nav = d || null; } else if (d && !['ok', 'back', 'start'].includes(d) && (this.navT -= dt) <= 0) { this.navT = 0.12; this.nav = d; } if (d) this.setPad(true, g.id);
  }
  setPad(on, id = '') { if (on && !this.pad) this.dx = this.dy = 0; if (this.pad === on) return; this.pad = on; this.ps = /054c|playstation|dualsense|dualshock|wireless controller/i.test(id); document.body.classList.toggle('pad', on); this.onPad?.(on); }
  /** Player-facing name of the button bound to an action on the device in use. */
  label(a) { return this.pad ? (this.ps ? { jump: 'Cross', slide: 'Circle', reload: 'Square', swap: 'Triangle', whistle: 'L1', use: 'R1', alt: 'L2', fire: 'R2', sprint: 'L3', streak: 'D-pad up', pause: 'Options', wheel: 'L1', lastGun: 'Triangle', inspect: 'D-pad down' } : { jump: 'A', slide: 'B', reload: 'X', swap: 'Y', whistle: 'LB', use: 'RB', alt: 'LT', fire: 'RT', sprint: 'left stick click', streak: 'D-pad up', pause: 'Menu', wheel: 'LB', lastGun: 'Y', inspect: 'D-pad down' })[a] : { jump: 'Space', slide: 'C', reload: 'R', swap: 'Wheel', whistle: 'Q', use: 'E', alt: 'Right click', fire: 'Click', sprint: 'Shift', streak: 'G', pause: 'P', wheel: 'Tab', lastGun: 'T', inspect: 'Y' }[a]; }
  rumble(v, ms = 130) { if (!this.pad || !this.gp) return; try { this.gp.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, v), weakMagnitude: Math.min(1, v * 1.4) })?.catch?.(() => {}); } catch { /* no motor */ } }
  touchSetup() {
    const pads = document.getElementById('touch'), stick = document.getElementById('stick'), nub = document.getElementById('nub'); if (!pads) return; let mv = null, lk = null; const O = {};
    if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) { this.touch = true; document.body.classList.add('touch'); }
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true });
    pads.addEventListener('touchstart', (e) => { e.preventDefault(); for (const t of e.changedTouches) { const b = t.target.closest('[data-a]'); if (b) { this.set(b.dataset.a, true); O[t.identifier] = b.dataset.a; b.classList.add('on'); if (b.dataset.a === 'fire' || b.dataset.a === 'alt') lk = lk || { id: t.identifier, x: t.clientX, y: t.clientY }; } else if (t.clientX < innerWidth * 0.42 && !mv) { mv = { id: t.identifier, x: t.clientX, y: t.clientY }; const q = pads.getBoundingClientRect(); stick.style.left = t.clientX - q.left + 'px'; stick.style.top = t.clientY - q.top + 'px'; stick.classList.add('on'); } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
    pads.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { if (mv?.id === t.identifier) { let x = (t.clientX - mv.x) / 52, y = (t.clientY - mv.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.ax = x; this.ay = -y; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; this.set('sprint', y < -0.85); } if (lk?.id === t.identifier) { this.dx += (t.clientX - lk.x) * 2.6; this.dy += (t.clientY - lk.y) * 2.2; lk.x = t.clientX; lk.y = t.clientY; } } }, { passive: false });
    const up = (e) => { for (const t of e.changedTouches) { if (O[t.identifier]) { this.set(O[t.identifier], false); t.target.closest?.('[data-a]')?.classList.remove('on'); delete O[t.identifier]; } if (mv?.id === t.identifier) { mv = null; this.ax = this.ay = 0; nub.style.transform = ''; stick.classList.remove('on'); this.set('sprint', false); } if (lk?.id === t.identifier) lk = null; } };
    pads.addEventListener('touchend', up); pads.addEventListener('touchcancel', up);
  }
}
