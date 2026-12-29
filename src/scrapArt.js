import { group, shape as box } from './tour.js';
import { sockets } from './scrap.js';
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
  }
  return root;
}
export function cart(parent, kit, color) {
  const root = group(parent);
  box(root, dark, 0, 0.48, 0, 2.45, 0.4, 2.92);
  box(root, color, 0, 0.73, 0, 2.32, 0.17, 2.85);
  for (const side of [-1, 1]) {
    box(root, gold, side * 0.37, 0.62, 1.5, 0.48, 0.21, 0.14);
    box(root, steel, side * 0.81, 1, -1.32, 0.09, 0.98, 0.09);
  }
  box(root, red, 0, 1.45, -1.32, 1.84, 0.19, 0.16);
  const wheels = [];
  for (const x of [-1.2, 1.2])
    for (const z of [-0.9, 0.9]) {
      const hub = group(root, x, 0.45, z);
      wheels.push(hub);
      ring(hub, dark, 0, 0, 0, 0.89).rotation.y = Math.PI / 2;
      box(hub, steel, 0, 0, 0, 0.39, 0.81, 0.81, 1);
      box(hub, gold, Math.sign(x) * 0.2, 0, 0, 0.09, 0.44, 0.12);
    }
  const parts = kit.map((k, i) => {
    const [x, z] = sockets[i],
      a = component(root, k, x < 0 ? -1 : 1);
    a.position.set(x * 0.98, 0.95, z * 1.32);
    return a;
  });
  const cursor = box(root, white, 0, 0, 0, 0.4, 0.48, 0.4, 3);
  cursor.rotation.x = Math.PI;
  return {
    root,
    tick(r, t, local, still) {
      root.rotation.y = r.heading;
      for (const hub of wheels) hub.rotation.x = r.spin;
      parts.forEach((a, i) => {
        a.rotation.z = r.health[i] > 0 && r.health[i] < 50 ? 0.28 : 0;
        if (kit[i] === 1) a.children.at(-1).scale.y = r.boost > t ? 2.6 : 0.5;
      });
      cursor.visible = local;
      cursor.position.copy(parts[r.slot].position);
      cursor.position.y = 2.36 + (still ? 0 : Math.sin(t * 4) * 0.1);
    },
  };
}

// Draw only on a garage edit. Reuse the game's GL context and restore its target.
import * as T from 'three';
export function preview(renderer, canvas, kit, slot) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4.9, 4.9, 2.75, -2.75, 0.1, 60);
  scene.background = new T.Color('#201936');
  scene.add(new T.HemisphereLight(0xfff6ea, 0xcacbff, 2));
  const sun = new T.DirectionalLight(0xffe0bf, 2.2);
  sun.position.set(-4, 9, 5);
  scene.add(sun);
  const model = cart(scene, kit, '#49f2cb');
  model.tick({ slot, boost: 0, health: kit.map(() => 100), heading: 0, spin: 0 }, 0, true, true);
  camera.position.set(5, 7, 7);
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
