export function washer(k, parent) {
  const RED = '#e0282f';
  const RED_DARK = '#961720';
  const TEAL = '#159c9e';
  const TEAL_DARK = '#0c525e';
  const CHROME = '#dce6f0';
  const STEEL = '#75899c';
  const RUBBER = '#263040';
  const DARK = '#171d29';
  const WHITE = '#f6fbff';
  const FOAM = '#d4f6ff';
  const WATER = '#3ce3ff';
  const YELLOW = '#ffd026';
  const ORANGE = '#ff6a1a';
  const halfPi = Math.PI * 0.5;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  const root = k.group(parent);

  for (const sx of [-1.36, 1.36]) {
    for (const sz of [-0.76, 0.76]) {
      k.tube(root, RUBBER, sx, 0.07, sz, 0.36, 0.14, 0.36);
    }
  }

  const bodyPivot = k.group(root, 0, 0.14, 0);
  k.box(bodyPivot, STEEL, 0, 0.03, 0, 3.24, 0.1, 1.9);
  k.box(bodyPivot, TEAL, 0, 1.04, -0.92, 3.4, 1.92, 0.24);
  k.box(bodyPivot, RED, -1.56, 1.04, 0.08, 0.28, 1.92, 1.76);
  k.box(bodyPivot, RED, 1.56, 1.04, 0.08, 0.28, 1.92, 1.76);
  k.box(bodyPivot, TEAL_DARK, 0, 0.14, 0.08, 2.84, 0.14, 1.74);
  k.box(bodyPivot, RED, 0, 1.72, -0.01, 3.42, 0.52, 2.06);
  k.box(bodyPivot, CHROME, 0, 2.02, -0.01, 3.48, 0.08, 2.1);
  k.box(bodyPivot, TEAL, 0, 1.74, 1.05, 3.08, 0.34, 0.08);
  for (const sx of [-1.72, 1.72]) {
    k.box(bodyPivot, CHROME, sx, 1.02, 0.04, 0.06, 0.2, 1.78);
    k.box(bodyPivot, RUBBER, sx * 0.79, 0.84, 0.88, 0.1, 1.12, 0.16);
  }
  k.box(bodyPivot, CHROME, 0, 1.48, 1.04, 3.12, 0.1, 0.12);
  const cycleDial = k.tube(bodyPivot, CHROME, -1.16, 1.74, 1.12, 0.22, 0.08, 0.22);
  cycleDial.rotation.set(halfPi, 0, 0);
  const lampWash = k.box(bodyPivot, YELLOW, 0.92, 1.74, 1.11, 0.18, 0.14, 0.06);
  const lampFull = k.box(bodyPivot, ORANGE, 1.22, 1.74, 1.11, 0.18, 0.14, 0.06);

  const upperFlapPivot = k.group(bodyPivot, 0, 1.44, 0.85);
  for (const fx of [-1.06, -0.53, 0, 0.53, 1.06]) {
    k.box(upperFlapPivot, RUBBER, fx, -0.15, 0, 0.42, 0.3, 0.08);
  }

  const spinnerPivot = k.group(bodyPivot, 0, 0.21, 0.04);
  k.tube(spinnerPivot, CHROME, 0, 0.07, 0, 0.34, 0.14, 0.34);
  k.box(spinnerPivot, YELLOW, 0, 0.12, 0, 2.24, 0.06, 0.14);
  const staggerArm = k.box(spinnerPivot, TEAL, 0, 0.19, 0, 1.62, 0.06, 0.14);
  staggerArm.rotation.set(0, 1.15, 0);
  for (const nx of [-1.02, 1.02]) {
    k.tube(spinnerPivot, CHROME, nx, 0.18, 0, 0.12, 0.09, 0.12);
  }

  const rackPivot = k.group(bodyPivot, 0, 0.44, 0.04);
  for (const rz of [-0.66, 0.66]) {
    k.box(rackPivot, CHROME, 0, 0, rz, 2.48, 0.07, 0.07);
  }
  for (const rx of [-1.21, 1.21]) {
    k.box(rackPivot, CHROME, rx, 0, 0, 0.07, 0.07, 1.38);
  }
  for (const cx of [-0.6, 0, 0.6]) {
    k.box(rackPivot, STEEL, cx, -0.02, 0, 0.05, 0.05, 1.34);
  }
  for (const px of [-0.92, -0.31, 0.31, 0.92]) {
    k.box(rackPivot, CHROME, px, 0.15, 0.62, 0.06, 0.28, 0.06);
  }

  const platePivot = k.group(rackPivot, -0.58, 0.04, -0.06);
  k.tube(platePivot, WHITE, 0, 0.04, 0, 0.78, 0.07, 0.78);
  k.tube(platePivot, WHITE, 0.04, 0.12, -0.02, 0.74, 0.07, 0.74);
  k.tube(platePivot, WHITE, -0.03, 0.2, 0.03, 0.7, 0.07, 0.7);
  k.tube(platePivot, TEAL, 0.02, 0.29, -0.01, 0.58, 0.09, 0.58);

  const doorPivot = k.group(bodyPivot, 0, 0.21, 0.96);
  k.box(doorPivot, RED, 0, 0.62, 0.05, 3.04, 1.24, 0.1);
  for (const ax of [-1.06, -0.35, 0.35, 1.06]) {
    k.box(doorPivot, WHITE, ax, 0.53, 0.115, 0.34, 1.0, 0.03);
  }
  k.box(doorPivot, WHITE, 0, 1.08, 0.12, 2.98, 0.14, 0.03);
  const handleBar = k.tube(doorPivot, CHROME, 0, 1.12, 0.23, 0.1, 2.08, 0.1);
  handleBar.rotation.set(0, 0, halfPi);
  for (const hx of [-0.9, 0.9]) {
    k.box(doorPivot, STEEL, hx, 1.12, 0.16, 0.11, 0.11, 0.14);
  }
  k.box(doorPivot, TEAL, 0, 0.64, -0.025, 2.52, 0.88, 0.05);
  k.box(doorPivot, CHROME, 0, 0.04, 0.06, 3.14, 0.09, 0.16);

  const foamPivot = k.group(bodyPivot, 0, 0.9, 0.94);
  const foamLeft = k.group(foamPivot, -1.12, 0.24, 0.08);
  k.oval(foamLeft, WHITE, 0, 0, 0, 0.56, 0.44, 0.46);
  k.oval(foamLeft, FOAM, 0.26, -0.16, 0.1, 0.42, 0.34, 0.38);
  const foamRight = k.group(foamPivot, 1.12, 0.22, 0.08);
  k.oval(foamRight, WHITE, 0, 0, 0, 0.58, 0.46, 0.46);
  k.oval(foamRight, FOAM, -0.28, -0.16, 0.1, 0.44, 0.34, 0.38);
  const foamCenter = k.group(foamPivot, 0, -0.34, 0.16);
  k.oval(foamCenter, FOAM, -0.28, 0, 0, 0.5, 0.32, 0.4);
  k.oval(foamCenter, WHITE, 0.32, 0.05, 0.04, 0.46, 0.34, 0.4);
  foamPivot.visible = false;

  const jetPivot = k.group(bodyPivot, 0, 0.84, 0.92);
  const jetLeft = k.oval(jetPivot, WATER, -0.58, 0.18, 0.44, 0.18, 0.16, 0.9);
  jetLeft.rotation.set(-0.18, -0.34, 0);
  const jetRight = k.oval(jetPivot, WATER, 0.58, 0.18, 0.44, 0.18, 0.16, 0.9);
  jetRight.rotation.set(-0.18, 0.34, 0);
  k.oval(jetPivot, WATER, 0, 0.02, 0.56, 0.26, 0.22, 1.12);
  const jetCrown = k.ring(jetPivot, WATER, 0, 0.04, 0.72, 0.52, 0.065);
  jetCrown.rotation.set(halfPi, 0, 0);
  jetPivot.visible = false;

  const gaugePivot = k.group(bodyPivot, 0, 2.04, 0.22);
  k.tube(gaugePivot, STEEL, 0, 0.08, 0, 0.24, 0.16, 0.24);
  const gaugeDrum = k.tube(gaugePivot, CHROME, 0, 0.34, 0, 0.62, 0.22, 0.62);
  gaugeDrum.rotation.set(halfPi, 0, 0);
  const gaugeBezel = k.ring(gaugePivot, YELLOW, 0, 0.34, 0.11, 0.31, 0.048);
  gaugeBezel.rotation.set(halfPi, 0, 0);
  const gaugeFace = k.tube(gaugePivot, WHITE, 0, 0.34, 0.115, 0.54, 0.03, 0.54);
  gaugeFace.rotation.set(halfPi, 0, 0);
  const needlePivot = k.group(gaugePivot, 0, 0.34, 0.14);
  k.box(needlePivot, ORANGE, 0, 0.11, 0, 0.05, 0.24, 0.02);
  const eyePivot = k.group(gaugePivot, 0, 0.34, 0.165);
  k.oval(eyePivot, DARK, 0, 0, 0, 0.2, 0.22, 0.05);
  k.oval(eyePivot, WHITE, 0.045, 0.045, 0.026, 0.055, 0.055, 0.03);
  const browPivot = k.group(gaugePivot, 0, 0.56, 0.18);
  k.box(browPivot, RED_DARK, 0, 0, 0, 0.54, 0.1, 0.1);

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const open = clamp01(s && Number.isFinite(s.open) ? s.open : 0);
    const wash = clamp01(s && Number.isFinite(s.wash) ? s.wash : 0);
    const full = Boolean(s && s.full);
    const eject = clamp01(s && Number.isFinite(s.eject) ? s.eject : 0);

    const windup = eject > 0.001 && eject < 0.5 ? Math.sin((eject / 0.5) * Math.PI) : 0;
    const sneeze = Math.pow(clamp01((eject - 0.35) / 0.65), 0.75);
    const trapStruggle = full ? (1 - sneeze * 0.7) * (0.45 + wash * 0.55) : 0;

    const washBeat = Math.sin(time * 16) * wash;
    const washBounce = Math.abs(Math.sin(time * 8)) * wash;
    const trapJolt = Math.sin(time * 11.5) * trapStruggle;

    const bodyTiltX = -windup * 0.14 + sneeze * 0.16 + Math.sin(time * 12) * wash * 0.04;
    const bodyTiltZ = washBeat * 0.06 + trapJolt * 0.05;
    const bodyHop = Math.abs(bodyTiltX) * 0.45 + washBounce * 0.08 + sneeze * 0.14;
    const squashY = 1 - windup * 0.11 + sneeze * 0.09 + washBounce * 0.04 - trapStruggle * 0.03;
    const bulgeXZ = 1 + windup * 0.07 - sneeze * 0.04 + trapStruggle * 0.05;
    bodyPivot.position.set(washBeat * 0.06 + trapJolt * 0.04, 0.14 + bodyHop, -windup * 0.12 + sneeze * 0.18);
    bodyPivot.rotation.set(bodyTiltX, Math.sin(time * 6.5) * wash * 0.04, bodyTiltZ);
    bodyPivot.scale.set(bulgeXZ, squashY, bulgeXZ);

    const breath = open * Math.sin(time * 2.8) * 0.04;
    const doorAngle =
      clamp01((open * 1.42 + breath + sneeze * 0.65 - windup * 0.28 + Math.abs(trapJolt) * 0.08) / 1.56) * 1.56;
    const doorOpenFactor = clamp01(doorAngle / 1.05);
    doorPivot.rotation.set(doorAngle, 0, 0);

    const rackZ = 0.04 - windup * 0.1 + doorOpenFactor * (0.56 + sneeze * 0.44);
    const rackHop = washBounce * 0.05 + sneeze * 0.06;
    rackPivot.position.set(0, 0.44 + rackHop, rackZ);
    rackPivot.rotation.set(sneeze * 0.12 * doorOpenFactor, 0, washBeat * 0.03);

    const clatter = wash * 0.9 + trapStruggle * 0.5 + sneeze * 0.8;
    platePivot.position.set(
      -0.58 + Math.sin(time * 22) * 0.03 * clatter,
      0.04 + Math.abs(Math.sin(time * 18)) * 0.11 * clatter,
      -0.06,
    );
    platePivot.rotation.set(Math.sin(time * 19) * 0.14 * clatter, 0, Math.cos(time * 15) * 0.16 * clatter);

    spinnerPivot.rotation.set(0, time * (1.2 + wash * 17 + sneeze * 9), 0);

    const flapAngle =
      windup * 0.28 - doorOpenFactor * (sneeze * 0.98 + wash * (0.28 + Math.abs(Math.sin(time * 20)) * 0.32));
    upperFlapPivot.rotation.set(flapAngle, 0, 0);

    const foamLevel = clamp01(wash * 0.95 + sneeze * 1.2 + (full ? 0.32 : 0) + open * 0.22);
    foamPivot.visible = foamLevel > 0.04;
    foamPivot.position.set(0, 0.9 + sneeze * 0.08, 0.94 + doorOpenFactor * 0.12 + sneeze * 0.22);
    foamPivot.scale.set(0.55 + foamLevel * 0.65, 0.5 + foamLevel * 0.65, 0.5 + foamLevel * 0.75);
    foamLeft.position.set(-1.12, 0.24 + Math.sin(time * 7) * 0.05 * foamLevel, 0.08);
    foamLeft.scale.setScalar(0.85 + Math.sin(time * 8.5) * 0.18 * foamLevel);
    foamRight.position.set(1.12, 0.22 + Math.cos(time * 7.5) * 0.05 * foamLevel, 0.08);
    foamRight.scale.setScalar(0.85 + Math.cos(time * 9) * 0.18 * foamLevel);
    foamCenter.position.set(0, -0.34, 0.16 + doorOpenFactor * 0.18);
    foamCenter.scale.setScalar(0.75 + Math.sin(time * 11) * 0.22 * foamLevel);

    const jetLevel = clamp01(sneeze * 1.25 + wash * (0.2 + doorOpenFactor * 0.75));
    jetPivot.visible = jetLevel > 0.05;
    jetPivot.position.set(0, 0.84, 0.92 + sneeze * 0.28);
    jetPivot.rotation.set(0, 0, Math.sin(time * 24) * 0.16 * jetLevel);
    jetPivot.scale.set(
      0.45 + jetLevel * 0.8,
      0.45 + jetLevel * 0.75,
      0.35 + jetLevel * (1.05 + Math.abs(Math.sin(time * 26)) * 0.35),
    );

    const stareX = Math.sin(time * 1.5) * (1 - windup) * 0.065;
    const stareY = open * -0.045 + windup * 0.05 - sneeze * 0.03;
    gaugePivot.position.set(0, 2.04 - windup * 0.04 + sneeze * 0.06, 0.22);
    gaugePivot.rotation.set(
      -windup * 0.28 + sneeze * 0.24,
      Math.sin(time * 1.5) * 0.22 * (1 - wash * 0.6),
      washBeat * 0.16,
    );
    gaugePivot.scale.set(1 + sneeze * 0.12, 1 - windup * 0.12 + sneeze * 0.1, 1);

    eyePivot.position.set(stareX + Math.sin(time * 28) * 0.02 * (wash + windup), 0.34 + stareY, 0.165);
    eyePivot.scale.set(1 + sneeze * 0.28, 1 - windup * 0.55 + sneeze * 0.28, 1);

    const pressure = clamp01(wash * 0.8 + (full ? 0.35 : 0) + windup * 0.95 + sneeze);
    needlePivot.rotation.set(0, 0, 0.9 - pressure * 2.1 + Math.sin(time * 32) * 0.18 * pressure);

    browPivot.position.set(0, 0.56 + open * 0.05 - windup * 0.12 - wash * 0.06 + sneeze * 0.07, 0.18);
    browPivot.rotation.set(0, 0, Math.sin(time * 5) * 0.08 * wash + (full ? -0.14 : 0) - windup * 0.18);

    lampWash.scale.setScalar(0.85 + wash * 0.35 + (wash > 0.05 ? Math.abs(Math.sin(time * 10)) * 0.22 : 0));
    lampFull.scale.setScalar(full || eject > 0.05 ? 1.1 + Math.abs(Math.sin(time * 14)) * 0.28 : 0.78);
  }

  return { root, pose };
}
