import { shortName } from './botKit.js';
import { spanish } from './disasterGuide.js';
import { arenaNames } from './arenaNames.js';
import { windUp } from './bossRopes.js';
import { ghostHud, bindGhostControls } from './ghostHud.js';
import { ropeCall, ropeView } from './bossRopeView.js';
import { arc, airtime } from './friendship.js';
import { cart, component, arch } from './scrapArt.js';
import { parts } from './scrap.js';
import { ads, equipment, objectiveArt } from './infinitySpecials.js';
import * as T from 'three';
import { shape as box, group } from './tour.js';
import { walker } from './walker.js';
import { titan } from './infinityTitans.js';
import {
  floor,
  layout,
  maps,
  giants,
  sports,
  tips,
  guns,
  laws,
  limits,
  disasters,
  ghosts,
  powers,
  strains,
  lots,
} from './infinityData.js';
const palette = [
  '#e84457',
  '#3d80a6',
  '#1585ae',
  '#9f7cfc',
  '#e85492',
  '#9590af',
  '#42b3be',
  '#73bf58',
  '#f97335',
  '#e7ac54',
  '#0ac5cd',
  '#9bc8ff',
  '#526bd4',
  '#7140b7',
  '#eb8255',
];
const sky = [
  '#461331',
  '#082f50',
  '#00557f',
  '#28164a',
  '#532a61',
  '#211838',
  '#2e5c8c',
  '#254675',
  '#7e1c41',
  '#64373d',
  '#03477c',
  '#48538f',
  '#181459',
  '#280e55',
  '#220c46',
];
const gold = '#ffce32',
  mint = '#5bffcf',
  pink = '#ff4370',
  ink = '#161836',
  white = '#fff1cc';
const paint = [mint, gold, pink, '#bf95ff', '#69daff', '#ff843e', '#bcff72', white];
const V = T.Vector3;
function torus(p, c, x, y, z, d) {
  const mesh = box(p, c, x, y, z, d, d, d, 2);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}
