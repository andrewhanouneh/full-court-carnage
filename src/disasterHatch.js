import { group as G, shape as S } from './tour.js';

export function duo(parent, id) {
  const root = G(parent);
  const PI = Math.PI,
    H = PI * 0.5,
    sin = Math.sin,
    cos = Math.cos,
    max = Math.max;

  if (!id) {
    const legs = [],
      wingsIn = [],
      wingsOut = [],
      tail = [],
      pupils = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const lg = G(root, s * 0.78, 0.72, 0.18);
      S(lg, '#b51e1b', 0, -0.36, 0.08, 0.88, 0.72, 1.05, 1);
      for (let c = 0; c < 2; c++) {
        const cl = S(lg, '#ffe6a3', c ? 0.24 : -0.24, -0.56, 0.58, 0.24, 0.5, 0.24, 3);
        cl.rotation.x = 1.25;
      }
      legs.push(lg);
    }
    const hip = G(root, 0, 1.55, 0);
    S(hip, '#ff7714', 0, -0.15, -0.05, 2.75, 1.65, 2.55, 1);
    const rim = S(hip, '#ffd685', 0, 0.52, -0.05, 2.35, 2.15, 0.42, 2);
    rim.rotation.x = H;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.55;
      const sh = S(
        hip,
        i & 1 ? '#ff8e24' : '#ff6412',
        sin(a) * 1.18,
        0.68,
        cos(a) * 1.08 - 0.05,
        0.85,
        0.92,
        0.36,
        3,
      );
      sh.rotation.z = -sin(a) * 0.45;
      sh.rotation.x = cos(a) * 0.45;
    }
    const body = G(hip, 0, 0.95, 0.05);
    S(body, '#cf241c', 0, 0.15, -0.05, 2.1, 2.0, 1.95, 1);
    const belly = S(body, '#ffae14', 0, 0.05, 0.66, 1.48, 1.52, 0.9, 1);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const ar = S(body, '#de301e', s * 0.82, 0.15, 0.85, 0.36, 0.34, 0.72, 0);
      ar.rotation.y = s * 0.35;
      ar.rotation.x = 0.45;
    }
    let tp = hip;
    for (let i = 0; i < 3; i++) {
      const seg = G(tp, 0, i ? 0.12 : -0.1, i ? -0.68 : -1.15);
      if (i < 2) {
        S(seg, i ? '#d9321c' : '#a81c1c', 0, 0, -0.32, 0.86 - i * 0.24, 0.78 - i * 0.2, 0.84, 1);
      } else {
        const ft = S(seg, '#ffea33', 0, 0.22, -0.34, 0.56, 0.95, 0.56, 3);
        ft.rotation.x = -1.15;
      }
      tail.push(seg);
      tp = seg;
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const wIn = G(body, s * 0.9, 0.55, -0.32);
      const sp = S(wIn, '#2f162b', s * 0.54, 0.16, 0, 1.1, 0.22, 0.22, 0);
      sp.rotation.z = s * 0.22;
      const mb = S(wIn, '#ff5900', s * 0.54, -0.24, -0.05, 1.04, 0.92, 0.1, 0);
      mb.rotation.z = s * 0.15;
      const wOut = G(wIn, s * 1.02, 0.22, 0);
      const om = S(wOut, '#ffb703', s * 0.52, -0.12, -0.04, 1.25, 1.2, 0.12, 3);
      om.rotation.z = -s * H;
      const wc = S(wOut, '#fff0b3', s * 0.08, 0.34, 0.08, 0.18, 0.44, 0.18, 3);
      wc.rotation.z = -s * 0.4;
      wingsIn.push(wIn);
      wingsOut.push(wOut);
    }
    const head = G(body, 0, 1.25, 0.25);
    S(head, '#db281c', 0, 0.58, 0, 1.88, 1.56, 1.72, 1);
    S(head, '#ed3d22', 0, 0.46, 0.96, 1.44, 0.72, 1.12, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      S(head, '#ffdd22', s * 0.36, 0.72, 1.48, 0.24, 0.24, 0.22, 1);
      const sc = i ? 0.52 : 0.64;
      S(head, '#fffef5', s * 0.58, 0.94, 0.74, sc, sc, sc * 0.85, 1);
      pupils.push(S(head, '#140a17', s * 0.58, 0.94, 1.02, sc * 0.42, sc * 0.42, sc * 0.38, 1));
      const br = S(head, '#2f162b', s * 0.58, 1.28, 0.82, 0.62, 0.18, 0.24, 0);
      br.rotation.z = -s * (i ? 0.38 : 0.16);
    }
    const jaw = G(head, 0, 0.16, 0.45);
    S(jaw, '#b01c18', 0, -0.18, 0.52, 1.32, 0.38, 1.12, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const fg = S(jaw, '#fff7d6', s * 0.42, 0.14, 0.92, 0.22, 0.44, 0.22, 3);
      fg.rotation.x = 0.2;
    }
    const fire = G(head, 0, 0.2, 0.85);
    const fCore = S(fire, '#fff452', 0, 0, 0.48, 0.56, 1.05, 0.56, 3);
    fCore.rotation.x = H;
    const fOut = S(fire, '#ff4800', 0, 0, 0.64, 0.9, 1.45, 0.9, 3);
    fOut.rotation.x = H;
    const crown = G(head, 0, 1.28, -0.05);
    S(crown, '#ff7714', 0, 0.18, 0, 1.82, 0.98, 1.72, 1);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.3;
      const cs = S(crown, '#ff9c2a', sin(a) * 0.78, -0.18, cos(a) * 0.74, 0.56, 0.58, 0.26, 3);
      cs.rotation.x = PI - cos(a) * 0.35;
      cs.rotation.z = sin(a) * 0.35;
    }
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      const hn = S(crown, '#ffdf54', s * 0.62, 0.58, -0.12, 0.32, 0.76, 0.32, 3);
      hn.rotation.z = -s * 0.42;
      hn.rotation.x = -0.25;
    }

    return {
      root,
      tick(t, phase, wind, broken) {
        const p = phase | 0,
          w = wind || 0,
          b = broken | 0;
        wingsIn[0].visible = !(b & 1);
        wingsIn[1].visible = !(b & 2);
        crown.visible = !(b & 4);
        const spd = p === 3 ? 11 : p === 2 ? 8.5 : p === 1 ? 6.5 : 4.2;
        const bob = sin(t * spd);
        hip.position.y = 1.55 + bob * (0.08 + p * 0.03) - w * 0.22;
        hip.rotation.z = sin(t * spd * 0.5) * (p === 3 ? 0.22 : 0.08);
        hip.rotation.x = -w * 0.28 + (p === 2 ? 0.22 : 0);
        for (let i = 0; i < 2; i++) {
          const st = sin(t * spd + i * PI);
          legs[i].position.y = 0.72 + max(0, st) * (p === 1 ? 0.34 : 0.16);
          legs[i].rotation.x = -st * 0.28;
        }
        body.rotation.x = -w * 0.22 + (p === 2 ? 0.24 : 0) + bob * 0.06;
        const bf = 1 + w * 0.26 + sin(t * 14) * 0.05;
        belly.scale.set(1.48 * bf, 1.52 * bf, 0.9 * bf);
        const fSpd = spd + w * 9;
        for (let i = 0; i < 2; i++) {
          const s = i ? -1 : 1;
          const fl = sin(t * fSpd + (p === 3 ? i * 1.4 : 0));
          wingsIn[i].rotation.z = s * (0.18 + fl * (0.52 + w * 0.24));
          wingsIn[i].rotation.y = -s * (0.15 + w * 0.45);
          wingsOut[i].rotation.z = s * sin(t * fSpd - 0.85) * 0.55;
        }
        head.rotation.x = -0.08 - w * 0.32 + (p === 2 ? 0.28 : 0) + sin(t * spd * 0.5) * 0.08;
        head.rotation.y = sin(t * (p === 3 ? 9 : 2.3)) * (p === 3 ? 0.38 : 0.14);
        head.rotation.z = cos(t * (p === 3 ? 8 : 2.1)) * (p === 3 ? 0.24 : 0.08);
        jaw.rotation.x = 0.22 + (p === 2 ? 0.52 : 0) + w * 0.42 + max(0, sin(t * (spd + 4))) * 0.22;
        const flm = (0.35 + w * 0.85 + (p === 2 ? 1.15 : p === 3 ? 0.5 : 0)) * (0.82 + sin(t * 26) * 0.24);
        fire.scale.set(0.7 + flm * 0.4, 0.7 + flm * 0.4, flm);
        crown.rotation.z = sin(t * (spd + 3)) * (0.12 + w * 0.18);
        for (let i = 0; i < 2; i++) {
          const s = i ? -1 : 1;
          pupils[i].position.x = s * 0.58 + sin(t * (5 + i * 3)) * 0.09;
          pupils[i].position.y = 0.94 + cos(t * (6 + i * 2)) * 0.08;
        }
        for (let i = 0; i < 3; i++) {
          tail[i].rotation.y = sin(t * (spd + 1.5) - i * 0.75) * (0.28 + w * 0.18);
          tail[i].rotation.x = 0.15 + cos(t * spd - i * 0.6) * 0.12;
        }
      },
    };
  }

  const legs = [],
    arms = [],
    tail = [],
    ears = [],
    pupils = [],
    whisk = [];
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const lg = G(root, s * 0.84, 0.9, 0);
    S(lg, '#1f6bff', 0, -0.62, 0.18, 0.95, 0.56, 1.32, 0);
    S(lg, '#eef2fa', 0, -0.08, 0, 0.82, 0.95, 0.82, 1);
    legs.push(lg);
  }
  const torso = G(root, 0, 2.0, 0);
  S(torso, '#f2f5fc', 0, 0.05, 0, 2.65, 2.22, 2.15, 1);
  const col = S(torso, '#ff5a1f', 0, 1.0, 0.02, 1.92, 1.82, 0.34, 2);
  col.rotation.x = H;
  S(torso, '#1f6bff', 0, 0.12, 1.06, 1.05, 0.82, 0.34, 0);
  const btn = S(torso, '#7dff3a', 0.22, 0.18, 1.24, 0.32, 0.32, 0.18, 1);
  S(torso, '#cfd8e8', 0, 0.18, -1.16, 1.48, 1.42, 0.62, 0);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const ar = G(torso, s * 1.38, 0.42, 0.12);
    S(ar, '#eef2fa', s * 0.45, -0.12, 0.12, 1.15, 0.68, 0.68, 1);
    const cf = S(ar, '#ff5a1f', s * 0.92, -0.18, 0.24, 0.56, 0.56, 0.22, 2);
    cf.rotation.y = H;
    S(ar, '#1f6bff', s * 1.22, -0.2, 0.34, 0.72, 0.68, 0.78, 1);
    arms.push(ar);
  }
  let tp = torso;
  for (let i = 0; i < 4; i++) {
    const seg = G(tp, 0, i ? 0.18 : -0.58, i ? -0.58 : -1.05);
    if (i < 3) {
      S(seg, i & 1 ? '#ff96ba' : '#ff699e', 0, 0, -0.28, 0.48 - i * 0.09, 0.48 - i * 0.09, 0.72, 1);
    } else {
      const tip = S(seg, '#ff96ba', 0, 0.08, -0.28, 0.26, 0.68, 0.26, 3);
      tip.rotation.x = -1.25;
    }
    tail.push(seg);
    tp = seg;
  }
  const head = G(torso, 0, 1.22, 0.15);
  S(head, '#ffcf1c', 0, 0.72, 0, 2.15, 1.75, 1.92, 1);
  S(head, '#d97700', -0.78, 0.72, 0.62, 0.48, 0.44, 0.22, 1);
  S(head, '#d97700', 0.66, 1.24, 0.56, 0.38, 0.36, 0.2, 1);
  const snt = S(head, '#ffbc14', 0, 0.52, 1.22, 1.18, 1.32, 1.05, 3);
  snt.rotation.x = H;
  const nose = S(head, '#ff4586', 0, 0.56, 1.92, 0.54, 0.46, 0.52, 1);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const tth = S(head, '#fff6c2', s * 0.2, 0.12, 1.48, 0.3, 0.56, 0.16, 0);
    tth.rotation.x = 0.12;
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const sc = i ? 0.68 : 0.52;
    S(head, '#fffde6', s * 0.58, 1.02, 0.78, sc, sc, sc * 0.85, 1);
    pupils.push(S(head, '#1a0b1f', s * 0.56, 1.02, 1.08, sc * 0.36, sc * 0.36, sc * 0.36, 1));
    const br = S(head, '#c96b00', s * 0.58, 1.38, 0.82, 0.66, 0.2, 0.26, 0);
    br.rotation.z = s * (i ? 0.35 : -0.22);
  }
  const jaw = G(head, 0, 0.18, 0.55);
  S(jaw, '#e69f00', 0, -0.22, 0.48, 1.15, 0.38, 0.98, 0);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    S(jaw, '#fff6c2', s * 0.16, 0.06, 0.84, 0.24, 0.4, 0.14, 0);
  }
  S(jaw, '#ff4586', 0, 0.02, 0.52, 0.52, 0.22, 0.58, 1);
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? 1 : -1,
      k = i & 1;
    const wg = G(head, s * 0.46, 0.44 + k * 0.18, 1.45);
    const wm = S(wg, '#1e1b2e', s * 0.56, 0, 0, 1.15, 0.07, 0.07, 0);
    wm.rotation.z = s * (k ? 0.22 : -0.18);
    wm.rotation.y = -s * 0.25;
    whisk.push(wg);
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const er = G(head, s * 1.15, 1.18, -0.08);
    S(er, '#ffcc1a', s * 0.82, 0.35, 0, 1.72, 1.72, 0.32, 1);
    S(er, '#ff73a5', s * 0.82, 0.35, 0.12, 1.14, 1.14, 0.22, 1);
    er.rotation.y = -s * 0.22;
    ears.push(er);
  }
  const crown = G(head, 0, 1.5, 0.05);
  const vis = S(crown, '#6be8ff', 0, 0.02, 0.12, 2.02, 1.92, 0.24, 2);
  vis.rotation.x = 1.28;
  S(crown, '#ff5a1f', 0, 0.34, -0.05, 1.05, 0.42, 0.98, 1);
  const ant = S(crown, '#cbd5e1', 0.1, 0.78, -0.05, 0.14, 0.76, 0.14, 0);
  ant.rotation.z = -0.18;
  const beacon = S(crown, '#7dff3a', 0.18, 1.16, -0.05, 0.36, 0.36, 0.36, 1);

  return {
    root,
    tick(t, phase, wind, broken) {
      const p = phase | 0,
        w = wind || 0,
        b = broken | 0;
      arms[0].visible = !(b & 1);
      arms[1].visible = !(b & 2);
      crown.visible = !(b & 4);
      const spd = p === 3 ? 10 : p === 2 ? 8 : p === 1 ? 6.5 : 3.8;
      const bob = sin(t * spd);
      torso.position.y = 2.0 + bob * (0.1 + p * 0.03) - w * 0.28;
      torso.rotation.x = -w * 0.25 + (p === 2 ? 0.26 : 0) + bob * 0.06;
      torso.rotation.z = sin(t * spd * 0.5) * (p === 3 ? 0.24 : 0.08);
      for (let i = 0; i < 2; i++) {
        const st = sin(t * spd + i * PI);
        legs[i].position.y = 0.9 + max(0, st) * (p === 1 ? 0.36 : 0.18);
        legs[i].rotation.x = -st * 0.3;
      }
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1;
        arms[i].rotation.z = s * (-0.25 + w * 0.95 + sin(t * spd + i * PI) * 0.32);
        arms[i].rotation.x = (p === 2 ? -0.65 : 0) - w * 0.45 + cos(t * spd + i * PI) * 0.28;
      }
      head.rotation.y = sin(t * (p === 3 ? 8.5 : 2.6)) * (p === 3 ? 0.36 : 0.16);
      head.rotation.x = -w * 0.26 + (p === 2 ? 0.22 : 0) + bob * 0.08;
      jaw.rotation.x =
        (p === 2 ? 0.42 : 0.18) + w * 0.45 + max(0, sin(t * (p === 2 ? 22 : 11))) * (p === 2 ? 0.46 : 0.28);
      nose.position.y = 0.56 + sin(t * 19) * 0.06;
      const bs = 0.32 + sin(t * (12 + w * 14)) * 0.07;
      btn.scale.set(bs, bs, 0.18);
      beacon.scale.set(bs * 1.15, bs * 1.15, bs * 1.15);
      crown.rotation.z = sin(t * (spd + 4)) * (0.08 + w * 0.2);
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1;
        ears[i].rotation.z = s * (-0.12 - w * 0.35 + sin(t * (spd + 2 + i)) * 0.26);
        ears[i].rotation.y = -s * (0.22 + w * 0.32);
        pupils[i].position.x = s * 0.56 + sin(t * (p === 3 ? 11 : 4) * s) * 0.1;
        pupils[i].position.y = 1.02 + cos(t * (p === 3 ? 9 : 3.5) + i * 2) * 0.09;
      }
      for (let i = 0; i < 4; i++) {
        const s = i < 2 ? 1 : -1;
        whisk[i].rotation.z = s * sin(t * (16 + i * 2)) * (0.14 + w * 0.16);
      }
      for (let i = 0; i < 4; i++) {
        tail[i].rotation.y = sin(t * (spd + 2) - i * 0.72) * (0.34 + w * 0.18);
        tail[i].rotation.x = 0.26 + cos(t * spd - i * 0.65) * 0.16;
      }
    },
  };
}
