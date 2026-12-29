import { group as G, shape as S } from './tour.js';

const { sin, cos, abs, max, PI } = Math;

export function duo(parent, id) {
  const root = G(parent);

  if (!id) {
    const body = G(root, 0, 1.45, 0);

    // Retro mint refrigerator shell with open snow-city cavity
    S(body, '#5ce1e6', 0, 1.5, -0.88, 3.2, 2.56, 0.44);
    for (let i = -1; i <= 1; i += 2) S(body, '#5ce1e6', i * 1.41, 1.5, 0.08, 0.38, 2.56, 2.08);
    S(body, '#5ce1e6', 0, 0.22, 0.08, 3.2, 0.44, 2.08);
    S(body, '#45cfd6', 0, 3.36, 0.08, 3.32, 1.24, 2.28);
    S(body, '#162a4a', 0, 1.58, -0.62, 2.44, 2.26, 0.1);
    S(body, '#f8fafc', 0, 0.5, 0.16, 2.44, 0.16, 1.6);
    S(body, '#ffe66d', 0.78, 2.28, -0.5, 0.38, 0.38, 0.14, 1);

    // Miniature snow city inside the fridge
    const city = G(body, 0, 0.58, 0.12);
    const hCol = ['#ffca3a', '#ff758f', '#90dbf4'];
    const rCol = ['#ff595e', '#f8fafc', '#ff9f1c'];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.76,
        z = i === 1 ? -0.22 : 0.18,
        h = i === 1 ? 0.94 : 0.66;
      S(city, hCol[i], x, h * 0.5, z, 0.54, h, 0.54);
      S(city, rCol[i], x, h + 0.25, z, 0.7, 0.52, 0.7, 3);
      S(city, '#ffe66d', x, h * 0.52, z + 0.28, 0.18, 0.22, 0.05);
    }
    for (let i = -1; i <= 1; i += 2) S(city, '#2a9d8f', i * 0.42, 0.37, -0.34, 0.36, 0.76, 0.36, 3);

    const snow = G(body, 0, 1.66, 0.18);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      S(snow, '#ffffff', cos(a) * 0.68, (i - 1) * 0.28, sin(a) * 0.42, 0.2, 0.2, 0.2, 1);
    }

    // Swinging door revealing the snow city
    const door = G(body, -1.52, 1.56, 1.12);
    S(door, '#5ce1e6', 1.52, 0, 0, 3.04, 2.38, 0.24);
    S(door, '#e8eef5', 2.72, 0.22, 0.2, 0.18, 0.86, 0.22);
    S(door, '#ff595e', 0.74, 0.62, 0.16, 0.34, 0.34, 0.1, 1);
    S(door, '#ffca3a', 1.92, -0.46, 0.16, 0.36, 0.26, 0.1);

    // Goofy joyful freezer face
    const pupils = [],
      brows = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      S(body, '#ffffff', s * 0.72, 3.46, 1.24, 0.64, 0.68, 0.34, 1);
      pupils.push(S(body, '#111827', s * 0.72, 3.46, 1.4, 0.26, 0.3, 0.16, 1));
      const b = S(body, '#1d3557', s * 0.74, 3.88, 1.28, 0.56, 0.12, 0.14);
      b.rotation.z = -s * 0.18;
      brows.push(b);
      S(body, '#ff7aa2', s * 1.18, 3.12, 1.24, 0.38, 0.22, 0.16, 1);
    }
    const mouth = G(body, 0, 3.02, 1.26);
    S(mouth, '#ff4d6d', 0, 0, 0, 0.96, 0.38, 0.16, 1);
    S(mouth, '#ffffff', 0, 0.08, 0.06, 0.66, 0.13, 0.12);

    // Left (+X) & right (-X) oven-mitt arms
    const arms = [],
      elbows = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const a = G(body, s * 1.72, 3.08, 0.06);
      S(a, '#e8eef5', s * 0.38, -0.18, 0, 0.8, 0.26, 0.26);
      const e = G(a, s * 0.72, -0.22, 0);
      S(e, '#ffca3a', s * 0.28, 0, 0.1, 0.64, 0.56, 0.58, 1);
      arms.push(a);
      elbows.push(e);
    }
    const left = arms[0],
      right = arms[1];

    // Kicky walking legs with red sneakers (feet at y = 0)
    const hips = [],
      knees = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const h = G(root, s * 0.92, 1.45, 0.04);
      S(h, '#cbd5e1', 0, -0.43, 0, 0.34, 0.88, 0.34);
      const k = G(h, 0, -0.82, 0);
      S(k, '#ff595e', 0, -0.35, 0.14, 0.76, 0.56, 1.18);
      S(k, '#ffffff', 0, -0.4, 0.66, 0.72, 0.44, 0.44, 1);
      hips.push(h);
      knees.push(k);
    }

    // Frosty ice-cube tiara crown
    const crown = G(body, 0, 3.98, 0.06);
    const ring = S(crown, '#ffca3a', 0, 0.08, 0, 1.38, 1.38, 0.32, 2);
    ring.rotation.x = PI * 0.5;
    for (let i = -1; i <= 1; i++) {
      const h = i ? 0.52 : 0.78;
      S(crown, '#a8e6ff', i * 0.46, h * 0.5 + 0.06, 0, 0.34, h, 0.34, 3);
    }

    return {
      root,
      tick(t, phase, wind, broken) {
        const p = phase | 0,
          w = wind || 0,
          b = broken | 0;
        left.visible = !(b & 1);
        right.visible = !(b & 2);
        crown.visible = !(b & 4);

        const spd = p === 2 ? 12 : p === 1 ? 8 : 5.5;
        const cyc = t * spd;
        const stride = sin(cyc),
          bounce = abs(stride);

        const tiltX = p === 2 ? 0.24 : p === 3 ? -0.32 + sin(t * 7) * 0.14 : -0.14 * w - (p === 1 ? 0.14 : 0);
        const rollZ = p === 3 ? sin(t * 5) * 0.26 : stride * (p === 2 ? 0.16 : 0.11);
        body.position.y = 1.45 + (p === 3 ? sin(t * 6) * 0.08 : bounce * (p === 2 ? 0.36 : 0.22) - w * 0.16);
        body.position.z = p === 2 ? 0.32 : -w * 0.24;
        body.rotation.x = tiltX;
        body.rotation.y = stride * 0.14 + (p === 3 ? sin(t * 3.5) * 0.28 : 0);
        body.rotation.z = rollZ;

        // Kicky feet hierarchy
        for (let i = 0; i < 2; i++) {
          const s = i ? -1 : 1,
            sw = sin(cyc + i * PI);
          const kick =
            p === 2
              ? i
                ? 0.35
                : -1.15 - sin(t * 14) * 0.25
              : p === 3
                ? sin(t * 9 + i * 2) * 0.45
                : sw * (0.72 + w * 0.25);
          hips[i].position.y = 1.45 + max(0, -kick) * 0.18;
          hips[i].rotation.x = kick;
          hips[i].rotation.z = s * (0.06 + (p === 2 ? 0.12 : 0));
          knees[i].rotation.x =
            p === 3 ? 0.45 + sin(t * 11 + i) * 0.3 : max(0, kick) * 0.95 + (p === 1 ? w * 0.3 : 0);
        }

        // Door opens wide to showcase the snow city
        let open = 0.42 + max(0, sin(t * 2.1)) * 0.95;
        if (p === 1) open = 0.65 + w * 1.15 + sin(t * 22) * 0.08 * w;
        else if (p === 2) open = 1.92 + sin(t * 16) * 0.1;
        else if (p === 3) open = 0.85 + sin(t * 9) * 0.55;
        else open += w * 0.7;
        door.rotation.y = -open;

        // Snow city swirl & pop
        snow.rotation.y = t * (p === 2 ? 6.5 : 2 + w * 4);
        snow.position.y = 1.66 + sin(t * 4) * 0.12;
        city.scale.set(1, 1 + (p === 2 ? 0.14 : w * 0.08), 1);

        // Cheerful arms
        for (let i = 0; i < 2; i++) {
          const s = i ? -1 : 1;
          arms[i].rotation.z =
            s * (p === 2 ? 0.72 : p === 1 ? 0.45 + w * 0.45 : 0.22 + sin(cyc + i * PI) * 0.28);
          arms[i].rotation.y = s * (p === 2 ? -0.45 : sin(cyc + i * PI) * 0.35);
          elbows[i].rotation.z = s * (0.25 + sin(t * 7 + i) * 0.22);
        }

        // Expressive eyes, brows, mouth, crown
        const lookX = p === 3 ? cos(t * 8) * 0.12 : sin(t * 2.3) * 0.1;
        const lookY = p === 3 ? sin(t * 8) * 0.12 : cos(t * 3.1) * 0.06;
        for (let i = 0; i < 2; i++) {
          const s = i ? 1 : -1;
          pupils[i].position.x = s * 0.72 + lookX * (p === 3 ? s : 1);
          pupils[i].position.y = 3.46 + lookY;
          brows[i].position.y = 3.88 + (p === 2 ? 0.12 : p === 1 ? 0.08 * w : sin(t * 4) * 0.03);
          brows[i].rotation.z = -s * (p === 3 ? -0.3 : 0.18 + w * 0.16);
        }
        mouth.scale.set(
          1 + (p === 2 ? 0.25 : 0),
          p === 2 ? 1.55 : p === 3 ? 0.6 : 0.95 + abs(sin(t * 3)) * 0.35 + w * 0.35,
          1,
        );
        crown.rotation.y = t * (p === 2 ? 5 : 1.4);
        crown.rotation.z = p === 3 ? 0.36 + sin(t * 8) * 0.2 : sin(cyc) * 0.1;
      },
    };
  }

  // Creature 1: Ferocious barking mailbox with snapped jaws, red flag & mechanical dog legs
  const body = G(root, 0, 2.05, 0);

  // Upper arched mailbox skull
  const upper = G(body, 0, 0.96, -0.35);
  S(upper, '#2563eb', 0, 0.06, 0.35, 2.68, 1.24, 2.95);
  S(upper, '#3b82f6', 0, 0.66, 0.35, 2.68, 1.54, 2.98, 1);
  S(upper, '#1f1024', 0, -0.22, 1.72, 2.24, 0.96, 0.28);
  S(upper, '#facc15', 0, 0.16, -1.14, 2.3, 0.34, 0.12);

  // Ferocious eyes, slanted angry V-brows, snarling snout bolt & upper fangs
  const pupils = [],
    brows = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    S(upper, '#facc15', s * 0.68, 0.74, 1.62, 0.66, 0.64, 0.44, 1);
    pupils.push(S(upper, '#111827', s * 0.68, 0.72, 1.84, 0.24, 0.28, 0.18, 1));
    const b = S(upper, '#1e3a8a', s * 0.7, 1.08, 1.72, 0.88, 0.24, 0.28);
    b.rotation.z = s * 0.42;
    brows.push(b);
  }
  S(upper, '#ef4444', 0, 0.38, 1.88, 0.56, 0.34, 0.36, 1);
  for (let i = 0; i < 4; i++) {
    const tooth = S(upper, '#f8fafc', (i - 1.5) * 0.56, -0.58, 1.72, 0.34, 0.54, 0.34, 3);
    tooth.rotation.x = PI;
  }

  // Snapping lower mailbox jaw with fangs & wagging tongue
  const jaw = G(body, 0, 0.34, 0.24);
  S(jaw, '#1e3a8a', 0, -0.14, 0.68, 2.56, 0.34, 1.68);
  S(jaw, '#facc15', 0, -0.14, 1.58, 1.08, 0.28, 0.26);
  const tongue = G(jaw, 0, 0.08, 0.68);
  S(tongue, '#ef4444', 0, 0, 0.46, 0.92, 0.16, 1.08, 1);
  for (let i = 0; i < 4; i++) S(jaw, '#f8fafc', (i - 1.5) * 0.58, 0.22, 1.38, 0.32, 0.5, 0.32, 3);

  // Left appendage (+X): Red postal flag
  const left = G(upper, 1.46, 0.32, 0.52);
  S(left, '#cbd5e1', 0, 0, 0, 0.34, 0.44, 0.44, 1);
  S(left, '#ef4444', 0.24, 0.82, 0, 0.2, 1.72, 0.22);
  S(left, '#ef4444', 0.24, 1.44, 0.44, 0.22, 0.72, 1.02);

  // Right appendage (-X): Mechanical parcel-chomp arm holding chewed envelope
  const right = G(upper, -1.46, 0.18, 0.44);
  S(right, '#cbd5e1', 0, 0, 0, 0.34, 0.44, 0.44, 1);
  S(right, '#475569', -0.46, -0.08, 0.36, 0.82, 0.26, 0.34);
  const env = S(right, '#f8fafc', -0.84, -0.02, 0.72, 0.16, 0.64, 0.94);
  env.rotation.z = 0.25;

  // Crown / Accessory: Guard-dog collar siren & spiked mechanical ears
  const crown = G(upper, 0, 1.4, 0.35);
  const collar = S(crown, '#facc15', 0, 0.08, 0, 1.42, 1.42, 0.34, 2);
  collar.rotation.x = PI * 0.5;
  S(crown, '#ef4444', 0, 0.44, 0, 0.7, 0.7, 0.7, 1);
  const ears = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    const e = S(crown, '#1e3a8a', s * 0.88, 0.62, -0.05, 0.5, 1.24, 0.5, 3);
    e.rotation.z = -s * 0.32;
    ears.push(e);
  }

  // Wagging mechanical dog tail
  const tail = G(body, 0, 0.96, -1.52);
  const rod = S(tail, '#cbd5e1', 0, 0.34, -0.34, 0.2, 0.88, 0.2);
  rod.rotation.x = -0.68;
  S(tail, '#facc15', 0, 0.7, -0.64, 0.46, 0.46, 0.24, 1);

  // 4 Articulated mechanical dog legs (paws at y = 0)
  const hips = [],
    knees = [];
  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? 1 : -1,
      sz = i < 2 ? 1 : -1;
    const h = G(body, sx * 1.62, 0, sz * 1.0);
    S(h, '#475569', 0, -0.5, 0, 0.36, 1.04, 0.38);
    S(h, '#cbd5e1', 0, -1.0, 0, 0.5, 0.5, 0.5, 1);
    const k = G(h, 0, -1.0, 0);
    S(k, '#334155', 0, -0.46, 0.04, 0.28, 0.92, 0.32);
    S(k, '#facc15', 0, -0.89, 0.2, 0.68, 0.32, 0.88);
    hips.push(h);
    knees.push(k);
  }

  return {
    root,
    tick(t, phase, wind, broken) {
      const p = phase | 0,
        w = wind || 0,
        b = broken | 0;
      left.visible = !(b & 1);
      right.visible = !(b & 2);
      crown.visible = !(b & 4);

      const bark =
        p === 2
          ? abs(sin(t * 22))
          : p === 1
            ? 0.5 + w * 0.45 + sin(t * 18) * 0.08
            : 0.16 + max(0, sin(t * 5.2)) * 0.42 + w * 0.35;
      const crouch = p === 1 ? 0.45 + w * 0.5 : p === 3 ? 0.4 : w * 0.45;
      const trot = t * (p === 2 ? 13 : 7);

      // Chassis bounce, lunge & recoil
      body.position.y = 2.05 - crouch * 0.3 + (p === 2 ? bark * 0.26 : abs(sin(trot)) * 0.12);
      body.position.z = p === 2 ? 0.38 + bark * 0.18 : p === 3 ? -0.35 : -w * 0.28;
      body.rotation.x = p === 2 ? -0.16 + bark * 0.12 : p === 3 ? -0.28 + sin(t * 6) * 0.12 : crouch * 0.14;
      body.rotation.z = p === 3 ? sin(t * 5.5) * 0.22 : sin(trot) * 0.06;

      // Upper skull & snapping jaw choreography
      upper.rotation.x = p === 3 ? -0.22 : -bark * 0.34 - (p === 1 ? w * 0.16 : 0);
      jaw.rotation.x = p === 3 ? 0.72 + sin(t * 7) * 0.12 : 0.08 + bark * 0.88;
      jaw.rotation.z = p === 3 ? 0.18 : 0;

      // Floppy barking tongue
      tongue.rotation.y = sin(t * (p === 2 ? 26 : 10)) * 0.28;
      tongue.rotation.x = p === 3 ? 0.45 : 0.12 + bark * 0.24;
      tongue.scale.set(1, 1, p === 3 ? 1.25 : 0.82 + bark * 0.45);

      // Red flag & mechanical parcel-arm
      left.rotation.x =
        p === 3
          ? 1.35 + sin(t * 8) * 0.18
          : p === 2
            ? -0.35 + sin(t * 24) * 0.55
            : (1 - w) * 0.85 - (p === 1 ? 0.55 : sin(t * 6) * 0.25);
      left.rotation.z = -0.22 - (p === 2 ? 0.18 : w * 0.12);
      right.rotation.x = p === 2 ? -0.65 + sin(t * 18) * 0.45 : sin(trot) * 0.32 - w * 0.35;
      right.rotation.z = p === 3 ? 0.42 : 0.12 + w * 0.25;

      // Mechanical dog legs (diagonal trot + coiled crouch + barking pawing)
      for (let i = 0; i < 4; i++) {
        const front = i < 2,
          diag = i === 0 || i === 3 ? 0 : PI;
        const sw = sin(trot + diag);
        if (p === 2 && front) {
          hips[i].rotation.x = -0.85 + sin(t * 20 + i * PI) * 0.45;
          knees[i].rotation.x = 0.75 + sin(t * 20 + i * PI) * 0.35;
        } else {
          hips[i].rotation.x = -crouch * 0.55 + sw * (p === 3 ? 0.18 : 0.46);
          knees[i].rotation.x = crouch * 1.1 + max(0, sw) * 0.55;
        }
        hips[i].rotation.z = (i % 2 ? -1 : 1) * (0.08 + crouch * 0.12);
      }

      // Manic pupils, ears, siren crown & fast tail wag
      const jitter = p === 2 || w > 0.4 ? sin(t * 34) * 0.05 : 0;
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        pupils[i].position.x = s * 0.68 + jitter;
        pupils[i].position.y = 0.72 + (p === 3 ? sin(t * 9 + i) * 0.1 : cos(t * 19) * 0.03);
        brows[i].rotation.z = s * (p === 3 ? -0.18 : 0.42 + bark * 0.18);
        ears[i].rotation.z = -s * (0.32 + bark * 0.22 - (p === 3 ? 0.45 : 0));
      }
      crown.rotation.y = p === 2 ? t * 9 : t * (1.8 + w * 5);
      crown.rotation.z = p === 3 ? 0.34 : 0;
      tail.rotation.y = sin(t * (p === 2 ? 24 : p === 3 ? 4 : 13)) * (p === 3 ? 0.2 : 0.58);
      tail.rotation.x = p === 3 ? -0.45 : 0.18 + bark * 0.25;
    },
  };
}