function block(root, map, i, kind) {
  const color = paint[(kind + map) % 8],
    b = (...a) => box(root, ...a);
  b(ink, 0, 0.12, 0, 1.86, 0.24, 1.86);
  switch (map) {
    case 0:
    case 8:
      b(color, 0, 0.84, 0, 1.9, 1.6, 1.6, 1);
      b(white, 0, 1.15, 0.7, 1, 0.7, 0.4, 1);
      b(ink, 0, 1.14, 0.91, 0.4, 0.4, 0.2, 1);
      break;
    case 1:
    case 5:
    case 11:
      for (let j = 0; j < 3; j++) {
        b(white, 0, 0.6 * j + 0.35, 0, 1.95, 0.1, 1.5);
        b(j % 2 ? color : pink, 0.3 - j * 0.2, 0.6 * j + 0.6, 0, 1.1, 0.42, 1);
      }
      for (const x of [-0.89, 0.89]) b(ink, x, 1, 0, 0.14, 2, 1.5);
      break;
    case 2:
    case 10:
      b(white, 0, 0.65, 0, 0.18, 1.3, 0.18);
      torus(root, pink, 0, 1, 0, 1.7);
      torus(root, white, 0, 0.64, 0, 1.55);
      break;
    case 3:
    case 4:
      b(ink, 0, 0.45, 0, 1.7, 0.55, 1.7);
      torus(root, color, 0, 0.74, 0, 1.64);
      b(white, 0, 1.2, 0, 0.8, 0.8, 0.8, 1);
      break;
    case 6:
      b(color, 0, 0.8, 0, 1.4, 1.45, 0.89);
      b(ink, 0, 1.6, 0, 0.7, 0.35, 0.12);
      for (const x of [-0.47, 0.47]) b(gold, x, 0.65, 0.46, 0.12, 1.45, 0.06);
      break;
    case 7:
      b(white, 0, 0.75, 0, 1.65, 1.4, 1.6);
      b(color, 0, 1.9, 0, 2.65, 1.16, 2.65, 3);
      b(ink, 0, 0.68, 0.82, 0.55, 1, 0.15);
      break;
    case 9:
      b('#f29949', 0, 0.73, 0, 1.45, 1.12, 1.45);
      b(white, 0, 1.3, 0, 1.6, 0.15, 1.6);
      b(pink, 0, 1.56, 0, 0.52, 0.52, 0.52, 1);
      break;
    case 12:
    case 13:
      b(ink, 0, 1, 0, 2, 1.65, 0.5);
      b(color, 0, 1, 0.3, 1.7, 1.3, 0.1);
      b(white, 0, 1.45, 0.4, 1.5, 0.15, 0.05);
      break;
    default:
      b(color, 0, 1, 0, 1.85, 1.85, 1.85, 1);
      box(root, white, 0, 1, 0, 2.7, 2.7, 2.7, 2).rotation.x = 1.3;
  }
  return { root };
}
export class InfinityView {
  constructor() {
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(53, 1, 0.1, 220);
    this.scene.add(new T.HemisphereLight(0xfff5e0, 0xaaa8ff, 1.7));
    const sun = new T.DirectionalLight(0xffedbd, 2.1);
    sun.position.set(-8, 16, 6);
    this.scene.add(sun);
    this.actors = new Map();
    this.es = spanish();
    this.hud = document.createElement('div');
    this.hud.innerHTML =
      '<style>.whyShow #hud{visibility:hidden}#whyLive{position:fixed;inset:10px 12px auto;z-index:6;pointer-events:none;display:flex;align-items:start;justify-content:space-between;gap:10px;font:700 clamp(11px,1.02vw,16px)/1.38 system-ui;color:white}#whyLive section{padding:8px 13px;border-radius:9px;background:#101028eb;border-top:3px solid #6effce;white-space:pre-line;max-width:33%}#whyLive section:nth-child(2){text-align:center;border-color:#ffcc32}#whyLive section:last-child{text-align:right;border-color:#ff4370}#whyLive section:first-line{color:#ffdb52;font-size:115%}#whyTicker{pointer-events:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);background:#141332ed;color:white;font:bold 14px system-ui;padding:8px 16px;border-left:6px solid #ff4370;z-index:5}@media(max-width:720px){#whyLive{inset:4px 3px auto;gap:2px;font-size:10px}#whyLive section{padding:5px 4px;max-width:35%}#whyTicker{bottom:25%;font-size:10px;width:56%}}</style><div id="whyLive"><section></section><section></section><section></section></div><div id="whyTicker"></div>';
    document.body.append(this.hud);
    this.labels = this.hud.querySelectorAll('section');
    this.names = arenaNames(this.hud, this.es);
    this.ghostKeys = bindGhostControls(this.hud);
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.goal = group(this.scene);
    torus(this.goal, gold, 0, 0.2, 0, 5.4);
    torus(this.goal, white, 0, 0.21, 0, 4.6);
    this.pin = box(this.goal, gold, 0, 3, 0, 1, 1.5, 1, 3);
    this.pin.rotation.z = Math.PI;
    this.danger = torus(this.scene, pink, 0, 0, 0, 12);
    this.mat = new T.MeshStandardMaterial({ roughness: 0.72 });
    this.geo = new T.BoxGeometry(1, 1, 1);
    this.tiles = new T.InstancedMesh(this.geo, this.mat, 820);
    this.tiles.frustumCulled = false;
    this.scene.add(this.tiles);
    this.mtx = new T.Matrix4();
    this.rays = Array.from({ length: 20 }, (_, i) =>
      box(this.scene, i % 2 ? gold : mint, 0, 0, 0, 0.13, 0.13, 1),
    );
  }
  dispose() {
    this.ghostKeys(null);
    if (!this.hud.isConnected) return;
    this.hud.remove();
    document.body.classList.remove('whyShow');
    this.bands?.dispose();
    this.tiles.dispose();
    this.geo.dispose();
    this.mat.dispose();
  }
  terrain(q, t) {
    const { map: i, size: s } = q,
      tiles = this.tiles;
    const fresh = this.map !== i || this.depth !== s.z;
    if (fresh) {
      this.map = i;
      this.depth = s.z;
      this.scene.background = new T.Color(sky[i]);
      this.scene.fog = new T.FogExp2(sky[i], 0.019);
      this.back?.removeFromParent();
      this.back = group(this.scene);
      for (let j = 0; j < 48; j++) {
        const a = j * 2.4,
          d = 38 + (j % 8);
        const obj = group(this.back, Math.cos(a) * d, -6 + (j % 10), Math.sin(a) * d);
        if (i === 0 || i === 8 || i === 14) {
          box(obj, palette[i], 0, 0, 0, 6, 6, 6, 1);
          box(obj, paint[j % 8], 0, 0, 0, 9, 9, 9, 2).rotation.x = 1.4;
        } else if (i === 2 || i === 4 || i === 10) box(obj, white, 0, 0, 0, 9, 4, 6, 1);
        else {
          const h = 8 + (j % 17);
          box(obj, ink, 0, 0, 0, 5, h, 5);
          for (let k = 0; k < 3; k++) box(obj, paint[j % 8], 0, h / 2 - 1 - k * 1.6, 0, 5.1, 0.36, 5.1);
        }
      }
    }
    if (!fresh && ![0, 2, 13].includes(i)) return;
    let count = 0;
    const col = new T.Color(palette[i]);
    for (let x = 1 - s.x; x < s.x; x += 2)
      for (let z = 1 - s.z; z < s.z; z += 2) {
        if ([0, 3, 4, 8].includes(i) && Math.hypot(x, z) > Math.min(s.x, s.z) + 0.6) continue;
        const h = floor(i, x, z, t);
        this.mtx.makeScale(1.98, 4, 1.98).setPosition(x, h - 2, z);
        tiles.setMatrixAt(count, this.mtx);
        if (fresh) {
          const edge = Math.abs(x) >= s.x - 1 || Math.abs(z) >= s.z - 1;
          const tint =
            i === 7 && Math.abs(x) < 2
              ? new T.Color(pink)
              : edge
                ? new T.Color('#ffc653')
                : col.clone().multiplyScalar((x + z) % 4 === 0 ? 0.74 : 1);
          tiles.setColorAt(count, tint);
        }
        count++;
      }
    tiles.count = count;
    tiles.instanceMatrix.needsUpdate = true;
    if (fresh) tiles.instanceColor.needsUpdate = true;
  }
  draw(o) {
    const { q, m, g, t } = o;
    if (!q.size || !q.crew[m.id]) return;
    this.hud.hidden = g.paused;
    document.body.classList.add('whyShow');
    const b = q.crew[m.id],
      map = q.map,
      now = this.still ? 0 : t;
    this.terrain(q, t);
    const height = (a) => floor(map, a.x, a.z, t);
    const place = (root, a, h = 0) => root.position.set(a.x, height(a) + h + (a.h || 0), a.z);
    const keys = new Set(),
      actor = (key, version, build) => {
        keys.add(key);
        let item = this.actors.get(key);
        if (!item || item.version !== version) {
          item?.root.removeFromParent();
          item = build();
          item.version = version;
          this.actors.set(key, item);
        }
        return item;
      };
    for (const p of q.scrap || []) {
      const part = actor('scrap' + p.id, p.k, () => ({ root: component(this.scene, p.k) }));
      place(part.root, p, 1.05 + 0.18 * Math.sin(now * 2 + p.id));
      part.root.rotation.y = now;
    }
    for (const p of q.props)
      if (p.life) {
        const city = q.j === 22 && p.id < 10;
        const a = actor('p' + p.id, map + ':' + q.j + ':' + p.kind, () =>
          block(group(this.scene), city ? [7, 7, 9, 5, 4, 3, 6, 12, 0, 13][p.id] : map, p.id, p.kind),
        );
        place(a.root, p);
        a.root.scale.y = city ? 0.5 + q.city.lots[p.id] * 0.45 : p.life === 1 ? 0.42 : 1;
      }
    const fighter = (id, a, skin, c, s = 1) => {
      const u = actor(id, skin + ':' + c, () => walker(this.scene, skin, c));
      place(u.root, a);
      u.root.scale.setScalar(s);
      const airborne = q.toss && (id === 'npc' ? q.toss.passenger === -1 : id === 'a' + q.toss.passenger);
      const spin = airborne && !this.still ? Math.min(1, Math.max(0, (t - q.toss.start) / airtime)) : 0;
      u.root.rotation.z = spin * Math.PI * 2;
      if (Math.hypot(a.vx, a.vz) > 0.4) u.root.rotation.y = Math.atan2(a.vx, a.vz);
      else if (id.startsWith('m')) u.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      if (spin) {
        // Roll about the passenger's center of mass, not the soles.
        u.root.position.y += s;
        u.root.translateY(-1);
      }
      u.tick(now, !!a.attack || Math.hypot(a.vx, a.vz) > 1, a.fire > t || a.attack > t);
      const shade = actor('s' + id, 0, () => ({ root: box(this.scene, ink, 0, 0, 0, 1.2, 0.055, 0.85, 1) }));
      shade.root.position.set(a.x, height(a) + 0.08, a.z);
    };
    for (const u of Object.values(q.crew)) {
      const color = paint[u.id % 8];
      if (u.ghost || u.hide > t) {
        const a = actor('g' + u.id, u.ghost, () =>
          u.ghost
            ? { root: box(this.scene, mint, 0, 0, 0, 1.7, 2, 1.7, 1) }
            : block(group(this.scene), map, 0, 1),
        );
        place(a.root, u, u.ghost ? 1.7 + 0.35 * Math.sin(now * 3) : 0);
      } else if (q.j === 5) {
        const a = actor('a' + u.id, u.id, () => titan(this.scene, (u.id + 2) % 10));
        place(a.root, u);
        a.root.rotation.y = Math.atan2(q.boss.x - u.x, q.boss.z - u.z);
        a.tick(now, 0.45);
      } else
        fighter(
          'a' + u.id,
          u,
          0,
          color,
          u.scale || (u.power.includes(2) ? 0.69 : u.power.includes(0) ? 1.8 : 1.16),
        );
      if (!u.ghost && !(u.hide > t) && q.toss?.passenger !== u.id) {
        const gun = actor('gun' + u.id, u.tool, () => equipment(this.scene, u.tool));
        place(gun.root, u, q.j === 5 ? 2.5 : 1.15);
        gun.root.rotation.y = u.fire > t ? u.aim || 0 : Math.atan2(u.vx, u.vz);
        gun.root.translateX(0.56);
        gun.root.translateZ(0.4);
      }
      if (u.load && [0, 15, 16].includes(q.j)) {
        const pack = actor('pack' + u.id, q.j, () => objectiveArt(this.scene, q.j));
        place(pack.root, u, 2.6);
        pack.root.scale.setScalar(0.59);
      }
      const ring = actor('r' + u.id, 0, () => ({
        root: torus(this.scene, u.id === m.id ? white : color, 0, 0, 0, 2.15),
      }));
      place(ring.root, u, 0.12);
      if (u.rig && !u.ghost) {
        const car = actor(
          'derby' + u.id,
          JSON.stringify([u.rig.kit, u.rig.pose, u.rig.frame, u.rig.links]),
          () => cart(this.scene, u.rig.kit, color, u.rig),
        );
        place(car.root, u);
        car.tick(u.rig, now, u.id === m.id, this.still);
      } else if (!u.ghost && (u.ride || u.power.includes(3))) {
        const car = actor('car' + u.id, 0, () => {
          const root = group(this.scene);
          box(root, color, 0, 0.5, 0, 1.8, 0.54, 2.45);
          for (const x of [-0.86, 0.86])
            for (const z of [-0.8, 0.8]) box(root, ink, x, 0.4, z, 0.44, 0.85, 0.85, 1);
          return { root };
        });
        place(car.root, u);
        car.root.rotation.y = Math.atan2(u.vx, u.vz);
      }
      u.power.forEach((k, i) => {
        const orb = actor('o' + u.id + '-' + k, 0, () => ({
          root: box(this.scene, paint[k % 8], 0, 0, 0, 0.44, 0.44, 0.44, 1),
        }));
        place(orb.root, u, 1.8);
        orb.root.position.x += 1.3 * Math.cos(now * 2 + i * 1.6);
        orb.root.position.z += 1.3 * Math.sin(now * 2 + i * 1.6);
      });
    }
    for (const a of q.mobs)
      fighter(
        'm' + a.id,
        a,
        (a.job % 2) + 1,
        a.friend > t ? mint : a.flash > t ? white : pink,
        a.small > t ? 0.6 : 1,
      );
    q.echo.forEach((a, i) => fighter('e' + i, a, 0, '#a690ff', 0.8));
    if (q.j === 11 || (q.j === 12 && q.toss?.passenger === -1)) fighter('npc', q.npc, 0, gold);
    if (q.j === 12 && q.rim) {
      const hoop = actor('friendship', 1, () => {
        const root = group(this.scene);
        box(root, ink, 0, 0, 0, 5.1, 5.1, 3.3, 2);
        const rim = box(root, gold, 0, 0, 0, 4.6, 4.6, 4.8, 2);
        const flash = box(root, mint, 0, 0, 0, 5.6, 5.6, 1.1, 2);
        for (const side of [-1, 1]) {
          box(root, pink, side * 2.46, -0.47, 0, 0.56, 0.86, 0.58);
          box(root, mint, side * 2.46, -0.92, 0, 0.43, 0.14, 0.45);
          for (let i = 0; i < 3; i++) {
            box(
              root,
              i === 1 ? mint : white,
              side * (2.36 + i * 0.41),
              0.3 + i * 0.44,
              0,
              1.19,
              0.36,
              0.37,
            ).rotation.z = side * 0.57;
          }
        }
        return { root, rim, flash };
      });
      place(hoop.root, { x: 0, z: 0 }, 4.24);
      hoop.root.rotation.y = Math.atan2(q.pad.x, q.pad.z);
      hoop.flash.visible = t < q.rim.flash;
      hoop.rim.visible = t >= q.rim.ready;
      for (let i = 1; i < 12; i++) {
        const f = (i + ((now * 3) % 1)) / 12;
        if (Math.abs(f - 0.5) < 0.08) continue;
        const bead = actor('arc' + i, 0, () => ({
          root: box(this.scene, i < 6 ? gold : mint, 0, 0, 0, 0.24, 0.24, 0.24, 1),
        }));
        place(bead.root, arc(q.pad, f), 0.95);
      }
      const splash = actor('touchdown', 1, () => ({
        root: torus(this.scene, mint, 0, 0, 0, 1),
      }));
      place(splash.root, arc(q.pad, 1), 0.15);
      splash.root.scale.setScalar(q.toss ? (q.toss.bank ? 5 : 3) : 1.8);
    }
    if (q.pet.level) {
      const a = actor('pet', q.pet.type, () => titan(this.scene, q.pet.type ?? 0));
      place(a.root, q.pet);
      a.root.scale.setScalar(0.28 + q.pet.level * 0.09);
      a.tick(now, 0.6);
    }
    if (q.ropes) {
      this.bands ??= ropeView(this.scene);
      const shield = actor('shield', 0, () => {
        const root = group(this.scene);
        for (let i = 0; i < 4; i++) {
          const rim = torus(root, i % 2 ? gold : pink, 0, 2.5, 0, 6);
          rim.geometry = this.bands.hoop;
          rim.scale.setScalar(1);
          rim.rotation.set(0, (Math.PI / 4) * i, 0);
        }
        return { root };
      });
      place(shield.root, q.ropes);
      shield.root.rotation.y = now * 0.9;
    }
    this.bands?.draw(q, t);
    const x = q.boss;
    if (x.hp > 0) {
      const model = actor('boss', x.id, () => titan(this.scene, x.id));
      place(model.root, x);
      model.root.rotation.y = Math.atan2(b.x - x.x, b.z - x.z);
      model.root.scale.setScalar(x.small > t && !q.ropes ? 0.68 : 1.25);
      model.tick(now, x.phase * 0.5);
      if (q.ropes && !this.still) {
        const lead = q.ropes.lanes.find((v) => v.launch >= t)?.launch - t;
        if (lead > 0) model.root.position.y += 2.4 * Math.sin(Math.PI * Math.min(1, lead / windUp));
      }
    }
    if (q.rock) {
      const orbit = actor('planet', 1, () => objectiveArt(this.scene, 4));
      place(orbit.root, q.rock);
      orbit.root.scale.setScalar(0.4 + q.done * 0.25);
    }
    if (b.rig) {
      const index = q.race ? b.gates : q.done;
      const dest = q.gates[index] || q.pad,
        prev = q.gates[index - 1] || { x: 0, z: 3 };
      const gate = actor('arch', index, () => arch(this.scene, index === q.goal - 1));
      place(gate.root, dest);
      gate.root.rotation.y = Math.atan2(dest.x - prev.x, dest.z - prev.z);
      const dist = Math.hypot(dest.x - b.x, dest.z - b.z);
      for (let i = 0; i < 8; i++) {
        const u = ((i + 1 + ((now * 2) % 1)) * 1.55) / Math.max(dist, 0.01);
        if (u > 1 || u * dist > dist - 2.5) break;
        const dot = actor('track' + i, 1, () => ({ root: box(this.scene, white, 0, 0, 0, 0.27, 0.13, 0.7) }));
        place(dot.root, { x: b.x + (dest.x - b.x) * u, z: b.z + (dest.z - b.z) * u }, 0.3);
        dot.root.rotation.y = Math.atan2(dest.x - b.x, dest.z - b.z);
      }
    } else if (q.j !== 5) {
      const marker = actor('mark', q.j, () => objectiveArt(this.scene, q.j));
      place(marker.root, q.race ? q.gates[b.gates] || q.pad : q.pad, 1.8);
      marker.root.scale.setScalar(0.69);
      marker.root.rotation.y = now * 0.8;
    }
    if (q.j === 17)
      for (let i = 0; i < 6 - q.done; i++) {
        const bogie = actor('train' + i, 0, () => objectiveArt(this.scene, 17));
        place(bogie.root, { x: -q.size.x + 1.2, z: -q.size.z + 3 + i * 6 });
        bogie.root.scale.set(1, 1, 3);
      }
    for (const [id, v] of this.actors)
      if (!keys.has(id)) {
        v.root.removeFromParent();
        this.actors.delete(id);
      }
    const target =
      b.load && [0, 15, 16].includes(q.j)
        ? { x: 0, z: 0 }
        : q.j === 5
          ? q.boss
          : q.race
            ? q.gates[b.gates] || q.pad
            : q.pad;
    place(this.goal, target);
    this.pin.position.y = 3 + 0.4 * Math.sin(now * 3);
    this.danger.visible = !!q.warning;
    if (q.warning) {
      place(this.danger, q.warning, 0.26);
      const drop = actor('disaster', q.disaster, () => {
        const root = group(this.scene);
        for (let i = 0; i < 6; i++)
          box(
            root,
            [pink, mint, gold, white, ink, pink][q.disaster],
            Math.sin(i * 1.05) * 3.2,
            0,
            Math.cos(i * 1.05) * 3.2,
            1.6,
            1.6,
            1.6,
            q.disaster % 3,
          );
        return { root };
      });
      place(drop.root, q.warning, Math.max(0, q.warning.end - t) * 5);
      drop.root.rotation.y = now * 3;
    }
    this.rays.forEach((r, i) => {
      const a = q.fx[i];
      r.visible = !!a;
      if (!a) return;
      const p = new V(a.x, height(a) + 1, a.z),
        z = new V(a.u, floor(map, a.u, a.w, t) + 1, a.w);
      r.position.copy(p).lerp(z, 0.5);
      r.lookAt(z);
      r.scale.z = p.distanceTo(z);
    });
    const cam = this.cam,
      ratio = g.canvas.width / g.canvas.height,
      zoom = (ratio < 1 ? 1.32 : 1) * (q.j === 5 ? 1.17 : 1);
    cam.aspect = ratio;
    cam.updateProjectionMatrix();
    cam.position.set(b.x * 0.81, height(b) * 0.48 + 17 * zoom, b.z * 0.81 + 18 * zoom);
    cam.lookAt(b.x * 0.81, height(b) * 0.48, b.z * 0.81 - 2);
    g.r.setRenderTarget(null);
    g.r.clear();
    g.r.render(this.scene, cam);
    this.names(q, b, t, cam, paint);
    const device = g.input.pad ? (g.input.ps ? 'ps' : 'pad') : g.input.touch ? 'touch' : 'keys';
    const card = q.j === 5 ? ghostHud(b, t, this.es, device, q) : null;
    this.ghostKeys(card);
    if (card) {
      this.labels[0].textContent = [card.role, card.swap, card.progress, b.points + ' pts'].join('\n');
      this.labels[1].textContent = [
        this.es ? 'Fantasma' : 'Ghost',
        card.action,
        card.timer,
        q.ropes ? (this.es ? 'La cuerda no te daña' : 'Ropes pass through you') : '',
      ]
        .filter(Boolean)
        .join('\n');
      this.labels[2].textContent = [
        giants[x.id],
        Math.ceil(x.hp) + (this.es ? ' PV' : ' HP'),
        q.ropes ? (this.es ? 'Escudo' : 'Shield') : '',
        Math.ceil(q.deadline - t) + 's • ' + (this.es ? 'Ronda ' : 'Round ') + (x.phase + 1) + '/3',
      ]
        .filter(Boolean)
        .join('\n');
      this.hud.lastChild.textContent = o.storageError
        ? this.es
          ? 'No se pudo guardar'
          : 'Save unavailable'
        : card.tip;
      return;
    }
    const dx = target.x - b.x,
      dz = target.z - b.z,
      d = Math.hypot(dx, dz);
    const call = ropeCall(q, b, t, this.es);
    const nav =
      call ||
      (q.toss
        ? q.toss.crossed
          ? 'SWISH!'
          : 'In flight'
        : d < 3
          ? q.j !== 12
            ? 'L • in range'
            : t < q.rim.ready
              ? 'Charging ' + Math.ceil(q.rim.ready - t) + 's'
              : 'L • launch'
          : Math.ceil(d) +
            ' m ' +
            (Math.abs(dz) > 1 ? (dz < 0 ? 'N' : 'S') : '') +
            (Math.abs(dx) > 1 ? (dx < 0 ? 'W' : 'E') : ''));
    this.labels[0].textContent = [
      maps[map],
      b.ghost
        ? ghosts[b.role] + ' ' + b.soul + '/4'
        : 'P' + (m.id + 1) + ' • ' + Math.ceil(b.hp) + ' HP • $' + b.coins,
      b.ghost ? 'J role • H revive' : 'J ' + guns[b.tool],
      b.rig && !b.ghost
        ? 'K ' +
          (b.rig.slot + 1) +
          ' ' +
          parts[b.rig.kit[b.rig.slot]][0] +
          ' ' +
          b.rig.health[b.rig.slot] +
          '%\n' +
          (b.rig.cargo ? 'L fit ' + parts[b.rig.cargo][0] : 'Ram for parts')
        : q.j === 22
          ? 'K ' + lots[b.lot]
          : 'K fuse • ' + b.power.length + '/4' + (b.power.length ? '\n' + powers[b.power.at(-1)] : ''),
      b.points + ' pts • ' + b.ko + ' KOs',
    ].join('\n');
    this.labels[1].textContent = [
      sports[q.j],
      q.j === 5
        ? Math.ceil(q.deadline - t) +
          's • ' +
          (call || (this.es ? 'Ronda ' : 'Round ') + (x.phase + 1) + '/3')
        : Math.ceil(q.deadline - t) + 's • ' + (q.race ? b.gates : q.done) + '/' + q.goal + ' • ' + nav,
      q.job < 0
        ? 'Round ' +
          q.round +
          '/6 • ' +
          q.won +
          '/3 wins' +
          ['', ' • 5 KOs + claim', ' • Boss KO + claim', ' • Smash 6 + claim'][q.bonus]
        : laws[q.law],
      b.rig && q.race
        ? Object.values(q.crew)
            .sort((a, b) => b.gates - a.gates)
            .map((u) => shortName(u) + ' · ' + u.gates)
            .join(' / ')
        : q.j === 5
          ? call
            ? q.ropes.lanes.length === 1
              ? this.es
                ? 'Una cuerda'
                : 'Single rope'
              : this.es
                ? 'Doble salto'
                : 'Double Dutch'
            : this.es
              ? 'Mantén H para atacar'
              : 'Hold H to fight'
          : b.load && [0, 15, 16].includes(q.j)
            ? 'Return to center'
            : tips[q.j],
    ].join('\n');
    this.labels[2].textContent = [
      giants[x.id],
      Math.ceil(x.hp) + ' HP' + (q.ropes ? (this.es ? ' • Escudo' : ' • Shield') : ''),
      q.warning ? disasters[q.disaster] + '!' : limits[q.limit],
      m.z ? strains[q.strain] + ' • Tech ' + q.nation.tech : laws[q.law],
      b.rig
        ? 'H fire • Space jump' +
          (b.rig.kit.includes(1) ? (b.rig.ready > t ? ' • Charging' : ' • Boost') : '')
        : this.es
          ? 'H disparar • Espacio saltar'
          : 'H fire • Space jump',
    ].join('\n');
    this.hud.lastChild.textContent =
      'WHY TV   /   ' +
      (call && !o.storageError
        ? call +
          '  /  ' +
          (m.z
            ? this.es
              ? 'Salta la cuerda para golpear a la horda'
              : 'Skip a rope to blast nearby zombies'
            : this.es
              ? 'Salta la cuerda para ganar puntos'
              : 'Jump the rope for points')
        : o.storageError
          ? 'Save unavailable'
          : q.until > t
            ? q.news
            : t % 18 > 14
              ? ads[Math.floor(t / 18) % 4]
              : Math.floor(t / 6) % 2
                ? 'Barry • “Is that covered by insurance?”'
                : 'Dennis • “Technically, it’s still a sport.”');
  }
}
