// The weekly challenge (same for everyone, no server) and the clip saver (last seconds of play as a video file).
import { ARC, POWER } from './arcade.js';
import { UI, $ } from './ui.js';
import { submitWeeklyScore } from './billing/api.js';

const WEEK = 6048e5, MON = 345600000; // weeks start Monday 00:00 UTC
export const weekNo = (t = Date.now()) => Math.floor((t - MON) / WEEK);
const MODES = { hotspot: [15, 40, 80], glass: [12, 25, 45], bounce: [30, 70, 130], custard: [30, 60, 110], boss: [1, 2, 4] };
const TWISTS = [
  ['boots', 'Moon boots all week', 'Everybody jumps like they left the oven on.'],
  ['speed', 'Triple espresso all week', 'You will not sleep. Neither will they.'],
  ['ammo', 'Bottomless clip all week', 'Reloading has been cancelled.'],
  ['insta', 'Everything dies to anything', 'Including a firm tap.'],
  ['shield', 'Bubble wrap refills', 'Three free hits every fifteen seconds.'],
];
const PLACES = ['sm', 'bigtop', 'canyon', 'pier', 'moon'], PAY = [60, 120, 250], MEDAL = ['Bronze whoopee cushion', 'Silver whoopee cushion', 'Gold whoopee cushion'];
/** Everyone with the same week number gets the same challenge. */
export function weekly(w = weekNo()) {
  const wn = Number.isFinite(w) ? Math.trunc(w) : weekNo();
  let s = ((Math.imul(wn, 2654435761) >>> 0) || 0x9e3779b9) >>> 0;
  const r = (n) => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n; }; r(9); r(9);
  const ids = Object.keys(MODES), idx = (((wn * 2) % ids.length) + ids.length) % ids.length, id = ids[idx]; let tw = TWISTS[r(TWISTS.length)]; if (id === 'glass' && (tw[0] === 'insta' || tw[0] === 'shield')) tw = TWISTS[0]; if (id === 'custard' && tw[0] === 'insta') tw = TWISTS[1];
  const arena = ARC[id].arena || PLACES[1 + r(4)]; return { w: wn, id, arena, tw, goals: MODES[id], name: ARC[id].name, unit: ARC[id].unit, ends: (wn + 1) * WEEK + MON };
}

