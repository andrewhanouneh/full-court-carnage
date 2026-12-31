/** The career screen: Campaigns, Badges, Locker, Shop. Also the menu chip and the small toast. All the rules live in progress.js. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { UI } from './ui.js';
import { canvasTex, clamp } from './util.js';
import { realize } from './real.js';
import { ITEMS, BY_ID, SLOTS, SKINS, makeBaller, ballMap, drawBanner, paintGun, tracerColor } from './cosmetics.js';
import { CAMPAIGNS, BADGES, TIERS, SEASON, STAT, stepXp, stepHonks, levelHonks, icon } from './progdata.js';
import { Billing } from './progress.js';
import { poseClown } from './clowns.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), nf = (n) => Math.floor(n).toLocaleString('en-US'), pct = (v, g) => Math.round(clamp(v / g) * 100);
const TABS = ['Campaigns', 'Badges', 'Locker', 'Shop'], COLORS = ['', '#c1121f', '#ff7a1a', '#ffc61f', '#2f9e44', '#1f7a86', '#1f4fd8', '#6a2ee0', '#d83a8a', '#f2eee2', '#17171c'];
const honk = (n) => `<span class="hk">${nf(n)} Honks</span>`;
const CSS = `
#hub{overflow:hidden;background:#140a26}#hub.on{display:flex;flex-direction:column}
#hub header{display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) 10px max(18px,env(safe-area-inset-left));background:#0e061c;flex:none;flex-wrap:wrap}
#hub button{min-width:0}#hub header button{padding:8px 16px;font-size:19px}#hub .tabs{display:flex;gap:6px;flex:1;min-width:0}
#hub .me{display:flex;align-items:center;gap:14px;font-weight:800;font-size:18px;white-space:nowrap}.hk{color:#ffd23f;font-weight:800}
#hub .bd{flex:1;min-height:0;overflow:auto;padding:20px max(18px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));touch-action:pan-y}
#hub .in{width:min(1180px,100%);margin:0 auto}#hub h3{font:400 24px/1.15 'Bowlby One',Impact,sans-serif;margin:26px 0 10px;text-align:left}#hub h3:first-child{margin-top:0}#hub p{margin:0;font-size:18px;line-height:1.3;text-align:left}#hub .dim{color:#cfc4e4}
.pgbar{height:8px;border-radius:4px;background:#ffffff24;overflow:hidden}.pgbar i{display:block;height:100%;background:var(--k,#2ee6d6);border-radius:4px}
#hub .tier{display:flex;gap:6px;overflow-x:auto;padding:6px 4px 10px;scrollbar-width:thin;touch-action:pan-x pan-y}#hub .tier button{flex:none;width:84px;min-height:78px;padding:6px;font-size:15px;line-height:1.1;background:#2a1a48;color:#fff6e6;border:0;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-weight:700}#hub .tier b{font:400 17px 'Bowlby One',Impact,sans-serif;color:#cfc4e4}#hub .tier .got{background:#1c5a5a}#hub .tier .got b{color:#2ee6d6}#hub .tier .next{box-shadow:inset 0 0 0 2px #ffd23f}
#hub .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:8px 28px}#hub .ch{padding:9px 0;border-bottom:1px solid #ffffff1c}#hub .ch div:first-child{display:flex;justify-content:space-between;gap:12px;font-size:18px;font-weight:700;margin-bottom:6px;text-align:left}#hub .ch span{white-space:nowrap;color:#cfc4e4}#hub .ch.done{color:#2ee6d6}
#hub .cps{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(340px,100%),1fr));gap:12px}#hub .cp{display:grid;grid-template-columns:52px 1fr;gap:4px 14px;text-align:left;background:#24143f;color:#fff6e6;border:0;border-radius:14px;padding:14px;font:inherit;align-content:start;text-transform:none;letter-spacing:0}
#hub .cp svg{width:44px;height:44px;color:var(--k);grid-row:span 2}#hub .cp b{font:400 20px/1.1 'Bowlby One',Impact,sans-serif}#hub .cp small{font-size:16px;line-height:1.25;color:#cfc4e4;font-weight:500}#hub .cp div{grid-column:1/-1;font-size:17px;font-weight:700}#hub .cp .pgbar{margin-top:4px}#hub .cp[aria-expanded=true]{background:#33205a}
#hub .stp{grid-column:1/-1;margin:0;padding:4px 0 10px;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:0 28px}#hub .stp li{display:grid;grid-template-columns:34px 1fr auto;gap:2px 10px;padding:10px 0;border-bottom:1px solid #ffffff1c;text-align:left;font-size:17px;align-items:baseline}#hub .stp li>i{font:400 20px 'Bowlby One',Impact,sans-serif;color:#8d7fae;grid-row:span 3}#hub .stp .ok>i{color:var(--k)}#hub .stp .now{background:linear-gradient(90deg,#ffffff14,#0000)}#hub .stp em{font-style:normal;color:#cfc4e4;grid-column:2/-1;font-size:16px}#hub .stp .rw{text-align:right;font-size:15px;color:#ffd23f}#hub .stp .pgbar{grid-column:2/-1;margin-top:4px}
#hub .bgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(200px,46%),1fr));gap:10px}#hub .bg{display:flex;flex-direction:column;align-items:center;gap:5px;background:none;border:0;border-radius:12px;color:#fff6e6;padding:12px 8px;font:inherit;text-align:center;text-transform:none;letter-spacing:0}#hub .bg:hover{background:#ffffff0c}#hub .bg .sh{width:74px;height:80px;display:grid;place-items:center;background:var(--k);color:#1a0d2e;clip-path:polygon(50% 0,100% 18%,100% 66%,50% 100%,0 66%,0 18%)}#hub .bg .sh svg{width:44px;height:44px}#hub .bg.no .sh{background:#3a2a5a;color:#9c8fbc}#hub .bg b{font-size:18px;line-height:1.1}#hub .bg small{font-size:15px;line-height:1.2;color:#cfc4e4;font-weight:500}#hub .bg .pgbar{width:80%}
#hub .bd.gear{overflow:hidden;padding-top:0;padding-bottom:0}#hub .gear .in{height:100%;display:grid;grid-template-columns:minmax(250px,38%) 1fr;gap:20px}#hub .pane{display:flex;flex-direction:column;min-height:0;padding:14px 0 16px}#hub .stage{flex:1;min-height:0;position:relative;border-radius:14px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#4a2f7e,#1c0f36);touch-action:none;cursor:grab}#hub .stage canvas{position:absolute;inset:0;width:100%;height:100%}
#hub .inf{flex:none;padding-top:10px;text-align:left}#hub .inf h4{font:400 22px/1.1 'Bowlby One',Impact,sans-serif;margin:0 0 3px}#hub .inf button{width:100%;margin-top:9px;font-size:21px}#hub .inf button[aria-disabled=true]{background:#3a2a5a;color:#d9cff0;box-shadow:none}
#hub .shelf{overflow:auto;min-height:0;padding:14px 4px 24px;touch-action:pan-y}#hub .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}#hub .chips button{padding:6px 13px;font-size:17px;min-height:44px}
#hub .its{display:grid;grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:10px}#hub .it{display:flex;flex-direction:column;align-items:stretch;gap:3px;background:#24143f;color:#fff6e6;border:0;border-radius:12px;padding:8px;font:inherit;text-align:left;position:relative;text-transform:none;letter-spacing:0}#hub .it[aria-pressed=true]{background:#46307a;color:#fff6e6}#hub .it canvas{width:100%;aspect-ratio:1.25;border-radius:8px;background:#38245f}#hub .it b{font-size:17px;line-height:1.1}#hub .it small{font-size:15px;color:#cfc4e4;font-weight:700}#hub .it small.on{color:#2ee6d6}
#hub .you{display:grid;gap:16px;text-align:left}#hub .you label{font-size:18px;font-weight:700;display:block;margin-bottom:6px}#hub .you input{font:700 22px 'Barlow Condensed',sans-serif;background:#0e061c;color:#fff6e6;border:2px solid #6a55a0;border-radius:10px;padding:8px 12px;min-height:46px;width:min(230px,100%);min-width:0}#hub .you .rw{display:flex;gap:8px;flex-wrap:wrap}#hub .you .rw button{padding:8px 14px;font-size:18px}#hub .you .sw button{width:46px;height:46px;min-height:46px;border-radius:50%;padding:0!important;border:3px solid #0000;background:var(--s);box-shadow:0 0 0 1px #ffffff40;font-size:14px!important;color:#fff}#hub .you .sw button[aria-pressed=true]{border-color:#ffd23f}
#hub button:focus-visible,#hub input:focus-visible,#profile button:focus-visible{outline:4px solid #ffd23f;outline-offset:2px}#hub .tier button:focus-visible{outline-offset:-3px}
#progToast{--k:#ffd23f;position:fixed;z-index:35;left:max(14px,env(safe-area-inset-left));top:236px;display:flex;align-items:center;gap:10px;max-width:min(300px,64vw);background:#160b2bee;color:#fff6e6;border-radius:12px;padding:8px 14px 8px 9px;opacity:0;transform:translateX(-24px);transition:.22s;pointer-events:none}#progToast.on{opacity:1;transform:none}#progToast i{flex:none;width:36px;height:36px;color:var(--k)}#progToast span{min-width:0}#progToast b{display:block;font:400 17px/1.1 'Bowlby One',Impact,sans-serif}#progToast small{display:block;font:700 15px/1.15 'Barlow Condensed',sans-serif;color:#cfc4e4}
body[data-screen]:not([data-screen=play]):not([data-screen=none]) #progToast{left:50%;top:auto;bottom:18px;transform:translate(-50%,20px)}body[data-screen]:not([data-screen=play]):not([data-screen=none]) #progToast.on{transform:translate(-50%,0)}
.pgchip{display:grid!important;margin-bottom:12px;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 12px;align-items:center;text-align:left;background:#24143fdd!important;color:#fff6e6!important;border:0;border-radius:12px;padding:8px 14px!important;width:min(400px,100%);font:700 17px/1.15 'Barlow Condensed',sans-serif!important;text-transform:none!important;letter-spacing:0!important}.pgchip .lv{grid-row:span 2;font:400 26px 'Bowlby One',Impact,sans-serif;color:#2ee6d6;min-width:38px;text-align:center}.pgchip .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pgchip .nm small{color:#cfc4e4;font-size:16px}.pgchip .pgbar{grid-column:2/-1}
.pgsum{margin-top:14px;width:min(640px,100%);text-align:left}.pgsum p{margin:6px 0 0;font-size:18px;line-height:1.25}.pgsl{display:flex;gap:6px 22px;flex-wrap:wrap;align-items:baseline;margin-bottom:7px;font-size:20px;font-weight:700}.pgsl strong{font:400 24px 'Bowlby One',Impact,sans-serif}
@media(max-width:760px){#hub header{padding-bottom:8px}#hub .tabs{order:3;flex-basis:100%}#hub .tabs button{flex:1;padding:8px 4px;font-size:18px}#hub .me{margin-left:auto}#hub .gear .in{grid-template-columns:1fr;grid-template-rows:minmax(250px,42%) 1fr;gap:0}#hub .pane{padding:10px 0 6px}#hub .shelf{padding-top:8px}#hub .its{grid-template-columns:repeat(auto-fill,minmax(106px,1fr))}#hub .chips{flex-wrap:nowrap;overflow-x:auto;padding:4px;touch-action:pan-x}#hub .chips button{flex:none}#hub .inf .dim{font-size:16px}#hub .inf button{margin-top:6px}}
@media(max-height:460px){#hub header{padding-top:max(6px,env(safe-area-inset-top));padding-bottom:6px}#hub header button{font-size:17px;padding:4px 12px}#hub .bd{padding-top:12px}#hub .me{font-size:16px;gap:10px}#hub .pane{padding:8px 0}#hub .inf h4{font-size:18px}#hub .inf .dim{font-size:15px;line-height:1.15}#hub .inf button{margin-top:5px;font-size:18px;padding:6px}#hub .inf{padding-top:6px}#progToast{top:120px}#hub .shelf{padding-top:8px}#hub .its{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}}
@media(prefers-reduced-motion:reduce){#progToast{transition:none}}`;

// ---------- 3D preview ----------
class Stage {
  constructor(hub) {
    this.hub = hub; this.g = hub.p.g; const r = (this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r), re = new RoomEnvironment(); this.env = pm.fromScene(re, 0.04); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 0.32; pm.dispose(); re.dispose?.();
    const k = new THREE.DirectionalLight('#fff0dc', 2.6), f = new THREE.DirectionalLight('#7ad8ff', 1.6), q = new THREE.DirectionalLight('#ff8ac0', 1.1); k.position.set(2, 3, 4); f.position.set(-3, 2.5, -3); q.position.set(3, 1, -3); this.scene.add(k, f, q); this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    this.t = 0; this.rot = 0.35; this.jobs = []; this.live = null; this.w = this.h = 0;
  }
  /** Something to look at for one item: { root, look: [y, distance], tick?, dispose } */
  make(it, thumb = false) {
    const p = this.hub.p, slot = it?.slot, bin = [], keep = (x) => (bin.push(x), x), root = new THREE.Group(), out = { root, look: [0, 2], dispose: () => { root.removeFromParent(); for (const b of bin) b.dispose(); } };
    if (slot === 'ball') { const map = ballMap(it.id) || this.g.ball?.mesh?.material?.userData.house?.map || null, m = keep(new THREE.MeshStandardMaterial({ map, roughness: it.metal ? 0.24 : 0.6, metalness: it.metal ? 0.85 : 0, emissive: it.glow || '#000000', emissiveIntensity: 0.25, envMapIntensity: 2 })); const b = new THREE.Mesh(keep(new THREE.SphereGeometry(0.5, 48, 32)), m); b.rotation.z = 0.35; root.add(b); out.look = [0, 2.5]; out.spin = b; return out; }
    if (slot === 'gun' || slot === 'glove' || slot === 'tracer') {
      const vm = this.g.vm, src = slot === 'glove' ? vm?.hands?.children[0] : vm?.models?.[slot === 'tracer' ? 'smg' : 'shotgun']?.children[0]; if (src) { const geo = keep(src.geometry.clone()); geo.userData = {}; const u = src.geometry.userData; if (u.base) Object.assign(geo.userData, { base: u.base, mt: u.mt, hand: u.hand }); paintGun(geo, slot === 'gun' ? it.id : p.s.eq.gun, slot === 'glove' ? it.id : p.s.eq.glove); const mat = keep(realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25 }))); const m = new THREE.Mesh(geo, mat); const bx = new THREE.Box3(), vv = new THREE.Vector3(), A = geo.attributes.position, U = geo.userData, h0 = U.hand; for (let i = 0; i < A.count; i++) if (slot === 'glove' ? Math.abs(U.base[i * 3] - U.base[h0 * 3]) < 0.004 : i < h0) bx.expandByPoint(vv.fromBufferAttribute(A, i)); const c = bx.getCenter(new THREE.Vector3()); m.position.copy(c).negate(); const w = new THREE.Group(); w.add(m); w.rotation.y = slot === 'glove' ? 0 : -1.25; if (slot === 'glove') w.rotation.x = 0.9; root.add(w); out.look = [0, bx.getSize(c).length() * (slot === 'glove' ? 2.1 : 2.15)]; }
      if (slot === 'tracer') { root.children[0]?.position.set(-0.3, 0, 0); const mat = keep(new THREE.MeshBasicMaterial()), geo = keep(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8)), L = [0, 1, 2].map(() => { const m = new THREE.Mesh(geo, mat); m.rotation.z = Math.PI / 2; root.add(m); return m; }); out.still = true; out.look = [0, 2.2]; out.tick = (t) => { mat.color.set(tracerColor(it.id, t) || '#ffc860').multiplyScalar(1.5); L.forEach((m, i) => m.position.set(((t * 2.2 + i * 0.5) % 1.5) - 0.05, 0.05, 0)); }; out.tick(0.33); } return out;
    }
    if (slot === 'kill') {
      const k = it.k || { colors: ['#ff2e63', '#ffd23f', '#f4ece0'], n: 26, speed: 4, up: 4, grav: 9, size: 1 }, n = Math.min(90, k.n), geo = keep(new THREE.PlaneGeometry(0.1, 0.1)), im = keep(new THREE.InstancedMesh(geo, keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })), n)), o = new THREE.Object3D(), rn = (i, q) => { const x = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return x - Math.floor(x); }, R = Array.from({ length: n }, (_, i) => { const a = rn(i, 1) * 6.283, u = rn(i, 2) * 2 - 1, s = Math.sqrt(1 - u * u), v = k.speed * (0.25 + rn(i, 3) * 0.75) * 0.6; im.setColorAt(i, new THREE.Color(k.colors[i % k.colors.length])); return [Math.cos(a) * s * v, u * v + k.up * 0.45, Math.sin(a) * s * v]; });
      const ring = it.ring ? new THREE.Mesh(keep(new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ color: it.ring, side: THREE.DoubleSide, transparent: true }))) : null; if (ring) { ring.position.y = -0.8; root.add(ring); } root.add(im); im.frustumCulled = false; out.still = true; out.look = [0.2, 5.4];
      out.tick = (t) => { const life = Math.min(2.2, (k.life || 1.6) + 0.3), q = t % life, d = (1 - Math.exp(-1.6 * q)) / 1.6; R.forEach((v, i) => { o.position.set(v[0] * d, v[1] * d - 0.5 * k.grav * 0.4 * q * q, v[2] * d); if (k.grav > 2 && o.position.y < -0.8) o.position.y = -0.8; o.rotation.set(q * 4 + i, q * 3 + i * 2, i); o.scale.setScalar(k.size * clamp((life - q) * 3) * 1.1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; if (ring) { ring.scale.setScalar(0.2 + q * 2.4); ring.material.opacity = clamp(1 - q * 1.6); } }; out.tick(0.5); return out;
    }
    const over = slot && ['outfit', 'hat', 'title', 'banner'].includes(slot) ? { [slot]: it.id } : {}, b = makeBaller(p.card(over), { tag: !thumb }); root.add(b.root); bin.push(b); out.look = thumb ? (slot === 'hat' ? [1.86, 1.75] : [1.08, 3.7]) : [1.24, 5.7]; b.phase = 0;
    if (!thumb) { const id = slot === 'banner' ? it.id : p.s.eq.banner, tx = keep(canvasTex(512, 256, (c, w, h) => { drawBanner(c, w, h, id); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(20,10,38,.25)'); g.addColorStop(1, 'rgba(20,10,38,.8)'); c.fillStyle = g; c.fillRect(0, 0, w, h); })), bk = new THREE.Mesh(keep(new THREE.PlaneGeometry(10, 5)), keep(new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, depthWrite: false }))); bk.position.set(0, 1.35, -1.8); out.back = bk; const fl = new THREE.Mesh(keep(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ color: '#0b0518', transparent: true, opacity: 0.55 }))); fl.position.y = 0.005; root.add(fl); }
    out.tick = (t, dt) => poseClown(b, { t, speed: 0, mode: slot === 'title' ? 'dance' : undefined, atk: 0, carry: false, stun: 0, beat: t * 2 }, dt || 0.016); out.tick(0, 0.016); return out;
  }
  show(it) { this.clear(); this.live = this.make(it); this.scene.add(this.live.root); if (this.live.back) this.scene.add(this.live.back); this.t = 0; }
  clear() { if (!this.live) return; this.live.back?.removeFromParent(); this.live.dispose(); this.live = null; }
  aim(look, asp) { const [y, d] = look, k = asp < 0.8 ? 0.8 / asp : 1; this.cam.aspect = asp; this.cam.position.set(0, y + d * 0.045, d * k); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix(); }
  /** Pictures for the shelf are drawn in a corner of the same canvas, one per frame, and kept. */
  thumb(cv, it) { this.jobs.push([cv, it]); }
  job() {
    const [cv, it] = this.jobs.shift(), c = cv.getContext('2d'), W = cv.width, H = cv.height, key = it.slot === 'outfit' || it.slot === 'hat' ? `${it.id}|${this.hub.p.s.skin}|${it.slot === 'outfit' ? this.hub.p.s.c : ''}` : it.id, K = this.hub.thumbs; if (!cv.isConnected) return false; let im = K.get(key);
    if (!im) {
      im = document.createElement('canvas'); im.width = W; im.height = H; const x = im.getContext('2d');
      if (it.slot === 'banner') drawBanner(x, W, H, it.id); else if (it.slot === 'title') { drawBanner(x, W, H, this.hub.p.s.eq.banner); x.fillStyle = 'rgba(12,6,26,.7)'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.font = "800 34px 'Barlow Condensed',sans-serif"; const ws = it.name.split(' '), L = ['']; for (const w of ws) { if (x.measureText(L.at(-1) + w).width > W - 40) L.push(''); L[L.length - 1] += w + ' '; } L.forEach((l, i) => x.fillText(l.trim(), W / 2, H / 2 + 12 + (i - (L.length - 1) / 2) * 38, W - 20)); }
      else { const m = this.make(it, true), pr = this.r.getPixelRatio(), l = this.live, w = W / pr, h = H / pr; if (l) { l.root.visible = false; if (l.back) l.back.visible = false; } m.root.rotation.y = m.still ? 0 : it.slot === 'glove' ? 0 : 0.4; this.scene.add(m.root); this.aim(m.look, W / H); this.r.setScissorTest(true); this.r.setScissor(0, this.h - h, w, h); this.r.setViewport(0, this.h - h, w, h); this.r.clear(); this.r.render(this.scene, this.cam); x.drawImage(this.r.domElement, 0, 0, W, H, 0, 0, W, H); this.r.setScissorTest(false); this.r.setViewport(0, 0, this.w, this.h); m.dispose(); if (l) { l.root.visible = true; if (l.back) l.back.visible = true; } }
      K.set(key, im);
    } c.clearRect(0, 0, W, H); c.drawImage(im, 0, 0); return true;
  }
  frame(dt) {
    const e = this.r.domElement.parentElement; if (!e) return; const w = Math.max(e.clientWidth, 240), h = Math.max(e.clientHeight, 200); if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.r.setSize(w, h, false); } const t0 = performance.now(); while (this.jobs.length && performance.now() - t0 < 24) this.job();
    if (!this.live) return; this.t += dt; const L = this.live; if (!this.drag && !this.g.save.calm) this.rot += dt * 0.45; L.root.rotation.y = L.still ? Math.sin(this.rot) * 0.15 : this.rot; if (L.spin) L.spin.rotation.y = this.rot; L.tick?.(this.t, dt); this.aim(L.look, w / h); this.r.render(this.scene, this.cam);
  }
  dispose() { this.clear(); this.jobs.length = 0; this.env.dispose(); this.r.domElement.remove(); this.r.dispose(); this.r.forceContextLoss(); }
}

// ---------- the screen ----------
export class Hub {
  constructor(p) {
    this.p = p; this.tab = 'Campaigns'; this.slot = 'ball'; this.lslot = 'you'; this.exp = null; this.sel = null; this.thumbs = new Map(); this.say = '';
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const t = (this.toastEl = document.createElement('div')); t.id = 'progToast'; t.setAttribute('role', 'status'); document.body.append(t);
    const e = (this.el = document.createElement('section')); e.className = 'screen'; e.id = 'hub'; e.setAttribute('aria-label', 'Career'); e.innerHTML = `<header><button class="alt" id="bHubBack">Back</button><div class="tabs">${TABS.map((x) => `<button class="alt" data-tab="${x}">${x}</button>`).join('')}</div><div class="me"></div></header><div class="bd"><div class="in"></div></div>`; document.body.append(e); this.bd = e.querySelector('.bd'); this.in = e.querySelector('.in');
    e.addEventListener('click', (v) => this.click(v)); e.addEventListener('keydown', (v) => { if (v.target.tagName === 'INPUT') { v.stopPropagation(); if (v.key === 'Enter') v.target.blur(); } }); e.addEventListener('change', (v) => { if (v.target.id === 'pgName') { v.target.value = this.p.setName(v.target.value); this.look(); } });
    let px = 0; e.addEventListener('pointerdown', (v) => { if (!v.target.closest('.stage') || !this.stage) return; this.stage.drag = true; px = v.clientX; v.target.setPointerCapture?.(v.pointerId); }); e.addEventListener('pointermove', (v) => { if (this.stage?.drag) { this.stage.rot += (v.clientX - px) * 0.012; px = v.clientX; } }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => this.stage && (this.stage.drag = false));
  }
  open(tab) { if (!TABS.includes(tab)) tab = 'Campaigns'; this.sel = null; UI.show('hub'); this.go(tab); this.el.querySelector(`[data-tab=${tab}]`).focus({ preventScroll: true }); }
  close() { this.stage?.dispose(); this.stage = null; cancelAnimationFrame(this.raf); this.raf = 0; }
  go(tab) { this.tab = tab; this.p.check(); for (const b of this.el.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab); const gear = tab === 'Locker' || tab === 'Shop'; this.bd.classList.toggle('gear', gear); if (!gear) this.close(); this.me(); this.sel = null; this.say = ''; this[tab.toLowerCase()](); this.bd.scrollTop = 0; }
  me() { const p = this.p; this.el.querySelector('.me').innerHTML = `<span>Level ${p.level}${p.s.pres ? ` (lap ${p.s.pres + 1})` : ''}</span>${honk(p.s.honks)}`; }
  chip() {
    const e = document.getElementById('profile'); if (!e) return; const p = this.p, w = p.where(), h = `<span class="lv">${w.l}</span><span class="nm">${esc(p.s.name)} <small>${esc(BY_ID[p.s.eq.title].name)}</small></span>${honk(p.s.honks)}<div class="pgbar"><i style="width:${pct(w.x, w.need)}%"></i></div>`;
    let b = e; if (e.tagName !== 'BUTTON') { b = e.querySelector('.pgchip'); if (!b) { b = document.createElement('button'); e.replaceChildren(b); } } b.classList.add('pgchip'); b.setAttribute('aria-label', `Level ${w.l}, ${p.s.name}, ${nf(p.s.honks)} Honks. Open the locker`); b.innerHTML = h; b.onclick = () => p.open('Locker');
  }

  campaigns() {
    const p = this.p, s = p.season(), n = SEASON.tiers.length, w = p.where(), ch = p.challenges(), row = (c) => `<div class="ch${c.done ? ' done' : ''}"><div>${esc(c.text)}<span>${c.done ? 'Done' : `${nf(c.v)} / ${nf(c.goal)}`}</span></div><div class="pgbar"><i style="width:${pct(c.v, c.goal)}%"></i></div></div>`;
    const open = CAMPAIGNS.find((c) => c.id === this.exp);
    this.in.innerHTML = `<h3>${esc(SEASON.name)}</h3><p class="dim">${s.t >= n ? 'All 30 tiers are yours.' : `Tier ${s.t} of ${n}. ${nf(s.left)} XP to the next one.`} Free for everybody, and it never runs out.</p><div class="tier">${SEASON.tiers.map((r, i) => `<button data-tier="${i}" class="${i < s.t ? 'got' : i === s.t ? 'next' : ''}"><b>${i + 1}</b>${typeof r === 'number' ? r + ' Honks' : esc(BY_ID[r].name)}</button>`).join('')}</div><p class="dim" id="pgTier"></p>
<div class="two"><div><h3>Today</h3>${ch.filter((c) => c.slot === 'day').map(row).join('')}</div><div><h3>This week</h3>${ch.filter((c) => c.slot === 'week').map(row).join('')}</div></div><h3>Campaigns</h3><div class="cps">${CAMPAIGNS.map((c) => { const i = p.s.camp[c.id], st = c.steps[i], v = st ? Math.min(st[3], p.stat(st[2])) : 1, on = open === c; return `<button class="cp" style="--k:${c.color}" data-camp="${c.id}" aria-expanded="${on}">${icon(c.icon)}<b>${esc(c.name)}</b><small>${esc(c.blurb)}</small><div>${st ? `Step ${i + 1} of ${c.steps.length}: ${esc(STAT[st[2]](st[3]))}` : 'Complete'}<div class="pgbar"><i style="width:${st ? pct(v, st[3]) : 100}%"></i></div></div></button>${on ? this.steps(c) : ''}`; }).join('')}</div>
<h3>Level ${w.l}</h3><p class="dim">${w.l >= 100 ? 'You reached the top. You can start again from level 1 and keep everything you own.' : `${nf(w.need - w.x)} XP to level ${w.l + 1}. Every level pays ${levelHonks(1)} Honks, and every tenth pays ${levelHonks(10)}.`}</p>${w.l >= 100 ? '<button class="big" id="pgPres" style="margin-top:10px">Start again</button>' : ''}`;
    const nx = this.in.querySelector('.tier .next'), T = this.in.querySelector('.tier'); if (nx) T.scrollLeft = nx.offsetLeft - T.offsetLeft - 100;
  }
  steps(c) { const n = this.p.s.camp[c.id]; return `<ol class="stp" style="--k:${c.color}">${c.steps.map((s, i) => { const ok = i < n, now = i === n, v = ok ? s[3] : Math.min(s[3], this.p.stat(s[2])), it = s.slice(4).map((x) => BY_ID[x].name); return `<li class="${ok ? 'ok' : now ? 'now' : ''}"><i>${i + 1}</i><b>${esc(s[0])}</b><span class="rw">${ok ? 'Done' : `${stepXp(i)} XP, ${stepHonks(i)} Honks`}</span><em>${esc(s[1])}</em><em>${esc(STAT[s[2]](s[3]))}${ok ? '' : ` (${nf(v)} / ${nf(s[3])})`}${it.length ? `. <span class="hk">${esc(it.join(', '))}</span>` : ''}</em>${now ? `<div class="pgbar"><i style="width:${pct(v, s[3])}%"></i></div>` : ''}</li>`; }).join('')}</ol>`; }
  badges() {
    const p = this.p, has = new Set(p.s.badges); this.in.innerHTML = `<p class="dim">${has.size} of ${BADGES.length} earned.</p>${TIERS.map((t, k) => `<h3>${t.n}</h3><div class="bgs">${BADGES.filter((b) => b.tier === k).map((b) => { const ok = has.has(b.id), v = Math.min(b.goal, p.stat(b.stat)); return `<button class="bg${ok ? '' : ' no'}" style="--k:${t.c}" data-badge="${b.id}" aria-label="${esc(b.name)}, ${ok ? 'earned' : 'locked'}. ${esc(STAT[b.stat](b.goal))}"><span class="sh">${icon(b.icon)}</span><b>${esc(b.name)}</b><small>${esc(STAT[b.stat](b.goal))}</small>${ok ? '' : `<div class="pgbar"><i style="width:${pct(v, b.goal)}%"></i></div>`}</button>`; }).join('')}</div>`).join('')}`;
  }

  gear(shop) {
    const chips = shop ? [['pick', "Today's picks"], ...Object.entries(SLOTS), ...(Billing.provider ? [['packs', 'Packs']] : [])] : [['you', 'You'], ...Object.entries(SLOTS)], cur = shop ? this.slot : this.lslot;
    if (!this.in.querySelector('.stage')) this.in.innerHTML = '<div class="pane"><div class="stage"></div><div class="inf"></div></div><div class="shelf"></div>'; const sh = this.in.querySelector('.shelf'); sh.innerHTML = `<div class="chips">${chips.map(([k, n]) => `<button class="alt" data-slot="${k}" aria-pressed="${k === cur}">${esc(n)}</button>`).join('')}</div><div class="cont"></div>`; sh.scrollTop = 0; sh.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (!this.stage) { try { this.stage = new Stage(this); } catch (e) { console.warn('no preview', e); } } if (this.stage) { this.stage.jobs.length = 0; this.in.querySelector('.stage').append(this.stage.r.domElement); if (!this.raf) this.loop(); }
    const c = sh.querySelector('.cont'); if (cur === 'you') { this.you(c); this.sel = null; return this.look(); } if (cur === 'packs') { this.sel = null; this.look(); return this.packs(c); }
    const L = cur === 'pick' ? this.p.featured() : ITEMS.filter((i) => i.slot === cur && (shop || this.p.owns(i.id))); if (!L.some((i) => i.id === this.sel)) this.sel = shop ? (L.find((i) => !this.p.owns(i.id)) || L[0]).id : this.p.s.eq[cur];
    c.innerHTML = `${cur === 'pick' ? '<p class="dim" style="margin-bottom:10px">Six ideas, new each day. Everything here is always in the full shop at the same price.</p>' : ''}<div class="its">${L.map((i) => `<button class="it" data-it="${i.id}"><canvas width="250" height="200"></canvas><b>${esc(i.name)}</b><small></small></button>`).join('')}</div>${shop ? '' : '<div class="you" style="margin-top:14px"><div class="rw"><button class="alt" data-more="1">Find more in the shop</button></div></div>'}`;
    for (const b of c.querySelectorAll('.it')) this.stage?.thumb(b.querySelector('canvas'), BY_ID[b.dataset.it]); this.look();
  }
  shop() { this.gear(true); } locker() { this.gear(false); }
  tag(i) { const p = this.p; return p.s.eq[i.slot] === i.id ? ['Equipped', 1] : p.owns(i.id) ? ['Owned', 0] : i.price ? [`${nf(i.price)} Honks`, 0] : [i.from, 0]; }
  /** Refresh prices, marks and the big preview without rebuilding the shelf, so focus stays put. */
  look() {
    const p = this.p, i = BY_ID[this.sel], inf = this.in.querySelector('.inf'); if (!inf) return; for (const b of this.in.querySelectorAll('.it[data-it]')) { const [t, on] = this.tag(BY_ID[b.dataset.it]), s = b.querySelector('small'); s.textContent = t; s.className = on ? 'on' : ''; b.setAttribute('aria-pressed', b.dataset.it === this.sel); }
    this.me(); const key = JSON.stringify([this.sel, p.s.eq, p.s.name, p.s.c, p.s.skin]); if (this.shown !== key || !this.stage?.live) { this.shown = key; try { this.stage?.show(i); } catch (e) { console.warn('preview', e); } }
    if (!i) { inf.innerHTML = `<h4>${esc(p.s.name)}</h4><p class="dim">Level ${p.level}, ${esc(BY_ID[p.s.eq.title].name)}</p>`; return; }
    const own = p.owns(i.id), eq = p.s.eq[i.slot] === i.id, short = i.price - p.s.honks, [txt, off] = eq ? ['Equipped', 1] : own ? ['Equip', 0] : i.price ? (short > 0 ? [`${nf(i.price)} Honks`, 1] : [`Buy for ${nf(i.price)} Honks`, 0]) : ['Not for sale', 1], note = this.say || (own ? '' : i.price ? (short > 0 ? `You need ${nf(short)} more Honks.` : '') : `Earned from ${i.from}.`);
    const had = inf.contains(document.activeElement); inf.innerHTML = `<h4>${esc(i.name)}</h4><p class="dim">${esc(i.desc)}${note ? ` <span class="hk">${esc(note)}</span>` : ''}</p><button class="big" id="pgAct" aria-disabled="${!!off}">${txt}</button>`; if (had) inf.querySelector('button').focus(); this.say = '';
  }
  you(c) {
    const s = this.p.s; c.innerHTML = `<div class="you"><div><label for="pgName">Name other players see</label><div class="rw"><input id="pgName" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(s.name)}"><button class="alt" id="pgRnd">Pick one for me</button></div></div><div><label>Skin</label><div class="rw sw">${SKINS.map((k, i) => `<button data-skin="${i}" style="--s:${k}" aria-label="Skin tone ${i + 1}" aria-pressed="${s.skin === i}"></button>`).join('')}</div></div><div><label>Jersey colour</label><div class="rw sw">${COLORS.map((k) => `<button data-col="${k}" style="--s:${k || '#3a2a5a'}" aria-label="${k ? 'Colour ' + k : 'Colour that comes with the outfit'}" aria-pressed="${s.c === k}">${k ? '' : 'Auto'}</button>`).join('')}</div></div></div>`;
  }
  async packs(c) {
    c.innerHTML = '<p class="dim">Checking the store.</p>';
    const L = await Billing.products();
    if (!c.isConnected) return;
    const cards = L.map((x) => {
      const items = (x.items || []).filter((id) => BY_ID[id]);
      const ownedAll = items.length > 0 && items.every((id) => this.p.owns(id));
      const itemLinks = items.map((id) => `<button type="button" class="alt" style="min-height:36px;padding:4px 10px;font-size:15px" data-preview="${esc(id)}">${esc(BY_ID[id].name)}</button>`).join('');
      const buyLabel = ownedAll ? 'Owned' : x.checkoutReady ? `Get for ${esc(x.price)}` : `${esc(x.price)} (Preview)`;
      return `<div class="it" style="padding:12px;gap:8px;cursor:default"><b>${esc(x.title)}</b><small>${esc(x.price)} • ${items.length} looks</small><p class="dim" style="font-size:15px">${esc(x.summary || '')}</p><div class="rw" style="display:flex;flex-wrap:wrap;gap:6px">${itemLinks}</div><button type="button" class="big" style="font-size:18px;padding:10px 14px" data-pack="${esc(x.id)}"${ownedAll ? ' disabled' : ''}>${buyLabel}</button></div>`;
    }).join('') || '<p>Nothing for sale right now.</p>';
    const codes = Billing.provider?.codes?.() || [], mine = codes.length ? `<p class="dim">Your codes, for your other devices: <b style="user-select:text">${codes.map(esc).join(', ')}</b></p>` : '';
    c.innerHTML = `<div class="you"><p class="dim">The whole game is free. Packs are how you can support it. Named cosmetic packs only. Zero mystery boxes. Zero Honks for money. Nothing changes how the game plays. Click any item name to preview it in 3D.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:12px">${cards}</div><div style="margin-top:6px"><label for="pgCode">Supporter restore code</label><div class="rw"><input id="pgCode" maxlength="64" autocomplete="off" spellcheck="false" placeholder="WHY-XXXX-XXXX"><button type="button" class="alt" id="pgClaim">Apply code</button><button type="button" class="alt" id="pgRest">Restore purchases</button></div>${mine}<p class="dim" id="pgPackMsg" role="status" style="margin-top:6px"></p></div></div>`;
  }
  async pay(id) {
    const r = await Billing.purchase(id);
    if (r.ok) for (const x of r.items || []) if (BY_ID[x]) this.p.paid.add(x);
    this.p.apply();
    this.look();
    const msg = this.in.querySelector('#pgPackMsg');
    if (msg) msg.textContent = r.message || (r.ok ? 'Pack unlocked.' : 'Checkout opens at launch.');
    if (r.ok && this.tab === 'Shop' && this.slot === 'packs') {
      const c = this.in.querySelector('.cont');
      if (c) this.packs(c);
    }
  }
  loop() { let last = performance.now(); const f = (n) => { if (!this.el.classList.contains('on') || !this.stage) return this.close(); this.raf = requestAnimationFrame(f); const dt = Math.min(0.1, (n - last) / 1000); last = n; try { this.stage.frame(Math.max(0, dt)); } catch (e) { console.warn('preview', e); this.close(); } }; this.raf = requestAnimationFrame(f); }

  click(v) {
    const b = v.target.closest('button'); if (!b) return; const d = b.dataset, p = this.p, sfx = (n) => p.g.audio?.sfx(n);
    if (b.id === 'bHubBack') { sfx('click'); this.close(); p.flush(); p.menuChip(); if (p.g.hubBack) p.g.hubBack(); else UI.show('menu'); return; }
    if (d.tab) { sfx('click'); return this.go(d.tab); } if (d.slot) { sfx('click'); if (this.tab === 'Shop') this.slot = d.slot; else this.lslot = d.slot; this.sel = null; this[this.tab.toLowerCase()](); return this.in.querySelector(`[data-slot="${d.slot}"]`)?.focus({ preventScroll: true }); } if (d.more) { this.slot = this.lslot === 'you' ? 'ball' : this.lslot; this.go('Shop'); return this.in.querySelector(`[data-slot="${this.slot}"]`)?.focus({ preventScroll: true }); }
    if (d.camp) { sfx('click'); this.exp = this.exp === d.camp ? null : d.camp; const y = this.bd.scrollTop; this.campaigns(); this.bd.scrollTop = y; const n = this.in.querySelector(`[data-camp=${d.camp}]`); n.focus({ preventScroll: true }); if (this.exp) n.scrollIntoView({ block: 'start' }); return; }
    if (d.tier) { const r = SEASON.tiers[+d.tier], i = BY_ID[r]; this.in.querySelector('#pgTier').textContent = i ? `Tier ${+d.tier + 1}: ${i.name} (${SLOTS[i.slot]}). ${i.desc}` : `Tier ${+d.tier + 1}: ${r} Honks.`; return; }
    if (d.badge) { const x = BADGES.find((q) => q.id === d.badge), s = b.querySelector('small'); s.textContent = b.classList.toggle('flip') ? x.note : STAT[x.stat](x.goal); return; }
    if (d.it) { this.sel = d.it; if (this.tab === 'Locker') { p.equip(d.it); sfx('swap'); } else sfx('click'); return this.look(); }
    if (d.skin) { p.s.skin = +d.skin; p.dirty = true; p.flush(); } else if (d.col !== undefined) { p.s.c = d.col; p.dirty = true; p.flush(); }
    if (d.skin || d.col !== undefined) { for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); return this.look(); } if (b.id === 'pgRnd') { const A = ['Captain', 'Doctor', 'Big', 'Tiny', 'Sir', 'Uncle', 'Turbo', 'Soggy'], B = ['Pickle', 'Goose', 'Bucket', 'Noodle', 'Waffle', 'Moose', 'Kazoo', 'Sock'], r = (a) => a[Math.floor(Math.random() * a.length)]; this.in.querySelector('#pgName').value = p.setName(`${r(A)} ${r(B)}`); return this.look(); }
    if (d.preview && BY_ID[d.preview]) { this.sel = d.preview; sfx('click'); return this.look(); }
    if (d.pack) return this.pay(d.pack);
    if (b.id === 'pgClaim') {
      const input = this.in.querySelector('#pgCode');
      const code = input?.value?.trim() || '';
      const msg = this.in.querySelector('#pgPackMsg');
      if (msg) msg.textContent = 'Checking code...';
      return p.restorePaid(code).then((r) => {
        if (msg) msg.textContent = r?.message || (r?.ok ? 'Supporter pack restored.' : 'Restore code not found.');
        if (r?.ok) { sfx('buy'); const c = this.in.querySelector('.cont'); if (c && this.slot === 'packs') this.packs(c); }
        this.look();
      });
    }
    if (b.id === 'pgRest') return p.restorePaid().then((r) => {
      const msg = this.in.querySelector('#pgPackMsg');
      if (msg) msg.textContent = r?.message || (p.paid.size ? `Restored ${p.paid.size} cosmetic items.` : 'No saved supporter purchases found.');
      this.look();
    }); if (b.id === 'pgPres') { p.prestige(); this.campaigns(); return this.me(); }
    if (b.id === 'pgAct') { const i = BY_ID[this.sel]; if (!i) return; if (p.s.eq[i.slot] === i.id) return sfx('click'); if (!p.owns(i.id)) { if (p.buy(i.id) !== 'ok') { sfx('denied'); return this.look(); } this.say = 'Yours, and already on.'; sfx('buy'); } else sfx('swap'); p.equip(i.id); this.look(); }
  }
}
