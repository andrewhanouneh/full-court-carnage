import * as T from 'three';
import { group, shape, white, black, gold, red } from './tour.js';

// Batch identical trim pieces, keeping moving assemblies in their own local space.
export function batch(parent) {
  const sets = new Map();
  for (const o of parent.children)
    if (o.isMesh && !o.children.length) {
      const key = o.geometry.uuid + o.material.uuid;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
  for (const pieces of sets.values())
    if (pieces.length > 2) {
      const mesh = new T.InstancedMesh(pieces[0].geometry, pieces[0].material, pieces.length);
      pieces.forEach((o, j) => {
        o.updateMatrix();
        mesh.setMatrixAt(j, o.matrix);
        parent.remove(o);
      });
      parent.add(mesh);
    }
}
export function landmarks(k, i, c, b) {
  const world = group(k.group),
    P = Math.PI,
    sides = [-1, 1],
    box = (...a) => shape(world, ...a);
  const rotate = (obj, axis, speed) => k.upd.push((t) => (obj.rotation[axis] = t * speed));
  function hoop(parent, color, x, y, z, r, tube = 0.13) {
    const mesh = new T.Mesh(
      new T.TorusGeometry(r, tube, 8, 56),
      new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.56,
        roughness: 0.29,
        metalness: 0.4,
      }),
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function sign(text, x, y, z, w, h, bg, angle = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const g = canvas.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = g.fillStyle = '#fff7dd';
    g.lineWidth = 5;
    g.strokeRect(10, 10, 1004, 172);
    g.font = '900 108px sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 512, 134, 937);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    k.tex.push(map);
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    world.add(mesh);
  }
  for (const s of sides) {
    const end = s * 20,
      ry = s > 0 ? P : 0;
    switch (i) {
      case 0:
        for (let j = -3; j <= 3; j++) {
          if (s === 1) {
            const arch = hoop(world, b, 0, 1, 6 * j, 13.8, 0.32);
            arch.scale.y = 0.73;
          }
          box(white, 5 * s, 10.7, j * 6, 0.48, 0.18, 5.95);
          box(c, 8 * s, 9, j * 6, 0.12, 0.13, 5.95);
        }
        box(b, 0, 4, end, 30, 17, 1);
        box(black, 0, 3, s * 19.4, 12, 6, 0.45);
        for (let j = -2; j <= 2; j++) box(c, j * 2.3, 4, s * 19, 2, 1.5, 0.4, 1);
        sign('FCC   /   FLIGHT 404', 0, 6.7, s * 18.7, 10, 1.25, b, ry);
        break;
      case 1:
        for (let j = 0; j < 5; j++) {
          const ring = hoop(world, j % 2 ? white : c, 0, 1 + j * 1.5, s * 21, 3 + j * 0.82, 0.24);
          ring.rotation.x = P / 2;
          ring.scale.y = 0.45;
        }
        for (let j = 0; j < 9; j++) box('#e5f9ff', s * 13, 1 + j * 1.2, 0, 0.2, 0.04, 38);
        box('#205eb1', 0, 1, end, 26, 1, 1);
        break;
      case 2: {
        box('#7b3644', 0, 7, s * 22, 32, 18, 1);
        for (let j = -7; j <= 7; j++) box('#ef9a7a', 2 * j, 7, s * 21.35, 0.18, 16, 0.3);
        for (const h of sides) {
          box('#572b28', h * 8, 5, s * 19.3, 5.6, 8, 0.5);
          for (const a of sides)
            for (const d of sides) box('#b3e0fc', h * 8 + a * 1.18, 5 + d * 1.8, s * 18.94, 2.2, 3.4, 0.14);
          for (const a of sides)
            box('#b9224d', h * 8 + a * 2.42, 5, s * 18.7, 1.5, 9, 0.75, 1).rotation.z = -0.09 * a;
        }
        const clock = group(world, s * 12.6, 6.6, 0);
        clock.rotation.y = (-s * P) / 2;
        hoop(clock, gold, 0, 0, 0, 2.7, 0.25);
        shape(clock, white, 0, 0, 0, 5.4, 5.4, 0.28, 1);
        for (let j = 0; j < 12; j++)
          shape(
            clock,
            b,
            2.27 * Math.sin((j * P) / 6),
            2.27 * Math.cos((j * P) / 6),
            0.16,
            0.2,
            0.44,
            0.14,
          ).rotation.z = (-j * P) / 6;
        const hand = group(clock, 0, 0, 0.24);
        shape(hand, black, 0, 1, 0, 0.14, 2, 0.1);
        rotate(hand, 'z', -1);
        batch(clock);
        break;
      }
      case 3:
        for (let j = -3; j <= 3; j++) {
          const tree = group(world, s * 16, 0, j * 7);
          shape(tree, '#462920', 0, 6, 0, 1.5, 14, 1.5).rotation.z = s * 0.23;
          for (let l = 0; l < 9; l++) {
            const leaf = group(tree, -s * 1.35, 11.1, 0);
            leaf.rotation.y = l * 2.4;
            shape(leaf, ['#2f9b54', '#57872c', '#16634c'][l % 3], 3, 0, 0, 8, 1, 2, 1).rotation.z =
              (l % 4) * 0.24 - 0.33;
          }
          k.upd.push((t) => (tree.rotation.z = 0.04 * Math.sin(t + j)));
          box('#2a6650', j * 5, 1, s * 28, 9, 10 + Math.cos(j) * 6, 10, 3);
        }
        break;
      case 4:
        for (let j = -1; j <= 1; j++) {
          const wheel = group(world, s * 12.6, 7.8, j * 10);
          wheel.rotation.y = (-s * P) / 2;
          const gear = group(wheel);
          hoop(gear, gold, 0, 0, 0, 3, 0.48);
          for (let l = 0; l < 14; l++)
            shape(
              gear,
              b,
              3.53 * Math.sin((l * P) / 7),
              3.53 * Math.cos((l * P) / 7),
              0,
              0.84,
              1,
              0.68,
            ).rotation.z = (-l * P) / 7;
          for (let l = 0; l < 4; l++) shape(gear, c, 0, 0, 0, 6, 0.35, 0.34).rotation.z = (l * P) / 4;
          shape(gear, black, 0, 0, 0, 1.68, 1.68, 1, 1);
          batch(gear);
          rotate(gear, 'z', j ? 0.47 : -0.47);
        }
        sign('AGED   0   DAYS', 0, 5, s * 18.9, 14, 2, b, ry);
        break;
      case 5:
        box(black, 0, 7, end, 41, 0.6, 0.6);
        for (const h of sides) {
          box('#8993ab', h * 19, 3, end, 0.6, 10, 0.6);
          sign(h === s ? 'EXIT 23   /   FOUL LINE' : 'OVERTIME   2 MI', h * 9, 7, s * 19, 8.5, 2.7, '#056042', ry);
        }
        for (let j = 0; j < 28; j++) {
          const y = 3 + 6 * Math.sin(j * 7) ** 2;
          box(j % 2 ? '#252345' : '#414868', s * (25 + (j % 3) * 4), y * 0.5, j * 3 - 42, 4, y * 2, 4);
          for (let l = 0; l < 4; l++)
            box(l === j % 4 ? c : '#65789d', s * (22.9 + (j % 3) * 4), l * y * 0.31, j * 3 - 42, 0.1, 0.44, 3);
        }
        break;
      case 6:
        for (let j = 0; j < 4; j++) {
          const bow = group(world, 0, 0.45, s * (20 + j * 5));
          for (let l = -6; l <= 6; l++) shape(bow, j % 2 ? '#186bab' : '#29b8b5', l * 4, 0, 0, 8, 1.2, 4, 1);
          k.upd.push((t) => {
            bow.position.y = 0.45 * Math.sin(2 * t + j);
            bow.rotation.z = 0.04 * Math.cos(t + j);
          });
          batch(bow);
        }
        for (let j = 0; j < 3; j++) {
          const portal = hoop(world, c, 0, 5, s * (23 + j * 4), 7 + j, 0.14);
          portal.scale.x = 0.8;
          k.upd.push((t) => (portal.rotation.z = t * 0.25 + (j * P) / 3));
        }
        break;
      case 7:
        for (let j = -4; j <= 4; j++) {
          const y = 6 + Math.sin(j * 14) * 4;
          box('#31202d', s * 16, y * 0.5, j * 4, 6, y * 2, 6, 3);
          box('#ff7429', s * 12.7, y * 0.5, j * 4, 0.36, y, 0.65).rotation.x = j * 0.06;
        }
        for (let j = 0; j < 3; j++) hoop(world, c, 0, 13 + j * 1.3, s * 29, 4 + j, 0.4).rotation.x = P / 2;
        break;
      case 8:
        for (let j = -3; j <= 3; j++) {
          sign(
            ['DUNKIN’ DEAD', 'NET FRIES', 'HOOP SOUP', 'FOUL DOGS', 'SLAMWICH', 'SODA POP', 'AIR PIE'][j + 3],
            s * 12.45,
            6,
            j * 6,
            5.65,
            1.4,
            j % 2 ? '#b52655' : '#173068',
            (-s * P) / 2,
          );
          if (s === 1) {
            const roof = hoop(world, white, 0, 0, j * 6, 17, 0.25);
            roof.scale.y = 0.92;
          }
        }
        box(c, s * 9, 12.5, 0, 0.3, 0.3, 40);
        break;
      case 9:
        for (let j = 0; j < 2; j++) {
          const orbit = group(world, 0, 1, s * (20 + 5 * j));
          hoop(orbit, j ? white : c, 0, 0, 0, 12 + j, 0.18);
          for (let l = 0; l < 16; l++)
            shape(
              orbit,
              l % 2 ? b : c,
              (12 + j) * Math.sin((l * P) / 8),
              (12 + j) * Math.cos((l * P) / 8),
              0,
              3,
              0.6,
              0.7,
            ).rotation.z = (-l * P) / 8;
          batch(orbit);
          rotate(orbit, 'z', s * (j ? -0.18 : 0.12));
        }
        break;
      case 10:
        for (let j = -3; j <= 3; j++) {
          box('#8cc9ce', s * 14, 5, j * 6, 0.27, 12, 0.05);
          box('#f1faff', s * 13, 8, j * 6, 1.1, 0.6, 0.65);
          box('#b2bfd1', s * 11.9, 8, j * 6, 2, 0.4, 0.44);
          box('#e3faff', s * 10.9, 7.65, j * 6, 2.3, 0.6, 2.3, 1);
        }
        for (let j = 0; j < 8; j++) box('#8cc9ce', s * 14, j * 1.5, 0, 0.28, 0.06, 42);
        break;
      case 11:
        for (let j = -2; j <= 2; j++) {
          box('#21162d', s * 13, 6, j * 8, 1.5, 13, 1.5);
          box(gold, s * 13, 13, j * 8, 2, 0.56, 2);
          box('#4b1029', s * 6.5, 16, j * 8, 1, 15, 1).rotation.z = s * 1.05;
          box(red, s * 12, 7, j * 8, 0.36, 10, 0.36);
        }
        hoop(world, red, 0, 6, s * 20, 6, 0.36);
        for (let j = 0; j < 12; j++)
          box(
            gold,
            5.45 * Math.sin((j * P) / 6),
            6 + 5.45 * Math.cos((j * P) / 6),
            s * 20,
            0.92,
            2,
            0.92,
            3,
          ).rotation.z = P - (j * P) / 6;
        break;
    }
  }
  batch(world);
  // Atmospheric motion at the perimeter keeps the shooting lanes clear.
  const n = k.n(90, 230, 440),
    points = new T.BufferGeometry(),
    data = new Float32Array(n * 3);
  points.setAttribute('position', new T.BufferAttribute(data, 3));
  const mist = new T.Points(
    points,
    new T.PointsMaterial({
      color: [7, 11].includes(i) ? gold : i === 3 ? '#c4ff52' : white,
      size: i === 10 ? 0.065 : 0.14,
      opacity: 0.66,
      transparent: true,
      depthWrite: false,
    }),
  );
  mist.frustumCulled = false;
  world.add(mist);
  const speed = [-1, 2, -0.3, -0.82, 1, -2, -7, 4, -1, 0.16, -9, 3][i];
  k.upd.push((t) => {
    for (let j = 0; j < n; j++) {
      data[3 * j] = (j % 2 ? 1 : -1) * ((i === 10 ? 10.9 : 12.6) + Math.sin(j * 65 + t) * 0.7);
      data[3 * j + 1] = ((((j * 31.78 + t * speed) % 12) + 12) % 12) * (i === 10 ? 0.63 : 1);
      data[3 * j + 2] = i === 10 ? 6 * ((j % 7) - 3) + Math.sin(j) * 0.6 : Math.cos(j * 53) * 19;
    }
    points.attributes.position.needsUpdate = true;
  });
}
