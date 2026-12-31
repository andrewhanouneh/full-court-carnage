const HPI = Math.PI / 2;
const PAL = {
  white: '#fff7ea',
  foil: '#f0e9df',
  gold: '#ffd23f',
  amber: '#e8a225',
  mint: '#3ee0b5',
  aqua: '#62f5dc',
  pink: '#ff82ba',
  berry: '#be2a6e',
  plum: '#261436',
};

const clamp = (v, lo, hi) => (Number.isFinite(v) ? (v < lo ? lo : v > hi ? hi : v) : lo);
const rot = (o, x = 0, y = 0, z = 0) => ((o.rotation.x = x), (o.rotation.y = y), (o.rotation.z = z), o);
const bounce = (a) => Math.abs(Math.sin(a));
const spring = (a) => Math.sin(a) + 0.22 * Math.sin(3 * a);

const PILOTS = [
  // 0: Mechanic — spinning hex nut beanie & giant back spanner (13 meshes)
  (G, B, head, body) => {
    const hub = G(head, 0, 0.54, -0.02);
    B(hub, PAL.plum, 0, 0.12, 0, 0.22, 0.24, 0.22, 0);
    B(hub, PAL.white, 0, 0.26, 0, 0.24, 0.1, 0.24, 1);

    const spin = G(hub, 0, 0.12, 0);
    rot(B(spin, PAL.gold, 0, 0, 0, 0.62, 0.62, 0.2, 2), HPI);
    B(spin, PAL.gold, 0, 0, 0, 0.72, 0.18, 0.3, 0);
    rot(B(spin, PAL.gold, 0, 0, 0, 0.72, 0.18, 0.3, 0), 0, Math.PI / 3);
    rot(B(spin, PAL.gold, 0, 0, 0, 0.72, 0.18, 0.3, 0), 0, -Math.PI / 3);

    const wrench = G(body, 0, 0.04, -0.44);
    B(wrench, PAL.white, 0, 0, 0, 0.2, 1.0, 0.1, 0);
    B(wrench, PAL.berry, 0, -0.14, -0.01, 0.24, 0.4, 0.13, 0);
    B(wrench, PAL.white, 0, 0.48, 0, 0.46, 0.16, 0.11, 0);
    B(wrench, PAL.white, -0.16, 0.62, 0, 0.14, 0.24, 0.11, 0);
    B(wrench, PAL.white, 0.16, 0.62, 0, 0.14, 0.24, 0.11, 0);
    B(wrench, PAL.gold, 0, -0.53, 0, 0.34, 0.34, 0.1, 2);
    B(body, PAL.mint, 0, 0.05, -0.37, 0.62, 0.14, 0.08, 0);

    return (t, sp, ch, on) => {
      spin.rotation.y = on * (t * (2.6 + sp * 7.4) + ch * spring(t * 10) * 0.9);
      spin.position.y = 0.12 + on * (ch * 0.1 * bounce(t * 8.5) + sp * 0.02 * bounce(t * 6));
      wrench.rotation.z =
        -0.52 + on * (spring(t * (3.2 + sp * 5.2)) * (0.05 + sp * 0.09) + ch * spring(t * 11) * 0.22);
      wrench.position.y = 0.04 + on * ch * 0.06 * bounce(t * 8.5);
    };
  },

  // 1: Playmaker — royal pickle crown & pickle-crest pennant cape (13 meshes)
  (G, B, head, body) => {
    const crown = G(head, 0, 0.52, -0.02);
    rot(B(crown, PAL.gold, 0, 0.05, 0, 0.76, 0.76, 0.14, 2), HPI);
    B(crown, PAL.berry, 0, 0.1, 0, 0.6, 0.22, 0.6, 1);
    B(crown, PAL.mint, 0, 0.34, -0.02, 0.22, 0.52, 0.22, 1);
    B(crown, PAL.gold, 0, 0.62, -0.02, 0.13, 0.13, 0.13, 1);
    rot(B(crown, PAL.mint, -0.32, 0.24, -0.02, 0.18, 0.4, 0.18, 1), 0, 0, 0.32);
    rot(B(crown, PAL.mint, 0.32, 0.24, -0.02, 0.18, 0.4, 0.18, 1), 0, 0, -0.32);
    rot(B(crown, PAL.mint, 0, 0.24, -0.32, 0.18, 0.4, 0.18, 1), -0.28);
    B(crown, PAL.pink, 0, 0.06, -0.38, 0.14, 0.14, 0.1, 1);
    B(crown, PAL.aqua, 0.09, 0.38, -0.1, 0.09, 0.09, 0.09, 1);

    const cape = G(body, 0, 0.36, -0.36);
    B(cape, PAL.berry, 0, -0.34, -0.06, 0.72, 0.66, 0.06, 0);
    B(cape, PAL.gold, 0, -0.66, -0.06, 0.76, 0.1, 0.08, 0);
    B(cape, PAL.mint, 0, -0.3, -0.11, 0.2, 0.38, 0.09, 1);
    B(body, PAL.gold, 0, 0.38, -0.37, 0.56, 0.11, 0.1, 0);

    return (t, sp, ch, on) => {
      crown.position.y = 0.52 + on * (ch * 0.07 * bounce(t * 8) + sp * 0.02 * bounce(t * 6.5));
      crown.rotation.z =
        on * (spring(t * (2.6 + sp * 4.5)) * (0.04 + sp * 0.06) + ch * Math.sin(t * 11) * 0.1);
      crown.rotation.x = on * (-sp * 0.08);
      crown.rotation.y = on * (ch * Math.sin(t * 5.5) * 0.26);
      cape.rotation.x =
        0.12 + on * (sp * 0.62 + spring(t * (4 + sp * 6)) * (0.05 + sp * 0.11) + ch * 0.22 * bounce(t * 9));
      cape.rotation.z = on * (Math.sin(t * (3.1 + sp * 4)) * (0.04 + sp * 0.06));
    };
  },

  // 2: Shooter — scanning little periscope & compact twin air-tank pack (13 meshes)
  (G, B, head, body) => {
    rot(B(head, PAL.plum, 0, 0.53, -0.04, 0.5, 0.5, 0.13, 2), HPI);
    const scope = G(head, 0, 0.56, -0.04);
    B(scope, PAL.white, 0, 0.26, 0, 0.17, 0.52, 0.17, 0);
    rot(B(scope, PAL.gold, 0, 0.22, 0, 0.24, 0.24, 0.08, 2), HPI);
    B(scope, PAL.plum, 0, 0.54, 0.06, 0.24, 0.22, 0.32, 0);
    B(scope, PAL.gold, 0, 0.54, 0.23, 0.2, 0.2, 0.07, 2);
    B(scope, PAL.aqua, 0, 0.54, 0.24, 0.14, 0.14, 0.09, 1);
    B(scope, PAL.berry, 0, 0.54, -0.13, 0.16, 0.15, 0.12, 1);
    B(scope, PAL.gold, 0.17, 0.42, 0, 0.18, 0.06, 0.06, 0);

    const pack = G(body, 0, 0.02, -0.44);
    B(pack, PAL.gold, -0.18, 0, 0, 0.26, 0.66, 0.26, 1);
    B(pack, PAL.gold, 0.18, 0, 0, 0.26, 0.66, 0.26, 1);
    B(pack, PAL.plum, 0, 0.02, -0.02, 0.68, 0.16, 0.3, 0);
    B(pack, PAL.pink, 0, 0.22, -0.14, 0.18, 0.18, 0.08, 2);
    const valve = G(pack, 0, 0.37, 0);
    rot(B(valve, PAL.mint, 0, 0, 0, 0.22, 0.22, 0.07, 2), HPI);

    return (t, sp, ch, on) => {
      scope.position.y = 0.56 + on * (ch * 0.08 * bounce(t * 7.5) + sp * 0.02 * Math.sin(t * 6));
      scope.rotation.y = on * (spring(t * (1.7 + sp * 2.1)) * (0.55 + ch * 0.35));
      scope.rotation.x = on * (sp * 0.1 - ch * 0.08 * bounce(t * 7.5));
      valve.rotation.y = on * (t * (1.8 + sp * 5.5) + ch * 3.5 * Math.sin(t * 6));
      pack.position.y = 0.02 + on * (sp * 0.025 * Math.sin(t * 8) + ch * 0.04 * bounce(t * 7.5));
    };
  },

  // 3: Rescue Medic — waffle beret with dripping berry syrup, aqua beacon & aid kit (13 meshes)
  (G, B, head, body) => {
    const waffle = G(head, 0, 0.56, -0.04);
    B(waffle, PAL.gold, 0, 0.06, 0, 0.74, 0.15, 0.74, 0);
    B(waffle, PAL.amber, 0, 0.14, 0, 0.7, 0.05, 0.11, 0);
    B(waffle, PAL.amber, 0, 0.14, 0, 0.11, 0.05, 0.7, 0);
    rot(B(waffle, PAL.white, -0.16, 0.2, -0.1, 0.22, 0.09, 0.22, 0), 0, 0.35);

    const beacon = G(waffle, 0.1, 0.22, -0.02);
    B(beacon, PAL.aqua, 0, 0.1, 0, 0.26, 0.26, 0.26, 1);
    rot(B(beacon, PAL.white, 0, 0.02, 0, 0.32, 0.32, 0.07, 2), HPI);

    B(waffle, PAL.berry, 0, 0.07, -0.34, 0.54, 0.09, 0.18, 1);
    const dripL = G(waffle, -0.16, 0.04, -0.39);
    B(dripL, PAL.berry, 0, -0.12, 0, 0.12, 0.24, 0.12, 1);
    const dripR = G(waffle, 0.14, 0.04, -0.39);
    B(dripR, PAL.berry, 0, -0.14, 0, 0.13, 0.28, 0.13, 1);

    const med = G(body, 0, 0.02, -0.44);
    B(med, PAL.white, 0, 0, 0, 0.68, 0.56, 0.22, 0);
    B(med, PAL.aqua, 0, 0.02, -0.12, 0.34, 0.11, 0.05, 0);
    B(med, PAL.aqua, 0, 0.02, -0.12, 0.11, 0.34, 0.05, 0);
    B(med, PAL.pink, 0.22, 0.34, 0, 0.14, 0.16, 0.14, 3);

    return (t, sp, ch, on) => {
      const pulse = on * (0.07 * bounce(t * (3.8 + sp * 3)) + ch * 0.1 * bounce(t * 10));
      waffle.position.y = 0.56 + on * (ch * 0.07 * bounce(t * 8.5) + sp * 0.015 * bounce(t * 6));
      waffle.rotation.x = -0.08 + on * (-sp * 0.06);
      waffle.rotation.z =
        on * (spring(t * (2.8 + sp * 4.2)) * (0.04 + sp * 0.05) + ch * Math.sin(t * 10) * 0.09);
      beacon.scale.x = beacon.scale.y = beacon.scale.z = 1 + pulse;
      beacon.rotation.y = on * t * (4.5 + sp * 5 + ch * 6);
      dripL.scale.y = 1 + on * (0.28 * bounce(t * (2.4 + sp * 2.2)) + ch * 0.14);
      dripR.scale.y = 1 + on * (0.3 * bounce(t * (2.4 + sp * 2.2) + 1.1) + ch * 0.14);
      med.rotation.z = on * (Math.sin(t * (3.2 + sp * 5)) * (0.03 + sp * 0.06) + ch * Math.sin(t * 10) * 0.1);
    };
  },

  // 4: Defender — baked potato in crinkled foil & foil back carapace (13 meshes)
  (G, B, head, body) => {
    const spud = G(head, 0, 0.55, -0.02);
    const foilL = G(spud, -0.32, 0.12, 0);
    B(foilL, PAL.foil, 0, 0, 0, 0.22, 0.4, 0.58, 0);
    const foilR = G(spud, 0.32, 0.12, 0);
    B(foilR, PAL.foil, 0, 0, 0, 0.22, 0.4, 0.58, 0);
    B(spud, PAL.foil, 0, 0.16, -0.32, 0.52, 0.38, 0.2, 3);
    B(spud, PAL.amber, 0, 0.18, 0, 0.62, 0.38, 0.52, 1);

    const top = G(spud, 0, 0.36, 0);
    B(top, PAL.white, 0, 0.06, 0, 0.36, 0.22, 0.32, 1);
    rot(B(top, PAL.gold, 0.07, 0.17, 0.04, 0.18, 0.11, 0.18, 0), 0, 0.4);
    rot(B(top, PAL.mint, -0.13, 0.16, -0.05, 0.06, 0.22, 0.06, 0), 0, 0, 0.42);
    rot(B(top, PAL.mint, 0.15, 0.15, -0.09, 0.06, 0.2, 0.06, 0), 0, 0, -0.46);
    B(top, PAL.pink, -0.06, 0.18, -0.1, 0.09, 0.08, 0.09, 1);

    const back = G(body, 0, 0, -0.42);
    B(back, PAL.foil, 0, 0, 0, 0.84, 0.78, 0.16, 0);
    rot(B(back, PAL.white, -0.34, 0.1, -0.08, 0.3, 0.54, 0.12, 0), 0, -0.32);
    rot(B(back, PAL.white, 0.34, 0.1, -0.08, 0.3, 0.54, 0.12, 0), 0, 0.32);
    B(back, PAL.plum, 0, -0.12, -0.1, 0.86, 0.12, 0.1, 0);

    return (t, sp, ch, on) => {
      const flex = on * (sp * 0.1 + 0.05 * Math.sin(t * (3.5 + sp * 4)) + ch * 0.12 * bounce(t * 9));
      spud.position.y = 0.55 + on * (ch * 0.07 * bounce(t * 8) + sp * 0.015 * bounce(t * 5.5));
      spud.rotation.z = on * (spring(t * (2.5 + sp * 4)) * (0.03 + sp * 0.05) + ch * Math.sin(t * 10) * 0.1);
      foilL.rotation.z = 0.44 + flex;
      foilR.rotation.z = -0.44 - flex;
      top.position.y = 0.36 + on * (0.02 * bounce(t * (4 + sp * 4)) + ch * 0.05 * bounce(t * 9));
      top.rotation.z =
        on * (spring(t * (4.2 + sp * 4.5)) * (0.05 + sp * 0.06) + ch * Math.sin(t * 12) * 0.12);
      top.scale.y = 1 + on * (0.05 * Math.sin(t * 6) + ch * 0.12 * bounce(t * 9));
      back.position.y = on * (ch * 0.05 * bounce(t * 8));
      back.rotation.z = on * (Math.sin(t * (3 + sp * 4.5)) * (0.02 + sp * 0.04));
    };
  },

  // 5: Astronomer — orbiting ringed planet & cosmic star-chart cape (13 meshes)
  (G, B, head, body) => {
    rot(B(head, PAL.plum, 0, 0.52, -0.02, 0.76, 0.76, 0.11, 2), HPI);
    B(head, PAL.gold, 0, 0.63, -0.04, 0.06, 0.22, 0.06, 0);

    const planet = G(head, 0, 0.85, -0.04);
    B(planet, PAL.berry, 0, 0, 0, 0.44, 0.44, 0.44, 1);
    rot(B(planet, PAL.pink, 0, 0.02, 0, 0.46, 0.46, 0.07, 2), HPI);
    rot(B(planet, PAL.gold, 0, 0, 0, 0.96, 0.96, 0.07, 2), HPI);
    rot(B(planet, PAL.white, 0, 0, 0, 1.1, 1.1, 0.04, 2), HPI);
    const orbit = G(planet, 0, 0, 0);
    B(orbit, PAL.mint, 0.58, 0.03, 0, 0.14, 0.14, 0.14, 1);

    const cape = G(body, 0, 0.32, -0.37);
    B(cape, PAL.plum, 0, -0.34, -0.06, 0.78, 0.72, 0.07, 0);
    B(cape, PAL.gold, 0, -0.32, -0.11, 0.44, 0.44, 0.05, 2);
    B(cape, PAL.white, -0.22, -0.16, -0.11, 0.1, 0.1, 0.06, 1);
    B(cape, PAL.pink, 0.22, -0.46, -0.11, 0.11, 0.11, 0.06, 1);
    B(cape, PAL.mint, -0.18, -0.52, -0.11, 0.09, 0.09, 0.06, 1);
    B(body, PAL.gold, 0, 0.36, -0.37, 0.6, 0.1, 0.09, 0);

    return (t, sp, ch, on) => {
      planet.position.y = 0.85 + on * (0.03 * Math.sin(t * 2.6) + ch * 0.06 * bounce(t * 7.5));
      planet.rotation.z = 0.26 + on * (0.06 * Math.sin(t * (1.8 + sp * 2.4)) + ch * 0.08 * Math.sin(t * 8));
      planet.rotation.x = 0.16 + on * (-sp * 0.08 + 0.04 * Math.sin(t * 2.1));
      orbit.rotation.y = on * (t * (2.2 + sp * 5.8 + ch * 3.0));
      cape.rotation.x =
        0.1 + on * (sp * 0.58 + spring(t * (3.6 + sp * 5.5)) * (0.05 + sp * 0.1) + ch * 0.2 * bounce(t * 8));
    };
  },

  // 6: Runner — paper aeroplane crest & swept origami back wings (13 meshes)
  (G, B, head, body) => {
    B(head, PAL.gold, 0, 0.53, -0.04, 0.54, 0.09, 0.12, 0);
    const dart = G(head, 0, 0.73, -0.02);
    rot(B(dart, PAL.white, 0, 0, 0.08, 0.22, 0.6, 0.14, 3), HPI);
    rot(B(dart, PAL.white, -0.2, 0.02, -0.06, 0.4, 0.05, 0.44, 0), 0, -0.26, -0.16);
    rot(B(dart, PAL.white, 0.2, 0.02, -0.06, 0.4, 0.05, 0.44, 0), 0, 0.26, 0.16);
    B(dart, PAL.pink, 0, -0.07, -0.04, 0.06, 0.15, 0.48, 0);

    const wingL = G(body, -0.12, 0.1, -0.4);
    rot(B(wingL, PAL.white, -0.46, 0.04, -0.14, 0.9, 0.06, 0.5, 0), 0, -0.36, -0.14);
    rot(B(wingL, PAL.mint, -0.82, 0.14, -0.28, 0.22, 0.16, 0.34, 0), 0, -0.36, -0.7);
    rot(B(wingL, PAL.pink, -0.44, 0.08, -0.12, 0.76, 0.03, 0.1, 0), 0, -0.36, -0.14);

    const wingR = G(body, 0.12, 0.1, -0.4);
    rot(B(wingR, PAL.white, 0.46, 0.04, -0.14, 0.9, 0.06, 0.5, 0), 0, 0.36, 0.14);
    rot(B(wingR, PAL.mint, 0.82, 0.14, -0.28, 0.22, 0.16, 0.34, 0), 0, 0.36, 0.7);
    rot(B(wingR, PAL.pink, 0.44, 0.08, -0.12, 0.76, 0.03, 0.1, 0), 0, 0.36, 0.14);

    B(body, PAL.white, 0, 0.06, -0.48, 0.08, 0.72, 0.34, 0);
    B(body, PAL.gold, 0, 0.3, -0.58, 0.14, 0.22, 0.08, 2);

    return (t, sp, ch, on) => {
      const sweep = on * (sp * 0.22 + 0.04 * Math.sin(t * (5 + sp * 7)));
      const flap = on * (0.06 * Math.sin(t * (4 + sp * 6)) + ch * 0.3 * spring(t * 10));
      dart.position.y = 0.73 + on * (ch * 0.09 * bounce(t * 9) + sp * 0.025 * Math.sin(t * 7));
      dart.rotation.z = on * (spring(t * (3.2 + sp * 5)) * (0.06 + sp * 0.08) + ch * Math.sin(t * 11) * 0.14);
      dart.rotation.x = on * (-sp * 0.1 - ch * 0.12 * bounce(t * 9));
      wingL.rotation.y = -sweep;
      wingR.rotation.y = sweep;
      wingL.rotation.z = -flap;
      wingR.rotation.z = flap;
    };
  },

  // 7: Scout — bouncy turnip leaves & slung brass telescope (13 meshes)
  (G, B, head, body) => {
    const turnip = G(head, 0, 0.5, -0.02);
    B(turnip, PAL.pink, 0, 0.05, 0, 0.6, 0.2, 0.6, 1);
    rot(B(turnip, PAL.white, 0, 0.01, 0, 0.62, 0.62, 0.09, 2), HPI);

    const leafC = G(turnip, 0, 0.13, 0);
    B(leafC, PAL.mint, 0, 0.29, 0, 0.26, 0.54, 0.08, 1);
    B(leafC, PAL.gold, 0, 0.18, -0.04, 0.05, 0.3, 0.05, 0);

    const leafL = G(turnip, -0.13, 0.11, -0.02);
    B(leafL, PAL.mint, 0, 0.26, 0, 0.24, 0.48, 0.08, 1);

    const leafR = G(turnip, 0.13, 0.11, -0.02);
    B(leafR, PAL.mint, 0, 0.26, 0, 0.24, 0.48, 0.08, 1);

    const leafB = G(turnip, 0, 0.11, -0.13);
    B(leafB, PAL.aqua, 0, 0.24, 0, 0.24, 0.44, 0.08, 1);

    const tele = G(body, 0, 0.04, -0.45);
    B(tele, PAL.plum, 0, -0.04, 0, 0.24, 0.52, 0.24, 1);
    const draw = G(tele, 0, 0.26, 0);
    B(draw, PAL.gold, 0, 0, 0, 0.19, 0.36, 0.19, 0);
    rot(B(draw, PAL.gold, 0, 0.19, 0, 0.28, 0.28, 0.08, 2), HPI);
    B(draw, PAL.aqua, 0, 0.21, 0, 0.21, 0.07, 0.21, 1);
    rot(B(tele, PAL.gold, 0, -0.36, 0, 0.16, 0.22, 0.16, 3), Math.PI);
    rot(B(body, PAL.berry, 0, 0.04, -0.37, 0.11, 0.8, 0.08, 0), 0, 0, -0.56);

    return (t, sp, ch, on) => {
      const sway = on * (spring(t * (3.4 + sp * 5.2)) * (0.06 + sp * 0.1) + ch * 0.14 * bounce(t * 9));
      const wind = on * (-sp * 0.22);
      turnip.position.y = 0.5 + on * (ch * 0.06 * bounce(t * 8.5));
      leafC.rotation.x = wind + on * (0.05 * Math.sin(t * 4.5));
      leafC.rotation.z = on * (spring(t * (3.1 + sp * 4.5)) * (0.05 + sp * 0.07));
      leafL.rotation.z = 0.56 + sway;
      leafL.rotation.x = wind;
      leafR.rotation.z = -0.56 - sway;
      leafR.rotation.x = wind;
      leafB.rotation.x =
        -0.5 - on * (sp * 0.14 + 0.07 * Math.sin(t * (3.8 + sp * 4.5)) + ch * 0.14 * bounce(t * 9));
      tele.rotation.z =
        -0.56 + on * (spring(t * (3.2 + sp * 4.8)) * (0.04 + sp * 0.07) + ch * Math.sin(t * 10) * 0.14);
      draw.position.y = 0.26 + on * (ch * 0.09 * bounce(t * 8));
    };
  },
];

export function outfit(G, B, head, body, id) {
  const slot = ((Math.trunc(Number.isFinite(id) ? id : 0) % 8) + 8) % 8;
  const update = PILOTS[slot](G, B, head, body);

  const tick = (t = 0, speed = 0, cheer = 0, still = false) => {
    if (still) {
      update(0, 0, 0, 0);
      return;
    }
    const time = Number.isFinite(t) ? t : 0;
    const sp = clamp(speed, 0, 22) / 22;
    const ch = clamp(cheer, 0, 1);
    update(time, sp, ch, 1);
  };

  tick(0, 0, 0, true);
  return tick;
}
