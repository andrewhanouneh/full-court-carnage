const HALF_PI = Math.PI * 0.5;
const MAX_HALF_SPREAD = 1.52;
const RIB_COUNT = 13;
const RIB_CENTER = 6;
const PLEAT_COUNT = 12;

const COLORS = {
  redBright: '#e22630',
  redDeep: '#ab1623',
  scarlet: '#ee353b',
  ruby: '#bf1b27',
  ivory: '#fff3d6',
  cream: '#edd8ae',
  goldBright: '#f6bd38',
  goldLight: '#ffe07d',
  goldDark: '#c58418',
  lacquer: '#6c1a21',
  guardWood: '#7f1f28',
  tasselRed: '#d9222d',
};

function clamp01(value, fallback) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function handFan(k, parent) {
  const root = k.group(parent);
  const hingePivot = k.group(root, 0, 0, 0);

  const ribs = [];
  const centralMidRibs = [];
  const pleats = [];
  const holePanels = [];
  const innerWings = [];
  const outerWings = [];

  for (let i = 0; i < RIB_COUNT; i++) {
    const offset = i - RIB_CENTER;
    const isGuard = i === 0 || i === RIB_COUNT - 1;
    const ribZ = isGuard ? (offset < 0 ? -0.122 : 0.122) : offset * 0.019;
    const ribPivot = k.group(hingePivot, 0, 0, ribZ);
    const ribWidth = isGuard ? 0.135 : 0.082;
    const ribDepth = isGuard ? 0.028 : 0.016;
    const ribColor = isGuard ? COLORS.guardWood : COLORS.lacquer;

    if (offset === 0) {
      k.box(ribPivot, ribColor, 0, 0.68, 0, ribWidth, 1.12, ribDepth);
      centralMidRibs.push(k.box(ribPivot, ribColor, 0, 1.99, 0, ribWidth, 1.5, ribDepth));
      k.box(ribPivot, ribColor, 0, 3.1, 0, ribWidth, 0.72, ribDepth);
    } else if (offset === -1 || offset === 1) {
      k.box(ribPivot, ribColor, 0, 0.75, 0, ribWidth, 1.26, ribDepth);
      centralMidRibs.push(k.box(ribPivot, ribColor, 0, 1.94, 0, ribWidth, 1.12, ribDepth));
      k.box(ribPivot, ribColor, 0, 2.98, 0, ribWidth, 0.96, ribDepth);
    } else if (isGuard) {
      k.box(ribPivot, ribColor, 0, 1.74, 0, ribWidth, 3.24, ribDepth);
      k.box(ribPivot, COLORS.goldBright, 0, 3.43, 0, 0.155, 0.14, 0.044);
    } else {
      k.box(ribPivot, ribColor, 0, 1.79, 0, ribWidth, 3.34, ribDepth);
    }

    ribs.push({ pivot: ribPivot, offset });
  }

  for (let p = 0; p < PLEAT_COUNT; p++) {
    const offset = p - 5.5;
    const even = p % 2 === 0;
    const sign = even ? 1 : -1;
    const pleatPivot = k.group(hingePivot, 0, 0, offset * 0.017);
    const foldPivot = k.group(pleatPivot, 0, 0, 0);

    const innerBand = k.box(foldPivot, even ? COLORS.ivory : COLORS.cream, 0, 1.56, 0, 0.46, 0.84, 0.032);
    const midBand = k.box(foldPivot, even ? COLORS.redBright : COLORS.redDeep, 0, 2.37, 0, 0.68, 0.78, 0.032);
    k.box(foldPivot, even ? COLORS.scarlet : COLORS.ruby, 0, 3.08, 0, 0.86, 0.64, 0.032);
    k.box(foldPivot, even ? COLORS.goldBright : COLORS.goldDark, 0, 3.45, 0, 0.88, 0.1, 0.044);

    if (p >= 4 && p <= 7) {
      holePanels.push(innerBand, midBand);
    }
    pleats.push({ pivot: pleatPivot, foldPivot, offset, sign });
  }

  const hingePin = k.tube(hingePivot, COLORS.goldDark, 0, 0, 0, 0.34, 0.3, 0.34);
  hingePin.rotation.x = HALF_PI;
  k.oval(hingePivot, COLORS.goldBright, 0, 0, 0.155, 0.25, 0.25, 0.08);
  const hingeCollar = k.ring(hingePivot, COLORS.goldLight, 0, 0, 0.145, 0.22, 0.038);
  hingeCollar.rotation.x = HALF_PI;

  const emblemGroup = k.group(hingePivot, 0, 0, 0.17);
  k.oval(emblemGroup, COLORS.redDeep, 0, 0.56, 0, 0.44, 0.5, 0.06);
  const emblemRing = k.ring(emblemGroup, COLORS.goldBright, 0, 0.56, 0.025, 0.24, 0.042);
  emblemRing.rotation.x = HALF_PI;
  k.oval(emblemGroup, COLORS.goldLight, 0, 0.56, 0.045, 0.15, 0.15, 0.055);
  const emblemCrown = k.box(emblemGroup, COLORS.goldBright, 0, 0.91, 0.015, 0.18, 0.18, 0.05);
  emblemCrown.rotation.z = Math.PI * 0.25;

  for (let side = -1; side <= 1; side += 2) {
    const innerWing = k.group(hingePivot, 0, 0, 0.145);
    k.box(innerWing, COLORS.goldDark, 0, 0.46, -0.015, 0.075, 0.42, 0.03);
    const scrollRing = k.ring(innerWing, COLORS.goldBright, 0, 0.82, 0.005, 0.19, 0.036);
    scrollRing.rotation.x = HALF_PI;
    k.oval(innerWing, COLORS.goldLight, 0, 1.07, 0.01, 0.13, 0.18, 0.045);
    innerWings.push({ pivot: innerWing, side });

    const outerWing = k.group(hingePivot, 0, 0, 0.132);
    const outerRing = k.ring(outerWing, COLORS.goldBright, 0, 0.94, 0, 0.17, 0.032);
    outerRing.rotation.x = HALF_PI;
    outerWings.push({ pivot: outerWing, side });
  }

  const holeFrame = k.group(hingePivot, 0, 2.0, 0);
  const holeRing = k.ring(holeFrame, COLORS.goldBright, 0, 0, 0, 0.8, 0.052);
  holeRing.rotation.x = HALF_PI;

  const tasselPivot = k.group(hingePivot, 0, -0.18, 0.02);
  const tasselLoop = k.ring(tasselPivot, COLORS.goldBright, 0, -0.04, 0, 0.09, 0.024);
  tasselLoop.rotation.x = HALF_PI;
  k.tube(tasselPivot, COLORS.goldBright, 0, -0.22, 0, 0.055, 0.34, 0.055);
  k.oval(tasselPivot, COLORS.goldLight, 0, -0.4, 0, 0.18, 0.16, 0.18);

  const tasselSkirt = k.group(tasselPivot, 0, -0.46, 0);
  k.tube(tasselSkirt, COLORS.goldDark, 0, -0.07, 0, 0.2, 0.14, 0.2);
  k.tube(tasselSkirt, COLORS.tasselRed, 0, -0.36, 0, 0.24, 0.5, 0.24);
  const strandL = k.tube(tasselSkirt, COLORS.redBright, -0.09, -0.38, 0.03, 0.11, 0.48, 0.11);
  strandL.rotation.z = -0.15;
  const strandR = k.tube(tasselSkirt, COLORS.redBright, 0.09, -0.38, -0.03, 0.11, 0.48, 0.11);
  strandR.rotation.z = 0.15;

  function pose(t, s) {
    const time = typeof t === 'number' && Number.isFinite(t) ? t : 0;
    const open = clamp01(s && s.open, 1);
    const gust = clamp01(s && s.gust, 0);
    const hole = Boolean(s && s.hole);

    const spreadStep = (0.014 + (MAX_HALF_SPREAD - 0.014) * open) / RIB_CENTER;
    const gustWave = Math.sin(time * 7.2);
    const gustPitch = -gust * (0.28 + 0.1 * gustWave);
    const gustYaw = gust * 0.12 * Math.sin(time * 5.3);
    const gustRoll = gust * 0.06 * Math.cos(time * 4.1);
    hingePivot.rotation.set(gustPitch, gustYaw, gustRoll);

    for (let i = 0; i < ribs.length; i++) {
      const rib = ribs[i];
      rib.pivot.rotation.set(0, 0, rib.offset * spreadStep);
    }

    const baseFoldAngle = 1.38 - 1.1 * open;
    const pleatScaleX = 0.1 + 0.9 * open;
    for (let p = 0; p < pleats.length; p++) {
      const pleat = pleats[p];
      const flutter = gust * open * 0.09 * Math.sin(time * 10.5 + p * 0.85);
      pleat.pivot.rotation.set(0, 0, pleat.offset * spreadStep);
      pleat.foldPivot.rotation.set(0, pleat.sign * (baseFoldAngle + flutter), 0);
      pleat.foldPivot.scale.set(pleatScaleX, 1, 1);
    }

    for (let i = 0; i < centralMidRibs.length; i++) {
      centralMidRibs[i].visible = !hole;
    }
    for (let i = 0; i < holePanels.length; i++) {
      holePanels[i].visible = !hole;
    }

    const ringScale = clamp01((open - 0.35) / 0.45, 0);
    holeFrame.visible = hole && ringScale > 0;
    holeFrame.scale.setScalar(ringScale > 0 ? ringScale : 0.001);

    for (let i = 0; i < innerWings.length; i++) {
      const wing = innerWings[i];
      wing.pivot.rotation.set(0, 0, wing.side * (0.04 + 0.58 * open));
      wing.pivot.scale.set(0.35 + 0.65 * open, 1, 1);
    }
    for (let i = 0; i < outerWings.length; i++) {
      const wing = outerWings[i];
      wing.pivot.rotation.set(0, 0, wing.side * (0.08 + 1.06 * open));
      wing.pivot.visible = open > 0.18;
    }

    const openingPulse = Math.sin(open * Math.PI);
    const swishAmp = 0.1 + 0.55 * openingPulse + 0.34 * gust;
    const swishPhase = time * 4.2 + open * 3.8;
    const cordRoll = Math.sin(swishPhase) * swishAmp + open * 0.05 * Math.sin(time * 2.1);
    const cordPitch = -gust * (0.45 + 0.18 * gustWave) - 0.12 * openingPulse;
    const skirtRoll = Math.sin(swishPhase - 0.85) * (swishAmp * 0.72);
    const skirtPitch = -gust * 0.22 * Math.cos(time * 6.8);

    tasselPivot.rotation.set(cordPitch, 0, cordRoll);
    tasselSkirt.rotation.set(skirtPitch, 0, skirtRoll);
  }

  pose(0, null);
  return { root, pose };
}
