import * as THREE from 'three';

const KEYS = ['torso', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];
const MASS = {
  torso: 3,
  head: 1.2,
  armL: 0.9,
  armR: 0.9,
  foreL: 0.55,
  foreR: 0.55,
  legL: 1.1,
  legR: 1.1,
  shinL: 0.65,
  shinR: 0.65,
};
const RAD = {
  torso: 0.26,
  head: 0.19,
  armL: 0.11,
  armR: 0.11,
  foreL: 0.09,
  foreR: 0.09,
  legL: 0.13,
  legR: 0.13,
  shinL: 0.1,
  shinR: 0.1,
};
const LINK_PARENT = {
  head: 'torso',
  armL: 'torso',
  armR: 'torso',
  foreL: 'armL',
  foreR: 'armR',
  legL: 'torso',
  legR: 'torso',
  shinL: 'legL',
  shinR: 'legR',
};
const LINK_CHILD = { armL: 'foreL', armR: 'foreR', legL: 'shinL', legR: 'shinR' };
const ANTI_COLLAPSE = [
  ['armL', 'armR', 0.55],
  ['legL', 'legR', 0.5],
  ['head', 'legL', 0.45],
  ['head', 'legR', 0.45],
];
const FLAIL = new Set(['armL', 'armR', 'foreL', 'foreR', 'shinL', 'shinR']);

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

function radiusOf(mesh, key) {
  const g = mesh.geometry;
  if (g) {
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox) {
      g.boundingBox.getSize(_v1);
      const m = Math.min(
        Math.abs(_v1.x * mesh.scale.x),
        Math.abs(_v1.y * mesh.scale.y),
        Math.abs(_v1.z * mesh.scale.z),
      );
      if (m > 1e-3) return THREE.MathUtils.clamp(m * 0.5, 0.08, 0.42);
    }
  }
  return RAD[key] || 0.12;
}

