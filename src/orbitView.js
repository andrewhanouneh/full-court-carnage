import * as T from 'three';
import { group, shape } from './tour.js';
import { walker } from './walker.js';
import { comicCar } from './comicCar.js';
import { R, places, district, gap, bearing, vec, runs, shops } from './orbitWorld.js';
import { mutations } from './orbit.js';
const V = T.Vector3,
  ink = '#182043',
  cream = '#fff3c6',
  lime = '#bcff69',
  aqua = '#27efdb',
  rose = '#ff3971',
  yellow = '#ffcb38';
const colors = [aqua, rose, lime, yellow, '#c09bff', '#ffe7e0', '#ff702c', '#537bff'];
const north = new V(0, 1, 0);
function pose(root, n, f, h = 0) {
  root.position.copy(n).multiplyScalar(R + h);
  const z = f.clone().projectOnPlane(n).normalize();
  if (z.lengthSq() < 0.5) z.set(1, 0, 0).projectOnPlane(n).normalize();
  root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(n, z), n, z));
}
function court() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  c.fillStyle = '#ea632b';
  c.fillRect(0, 0, 2048, 1024);
  c.fillStyle = '#c04724';
  for (let y = 0; y < 1024; y += 6)
    for (let x = y % 12 ? 3 : 0; x < 2048; x += 6) {
      c.beginPath();
      c.arc(x, y, 2, 0, 7);
      c.fill();
    }
  c.lineWidth = 9;
  c.strokeStyle = '#391d37';
  for (let i = 0; i <= 4; i++) {
    c.beginPath();
    c.moveTo(i * 512, 0);
    c.lineTo(i * 512, 1024);
    c.stroke();
  }
  for (const s of [-1, 0, 1]) {
    c.beginPath();
    for (let x = 0; x <= 2048; x++) c.lineTo(x, 512 + s * (250 + 115 * Math.cos((x * Math.PI) / 512)));
    c.stroke();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function tower(base, o, i) {
  const col = o.black ? ink : o.side === 2 ? rose : o.side ? aqua : yellow;
  const h = 1.4 + o.rank * 0.54;
  const box = (...args) => shape(base, ...args);
  box(ink, 0, 0.04, 0, 4, 0.24, 4);
  box(col, 0, 0.2, 0, 3.7, 0.12, 3.7);
  if (!o.side) {
    for (const s of [-1, 1]) box(ink, s, 1.45, 0, 0.15, 2.8, 0.15);
    box(cream, 0, 2.5, 0, 2.5, 0.8, 0.22);
    box(col, 0, 2.2, 0.53, 1, 1, 1, 2).rotation.x = Math.PI / 2;
    return;
  }
  box(ink, 0, h / 2, 0, 2.6, h, 2.4);
  for (let k = 0; k <= o.rank; k++) box(col, 0, 0.62 + k * 0.54, 0, 2.64, 0.19, 2.44);
  box(cream, 0, h, 0, 3, 0.22, 2.75);
  switch (o.kind) {
    case 0:
      for (const x of [-0.85, 0, 0.85]) {
        box('#3752a7', x, h + 0.56, 0, 0.75, 0.15, 2).rotation.x = 0.46;
        box(col, x, h + 0.36, 0, 0.1, 0.84, 0.14);
      }
      break;
    case 1:
      for (let j = -3; j <= 3; j++)
        box(j % 2 ? cream : rose, j * 0.4, h - 0.14, 1.48, 0.4, 0.33, 1).rotation.x = 0.3;
      break;
    case 2:
      box(col, 0, h + 0.48, 0, 1.9, 1.6, 1.9, 1);
      box(ink, 0, h + 0.63, 1, 0.62, 0.62, 2.5).rotation.x = -0.32;
      break;
    case 3:
      box(rose, 0, h + 0.9, 0, 1.5, 0.52, 0.44);
      box(rose, 0, h + 0.9, 0, 0.52, 1.5, 0.44);
      break;
    case 4:
      box(ink, 0, h + 0.6, 0, 2, 1, 1);
      for (const s of [-1, 1]) box(yellow, s * 0.52, h + 0.6, 0.56, 0.33, 0.33, 0.15);
      break;
    case 5:
      box(lime, 0, h + 0.35, 0, 2.1, 2, 2.1, 1);
      box(cream, 0, h + 1.32, 0, 0.6, 0.9, 0.6);
      break;
  }
}
export class OrbitView {
  constructor(m) {
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(58, 1, 0.12, 310);
    this.assets = [];
    this.actors = new Map();
    const s = this.scene,
      keep = (a) => (this.assets.push(a), a);
    s.background = new T.Color('#161141');
    const sky = keep(
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 v;
 void main(){
 vec3 n=normalize(v);
 float haze=n.y+.42*sin(n.x*4.+n.z*2.)+.08*cos(n.z*16.);
 float ribbon=exp(-abs(haze)*4.);
 vec3 color=mix(vec3(.008,.006,.055),vec3(.18,.024,.3),ribbon);
 color+=vec3(.02,.09,.18)*exp(-abs(haze+.22)*9.);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
    s.add(new T.Mesh(keep(new T.SphereGeometry(165, 32, 24)), sky));
    s.add(new T.HemisphereLight(0xffffff, 0xffb0cc, 1.9));
    this.sun = new T.DirectionalLight(0xfff3c4, 2.25);
    s.add(this.sun);
    s.add(
      new T.Mesh(
        keep(new T.SphereGeometry(R, 128, 96)),
        keep(new T.MeshStandardMaterial({ map: keep(court()), roughness: 0.78 })),
      ),
    );
    const stars = [];
    for (let i = 0; i < 2200; i++)
      stars.push(...new V().setFromSphericalCoords(125, Math.acos(2 * Math.random() - 1), i * 2.4).toArray());
    s.add(
      new T.Points(
        keep(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(stars, 3))),
        keep(new T.PointsMaterial({ color: '#ffecd7', size: 0.35 })),
      ),
    );
    for (let i = 0; i < 10; i++) {
      const satellite = group(s);
      satellite.position.setFromSphericalCoords(89, 1.6 + Math.cos(i * 3), i * 2.4);
      shape(satellite, colors[i % 8], 0, 0, 0, 7, 7, 7, 1);
      shape(satellite, cream, 0, 0, 0, 13, 13, 2, 2).rotation.set(1.2, i, 0.6);
    }
    const road = keep(new T.MeshStandardMaterial({ color: '#423052' }));
    const link = (a, b) => {
      const pts = Array.from({ length: 33 }, (_, k) =>
        a
          .clone()
          .lerp(b, k / 32)
          .normalize()
          .multiplyScalar(R - 0.62),
      );
      s.add(new T.Mesh(keep(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 38, 0.9, 10, false)), road));
      for (let k = 1; k < 32; k += 3) {
        const dot = shape(s, cream, 0, 0, 0, 0.17, 0.05, 0.45);
        pose(dot, pts[k].clone().normalize(), b, 0.31);
      }
    };
    this.towns = places.map((n, i) => {
      if (i < 12) {
        link(n, places[(i + 1) % 12]);
        if (i % 2) link(n, places[n.y > 0 ? 12 : 13]);
      }
      const node = group(s);
      pose(node, n, north);
      const site = group(node, 0, 0, -2.5);
      const marker = group(node, 0, 5.5, -2.5);
      shape(marker, yellow, 0, 0, 0, 1.55, 1.55, 1.55, 3).rotation.z = Math.PI;
      shape(marker, cream, 0, 0.92, 0, 1.7, 1.7, 1.7, 2);
      return { site, marker };
    });
    this.path = Array.from({ length: 11 }, () => shape(s, lime, 0, 0, 0, 0.25, 0.25, 0.25, 1));
    this.rays = Array.from({ length: 20 }, () => shape(s, yellow, 0, 0, 0, 0.1, 0.1, 1));
    this.hud = document.createElement('aside');
    this.hud.innerHTML =
      '<style>body.orbit-play #hud{visibility:hidden}#flight{position:fixed;pointer-events:none;inset:max(12px,env(safe-area-inset-top)) 12px auto;z-index:6;color:white;font:bold clamp(12px,1.1vw,16px)/1.45 system-ui;display:flex;justify-content:space-between;gap:6px;align-items:start}#flight section{background:#121131ed;border-radius:10px;padding:9px 13px;white-space:pre-line;border-top:3px solid #43eac9}#flight section+section{border-color:#ffc835;text-align:right}#flight section:first-line{color:#ffdb53;font-size:115%}@media(max-width:650px){#flight{inset:7px 5px auto;font-size:11px}#flight section{padding:5px;max-width:52%}}</style><div id="flight"><section></section><section></section></div>';
    document.body.append(this.hud);
    this.fields = this.hud.querySelectorAll('section');
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  dispose() {
    if (!this.hud.isConnected) return;
    document.body.classList.remove('orbit-play');
    this.hud.remove();
    this.assets.forEach((a) => a.dispose());
  }
  draw(o) {
    const { m, g, q, mode, t } = o,
      b = q.crew[m.id] || q.crew[0],
      mech = mode === 212,
      c = q.city;
    if (!b) return;
    this.hud.hidden = g.paused;
    document.body.classList.add('orbit-play');
    const cam = this.cam,
      n = vec(b.n),
      f = vec(b.f),
      target = b.returning ? 0 : q.target,
      p = places[target];
    cam.aspect = g.canvas.width / g.canvas.height;
    cam.fov = cam.aspect < 1 ? 72 : 58;
    cam.updateProjectionMatrix();
    cam.up.copy(n);
    cam.position
      .copy(n)
      .multiplyScalar(R + 9 + b.h * 0.6 + (mech ? 4 : 0))
      .addScaledVector(f, mech ? -15 : -11);
    cam.lookAt(
      n
        .clone()
        .multiplyScalar(R + 1.15 + b.h * 0.45)
        .addScaledVector(f, 4),
    );
    this.sun.position.copy(n).multiplyScalar(6).sub(f).addScaledVector(new V().crossVectors(n, f), 5);
    this.towns.forEach(({ site, marker }, i) => {
      const a = c.towns[i],
        key = [a.kind, a.rank, a.side, a.black > 0].join();
      if (site.name !== key) {
        site.name = key;
        site.clear();
        tower(site, a, i);
      }
      const off = site.getWorldPosition(new V()).sub(n.clone().multiplyScalar(R));
      site.scale.y =
        off.dot(f) < 0 && off.length() < 7 && Math.abs(off.dot(new V().crossVectors(n, f))) < 2 ? 0.14 : 1;
      marker.visible = i === target;
      if (!this.still) marker.rotation.y = t * 2;
    });
    const angle = bearing(b, target),
      dir = f.clone().applyAxisAngle(n, angle),
      distance = gap(n, p);
    this.path.forEach((dot, i) => {
      const a = (i + 1 + (this.still ? 0 : (t * 3) % 1)) / R;
      dot.visible = a * R < distance;
      dot.position
        .copy(n)
        .multiplyScalar(Math.cos(a))
        .addScaledVector(dir, Math.sin(a))
        .multiplyScalar(R + 0.52);
    });
    const seen = new Set();
    const actor = (key, token, make) => {
      seen.add(key);
      let x = this.actors.get(key);
      if (x?.token !== token) {
        x?.root.removeFromParent();
        x = make();
        x.token = token;
        this.actors.set(key, x);
      }
      return x;
    };
    for (const h of q.minions || []) {
      const pet = actor('pet' + h.id, 1, () => walker(this.scene, 1, aqua));
      pose(pet.root, vec(h.n), f, 0.22);
      pet.root.scale.setScalar(0.8);
      pet.tick(t, true, h.next > t);
    }
    for (const u of [...Object.values(q.crew), ...q.mobs]) {
      const enemy = u.heavy != null,
        car = u.ride,
        kind = enemy ? (mode === 211 ? 0 : u.heavy ? 2 : 1) : mech ? 2 : u.dead ? 1 : 0;
      if (!enemy && mech && u.id !== 0) continue;
      const a = actor((enemy ? 'e' : 'p') + u.id, [kind, car, u.kit].join(), () =>
        car
          ? comicCar(this.scene, u.kit)
          : walker(this.scene, kind, enemy ? (u.heavy ? rose : lime) : colors[u.coat]),
      );
      const up = vec(u.n);
      const shade = actor('s' + (enemy ? 'e' : 'p') + u.id, 0, () => ({
        root: shape(this.scene, '#642b36', 0, 0, 0, 1, 0.06, 1, 1),
      }));
      shade.root.visible = u.hp > 0;
      pose(shade.root, up, vec(u.f || b.f), 0.32);
      shade.root.scale.set(car ? 2.5 : mech ? 3 : 1, 0.08, car ? 4 : mech ? 2 : 0.85);
      a.root.visible = u.hp > 0;
      pose(a.root, up, vec(u.f || b.f), 0.3 + (u.h || 0));
      a.root.scale.setScalar(car ? 0.86 : enemy ? (u.heavy ? 2 : 1) : mech ? 2.5 : 1.2);
      a.tick(
        t,
        car ? Math.abs(u.speed) : enemy || Math.abs(u.speed) > 1,
        car ? 1 - u.part / 100 : enemy ? u.attack > t + 0.92 : u.limb > t,
      );
      if (mech && !enemy) {
        const armor = actor('shell', 1, () => {
          const root = group(this.scene);
          shape(root, ink, 0, 2.8, 0, 2.4, 1.85, 1.6);
          shape(root, aqua, 0, 4.25, 0, 2, 1.3, 1.55);
          shape(root, ink, 0, 4.2, 0.78, 1.9, 0.56, 0.2);
          shape(root, yellow, 0, 4.2, 0.91, 1.52, 0.22, 0.15);
          for (const s of [-1, 1]) {
            shape(root, rose, s * 1.44, 3.4, 0, 0.86, 0.84, 1.88);
            shape(root, ink, s * 0.64, 2.9, -1.05, 0.65, 1.58, 0.66);
            shape(root, aqua, s * 0.64, 2, -1.05, 0.46, 0.7, 0.46, 3).rotation.x = Math.PI;
          }
          shape(root, yellow, 0, 3, -1, 1.2, 1.2, 1.2, 2);
          return { root };
        });
        pose(armor.root, up, f, 0.32 + u.h);
      }
      if (mech && !enemy)
        Object.values(q.crew).forEach((v) => {
          const arm = actor('arm' + v.id, 1, () => {
            const root = group(this.scene);
            shape(root, ink, 0, 0, 0, 0.75, 0.8, 2);
            shape(root, colors[v.id % 8], 0, 0, 1, 0.92, 0.92, 0.75);
            return { root };
          });
          pose(arm.root, up, vec(u.f), 2.2 + (v.id % 4) * 0.8 + u.h);
          arm.root.translateX((v.id % 2 ? 1 : -1) * 2.2);
          arm.root.rotateY(v.aim || 0);
          arm.root.translateZ(v.limb > t ? 1.7 : 0.45);
        });
    }
    for (const [k, a] of this.actors)
      if (!seen.has(k)) {
        a.root.removeFromParent();
        this.actors.delete(k);
      }
    this.rays.forEach((r, i) => {
      const fx = q.fx[i];
      r.visible = !!fx;
      if (!fx) return;
      const a = vec(fx.a).multiplyScalar(R + 1.6),
        z = vec(fx.b).multiplyScalar(R + 1.6);
      r.position.copy(a).lerp(z, 0.5);
      r.lookAt(z);
      r.scale.z = a.distanceTo(z);
      r.scale.x = r.scale.y = Math.max(0.03, (fx.end - t) * 0.85);
    });
    g.r.setRenderTarget(null);
    g.r.clear();
    g.r.render(this.scene, cam);
    const owned = c.towns.filter((x) => x.side === 1).length;
    const goal =
      mode <= 206
        ? owned + '/7 districts'
        : mode <= 208
          ? q.legs + '/8 deliveries'
          : mode <= 210
            ? '$' + q.bank + ' at risk'
            : mode === 211
              ? b.mut.length + '/3 genes • ' + b.ko + '/10 KOs'
              : 'Citadel ' + c.towns[6].life + ' HP';
    const nearby = places.findIndex((v) => gap(n, v) < 5),
      here = c.towns[nearby],
      turn = Math.abs(angle) < 0.16 ? 'Ahead' : angle > 0 ? 'Left' : 'Right';
    this.fields[0].textContent = [
      runs[mode - 205][0],
      goal + ' • $' + c.gold,
      'HP ' +
        b.hp +
        ' • Wave ' +
        q.wave +
        (mode === 206 ? '/5' : '') +
        (b.ride ? ' • Tires ' + b.part + '%' : ''),
      b.dead ? b.xp + ' DNA • J ' + mutations[b.tool] : 'J ' + shops[b.tool],
      t < q.until
        ? q.news
        : o.storageError
          ? 'Storage unavailable'
          : 'Day ' + c.day + ' • ' + c.people + ' living / ' + c.dead + ' dead',
    ].join('\n');
    this.fields[1].textContent = [
      district[target] + ' • ' + Math.round(distance) + ' m',
      distance < 5 ? 'In range • L' : turn + ' ' + Math.round(Math.abs(angle) * 57) + '°',
      here
        ? district[nearby] +
          (here.side === 2
            ? ' • H attack'
            : here.side
              ? ' • Lv ' + here.rank + (here.black ? ' • Offline' : '')
              : ' • L claim')
        : '',
      mode === 212 ? (m.id ? 'A/D aim • Gunner ' + m.id : 'Pilot') : 'W/S drive • A/D turn',
      'H fire • L act • J select',
      mech ? 'Space jump' : 'K ride • Space jump',
      mode === 209 || mode === 210
        ? 'R home / vault • ' + Math.round(gap(n, places[0])) + ' m'
        : nearby === 1 && b.ride
          ? 'E garage'
          : 'E gun ' + (b.gear + 1) + ' • R splice',
    ]
      .filter(Boolean)
      .join('\n');
  }
}