export const Weekly = {
  wkSave() {
    const w = weekNo();
    this.save ||= {};
    const cur = this.save.wk;
    if (!cur || typeof cur !== 'object' || cur.w !== w) {
      this.save.wk = { w, best: 0, paid: 0 };
    } else {
      cur.best = typeof cur.best === 'number' && Number.isFinite(cur.best) && cur.best >= 0 ? cur.best : 0;
      cur.paid = Number.isInteger(cur.paid) ? Math.min(PAY.length, Math.max(0, cur.paid)) : 0;
    }
    return this.save.wk;
  },
  wkCard() { const k = weekly(), s = this.wkSave(), d = Math.max(1, Math.ceil((k.ends - Date.now()) / 864e5)), nx = k.goals.find((g) => g > s.best); return ['weekly', 'This week: ' + k.name, `${k.tw[1]}. The same challenge for every player on Earth. ${d} day${d > 1 ? 's' : ''} left.`, s.best ? `Best: ${s.best} ${k.unit}${nx ? `. Next medal at ${nx}` : '. Gold already. Show off.'}` : `First medal at ${k.goals[0]} ${k.unit}`]; },
  startWeekly() { const k = weekly(); this.newMatch(k.id, k.arena); this.wk = k; this.wkT = 0; setTimeout(() => this.wk === k && this.state === 'play' && UI.add(k.tw[2], 't'), 3400); },
  updateWeekly(dt) {
    const k = this.wk; if (!k || !this.arc || this.isClient() || !Number.isFinite(dt) || dt < 0) return; const id = k.tw[0];
    if (id === 'shield') { if ((this.wkT -= dt) <= 0) { this.wkT = 15; this.shield = Math.max(this.shield || 0, 3); } } else if (Object.hasOwn(POWER, id)) this.pw[id] = Math.max(this.pw[id] || 0, POWER[id].t * 0.5);
  },
  /** Replaces the end screen words and pays each medal once a week. */
  wkOver(A) {
    const k = this.wk; if (!k || !A || typeof A !== 'object') return A;
    const s = this.wkSave(), old = s.best, v = typeof A.v === 'number' && Number.isFinite(A.v) && A.v >= 0 ? A.v : 0; if (k.w !== s.w) return A; const best = v > old; if (best) s.best = v; const n = Math.min(PAY.length, k.goals.filter((g) => v >= g).length); let pay = 0; while (s.paid < n) pay += PAY[s.paid++]; if (pay) this.earn(pay, 'WEEKLY MEDAL'); const nx = k.goals.find((g) => g > s.best);
    if (v > 0) submitWeeklyScore({ week: k.w, mode: k.id, name: this.prog?.s?.name || 'Rookie', score: v }).catch(() => {});
    return { ...A, v, best, title: n ? MEDAL[n - 1] : best ? 'On the board' : 'Not this time', line: `${k.name}, this week's challenge: ${v} ${k.unit}. ${nx ? `${nx} gets you the next medal.` : 'There is no medal above gold. We checked.'}${pay ? ` +${pay} tokens.` : ''}` };
  },

  // ---------- clips ----------
  clipOk() { return !!(this.save?.clips ?? !this.input?.touch) && typeof MediaRecorder !== 'undefined' && !!this.canvas?.captureStream; },
  /** One recorder, restarted every 14 s, so memory never grows and only one encode runs. */
  clipStart() {
    this.clipStop(true); if (!this.clipOk()) return; try {
      this.clipS ||= this.canvas.captureStream(30); const c = this.audio.ctx; if (!(this.tourConfig?.league?.mode>=159) && c && this.audio.master && !this.clipA) { this.clipA = c.createMediaStreamDestination(); this.audio.master.connect(this.clipA); for (const t of this.clipA.stream.getAudioTracks()) this.clipS.addTrack(t); }
      this.clipNext();
    } catch { this.clipR = null; }
  },
  clipNext() {
    // Tour arena changes can resize the drawing buffer mid-clip. Prefer WebM for these sessions.
    const mp4='video/mp4;codecs=avc1.42E01E,mp4a.40.2', webm=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'];
    const type = (this.tourConfig ? [...webm,mp4] : [mp4,webm[1],webm[0],webm[2]]).find((t) => MediaRecorder.isTypeSupported(t)); if (!type) return;
    const r = new MediaRecorder(this.tourConfig?.league?.mode>=159?new MediaStream(this.clipS.getVideoTracks()):this.clipS, { mimeType: type, videoBitsPerSecond: 6e6 }), q = { r, t: performance.now(), parts: [], type: type.split(';')[0] }; q.done = new Promise((ok) => { r.onstop = () => { q.blob = new Blob(q.parts, { type: q.type }); q.len = performance.now() - q.t; q.parts = null; ok(q); }; }); r.ondataavailable = (e) => e.data.size && q.parts?.push(e.data); r.start(); this.clipR = q; clearTimeout(this.clipTm); this.clipTm = setTimeout(() => { if (this.clipR !== q) return; if (this.state !== 'play') return this.clipStop(); this.clipLast = null; r.stop(); q.done.then((x) => { this.clipLast = x; }); this.clipNext(); }, 14000);
  },
  clipStop(drop) { clearTimeout(this.clipTm); const q = this.clipR; this.clipR = null; if (drop) this.clipLast = null; if (q && q.r.state !== 'inactive') { q.r.stop(); if (!drop) q.done.then((x) => { if (x.len > 4000 || !this.clipLast) this.clipLast = x; }); return q.done; } },
  async clipSave() {
    if (!this.clipOk()) return UI.add('Clips are off or not supported here', 'r'); const on = this.state === 'play'; let q = this.clipLast; if (this.clipR && performance.now() - this.clipR.t > 4000) q = await this.clipStop(); else if (!q && this.clipR) q = await this.clipStop(); if (on && !this.clipR) this.clipNext(); if (!q?.blob?.size) return UI.add('Nothing to save yet', 'r'); this.clipLast = q;
    const name = `full-court-carnage-${Date.now()}.${q.type.includes('mp4') ? 'mp4' : 'webm'}`, f = new File([q.blob], name, { type: q.type });
    try { if (this.input.touch && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'Full Court Carnage' }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(q.blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); } UI.add('CLIP SAVED', 't'); if (!on) $('bClip').textContent = 'Clip saved'; } catch { /* share sheet closed */ }
  },
};
