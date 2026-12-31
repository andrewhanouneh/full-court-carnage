import { articulate, powerMask, allMounts, energized } from './rigLinks.js';
import { mechanism } from './machineArt.js';
import { group, shape as box } from './tour.js';
import { sockets, paints } from './scrap.js';
const dark = '#181935',
  steel = '#6276a6',
  white = '#effaff',
  gold = '#ffcb37',
  red = '#ff395f',
  teal = '#4bf9db';
const ring = (p, c, x, y, z, s) => box(p, c, x, y, z, s, s, s, 2);
export function component(p, k, side = 1) {
  const root = group(p),
    add = (...args) => box(root, ...args);
  if (k >= 14) mechanism(root, k, side);
  switch (k) {
    case 1:
      add(steel, 0, 0, 0, 0.57, 0.58, 0.92);
      add(dark, 0, 0, -0.5, 0.64, 0.65, 0.13);
      ring(root, gold, 0, 0, -0.6, 0.48);
      add(teal, 0, 0, -0.73, 0.35, 0.35, 0.7, 3).rotation.x = -Math.PI / 2;
      break;
    case 2:
      add(gold, 0, 0, 0.23, 0.93, 0.8, 0.27).rotation.x = -0.42;
      for (const x of [-0.28, 0.28]) add(dark, x, 0, 0.39, 0.13, 0.83, 0.05).rotation.set(-0.42, 0, 0.35);
      add(steel, 0, -0.41, 0.44, 0.96, 0.13, 0.24);
      break;
    case 3:
      add(steel, 0, 0.08, 0, 0.3, 1.22, 0.86);
      add(teal, side * 0.14, 0.08, 0, 0.12, 0.88, 0.59);
      for (const z of [-0.28, 0.28]) add(white, side * 0.2, 0.52, z, 0.1, 0.09, 0.09);
      break;
    case 4:
      for (let j = 0; j < 4; j++)
        ring(root, j % 2 ? gold : dark, 0, j * 0.19 - 0.1, 0, 0.62).rotation.x = 1.56;
      add(red, 0, 0.56, 0, 0.77, 0.12, 0.77);
      break;
    case 5:
      ring(root, red, 0, 0.25, 0, 0.89);
      for (const x of [-0.37, 0.37]) add(white, x, 0.62, 0, 0.2, 0.33, 0.25);
      break;
    case 6:
      add(steel, 0, 0.12, 0, 0.74, 0.74, 0.74, 1);
      add(dark, 0, 0.3, 0.5, 0.31, 0.31, 1.1);
      add(red, 0, 0.3, 1, 0.39, 0.39, 0.18);
      break;
    case 7:
      add(white, side * 0.57, 0.25, 0, 1.88, 0.15, 0.8).rotation.z = side * 0.2;
      add(red, side * 1.45, 0.58, 0, 0.15, 0.56, 0.8);
      break;
    case 8:
      add(white, 0, 0.17, 0, 0.72, 0.65, 0.65);
      add(red, 0, 0.51, 0, 0.53, 0.05, 0.17);
      add(red, 0, 0.51, 0, 0.17, 0.05, 0.53);
      break;
    case 9:
      ring(root, dark, 0, 0, 0, 0.91).rotation.y = 1.57;
      add(steel, 0, 0, 0, 0.38, 0.72, 0.72, 1);
      break;
    case 10:
      add(dark, 0, 0.14, 0, 0.57, 0.75, 0.57);
      for (let i = 0; i < 4; i++) ring(root, teal, 0, i * 0.17, 0, 0.7).rotation.x = 1.57;
      add(gold, 0, 0.68, 0, 0.4, 0.4, 0.4, 1);
      break;
    case 11:
      add(red, 0, 0, 0, 0.55, 0.42, 0.55);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        add(i % 2 ? white : gold, Math.sin(a) * 0.58, 0.22, Math.cos(a) * 0.58, 0.31, 0.12, 0.47).rotation.y =
          a + 0.45;
      }
      add(gold, 0, 0.22, 0, 1.1, 0.14, 1.1, 2);
      break;
    case 12:
      add(teal, 0, 0, 0, 0.85, 0.58, 0.65);
      for (const x of [-0.32, 0.32]) add(steel, x, 0.43, 0, 0.15, 0.58, 0.25).rotation.z = -x;
      add(red, 0, 0.64, 0, 0.19, 0.44, 0.2);
      add(red, 0, 0.64, 0, 0.45, 0.17, 0.2);
      break;
    case 13:
      add(gold, 0, 0, 0, 0.78, 0.48, 0.76);
      for (let n = 0; n < 5; n++)
        add([red, white, teal, dark, gold][n], 0, n * 0.15, n * 0.17, 0.58, 0.58, 0.27).rotation.x = -0.7;
      break;
  }
  return root;
}
export function cart(parent, kit, color, layout) {
  const pose = layout?.pose,
    [width, length, paint] = layout?.frame || [120, 145, 0],
    w = width / 100,
    l = length / 100;
  if (pose) color = paints[paint];
  const root = group(parent);
  box(root, dark, 0, 0.48, 0, 2 * w + 0.05, 0.4, 2 * l + 0.02);
  box(root, color, 0, 0.73, 0, 2 * w - 0.08, 0.17, 2 * l - 0.05);
  for (const side of [-1, 1]) {
    box(root, gold, side * 0.37, 0.62, l + 0.05, 0.48, 0.21, 0.14);
    box(root, steel, side * w * 0.68, 1, 0.13 - l, 0.09, 0.98, 0.09);
  }
  box(root, red, 0, 1.45, 0.13 - l, w * 1.53, 0.19, 0.16);
  const wheels = [];
  for (const x of [-w, w])
    for (const z of [-l * 0.65, l * 0.65]) {
      const hub = group(root, x, 0.45, z);
      wheels.push(hub);
      ring(hub, dark, 0, 0, 0, 0.89).rotation.y = Math.PI / 2;
      box(hub, steel, 0, 0, 0, 0.39, 0.81, 0.81, 1);
      box(hub, gold, Math.sign(x) * 0.2, 0, 0, 0.09, 0.44, 0.12);
    }
  const struts = [],
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3();
  const parts = kit.map((k, i) => {
    const [x, z, h, angle] = pose ? pose[i] : sockets[i],
      a = component(root, k, x < 0 ? -1 : 1);
    if (pose) {
      a.position.set(x / 100, h / 100, z / 100);
      a.rotation.y = (angle * Math.PI) / 180;
      const base = new T.Vector3(
        Math.max(-w, Math.min(w, x / 100)),
        0.69,
        Math.max(-l, Math.min(l, z / 100)),
      );
      struts.push({
        base,
        beam: box(root, steel, 0, 0, 0, 0.16, 1, 0.16),
        plate: box(root, k ? color : steel, 0, 0, 0, 0.4, 0.14, 0.4),
      });
    } else a.position.set(x * 0.98, 0.95, z * 1.32);
    return a;
  });
  const cursor = box(root, white, 0, 0, 0, 0.4, 0.48, 0.4, 3);
  cursor.rotation.x = Math.PI;
  const locator = layout?.inspecting ? ring(root,teal,0,0,0,1.68) : null;
  if(locator) locator.rotation.x = Math.PI / 2;
  return {
    root,
    tick(r, t, local, still) {
      const [bank,nose,compression]=r.tilt||[0,0,0]
      root.rotation.set(nose,r.heading,bank,'YXZ')
      root.position.y=-compression
      for (const hub of wheels) hub.rotation.x = r.spin;
      const rows = pose ? articulate({ pose, kit, links: layout.links, mask: r.mask }, t) : null;
      parts.forEach((a, i) => {
        if (rows) {
          const p = rows[i],
            { beam, plate, base } = struts[i],
            parent = layout.links?.[i]?.[0] ?? -1;
          a.position.set(p.x / 100, p.h / 100, p.z / 100);
          a.rotation.set(-p.pitch, (p.a * Math.PI) / 180, 0, 'YXZ');
          const from = parent < 0 ? base : parts[parent].position;
          dir.subVectors(a.position, from);
          beam.scale.y = dir.length();
          beam.visible = beam.scale.y > 0.05 && !!kit[i];
          beam.position.copy(from).addScaledVector(dir, 0.5);
          beam.quaternion.setFromUnitVectors(up, dir.normalize());
          plate.position.copy(a.position);
          plate.position.y -= 0.15;
          if (energized(r.mask, i)) {
            if (kit[i] === 27 && !still) a.rotation.z = t * 9;
            if (kit[i] === 34) a.rotation.z = (p.x < 0 ? 1 : -1) * 0.65;
            if (kit[i] === 36 && !still) a.children.at(-1).rotation.x = 0.25 * Math.sin(8 * t);
            if (kit[i] === 20 && !still)
              for (let n = 1; n < 7; n++)
                a.children[n].position.z = -0.62 + (n - 1) * 0.24 + ((t * 2) % 0.24);
          }
        }
        if (r.health[i] > 0 && r.health[i] < 50) a.rotation.z = 0.28;
        else if (!pose) a.rotation.z = 0;
        if (kit[i] === 11 && !still) a.rotation.y = t * 10;
        if (kit[i] === 12) a.children.at(-1).visible = still || t >= r.pulse;
        if (kit[i] === 13) a.rotation.x = r.mortar > t + 1.25 ? -0.3 : 0;
        if (kit[i] === 1) a.children.at(-1).scale.y = r.boost > t ? 2.6 : 0.5;
      });
      cursor.visible = local;
      cursor.position.copy(parts[r.slot].position);
      if(locator) {
        locator.position.copy(cursor.position);
        locator.position.y += 0.14;
      }
      cursor.position.y =
        (pose ? parts[r.slot].position.y + 1.15 : 2.36) + (still ? 0 : Math.sin(t * 4) * 0.1);
    },
  };
}

