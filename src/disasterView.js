import { postScene } from './postScene.js'
import { carnival } from './midwayScene.js'
import { district } from './disasterDistrict.js';
import { stunts } from './disasterStunts.js';
import { sights, wildlife, beast } from './disasterSights.js';
import * as T from 'three';
import { group as G, shape as B } from './tour.js';
import { component } from './scrapArt.js';
import {
  Scenery,
  Terrain,
  Batch,
  place,
  orient,
  ink,
  white,
  blue,
  orange,
  pink,
  gold,
  mint,
  hoop,
} from './disasterStage.js';
import { propArt, monument, car, goose, eyes } from './disasterProps.js';
import { puppet, pilot, vehicleArt } from './disasterActors.js';
import { monster } from './disasterCast.js';
import { partyScene, mission, effects, beacon } from './disasterObjectives.js';
import { arenas, colors } from './disasterData.js';
import { dist, ground, heading, nearest, team, clamp, point } from './disasterSpace.js';
import { showcase, celebration } from './disasterSetpieces.js';
import { fitting, proposedFit } from './fieldFit.js';
import { Broadcast } from './disasterHud.js';
const V = T.Vector3;
const up = new V(0, 1, 0);
const radial = (p, a, t) => (p.rotation.y = a.face || 0);
const rigKey = (r) =>
  [
    r.heading == null ? 'p' : 'r',
    r.rev,
    r.kit.join('.'),
    r.frame?.join('.'),
    r.pose?.join('.'),
    r.links?.join('.'),
  ].join('/');
