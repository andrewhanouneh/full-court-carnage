import * as T from 'three';
import { Kit } from './kit.js';
import { ceremony, pictureTime } from './ceremony.js';
import { followPlay } from './highlights.js';
import { scenery, sky } from './bookedStage.js';
import { cast } from './actors.js';
import { goal, particles } from './equipment.js';
import { gymArt } from './gymArt.js';
import { handArt, buzzerArt, waxArt, stiltArt, fanArt } from './stuntArt.js';
import { clothArt, lensArt, lightArt, crowdArt, vanArt } from './festivalArt.js';
import { clamp, distance } from './floor.js';

const dress = {
  gym: gymArt,
  hand: handArt,
  buzzer: buzzerArt,
  wax: waxArt,
  stilt: stiltArt,
  fan: fanArt,
  cloth: clothArt,
  lens: lensArt,
  light: lightArt,
  crowd: crowdArt,
  van: vanArt,
};
const project = new T.Vector3();

// The host and guests render the same compact state. Smooth only what is
// drawn, so interpolation never affects collisions or control authority.
class Display {
  constructor() {
    this.prev = new Map();
  }
  pose(q, dt) {
    if (this.round !== q.round || q.t < this.time) {
      this.prev.clear();
      this.round = q.round;
    }
    this.time = q.t;
    const alpha = 1 - Math.exp(-dt * 36);
    const smooth = (key, v) => {
      const pos = this.prev.get(key) ?? { x: v.x, y: v.y, z: v.z };
      if (distance(v, pos) > 2.72 || Math.abs(pos.y - v.y) > 3 || (v.kind && v.kind !== pos.kind))
        Object.assign(pos, { x: v.x, y: v.y, z: v.z });
      for (const c of ['x', 'y', 'z']) pos[c] += (v[c] - pos[c]) * alpha;
      if (v.kind) pos.kind = v.kind;
      this.prev.set(key, pos);
      return { ...v, ...pos };
    };
    const display = { ...q, crew: {}, ball: smooth('b', q.ball) };
    for (const v of Object.values(q.crew)) display.crew[v.id] = smooth('p' + v.id, v);
    display.foes = q.foes.map((f) => smooth('f' + f.id, f));
    return display;
  }
}
export class Arena {
  constructor(kind, es, quality = 'mid') {
    this.kind = kind;
    this.es = es;
    const scene = (this.scene = new T.Scene());
    this.cam = new T.PerspectiveCamera(42, 1, 0.14, 152);
    this.focus = new T.Vector3(0, 1, 0);
    this.display = new Display();
    const light = (this.sun = new T.DirectionalLight('#fff1d8', 2.28));
    light.position.set(-8, 18, 7);
    const high = quality === 'high' || quality === 'ultra';
    light.castShadow = high;
    const shadow = light.shadow;
    shadow.mapSize.setScalar(1024);
    Object.assign(shadow.camera, { left: -19, right: 19, bottom: -21, top: 21, far: 64, near: 0.5 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.00064;
    shadow.normalBias = 0.036;
    const fill = new T.DirectionalLight('#e5efff', 0.92);
    fill.position.set(6, 7, -7);
    scene.add(light, fill, new T.HemisphereLight('#fffcf5', '#dcc1ee', 1.75));
    const k = (this.kit = new Kit(scene, high));
    this.venues = [];
    const stage = (this.stage = k.group(k.root));
    this.actors = cast(k, stage, kind, es);
    this.props = dress[kind]?.(k, stage, es);
    this.goals = [goal(k, stage, 0), goal(k, stage, 1)];
    this.fx = particles(k, stage);
    this.shift(false);
  }
  shift(down) {
    const { scene, kit: k, kind } = this;
    this.down = down;
    const at = +down;
    this.backdrop = this.venues[at] ??= scenery(k, this.stage, kind, down, this.es);
    for (const venue of this.venues) if (venue) venue.root.visible = venue === this.backdrop;
    const color = sky(kind, down);
    scene.background = new T.Color(color);
    // The tall-phone overhead view sits farther back than the broadcast
    // camera. Keep court markings inside the clear part of the lens.
    scene.fog = new T.Fog(color, 70, 107);
    this.ready = false;
  }
  track(q, p, aspect, wide, dt, calm) {
    const c = this.cam,
      ball = q.ball;
    const d = p.down && q.gym;
    const target = d
      ? d.drop || d.offer || d.pending
        ? d.hatches[(d.drop || d.offer || d.pending).n - 1]
        : d.route.some((a) => a.guide === p.id)
          ? d.bus
          : d.route.find((a) => !a.aboard) || p
      : q.boss?.phase === 'five'
        ? q.boss.mascot
        : ball.y < -0.6
          ? p
          : ball;
    const dx = target.x - p.x,
      dz = target.z - p.z;
    const attack = p.team ? 1 : -1;
    const portrait = aspect < 0.94,
      over = calm || wide;
    const goal = q.rims[p.team].z ?? (q.l - 1.65) * attack;
    const gap = Math.abs(goal - p.z);
    const active =
      !d &&
      (p.id === ball.owner ||
        (p.team === ball.team && ball.kind === 'shot') ||
        q.boss?.phase === 'catch' ||
        q.boss?.phase === 'lob');
    // Frame the target as well as the ball. At half court the player should
    // be able to see the heart changing hands above the far lane.
    const base = over
      ? Math.max((2 * q.w + 4) / aspect, 1.75 * q.l + 5.5)
      : Math.max(
          (portrait ? 13.9 : 21.7) / aspect,
          portrait ? 19 : 15.1,
          Math.min(q.l * 1.7 + 2.1, Math.abs(dz) * 0.86 + 9.4, 25.9),
          active ? Math.min(24.8, 9 + gap * 0.76) : 0,
        );
    const height = clamp(base, 12, 48);
    const x = over ? 0 : clamp(p.x + 0.32 * dx, -q.w * 0.68, q.w * 0.68) * (aspect > 1.1 ? 0.51 : 0.89);
    const lead = active
      ? attack * Math.min(6.22, gap * (attack < 0 ? 0.42 : 0.34))
      : dz * 0.34 + (d ? 0 : attack * 1.14);
    const z = over ? 0 : clamp(p.z + lead, -q.l * 0.78, q.l * 0.78);
    const pitch = over || portrait ? 1.092 : 0.927;
    const y = over ? 0.82 : 1.17 + clamp((p.y || 0) * 0.22, 0, 0.6);
    const a = this.ready ? 1 - Math.exp(-dt * 6.85) : 1;
    this.focus.x += (x - this.focus.x) * a;
    this.focus.y += (y - this.focus.y) * a;
    this.focus.z += (z - this.focus.z) * a;
    const far = height / (2 * Math.tan((c.fov * Math.PI) / 360));
    this.far = this.ready ? this.far + (far - this.far) * a : far;
    this.ready = true;
    c.aspect = aspect;
    c.position.set(
      this.focus.x,
      this.focus.y + this.far * Math.sin(pitch),
      this.focus.z + this.far * Math.cos(pitch),
    );
    c.lookAt(this.focus);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  frame(q, id, aspect, dt = 1 / 60, wide = false, calm = false, guest = false, film = null) {
    const display = guest && !calm ? this.display.pose(q, dt) : q,
      p = display.crew[id];
    if (!p) return;
    if (this.down !== p.down) this.shift(p.down);
    const picture = film ? -1 : pictureTime(q);
    this.stage.visible = picture < 0;
    if (this.shot) this.shot.root.visible = !this.stage.visible;
    if (picture >= 0) {
      const shot = (this.shot ??= ceremony(this.kit, q));
      shot.pose(picture, calm);
      const c = this.cam;
      // Keep the whole podium on tall screens. The middle 2.35:1 is
      // reserved for the printed picture, even when the HUD is visible.
      const width = Math.max(11.86, aspect * 5.21);
      const far = width / (2 * aspect * Math.tan((c.fov * Math.PI) / 360));
      c.aspect = aspect;
      c.position.set(0, 2.12 + far * 0.075, far);
      c.lookAt(0, 2.12, 0);
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      this.kit.flush();
      return display;
    }
    const t = calm ? 0 : q.t + (q.after || 0);
    if (film && !wide) followPlay(this, display, p, dt, aspect, film);
    else this.track(display, p, aspect, wide, dt, calm);
    this.backdrop.pose(t, q);
    this.props?.(t, display, p);
    this.actors(t, display, p);
    for (const board of this.goals) {
      if (p.down) board.root.visible = false;
      else board.pose(t, q);
    }
    this.fx(q, calm, p.down);
    this.kit.flush();
    return display;
  }
  screen(p, y = 0) {
    project.set(p.x, (p.y || 0) + y, p.z).project(this.cam);
    return [(project.x + 1) * 0.5, (1 - project.y) * 0.5, project.z];
  }
  dispose() {
    this.kit.dispose();
    this.sun.shadow.dispose();
    this.scene.clear();
    this.display.prev.clear();
  }
}