// Draw only on a garage edit. Reuse the game's GL context and restore its target.
import * as T from 'three';
export function preview(renderer, canvas, kit, slot, layout, view = 0, test = 0) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4.9, 4.9, 2.75, -2.75, 0.1, 60);
  scene.background = new T.Color('#201936');
  scene.add(new T.HemisphereLight(0xfff6ea, 0xcacbff, 2));
  const sun = new T.DirectionalLight(0xffe0bf, 2.2);
  sun.position.set(-4, 9, 5);
  scene.add(sun);
  const model = cart(scene, kit, '#49f2cb', layout);
  const state = {
    slot,
    kit,
    boost: 0,
    health: kit.map(() => 100),
    heading: 0,
    spin: 0,
    active: test === 1,
    links: layout?.links,
  };
  state.mask = test === 2 ? allMounts : powerMask(state, 0.35, false, 0, false);
  model.tick(state, 0.35, true, true);
  if (layout?.pose) {
    const bounds = new T.Box3().setFromObject(model.root);
    const center = bounds.getCenter(new T.Vector3());
    model.root.position.sub(center);
    model.root.position.y += 1;
    const span = bounds.getSize(new T.Vector3());
    camera.zoom = Math.min(1.22, 5.1 / (0.78 * span.y + 0.63 * Math.hypot(span.x, span.z)));
    camera.updateProjectionMatrix();
  }
  camera.position.set(9 * Math.sin(0.62 + view), 7, 9 * Math.cos(0.62 + view));
  camera.lookAt(0, 1, 0);
  const width = canvas.width,
    height = canvas.height,
    ctx = canvas.getContext('2d');
  const rt = new T.WebGLRenderTarget(width, height, { samples: 2 });
  rt.texture.colorSpace = T.SRGBColorSpace;
  const previous = renderer.getRenderTarget(),
    pixels = new Uint8Array(width * height * 4);
  try {
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixels);
  } finally {
    renderer.setRenderTarget(previous);
    rt.dispose();
  }
  const image = ctx.createImageData(width, height);
  for (let j = 0; j < height; j++)
    image.data.set(pixels.subarray(j * width * 4, (j + 1) * width * 4), (height - 1 - j) * width * 4);
  ctx.putImageData(image, 0, 0);
}

export function arch(scene, finish) {
  const root = group(scene);
  for (const side of [-1, 1]) {
    box(root, dark, side * 2.68, 2.1, 0, 0.38, 4.6, 0.38);
    for (let i = 0; i < 4; i++)
      box(root, finish ? teal : gold, side * 2.68, 0.45 + i * 0.9, 0, 0.42, 0.47, 0.42);
  }
  for (let i = -5; i <= 5; i++)
    for (let row = 0; row < 2; row++)
      box(root, (i + row) % 2 ? white : dark, i * 0.52, 4.2 + row * 0.52, 0, 0.52, 0.52, 0.38);
  box(root, finish ? teal : gold, 0, 5.1, 0, 5.8, 0.14, 0.4);
  return { root };
}