export function ragdoll(scene, parts, launch, gravity = 19, court = null) {
  const g = Math.abs(gravity ?? 19);
  const nodes = [];
  const map = Object.create(null);

  for (const key of KEYS) {
    const mesh = parts && parts[key];
    if (!mesh) continue;
    mesh.updateWorldMatrix(true, false);
    scene.attach(mesh);
    const node = {
      key,
      mesh,
      p: mesh.position.clone(),
      prev: mesh.position.clone(),
      v: new THREE.Vector3(),
      oldV: new THREE.Vector3(),
      q: mesh.quaternion.clone(),
      baseScale: mesh.scale.clone(),
      r: radiusOf(mesh, key),
      invM: 1 / (MASS[key] || 1),
      bounce: key === 'torso' ? 0.36 : 0.44,
      hitX: 0,
      hitY: 0,
      hitZ: 0,
      refA: null,
      refB: null,
      dir: new THREE.Vector3(0, 1, 0),
      latA: null,
      latB: null,
      lat: new THREE.Vector3(1, 0, 0),
      latBlend: 0,
      spin: 0,
    };
    nodes.push(node);
    map[key] = node;
  }

  const constraints = [];
  const linked = new Set();
  const addLink = (a, b, rest, stiff, minOnly) => {
    if (!a || !b || a === b || rest < 1e-4) return;
    constraints.push({ a, b, rest, stiff, minOnly });
  };

  for (const n of nodes) {
    if (n.key === 'torso') continue;
    const parent = map[LINK_PARENT[n.key]] || map.torso;
    if (parent && parent !== n) {
      addLink(parent, n, parent.p.distanceTo(n.p), 0.92, false);
      linked.add(parent.key + '|' + n.key);
      linked.add(n.key + '|' + parent.key);
    }
  }

  for (const [kA, kB, frac] of ANTI_COLLAPSE) {
    const a = map[kA],
      b = map[kB];
    if (a && b) addLink(a, b, a.p.distanceTo(b.p) * frac, 0.45, true);
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i],
        b = nodes[j];
      if (linked.has(a.key + '|' + b.key)) continue;
      const d0 = a.p.distanceTo(b.p);
      addLink(a, b, Math.min(a.r + b.r, Math.max(0.06, d0 * 0.92)), 0.72, true);
    }
  }

  const sideNode = map.armL || map.armR || map.legL || map.legR;
  const latPair =
    (map.armL && map.armR && [map.armL, map.armR]) ||
    (map.legL && map.legR && [map.legL, map.legR]) ||
    (map.torso && sideNode && [map.torso, sideNode]) ||
    null;

  for (const n of nodes) {
    if (n.key === 'torso') {
      n.refA = n;
      n.refB = map.head || nodes.find((o) => o !== n) || null;
    } else if (LINK_CHILD[n.key] && map[LINK_CHILD[n.key]]) {
      n.refA = n;
      n.refB = map[LINK_CHILD[n.key]];
    } else {
      n.refA = map[LINK_PARENT[n.key]] || map.torso || null;
      n.refB = n;
    }
    if (n.refA && n.refB && n.refA !== n.refB) {
      _v1.subVectors(n.refB.p, n.refA.p);
      if (_v1.lengthSq() > 1e-6) n.dir.copy(_v1).normalize();
    }
    if ((n.key === 'torso' || n.key === 'head') && latPair) {
      n.latA = latPair[0];
      n.latB = latPair[1];
      n.latBlend = n.key === 'torso' ? 0.45 : 0.25;
      _v1.subVectors(n.latB.p, n.latA.p);
      _v1.addScaledVector(n.dir, -_v1.dot(n.dir));
      if (_v1.lengthSq() > 1e-6) n.lat.copy(_v1).normalize();
      else n.latA = n.latB = null;
    }
  }

  const lv = launch ? _v1.set(launch.x || 0, launch.y || 0, launch.z || 0) : _v1.set(0, 0, 0);
  const spd = lv.length();
  const com = _v2.set(0, 0, 0);
  let totalM = 0;
  for (const n of nodes) {
    const m = 1 / n.invM;
    com.addScaledVector(n.p, m);
    totalM += m;
  }
  if (totalM > 0) com.multiplyScalar(1 / totalM);

  const omega = _v3.set(-lv.z, 0, lv.x);
  if (omega.lengthSq() < 1e-4) omega.set(-1, 0, 0.35);
  omega.normalize();
  const wMag = spd > 0.2 ? THREE.MathUtils.clamp(spd * 0.8 + 1.5, 2.5, 12.5) : 0.9;
  omega.multiplyScalar(wMag);
  omega.y = (Math.random() - 0.5) * wMag * 0.75;

  const flail = Math.min(3.5, spd * 0.25);
  for (const n of nodes) {
    const rx = n.p.x - com.x,
      ry = n.p.y - com.y,
      rz = n.p.z - com.z;
    n.v.set(
      lv.x + omega.y * rz - omega.z * ry,
      lv.y + omega.z * rx - omega.x * rz,
      lv.z + omega.x * ry - omega.y * rx,
    );
    if (FLAIL.has(n.key) && flail > 0.05) {
      n.v.x += (Math.random() - 0.5) * flail;
      n.v.y += Math.random() * flail * 0.5;
      n.v.z += (Math.random() - 0.5) * flail;
    }
    n.spin = (Math.random() - 0.5) * Math.min(9, spd * 0.55 + 1.2);
  }

  let age = 0;
  let settled = 0;
  let shrinking = false;
  let shrinkT = 0;
  let alive = true;
  const SHRINK_DUR = 0.45;
  const MAX_BEFORE_SHRINK = 2.35;
  // Project joint cones with mass-weighted corrections. Flexion is measured
  // between successive segments, so zero means a straight limb.
  const joints = [];
  function joint(a, b, c, min, max) {
    if (map[a] && map[b] && map[c])
      joints.push([map[a], map[b], map[c], (min * Math.PI) / 180, (max * Math.PI) / 180]);
  }
  for (const side of ['L', 'R']) {
    joint('torso', 'arm' + side, 'fore' + side, 5, 138);
    joint('torso', 'leg' + side, 'shin' + side, 3, 116);
    joint('head', 'torso', 'leg' + side, 0, 89);
    joint('head', 'torso', 'arm' + side, 22, 151);
  }
  const upper = new THREE.Vector3(),
    lower = new THREE.Vector3(),
    axis = new THREE.Vector3();
  function constrainAngles() {
    for (const [a, b, c, min, max] of joints) {
      upper.subVectors(b.p, a.p);
      lower.subVectors(c.p, b.p);
      if (upper.lengthSq() < 1e-7 || lower.lengthSq() < 1e-7) continue;
      const angle = upper.angleTo(lower);
      const correction = (THREE.MathUtils.clamp(angle, min, max) - angle) * 0.62;
      if (Math.abs(correction) < 0.0001) continue;
      axis.crossVectors(upper, lower);
      if (axis.lengthSq() < 1e-9) axis.set(1, 0, 0);
      axis.normalize();
      const weight = a.invM / (a.invM + c.invM);
      upper.applyAxisAngle(axis, -weight * correction);
      lower.applyAxisAngle(axis, (1 - weight) * correction);
      a.p.copy(b.p).sub(upper);
      c.p.copy(b.p).add(lower);
    }
  }

  function step(dt) {
    if (!alive) return false;
    if (!(dt > 0)) return true;
    const clamped = Math.min(dt, 0.05);
    age += clamped;

    if (shrinking) {
      shrinkT += clamped;
      if (shrinkT >= SHRINK_DUR) {
        for (const n of nodes) {
          n.mesh.scale.setScalar(0);
          n.mesh.visible = false;
        }
        alive = false;
        return false;
      }
    }

    const u = shrinking ? shrinkT / SHRINK_DUR : 0;
    const scaleK = shrinking ? Math.max(0, 1 - u * u) : 1;

    const SUB = 4;
    const h = clamped / SUB;
    const invH = 1 / h;
    const airDrag = Math.exp(-0.35 * h);
    const gFric = Math.exp(-10 * h);
    const wFric = Math.exp(-5 * h);

    for (let s = 0; s < SUB; s++) {
      for (const n of nodes) {
        n.v.y -= g * h;
        n.v.multiplyScalar(airDrag);
        n.prev.copy(n.p);
        n.oldV.copy(n.v);
        n.p.addScaledVector(n.v, h);
        n.hitX = n.hitY = n.hitZ = 0;
      }

      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < constraints.length; i++) {
          const c = constraints[i];
          const a = c.a,
            b = c.b;
          const dx = b.p.x - a.p.x,
            dy = b.p.y - a.p.y,
            dz = b.p.z - a.p.z;
          const d = Math.hypot(dx, dy, dz);
          if (d < 1e-5) continue;
          const target = c.minOnly ? c.rest * scaleK : c.rest;
          if (c.minOnly && d >= target) continue;
          const corr = (((d - target) / d) * c.stiff) / (a.invM + b.invM);
          a.p.x += dx * corr * a.invM;
          a.p.y += dy * corr * a.invM;
          a.p.z += dz * corr * a.invM;
          b.p.x -= dx * corr * b.invM;
          b.p.y -= dy * corr * b.invM;
          b.p.z -= dz * corr * b.invM;
        }

        constrainAngles();
        for (const n of nodes) {
          const rad = n.r * scaleK;
          const ground = court ? court.floor(n.p.x, n.p.z, n.prev.y + rad) : 0;
          const limit = Number.isFinite(ground) && ground <= n.prev.y + 0.35 ? ground : 0;
          if (n.p.y < limit + rad) {
            n.p.y = limit + rad;
            n.hitY = 1;
          }
          if (court?.terrain?.plan) {
            const x = n.p.x,
              z = n.p.z;
            if (court.terrain.plan.confine(n.p, null, rad)) {
              n.hitX = Math.sign(n.p.x - x);
              n.hitZ = Math.sign(n.p.z - z);
            }
            continue;
          }
          const bx = 11 - rad;
          if (n.p.x > bx) {
            n.p.x = bx;
            n.hitX = -1;
          } else if (n.p.x < -bx) {
            n.p.x = -bx;
            n.hitX = 1;
          }
          const bz = 18 - rad;
          if (n.p.z > bz) {
            n.p.z = bz;
            n.hitZ = -1;
          } else if (n.p.z < -bz) {
            n.p.z = -bz;
            n.hitZ = 1;
          }
        }
      }

      for (const n of nodes) {
        n.v.subVectors(n.p, n.prev).multiplyScalar(invH);
        if (n.hitY) {
          if (n.oldV.y < -1.6) n.v.y = Math.max(n.v.y, -n.oldV.y * n.bounce);
          n.v.x *= gFric;
          n.v.z *= gFric;
          n.spin *= gFric;
        }
        if (n.hitX) {
          if (n.oldV.x * n.hitX < -1.2) n.v.x = n.hitX * Math.max(Math.abs(n.v.x), Math.abs(n.oldV.x) * 0.48);
          n.v.y *= wFric;
          n.v.z *= wFric;
        }
        if (n.hitZ) {
          if (n.oldV.z * n.hitZ < -1.2) n.v.z = n.hitZ * Math.max(Math.abs(n.v.z), Math.abs(n.oldV.z) * 0.48);
          n.v.x *= wFric;
          n.v.y *= wFric;
        }
      }
    }

    let maxV2 = 0;
    let allLow = true;
    for (const n of nodes) {
      const v2 = n.v.lengthSq();
      if (v2 > maxV2) maxV2 = v2;
      if (n.p.y > n.r + 0.25) allLow = false;
      if (n.refA && n.refB) {
        _v1.subVectors(n.refB.p, n.refA.p);
        const l2 = _v1.lengthSq();
        if (l2 > 1e-6) {
          _v1.multiplyScalar(1 / Math.sqrt(l2));
          _q1.setFromUnitVectors(n.dir, _v1);
          n.q.premultiply(_q1);
          if (n.latA && n.latB) {
            n.lat.applyQuaternion(_q1);
            _v2.subVectors(n.latB.p, n.latA.p);
            _v2.addScaledVector(_v1, -_v2.dot(_v1));
            const t2 = _v2.lengthSq();
            if (t2 > 1e-4) {
              _v2.multiplyScalar(1 / Math.sqrt(t2));
              _v3.crossVectors(n.lat, _v2);
              const ang = Math.atan2(_v3.dot(_v1), THREE.MathUtils.clamp(n.lat.dot(_v2), -1, 1)) * n.latBlend;
              _q2.setFromAxisAngle(_v1, ang);
              n.q.premultiply(_q2);
              n.lat.applyQuaternion(_q2).normalize();
            }
          } else if (Math.abs(n.spin) > 0.01) {
            _q2.setFromAxisAngle(_v1, n.spin * clamped);
            n.q.premultiply(_q2);
            n.spin *= Math.exp(-2.2 * clamped);
          }
          n.dir.copy(_v1);
          n.q.normalize();
        }
      }
      n.mesh.position.copy(n.p);
      n.mesh.quaternion.copy(n.q);
      if (shrinking) n.mesh.scale.copy(n.baseScale).multiplyScalar(scaleK);
    }

    if (!shrinking) {
      if (allLow && maxV2 < 0.4) settled += clamped;
      else settled = Math.max(0, settled - clamped);
      if ((age >= 1.15 && settled >= 0.25) || age >= MAX_BEFORE_SHRINK) shrinking = true;
    }

    return true;
  }

  function dispose() {
    alive = false;
    for (const n of nodes) {
      if (n.mesh.parent) n.mesh.parent.remove(n.mesh);
    }
    nodes.length = 0;
  }

  return { step, dispose };
}
