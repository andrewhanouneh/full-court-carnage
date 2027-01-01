export function footlight(k, parent) {
  const goldBright = '#f4c842';
  const goldTrim = '#d9a429';
  const brass = '#c48f24';
  const brassDark = '#8f6318';
  const eggplantDeep = '#29103b';
  const eggplantMid = '#3d1957';
  const eggplantLight = '#522470';
  const amberOuter = '#ff8b14';
  const amberRing = '#ffbe2e';
  const amberCore = '#ffe56e';
  const amberGlint = '#fff8cf';
  const bulbOffGlass = '#2c243b';
  const bulbOffRing = '#433857';
  const bulbOffCore = '#1b1626';
  const chalkMint = '#4ef2a8';
  const chalkMintEdge = '#2ad489';
  const chalkWhite = '#ffffff';

  const halfPi = Math.PI * 0.5;
  const quarterPi = Math.PI * 0.25;
  const root = k.group(parent);

  const mountPlate = k.tube(root, brassDark, 0, 1.54, -0.45, 0.54, 0.08, 0.54);
  k.box(root, eggplantDeep, 0, 1.46, -0.45, 0.26, 0.14, 0.22);
  const mountPin = k.tube(root, goldBright, 0, 1.42, -0.45, 0.11, 0.3, 0.11);
  mountPin.rotation.set(halfPi, 0, 0);
  mountPlate.rotation.set(0, 0, 0);

  const swingPivot = k.group(root, 0, 1.42, -0.45);
  const yokeFrame = k.group(swingPivot, 0, -1.42, 0.45);

  k.tube(yokeFrame, brass, 0, 1.32, -0.45, 0.16, 0.22, 0.16);
  k.box(yokeFrame, brass, 0, 1.22, -0.45, 2.24, 0.13, 0.16);
  k.box(yokeFrame, eggplantMid, -1.07, 0.6, -0.45, 0.12, 1.36, 0.16);
  k.box(yokeFrame, eggplantMid, 1.07, 0.6, -0.45, 0.12, 1.36, 0.16);

  for (let i = 0; i < 2; i += 1) {
    const side = i === 0 ? -1 : 1;
    const hub = k.tube(yokeFrame, brass, side * 1.15, 0, -0.45, 0.15, 0.24, 0.15);
    hub.rotation.set(0, 0, halfPi);
    const wingTop = k.box(yokeFrame, goldBright, side * 1.27, 0.14, -0.45, 0.07, 0.23, 0.11);
    wingTop.rotation.set(0, 0, side * -0.48);
    const wingBot = k.box(yokeFrame, goldBright, side * 1.27, -0.14, -0.45, 0.07, 0.23, 0.11);
    wingBot.rotation.set(0, 0, side * 0.48);
  }

  const trunnionPivot = k.group(yokeFrame, 0, 0, -0.45);

  const cradleRing = k.ring(trunnionPivot, brass, 0, 0, 0, 0.96, 0.055);
  cradleRing.rotation.set(halfPi, 0, 0);
  for (let i = 0; i < 2; i += 1) {
    const side = i === 0 ? -1 : 1;
    const axle = k.tube(trunnionPivot, goldTrim, side * 0.99, 0, 0, 0.12, 0.18, 0.12);
    axle.rotation.set(0, 0, halfPi);
  }

  const rearBarrel = k.tube(trunnionPivot, eggplantDeep, 0, 0, -0.66, 1.28, 0.24, 1.28);
  rearBarrel.rotation.set(halfPi, 0, 0);
  k.oval(trunnionPivot, eggplantMid, 0, 0, -0.78, 1.2, 1.2, 0.32);
  const rearBrassRing = k.ring(trunnionPivot, brass, 0, 0, -0.58, 0.67, 0.05);
  rearBrassRing.rotation.set(halfPi, 0, 0);
  k.box(trunnionPivot, goldTrim, 0, 0, -0.96, 0.48, 0.11, 0.1);

  const bellowsPivot = k.group(trunnionPivot, 0, 0, -0.58);
  const pleatConfigs = [
    [0.14, 0.26, 1.34, eggplantMid, 0.16, 0.72, 0.044],
    [0.42, 0.28, 1.48, eggplantDeep, 0.44, 0.8, 0.048],
    [0.7, 0.3, 1.62, eggplantLight, 0.72, 0.88, 0.05],
  ];
  for (let i = 0; i < pleatConfigs.length; i += 1) {
    const cfg = pleatConfigs[i];
    const pleat = k.tube(bellowsPivot, cfg[3], 0, 0, cfg[0], cfg[2], cfg[1], cfg[2]);
    pleat.rotation.set(halfPi, 0, 0);
    const rib = k.ring(bellowsPivot, goldTrim, 0, 0, cfg[4], cfg[5], cfg[6]);
    rib.rotation.set(halfPi, 0, 0);
  }

  const frontPivot = k.group(trunnionPivot, 0, 0, 0.45);
  const bezelCollar = k.tube(frontPivot, eggplantMid, 0, 0, -0.09, 1.74, 0.24, 1.74);
  bezelCollar.rotation.set(halfPi, 0, 0);
  const goldFaceRing = k.ring(frontPivot, goldBright, 0, 0, 0.01, 0.94, 0.105);
  goldFaceRing.rotation.set(halfPi, 0, 0);
  const reflectorBack = k.tube(frontPivot, eggplantDeep, 0, 0, -0.07, 1.72, 0.06, 1.72);
  reflectorBack.rotation.set(halfPi, 0, 0);

  k.box(frontPivot, brass, 0, 0.93, 0.07, 0.32, 0.09, 0.15);
  k.box(frontPivot, brass, 0, -0.93, 0.07, 0.32, 0.09, 0.15);
  k.box(frontPivot, brass, -0.93, 0, 0.1, 0.09, 0.32, 0.21);
  k.box(frontPivot, brass, 0.93, 0, 0.1, 0.09, 0.32, 0.21);

  const litBulbGroup = k.group(frontPivot, 0, 0, 0);
  k.oval(litBulbGroup, amberOuter, 0, 0, -0.03, 1.54, 1.54, 0.1);
  const fresnelRing = k.ring(litBulbGroup, amberRing, 0, 0, 0.025, 0.54, 0.035);
  fresnelRing.rotation.set(halfPi, 0, 0);
  const litCore = k.oval(litBulbGroup, amberCore, 0, 0, 0.0, 0.8, 0.8, 0.09);
  k.oval(litBulbGroup, amberGlint, -0.17, 0.16, 0.042, 0.26, 0.22, 0.04);

  const darkBulbGroup = k.group(frontPivot, 0, 0, 0);
  k.oval(darkBulbGroup, bulbOffGlass, 0, 0, -0.03, 1.54, 1.54, 0.1);
  const darkFresnel = k.ring(darkBulbGroup, bulbOffRing, 0, 0, 0.025, 0.54, 0.032);
  darkFresnel.rotation.set(halfPi, 0, 0);
  k.oval(darkBulbGroup, bulbOffCore, 0, 0, 0.0, 0.72, 0.72, 0.08);
  darkBulbGroup.visible = false;

  const upperLidPivot = k.group(frontPivot, 0, 0.78, 0.072);
  k.oval(upperLidPivot, eggplantLight, 0, -0.39, 0, 1.48, 0.78, 0.045);
  k.box(upperLidPivot, goldBright, 0, -0.75, 0.015, 1.26, 0.085, 0.04);

  const lowerLidPivot = k.group(frontPivot, 0, -0.78, 0.062);
  k.oval(lowerLidPivot, eggplantLight, 0, 0.39, 0, 1.48, 0.78, 0.045);
  k.box(lowerLidPivot, goldBright, 0, 0.75, 0.015, 1.26, 0.085, 0.04);

  function buildVerticalDoor(dir) {
    const pivot = k.group(frontPivot, 0, dir * 0.93, 0.135);
    const hinge = k.tube(pivot, goldTrim, 0, 0, 0, 0.08, 0.64, 0.08);
    hinge.rotation.set(0, 0, halfPi);
    k.box(pivot, eggplantDeep, 0, 0, 0.44, 1.24, 0.045, 0.84);
    k.box(pivot, goldBright, 0, 0, 0.87, 1.26, 0.06, 0.05);
    return pivot;
  }

  function buildHorizontalDoor(dir) {
    const pivot = k.group(frontPivot, dir * 0.93, 0, 0.195);
    k.tube(pivot, goldTrim, 0, 0, 0, 0.08, 0.64, 0.08);
    k.box(pivot, eggplantDeep, 0, 0, 0.44, 0.045, 1.24, 0.84);
    k.box(pivot, goldBright, 0, 0, 0.87, 0.06, 1.26, 0.05);
    return pivot;
  }

  const topDoorPivot = buildVerticalDoor(1);
  const botDoorPivot = buildVerticalDoor(-1);
  const leftDoorPivot = buildHorizontalDoor(-1);
  const rightDoorPivot = buildHorizontalDoor(1);

  const markGroup = k.group(frontPivot, 0, 0, 0.28);
  const mintRing = k.ring(markGroup, chalkMint, 0, 0, 0, 0.72, 0.065);
  mintRing.rotation.set(halfPi, 0, 0);
  const mintBarA = k.box(markGroup, chalkMintEdge, 0, 0, 0.015, 1.32, 0.23, 0.04);
  mintBarA.rotation.set(0, 0, quarterPi);
  const mintBarB = k.box(markGroup, chalkMintEdge, 0, 0, 0.022, 1.32, 0.23, 0.04);
  mintBarB.rotation.set(0, 0, -quarterPi);
  const whiteBarA = k.box(markGroup, chalkWhite, 0, 0, 0.055, 1.24, 0.14, 0.04);
  whiteBarA.rotation.set(0, 0, quarterPi);
  const whiteBarB = k.box(markGroup, chalkWhite, 0, 0, 0.062, 1.24, 0.14, 0.04);
  whiteBarB.rotation.set(0, 0, -quarterPi);
  markGroup.visible = false;

  function pose(t, s) {
    const time = Number.isFinite(t) ? t : 0;
    const rawHit = s && s.hit != null ? Number(s.hit) : 0;
    const hit = Number.isFinite(rawHit) ? Math.max(0, Math.min(1, rawHit)) : 0;
    const marked = Boolean(s && s.marked);
    const out = Boolean(s && s.out);

    const swingAmp = out ? 0.04 : 0.09;
    const swing = Math.sin(time * 1.45) * swingAmp + Math.sin(time * 22) * hit * 0.035;
    swingPivot.rotation.set(0, 0, swing);

    const pitchRecoil = -hit * 0.24 + Math.sin(time * 36) * hit * 0.03;
    trunnionPivot.rotation.set(pitchRecoil, 0, 0);

    const radialBulge = 1 + hit * 0.08;
    const axialSquish = 1 - hit * 0.3;
    bellowsPivot.scale.set(radialBulge, radialBulge, axialSquish);
    frontPivot.position.set(0, 0, 0.45 - 0.85 * 0.3 * hit);

    litBulbGroup.visible = !out;
    darkBulbGroup.visible = out;
    litCore.scale.setScalar(out ? 1 : 1 + Math.sin(time * 5.2) * 0.04);

    const phase = ((time % 4.4) + 4.4) % 4.4;
    const blink = phase > 4.08 ? Math.sin(((phase - 4.08) / 0.32) * Math.PI) : 0;
    const lidClose = out ? 1 : Math.min(1, 0.14 + Math.sin(time * 1.1) * 0.03 + blink * 0.86 + hit * 0.48);
    const lidScaleX = 0.64 + 0.36 * lidClose;
    upperLidPivot.scale.set(lidScaleX, 0.19 + 0.81 * lidClose, 1);
    lowerLidPivot.scale.set(lidScaleX, 0.13 + 0.87 * lidClose, 1);

    const doorOpen = 0.52 + hit * 0.18;
    const vAngle = out ? 1.54 : -doorOpen;
    const hAngle = out ? -1.54 : doorOpen;
    topDoorPivot.rotation.set(vAngle, 0, 0);
    botDoorPivot.rotation.set(-vAngle, 0, 0);
    rightDoorPivot.rotation.set(0, hAngle, 0);
    leftDoorPivot.rotation.set(0, -hAngle, 0);

    markGroup.visible = marked;
    if (marked) {
      markGroup.position.set(0, 0, 0.28 + Math.sin(time * 4.6) * 0.03);
      markGroup.rotation.set(0, 0, Math.sin(time * 3.1) * 0.09);
      markGroup.scale.setScalar(1 + Math.sin(time * 6.4) * 0.07);
    } else {
      markGroup.position.set(0, 0, 0.28);
      markGroup.rotation.set(0, 0, 0);
      markGroup.scale.setScalar(1);
    }
  }

  pose(0, null);
  return { root, pose };
}