const owner = (x) => colors[x % 8] || white;
const norm = new T.Object3D();
const setPos = (v, q, t, x, z, h) => {
  place(norm, q, t, { x, z, h });
  v.copy(norm.position);
};
function rendererAspect(g) {
  return g.canvas.width / Math.max(1, g.canvas.height);
}
// Small contact shadows stay planted on the local tangent of the spherical level.
class Shadows {
  constructor(scene) {
    const geo = new T.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',
      fragmentShader:
        'varying vec2 coord;void main(){float d=length(2.*coord-1.);gl_FragColor=vec4(.055,.023,.13,(1.-smoothstep(.36,1.,d))*.27);}',
    });
    this.mesh = new T.InstancedMesh(geo, mat, 384);
    scene.add(this.mesh);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  put(a, q, t, size) {
    if (this.mesh.count >= 384) return;
    place(norm, q, t, a, 0.095 - (a.h || 0));
    norm.scale.set(size, 1, size * 0.86);
    norm.updateMatrix();
    this.mesh.setMatrixAt(this.mesh.count++, norm.matrix);
    norm.scale.setScalar(1);
  }
  dispose() {
    const m = this.mesh;
    m.removeFromParent();
    m.geometry.dispose();
    m.material.dispose();
    m.dispose();
  }
}
const ZERO = point(0, 0);
const dynamicCast = () => ({ time: 0, root: null, scene: null, world: null });
export class Studio {
  constructor({ low = false, still = false } = {}) {
    this.still = still;
    this.low = low;
    const scene = (this.scene = new T.Scene());
    this.cam = new T.PerspectiveCamera(53, 1, 0.14, 255);
    this.hemi = new T.HemisphereLight('#fff7f1', '#ad92cb', 1.68);
    this.sun = new T.DirectionalLight('#fff1cd', 2.39);
    this.fill = new T.DirectionalLight('#c5efff', 1.08);
    this.glow = new T.PointLight(gold, 10, 9);
    scene.add(this.hemi, this.sun, this.fill, this.glow, this.sun.target);
    this.sun.shadow.mapSize.setScalar(1024);
    const c = this.sun.shadow.camera;
    Object.assign(c, { left: -25, right: 25, bottom: -25, top: 25, near: 0.5, far: 110 });
    c.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.054;
    this.sun.shadow.bias = -0.00038;
    this.batch = new Batch(scene);
    this.shade = new Shadows(scene);
    this.history = new Map();
    this.center = new T.Object3D();
    this.offset = new V();
    this.target = new V();
    this.temp = new V();
    this.direction = new V();
    this.add = this.actor.bind(this);
  }
  reset(q) {
    this.clear();
    const env = arenas[q.map];
    this.tag = q.mode + '-' + q.round + '-' + q.map;
    const scene = this.scene;
    scene.background = new T.Color(env[3]);
    scene.fog = new T.Fog(env[3], 26, 78);
    this.art = new T.Group();
    this.stage = new Scenery(this.art, q);
    this.earth = new Terrain(scene, q, this.low);
    this.earth.mesh.receiveShadow = true;
    this.sun.castShadow = !this.low;
    this.camUpdate = true;
  }
  clear() {
    this.history.clear();
    this.earth?.dispose();
    this.earth = null;
    this.art = null;
    this.stage = null;
  }
  dispose() {
    this.clear();
    this.batch.dispose();
    this.shade.dispose();
    this.sun.shadow.dispose();
  }
  actor(id, a, create, version = '', shadow = false, data = a) {
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z)) return;
    const { q, t } = this;
    let v = this.history.get(id);
    if (!v || v.version !== version) {
      v?.root.removeFromParent();
      const root = G(this.art),
        p = G(root);
      const update = create(p);
      v = { root, p, update: typeof update === 'function' ? update : null, version };
      this.history.set(id, v);
    }
    v.last = this.frame;
    place(v.root, q, t, a);
    const camera = this.cam;
    v.root.visible = !(this.low && camera.position.distanceToSquared(v.root.position) > 52 * 52);
    if (v.root.visible) {
      v.update?.(data, q, t);
      if (shadow) this.shade.put(a, q, t, shadow === true ? 2.76 : shadow);
    }
    return v.p;
  }
  camera(q, b, t, ratio, angle) {
    const camera = this.cam,
      center = this.center,
      x = q.boss;
    const size = q.celebrate ? team(q).length : 0;
    if (size) angle = 0;
    const tiers = (this.tiers = size && ratio < 0.87 ? Math.ceil(size / 3) : 1);
    const zoom = size
      ? Math.max(0.86, Math.min(2.85, (Math.ceil(size / tiers) * 2.56 + 2) / (14 * ratio)))
      : ratio < 0.9
        ? 1.21
        : 1;
    const cinematic = !size && x.hp > 0 && x.intro > t && !this.still && !angle;
    const intro = cinematic ? clamp((x.intro - t) / 1.9, 0, 1) : 0;
    const ease = intro * intro * (3 - 2 * intro);
    this.intro = ease > 0.26;
    const ref = q.celebrate ? { x: 0, z: 0, h: 0 } : angle === 3 && x.hp ? x : b;
    const dx = ref.x + (x.x - ref.x) * ease,
      dz = ref.z + (x.z - ref.z) * ease;
    const y = q.celebrate
      ? 2.31 + 1.37 * (tiers - 1) + Math.max(0, (q.tide || 0) - ground(q, 0, 0, t))
      : clamp((ref.h || 0) * 0.78, 0, 14) + (ref.ride ? 1.09 : 0);
    place(center, q, t, { x: dx, z: dz, h: y });
    const spin = q.celebrate
      ? this.still
        ? 0
        : Math.sin((t - q.celebrate) * 1.55) * 0.052
      : angle === 1
        ? t * 0.44
        : angle === 2
          ? 0
          : angle === 3
            ? Math.PI + Math.sin(t * 0.24)
            : ease * (t - q.start - 1) * 0.77;
    // Aim at the face for each silhouette. The pilot's seat height must not
    // shift the framing when the crew brings a large vehicle into the fight.
    const eye =
      x.finale === 'check'
        ? 5.15
        : x.finale === 'moon'
          ? 6.32
          : [2.72, 3.38, 3.48, 2.61, 3.32, 2.88, 3.89, 3.19, 3.78][x.id] || 3;
    const distance =
      x.finale === 'moon'
        ? 18.65
        : x.finale === 'check'
          ? 15.54
          : x.id === 4
            ? 13.21
            : x.id === 1 || x.id === 3
              ? 11.73
              : 9.7;
    const rear = angle === 2 ? 1.11 : angle === 3 ? 15 : angle === 1 ? 18 : 14 + (distance - 14) * ease;
    const high =
      angle === 2
        ? 32
        : angle === 3
          ? 6
          : angle === 1
            ? 10
            : q.celebrate
              ? 6.4
              : 14.4 - (x.finale ? 5.3 : 9) * ease;
    const from = this.offset
      .set(Math.sin(spin) * rear, high, Math.cos(spin) * rear)
      .multiplyScalar(zoom)
      .applyQuaternion(center.quaternion)
      .add(center.position);
    const focus = this.target
      .set(
        0,
        1.31 + (eye - y - 1.31) * ease,
        size ? 0.29 * (tiers - 1) : (ratio < 0.82 ? 0.86 : -1.74) * (1 - ease),
      )
      .applyQuaternion(center.quaternion)
      .add(center.position);
    // Keep the edited vehicle in view while a passenger works from the
    // ground. Reuse the world's local up direction on curved maps.
    const driver = !size && b.edit && q.crew[b.edit.id];
    const machine = driver && (driver.ride ? driver : driver.park);
    if (machine && driver.rig && !this.intro && (angle === 0 || angle === 2)) {
      const r = driver.rig;
      let span = 1.45;
      for (const row of r.pose) span = Math.max(span, Math.abs(row[0])*.01, Math.abs(row[1])*.01);
      if (b.edit.page===fitting && b.edit.spot && b.edit.slot===r.kit.length)
        span = Math.max(span, Math.abs(b.edit.spot[0])*.01, Math.abs(b.edit.spot[1])*.01);
      const distance = (span + 1.5) * (ratio < .82 ? Math.max(3.3,1.68/ratio) : 2.15);
      place(center,q,t,machine);
      focus.set(0,1.35,ratio<.82 ? .46 : 0).applyQuaternion(center.quaternion).add(center.position);
      from.set(angle === 2 ? 0 : 0.48, angle === 2 ? 2 : 1.2, angle === 2 ? 0.045 : 1).setLength(distance)
        .applyQuaternion(center.quaternion).add(focus);
    }
    const u = this.temp.copy(up).applyQuaternion(center.quaternion);
    const smooth =
      size || this.camUpdate || angle || this.still || camera.position.distanceToSquared(from) > 18 * 18
        ? 1
        : 1 - Math.exp(-Math.max(0.004, t - this.prevTime) * 13);
    camera.position.lerp(from, smooth);
    this.direction.lerp(focus, smooth);
    camera.up.copy(u);
    this.prevTime = t;
    this.camUpdate = false;
    camera.aspect = ratio;
    camera.fov = ratio < 0.75 ? 61 : angle === 2 ? 52 : 53;
    camera.updateProjectionMatrix();
    camera.lookAt(this.direction);
    camera.updateMatrixWorld();
    this.sun.position.set(-14, 32, 13).applyQuaternion(center.quaternion).add(center.position);
    this.sun.target.position.copy(center.position);
    this.fill.position.set(7, 6, -10).applyQuaternion(center.quaternion);
    this.glow.position.copy(center.position).addScaledVector(u, 4);
  }
  trails(b, goal) {
    if (!goal) return;
    const { q, t } = this,
      d = dist(b, goal);
    if (d > 0.9) this.add('beacon', goal, (p) => beacon(p, goal), goal.reach);
    if (d < 3.6) return;
    const a = heading(b, goal);
    for (let j = 0; j < Math.min(12, Math.ceil((d - 2) / 1.72)); j++) {
      const r = 2 + j * 1.72 + (this.still ? 0 : (t * 2.5) % 1.72);
      if (r > d - 1.65) break;
      const mark = point(b.x + r * Math.sin(a), b.z + r * Math.cos(a));
      const p = this.add('trail' + j, mark, (p) => {
        for (const s of [-1, 1]) B(p, gold, s * 0.18, 0.37, 0, 0.21, 0.14, 0.61).rotation.y = -s * 0.74;
      });
      if (p) p.rotation.y = a;
    }
  }
  pilot(b, local) {
    const { q, t, add } = this;
    const visible = b.disguise > t;
    const body = add(
      'p' + b.id,
      b,
      (p) => pilot(p, b, q, t, this.still),
      [
        b.bot,
        b.tool,
        b.legs,
        b.hero,
        b.ghost,
        b.costume,
        visible,
        b.role,
        b.held,
        b.fare,
        q.game?.ball === b.id,
      ].join(),
      visible ? 4.15 : b.ride ? 4.71 : 2.44,
    );
    if (!body) return;
    body.visible = !(b.hiddenAt > t);
    body.rotation.y = visible ? 0 : b.face;
    if (!b.ghost && !b.ride) {
      body.rotation.set(
        Math.abs(b.wall) === 3 ? (-Math.sign(b.wall) * Math.PI) / 2 : 0,
        body.rotation.y,
        b.wall === 4 ? Math.PI : Math.abs(b.wall) === 2 ? (Math.sign(b.wall) * Math.PI) / 2 : 0,
        'ZXY',
      );
    } else body.rotation.x = body.rotation.z = 0;
    if (!visible && (b.ride || b.park)) {
      const d = b.ride ? b : b.park,
        r = b.rig;
      const editing = local.edit?.id === b.id;
      if (b.ride && r.anchor) {
        const a = q.props.find((p) => p.id === r.anchor.id && p.life);
        if (a)
          add('winch' + b.id, b, (p) => {
            const rope = B(p, gold, 0, 0, 0, 0.105, 1, 0.105);
            const end = B(p, orange, 0, 0, 0, 0.46, 0.46, 0.46, 1);
            const point = new V();
            return (u, q, t) => {
              const top = q.props.find((v) => v.id === u.rig.anchor.id);
              setPos(point, q, t, top.x, top.z, top.h + 1.98);
              // Convert both endpoints into the local surface frame on spherical maps too.
              point.sub(p.parent.position).applyQuaternion(p.parent.quaternion.clone().invert());
              end.position.copy(point);
              point.y -= 1.24;
              rope.position.copy(point).multiplyScalar(0.5);
              rope.position.y += 1.24;
              rope.scale.y = point.length();
              rope.quaternion.setFromUnitVectors(up, point.normalize());
            };
          });
      }
      const trial = editing && local.edit.page === fitting && proposedFit(local.edit,r);
      const preview = trial ? { ...r, ...trial, health:r.health.slice() } : r;
      if(trial) preview.health[local.edit.slot]=100;
      const state = editing ? { ...preview, inspecting:true, still:this.still, slot: Math.min(preview.kit.length - 1, local.edit.slot) } : r;
      add(
        'car' + b.id,
        d,
        (p) => vehicleArt(p, state, b.id, editing),
        rigKey(state) + editing,
        b.ride ? false : 4.85,
        state,
      );
    }
    if (!visible || b === local) {
      const dir = add(
        'me' + b.id,
        b,
        (p) => {
          const c = owner(b.id);
          const a = hoop(p, c, 0, 0.18, 0, b === local ? 2.51 : 1.92);
          const arrow = B(p, c, 0, 3.53, 0, 0.67, 0.88, 0.67, 3);
          arrow.rotation.x = Math.PI;
          if (b === local) {
            B(p, ink, 0, 3.76, 0, 0.79, 0.19, 0.77);
            B(p, white, 0, 3.97, 0, 0.56, 0.22, 0.56);
          }
          return (a, q, t) => {
            arrow.position.y = 3.47 + 0.07 * Math.sin(t * 3) + (a.ride ? 0.68 : 0);
          };
        },
        b === local,
      );
      if (dir && b.ride) dir.position.y = 0.36;
      else if (dir) dir.position.y = 0;
    }
  }

  enemy(z) {
    const { q, t, add } = this;
    if (z.species != null) {
      add('mob' + z.id, z, (p) => wildlife(p, z), 'wild' + z.species, 3.41 * z.healthScale);
      return;
    }
    const owner = q.crew[z.copy];
    let copy = z.mirror && owner?.rig;
    if (z.past) copy = (q.task === 'invade' && q.city.rivalRig) || q.city.blueprint || copy;
    const a = add(
      'mob' + z.id,
      z,
      (p) => {
        if (z.sausage) {
          B(p, orange, 0, 0.98, 0, 1.45, 1.41, 3.62, 1);
          B(p, gold, 0, 1.54, 0, 0.19, 0.29, 2.34);
          eyes(p, 0, 1, 1.44, 1.69);
          return (z, q, t) => (p.rotation.z = Math.sin(t * 4) * 0.18);
        }
        const awake = puppet(p, z);
        if (z.rebuilt)
          z.rebuilt.forEach((k, i) => {
            const item = component(p, k);
            item.position.set(i % 2 ? 1 : -1, 1.52, i > 1 ? -1 : 1);
            item.scale.setScalar(0.68);
          });
        const machine = copy && vehicleArt(p, copy.kit ? copy : { kit: copy }, z.id, false, true);
        const signal=G(p,0,z.heavy?5.14:4.12,0)
        B(signal,gold,0,0,0,.22,.84,.22)
        B(signal,gold,0,-.66,0,.24,.24,.24)
        const tell=hoop(signal,orange,0,-signal.position.y+.15,0,3.1)
        const health = G(p, 0, z.heavy ? 4.35 : 3.31, 0);
        B(health, ink, 0, 0, 0, 1.89, 0.26, 0.19);
        const bar = B(health, pink, 0, 0, 0.04, 1.66, 0.14, 0.22);
        return (a, q, t) => {
          awake(a, q, t);
          if (machine)
            machine({ ...copy, heading: 0, spin: t * 6, health: copy.health || [], slot: 0 }, q, t);
          signal.visible=!!a.signal
          if(a.signal&&!this.still)tell.scale.setScalar(1+Math.sin(t*8)*.13)
          health.visible = a.hp < a.max || a.heavy;
          health.rotation.y = -p.rotation.y;
          bar.scale.x = 1.66 * clamp(a.hp / a.max, 0, 1);
        };
      },
      [z.kind, z.variant, z.car, z.hybrid, z.sausage, z.rebuilt?.join('.'), copy?.kit?.join('.')].join(),
      z.car || z.heavy ? 3.63 : 2.2,
    );
    const target = q.crew[z.mark]||nearest(z, team(q));
    if (a && target) a.rotation.y = heading(z, target);
  }
  draw(q, b, t, renderer, ratio, angle = 0) {
    if (!q.size || !b) return;
    if (this.tag !== q.mode + '-' + q.round + '-' + q.map) this.reset(q);
    this.q = q;
    this.t = t;
    this.frame = (this.frame || 0) + 1;
    const { scene, add } = this,
      now = this.still ? 0 : t;
    this.camera(q, b, t, ratio, angle);
    this.shade.mesh.count = 0;
    this.earth.update(q, t);
    this.stage.root.visible = !q.celebrate;
    if (q.celebrate) celebration(this, b, q, t);
    else {
      this.stage.tick(now, q);
      const falling = new Map((q.collapseMarks || []).map(f => [f.id, f]));
      for (const f of falling.values()) {
        const site = {x:f.x+f.dx*2.3, z:f.z+f.dz*2.3};
        const danger = add('fall'+f.id, site, p=>{
          hoop(p, gold, 0, .15, 0, 5.5);
          for(const sign of [-1,1]) B(p, pink, sign*.56, .17, 0, .23,.09,1.63).rotation.y = -sign*.89;
        });
        if(danger){
          danger.rotation.y = Math.atan2(f.dx,f.dz);
          if(!this.still) danger.position.y = .07+.06*Math.sin(t*16);
        }
      }
      for (const a of q.props)
        if (
          a.life &&
          !team(q).some((u) => u.ghost && u.grip === a.id && u.disguise > t) &&
          !(this.intro && dist(a, q.boss) < 12)
        ) {
          const p = add(
            'block' + a.id,
            a,
            (p) => propArt(p, a),
            [a.kind, a.owner, a.enemyCity].join(),
            a.h < 3.1 ? 4.15 : false,
          );
          if(p){
            const warning = falling.get(a.id);
            const angle = warning && !this.still ? 1.1*Math.pow(Math.max(0,Math.min(1,1-(warning.at-t)/.62)),2) : 0;
            p.rotation.x = angle*(warning?.dz||0);
            p.rotation.z = -angle*(warning?.dx||0);
          }
          // Clear a sightline through towers directly between the player and camera.
          if (
            p &&
            angle === 0 &&
            a.z > b.z &&
            a.z < b.z + 11 &&
            Math.abs(a.x - b.x) < 2.13 &&
            a.z - b.z < a.h + 3.56 - (b.h || 0)
          )
            p.scale.setScalar(0.35);
          else if (p) p.scale.setScalar(1);
        }
      if (!this.intro) for (const l of q.landmarks) add('portal' + l.id, l, (p) => monument(p, q, l.id));
      if (!this.intro)
        for (const a of q.pickups)
          add(
            'power' + a.id,
            a,
            (p) => {
              const c = owner(a.k);
              B(p, ink, 0, 1.24, 0, 0.99, 0.98, 0.99).rotation.z = 0.74;
              const box = B(p, c, 0, 1.24, 0, 0.86, 0.85, 1.08);
              box.rotation.z = 0.74;
              B(p, white, 0, 1.31, 0.58, 0.17, 0.65, 0.07);
              B(p, white, 0, 1.31, 0.58, 0.65, 0.17, 0.07);
              hoop(p, c, 0, 0.35, 0, 1.41);
              return (a, q, t) => {
                p.rotation.y = t * 1.41 + a.k;
                p.position.y = 0.18 * Math.sin(t * 3 + a.id);
              };
            },
            a.k,
            1.87,
          );
      for (const a of q.scrap)
        add(
          'kit' + a.id,
          a,
          (p) => {
            const obj = component(p, a.k);
            obj.position.y = 0.8;
            const ring=hoop(p,gold,0,.21,0,1.43)
            return (a,q,t)=>{
              ring.visible=!a.loose
              obj.position.y=a.loose?0:.76
              const spin=this.still?0:a.angle??t
              obj.rotation.set(a.loose?spin*.73:0,spin,a.loose?spin*.32:0)
            }
          },
          a.k,
          1.41,
        );
      for (const f of q.fires)
        add('embers' + f.id, f, (p) => {
          const flames = [];
          for (let j = 0; j < 7; j++) {
            const a = j * 2.39,
              r = j * 0.4,
              x = Math.sin(a) * r,
              z = Math.cos(a) * r;
            const g = G(p, x, 0, z);
            flames.push(g);
            B(g, j % 2 ? orange : pink, 0, 0.62, 0, 0.85, 1.48, 0.85, 3);
            B(g, gold, 0, 0.39, 0.22, 0.53, 0.98, 0.53, 3);
          }
          return (a, q, t) => {
            flames.forEach((x, i) => {
              x.scale.y = Math.max(0.01, Math.min(1, a.until - t)) * (0.7 + 0.35 * Math.sin(i + t * 8));
              x.rotation.z = Math.sin(t * 3 + i) * 0.21;
            });
          };
        });
      for (const a of q.traffic) {
        const node = add(
          'v' + a.id,
          a,
          (p) => {
            car(p, a.owner === -1 ? pink : gold, a.parcel);
            if (a.parcel) B(p, orange, 0, 2.37, 0, 1.29, 1.12, 1.19);
          },
          a.parcel,
          4.3,
        );
        if (node) node.rotation.y = a.angle;
      }
      for (const a of q.pods)
        add('pod' + a.id, a, (p) => vehicleArt(p, a.plan, a.owner, false, true), '', 3, {
          ...a.plan,
          heading: Math.atan2(a.vx, a.vz),
          spin: t * 6,
          health: [],
          slot: 0,
          mask: ~0,
        });
      for (const a of q.helpers) {
        const h = add(
          'help' + a.id,
          a,
          (p) => {
            if (a.kind === 2 && a.skin != null) {
              p.scale.setScalar(0.69);
              return propArt(p, { id: a.id, kind: a.skin });
            }
            if (!a.kind) {
              goose(p);
              return (a, q, t) => (p.rotation.z = 0.24 * Math.sin(t * 10));
            }
            p.scale.setScalar(0.82);
            return puppet(
              p,
              { id: a.id, tool: a.kind === 1 ? 12 : q.crew[a.owner]?.tool },
              a.kind === 1 ? gold : mint,
            );
          },
          a.kind,
          true,
        );
        if (h) h.rotation.y = heading(a, nearest(a, q.mobs) || b);
      }
      for (const a of q.echo) {
        const node = add(
          'echo' + a.id,
          a,
          (p) => {
            for (let j = 0; j < 3; j++) hoop(p, a.hostile ? pink : mint, 0, 0.7 + j * 0.58, 0, 1.96);
            return puppet(p, { id: a.owner, tool: a.tool }, a.hostile ? pink : mint);
          },
          a.tool,
          true,
        );
        if (node) node.rotation.y = a.face;
      }
      if (!this.intro) for (const a of team(q)) this.pilot(a, b);
      if (!this.intro) for (const a of q.mobs) this.enemy(a);
      const boss = q.boss;
      if (boss.hp > 0 && !(boss.id === 0 && b.inside > t))
        add(
          'boss',
          boss,
          (p) => {
            const actor = boss.finale ? beast(p, boss.finale === 'check' ? 9 : 8) : monster(p, boss.id);
            if (boss.finale) p.scale.setScalar(boss.finale === 'moon' ? 1.94 : 1.6);
            return (a, q, t) => {
              p.rotation.y = a.face;
              actor.tick(t, a.phase, a.wind, a.broken);
            };
          },
          boss.id,
          9.57,
        );
      if (q.type === 'party') partyScene(this, b, q, t);
      else mission(this, b, q, t);
      district(this, b, q, t);
      stunts(this, b, q, t);
      sights(this, b, q, t);
      effects(this, b, q, t);
      showcase(this, b, q, t);
      if (!q.finished && !this.intro && !angle && !b.ghost && !b.edit) this.trails(b, b.goal);
      if(q.dare)carnival(this,b);
      if(q.post)postScene(this,b);
      for (const a of q.fx)
        if (a.x !== a.u || a.z !== a.w) {
          const ray = add('ray' + a.id, a, (p) => {
            B(p, [pink, mint, gold, white][a.k % 4], 0, 0, 0, 0.16, 0.16, 1);
          });
          if (!ray) continue;
          const root = ray.parent;
          setPos(this.offset, q, t, a.u, a.w, 1.48);
          setPos(root.position, q, t, a.x, a.z, 1.46);
          const length = this.offset.distanceTo(root.position);
          root.position.lerp(this.offset, 0.5);
          root.lookAt(this.offset);
          ray.scale.z = length;
        }
    }
    for (const [key, v] of this.history)
      if (v.last !== this.frame) {
        v.root.removeFromParent();
        this.history.delete(key);
      }
    this.shade.mesh.instanceMatrix.needsUpdate = true;
    this.batch.flush(this.art);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, this.cam);
  }
}
export class DisasterView {
  constructor(m) {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.world = new Studio({ low: m.g.quality === 'low', still });
    this.hud = new Broadcast(m, still);
  }
  draw(o) {
    const { q, m, g, t } = o;
    const b = q?.crew?.[m.id];
    if (!b || !q.size) return;
    this.world.draw(q, b, t, g.r, rendererAspect(g), o.angle || 0);
    this.hud.tick(o, this.world.cam);
    if(g.net.on)g.net.presence.painted();
  }
  dispose() {
    this.hud.dispose();
    this.world.dispose();
  }
}
