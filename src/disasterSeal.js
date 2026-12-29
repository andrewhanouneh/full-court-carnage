export function drawSeal(ctx, x, y, size) {
  if (!ctx || typeof size !== 'number' || !Number.isFinite(size) || size <= 0) return;

  const INK = '#121f37';
  const PAPER = '#fff3d7';
  const ACCENT = '#c13446';

  const scale = size / 200;
  const smallBoost = size < 150 ? 1 + ((150 - size) / 150) * 0.28 : 1;
  const sw = (w) => Math.max(0.9 / scale, w * smallBoost);

  function tracePoly(pts, closed = true) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    if (closed) ctx.closePath();
  }

  function traceSmoothClosed(pts, tension = 1) {
    const n = pts.length;
    if (n < 3) return;
    const k = tension / 6;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) * k,
        p1[1] + (p2[1] - p0[1]) * k,
        p2[0] - (p3[0] - p1[0]) * k,
        p2[1] - (p3[1] - p1[1]) * k,
        p2[0],
        p2[1],
      );
    }
    ctx.closePath();
  }

  function buildWonkyRingPoints(cx, cy, r, lobes, amp, phase, segs = 28) {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wobble =
        0.52 * Math.sin(lobes * a + phase) +
        0.31 * Math.cos((lobes + 2) * a - phase * 1.35) +
        0.17 * Math.sin((lobes * 2 - 1) * a + 0.8);
      const rad = r + amp * wobble;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    return pts;
  }

  function traceWonkyRing(cx, cy, r, lobes, amp, phase, segs = 28) {
    traceSmoothClosed(buildWonkyRingPoints(cx, cy, r, lobes, amp, phase, segs), 1);
  }

  function traceTaperedWedge(x1, y1, x2, y2, w1, w2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    tracePoly([
      [x1 + nx * (w1 * 0.5), y1 + ny * (w1 * 0.5)],
      [x2 + nx * (w2 * 0.5), y2 + ny * (w2 * 0.5)],
      [x2 - nx * (w2 * 0.5), y2 - ny * (w2 * 0.5)],
      [x1 - nx * (w1 * 0.5), y1 - ny * (w1 * 0.5)],
    ]);
  }

  function drawStarSpark(cx, cy, rOuter, rInner, rot, fill, strokeColor, strokeW) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -rOuter);
    ctx.quadraticCurveTo(rInner * 0.35, -rInner * 0.35, rOuter, 0);
    ctx.quadraticCurveTo(rInner * 0.35, rInner * 0.35, 0, rOuter);
    ctx.quadraticCurveTo(-rInner * 0.35, rInner * 0.35, -rOuter, 0);
    ctx.quadraticCurveTo(-rInner * 0.35, -rInner * 0.35, 0, -rOuter);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeColor && strokeW > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = sw(strokeW);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWoodcutHatch(strokes, width, color = INK) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = sw(width);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      ctx.beginPath();
      ctx.moveTo(s[0], s[1]);
      if (s.length === 6) {
        ctx.quadraticCurveTo(s[2], s[3], s[4], s[5]);
      } else {
        ctx.lineTo(s[2], s[3]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHalftoneDots(cx, cy, radius, angleRad, step, color, radiusFn) {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const span = radius + step;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let gy = -span; gy <= span; gy += step) {
      for (let gx = -span; gx <= span; gx += step) {
        const px = cx + gx * cos - gy * sin;
        const py = cy + gx * sin + gy * cos;
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy > (radius + step * 0.6) * (radius + step * 0.6)) continue;
        const rDot = radiusFn(px, py);
        if (rDot >= 0.65) {
          ctx.moveTo(px + rDot, py);
          ctx.arc(px, py, rDot, 0, Math.PI * 2);
        }
      }
    }
    ctx.fill();
  }

  function drawPostalSealBackdrop() {
    const cx = 100;
    const cy = 105;

    // Outer wonky postal seal disk
    traceWonkyRing(cx, cy, 79, 3, 2.3, 0.55, 30);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(5.0);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Subtle vintage hand-cut double hairline just inside outer rim
    traceWonkyRing(cx, cy, 75.5, 4, 1.5, 1.8, 28);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.25);
    ctx.stroke();

    // Graphic postal track ornaments between outer & inner rings (no letters)
    const tickCount = 36;
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2 - 0.12;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      if (i % 9 === 2) {
        // Bold triangular postal compass notch
        const rTip = 67.2;
        const rBase = 74.2;
        const dA = 0.055;
        tracePoly([
          [cx + cos * rTip, cy + sin * rTip],
          [cx + Math.cos(a - dA) * rBase, cy + Math.sin(a - dA) * rBase],
          [cx + Math.cos(a + dA) * rBase, cy + Math.sin(a + dA) * rBase],
        ]);
        ctx.fillStyle = INK;
        ctx.fill();
      } else if (i % 2 === 0) {
        // Radial woodcut ink tick
        ctx.beginPath();
        ctx.moveTo(cx + cos * 68.4, cy + sin * 68.4);
        ctx.lineTo(cx + cos * 73.2, cy + sin * 73.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = sw(2.0);
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        // Accent Ben-Day bead
        ctx.beginPath();
        ctx.arc(cx + cos * 70.9, cy + sin * 70.9, 1.85, 0, Math.PI * 2);
        ctx.fillStyle = ACCENT;
        ctx.fill();
      }
    }

    // Inner medallion with 2-color comic halftone and radial speed lines
    ctx.save();
    traceWonkyRing(cx, cy, 65, 5, 1.9, 2.05, 30);
    ctx.clip();

    // Newsprint base inside medallion
    ctx.fillStyle = PAPER;
    ctx.fillRect(cx - 72, cy - 72, 144, 144);

    // Offset bold accent sunburst field behind the duck for unmistakable silhouette contrast
    ctx.beginPath();
    ctx.arc(cx + 9, cy + 12, 58, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();

    // 1st halftone plate (ACCENT at 42 deg) feathering into upper-left paper highlight arc
    const dotStep = size < 130 ? 8.1 : 6.7;
    drawHalftoneDots(cx, cy, 67, (42 * Math.PI) / 180, dotStep, ACCENT, (px, py) => {
      const dist = Math.hypot(px - (cx + 9), py - (cy + 12));
      if (dist <= 54) return 0;
      const t = Math.max(0, 1 - (dist - 54) / 36);
      return t * dotStep * 0.43;
    });

    // 2nd halftone plate (INK at 16 deg) creating 2-color vintage comic shadow on outer lower arcs
    drawHalftoneDots(cx, cy, 67, (16 * Math.PI) / 180, dotStep, INK, (px, py) => {
      const distFromHighlight = Math.hypot(px - 88, py - 74);
      const radialEdge = Math.hypot(px - cx, py - cy);
      const edgeT = Math.max(0, (radialEdge - 34) / 32);
      const shadowBias = Math.max(0, (distFromHighlight - 42) / 56);
      const weight = edgeT * (0.38 + 0.72 * shadowBias);
      return Math.min(dotStep * 0.39, weight * dotStep * 0.44);
    });

    // Crisp radial comic speed wedges shooting inward toward the screaming duck
    const focalX = 104;
    const focalY = 86;
    const speedSpecs = [
      [-2.82, 41, 4.2, INK],
      [-2.52, 47, 3.0, INK],
      [-2.14, 44, 4.0, INK],
      [-1.78, 50, 2.8, INK],
      [-1.08, 43, 3.8, INK],
      [-0.78, 48, 2.6, INK],
      [-0.45, 39, 4.4, INK],
      [-0.14, 46, 3.2, PAPER],
      [0.24, 44, 3.6, INK],
      [0.62, 48, 2.9, PAPER],
      [1.04, 46, 3.8, INK],
      [1.48, 49, 3.0, INK],
      [1.92, 45, 3.6, PAPER],
      [2.28, 44, 4.2, INK],
      [2.64, 47, 3.2, INK],
      [2.98, 42, 4.0, INK],
    ];
    for (let i = 0; i < speedSpecs.length; i++) {
      const [ang, innerR, outerW, color] = speedSpecs[i];
      const xOuter = focalX + Math.cos(ang) * 92;
      const yOuter = focalY + Math.sin(ang) * 92;
      const xInner = focalX + Math.cos(ang) * innerR;
      const yInner = focalY + Math.sin(ang) * innerR;
      traceTaperedWedge(xOuter, yOuter, xInner, yInner, outerW, 0.4);
      ctx.fillStyle = color;
      ctx.fill();
    }

    ctx.restore();

    // Inner wonky medallion ink border
    traceWonkyRing(cx, cy, 65, 5, 1.9, 2.05, 30);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(3.5);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawPostalCancelWaves() {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.7);
    ctx.lineCap = 'round';

    // Three classic wavy postal cancel bars crossing the left seal rim
    const ys = [76, 86.5, 97];
    for (let i = 0; i < ys.length; i++) {
      const y0 = ys[i];
      const xStart = 12.5 + i * 1.4;
      ctx.beginPath();
      ctx.moveTo(xStart, y0);
      ctx.bezierCurveTo(xStart + 9, y0 - 6.5, xStart + 16, y0 + 6.5, xStart + 25, y0);
      ctx.bezierCurveTo(xStart + 33, y0 - 6.0, xStart + 40, y0 + 5.5, xStart + 47, y0 - 0.5);
      ctx.stroke();
    }

    // Short balancing cancel echo on lower-right rim behind the folded newspaper
    const rightYs = [157, 166];
    for (let i = 0; i < rightYs.length; i++) {
      const y0 = rightYs[i];
      const xStart = 152 - i * 3;
      ctx.beginPath();
      ctx.moveTo(xStart, y0);
      ctx.bezierCurveTo(xStart + 8, y0 - 5, xStart + 15, y0 + 5, xStart + 24, y0 - 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRubberDuckBody() {
    // Unified bold rubber duck silhouette (filled with paper)
    ctx.beginPath();
    ctx.moveTo(104, 51);
    // Forehead to upper bill collar
    ctx.bezierCurveTo(111, 55, 115, 61, 116, 68);
    // Mouth hinge recess behind beak
    ctx.lineTo(111, 93);
    // Proud forward rubber-duck chest & buoyant belly
    ctx.bezierCurveTo(123, 102, 136, 116, 136, 135);
    ctx.bezierCurveTo(136, 154, 119, 164, 93, 164);
    ctx.bezierCurveTo(66, 164, 47, 153, 44, 134);
    // Perky upturned rubber-duck tail flick
    ctx.bezierCurveTo(42, 125, 38, 118, 36, 112);
    ctx.bezierCurveTo(44, 110, 52, 115, 63, 112);
    // Saddle into back of neck
    ctx.bezierCurveTo(69, 107, 71, 99, 68, 91);
    // Round cheek / back of skull
    ctx.bezierCurveTo(60, 82, 59, 69, 65, 59);
    // Cheeky 1950s cartoon feather cowlick tuft at back-left of head
    ctx.bezierCurveTo(59, 57, 56, 54, 55, 52);
    ctx.bezierCurveTo(59, 50, 62, 51, 65, 52);
    ctx.bezierCurveTo(63, 47, 65, 44, 68, 44);
    ctx.bezierCurveTo(70, 46, 72, 47, 74, 48);
    // Top of head under the tilted crown
    ctx.bezierCurveTo(84, 42, 95, 44, 104, 51);
    ctx.closePath();

    ctx.fillStyle = PAPER;
    ctx.fill();

    // Vintage woodcut contour hatching along belly, tail & neck underside
    drawWoodcutHatch(
      [
        // Belly underside woodcut shading
        [56, 149, 60, 155, 64, 158],
        [64, 151, 68, 157, 73, 160],
        [73, 153, 77, 159, 82, 162],
        [83, 154, 86, 160, 91, 163],
        [93, 154, 96, 160, 101, 162],
        [103, 153, 106, 158, 111, 160],
        [112, 150, 116, 155, 120, 157],
        // Tail underside woodcut ticks
        [45, 120, 50, 123],
        [46, 127, 52, 129],
        [47, 134, 54, 135],
        // Neck & jawline shadow hatch
        [74, 95, 81, 98],
        [76, 101, 84, 103],
        [89, 100, 96, 104],
        [98, 100, 105, 105],
      ],
      1.75,
    );

    // Bold master ink silhouette stroke
    ctx.beginPath();
    ctx.moveTo(104, 51);
    ctx.bezierCurveTo(111, 55, 115, 61, 116, 68);
    ctx.lineTo(111, 93);
    ctx.bezierCurveTo(123, 102, 136, 116, 136, 135);
    ctx.bezierCurveTo(136, 154, 119, 164, 93, 164);
    ctx.bezierCurveTo(66, 164, 47, 153, 44, 134);
    ctx.bezierCurveTo(42, 125, 38, 118, 36, 112);
    ctx.bezierCurveTo(44, 110, 52, 115, 63, 112);
    ctx.bezierCurveTo(69, 107, 71, 99, 68, 91);
    ctx.bezierCurveTo(60, 82, 59, 69, 65, 59);
    ctx.bezierCurveTo(59, 57, 56, 54, 55, 52);
    ctx.bezierCurveTo(59, 50, 62, 51, 65, 52);
    ctx.bezierCurveTo(63, 47, 65, 44, 68, 44);
    ctx.bezierCurveTo(70, 46, 72, 47, 74, 48);
    ctx.bezierCurveTo(84, 42, 95, 44, 104, 51);
    ctx.closePath();

    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(4.7);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawDuckHeadDetails() {
    // 1. Wide-open screaming mouth cavity (solid INK backdrop)
    ctx.beginPath();
    ctx.moveTo(106, 72);
    ctx.bezierCurveTo(124, 64, 140, 61, 150, 59);
    ctx.bezierCurveTo(148, 72, 145, 83, 142, 92);
    ctx.bezierCurveTo(129, 93, 116, 94, 105, 92);
    ctx.bezierCurveTo(102, 85, 102, 78, 106, 72);
    ctx.closePath();
    ctx.fillStyle = INK;
    ctx.fill();

    // Vibrating comic uvula / shout throat crescent inside cavity
    ctx.beginPath();
    ctx.arc(114, 75, 3.6, -0.5, 2.2);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = sw(1.9);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Curled screaming tongue inside dark cavity
    ctx.beginPath();
    ctx.moveTo(108, 89);
    ctx.bezierCurveTo(116, 78, 129, 76, 136, 84);
    ctx.bezierCurveTo(132, 90, 120, 92, 108, 89);
    ctx.closePath();
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.1);
    ctx.stroke();

    // Crisp paper highlight crescent on tongue for 96px readability
    ctx.beginPath();
    ctx.moveTo(116, 85);
    ctx.quadraticCurveTo(124, 80, 131, 83);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = sw(2.0);
    ctx.lineCap = 'round';
    ctx.stroke();

    // 2. Upper rubber-duck bill lifted high in a loud squawk
    ctx.beginPath();
    ctx.moveTo(107, 65);
    ctx.bezierCurveTo(121, 53, 139, 46, 155, 50);
    ctx.bezierCurveTo(160, 52, 160, 59, 152, 63);
    ctx.bezierCurveTo(138, 67, 122, 69, 107, 77);
    ctx.bezierCurveTo(105, 73, 105, 68, 107, 65);
    ctx.closePath();
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(4.1);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Glossy rubber highlight & cheeky nostril on upper bill
    ctx.beginPath();
    ctx.moveTo(120, 58);
    ctx.quadraticCurveTo(135, 51, 148, 53);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = sw(2.6);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(125, 62, 2.3, 1.4, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();

    // 3. Lower rubber-duck bill dropped wide open
    ctx.beginPath();
    ctx.moveTo(106, 81);
    ctx.bezierCurveTo(121, 85, 134, 86, 145, 90);
    ctx.bezierCurveTo(149, 93, 147, 99, 139, 100);
    ctx.bezierCurveTo(125, 102, 113, 99, 105, 93);
    ctx.bezierCurveTo(104, 89, 104, 84, 106, 81);
    ctx.closePath();
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(4.1);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Crisp rim highlight on lower bill lip
    ctx.beginPath();
    ctx.moveTo(120, 95);
    ctx.quadraticCurveTo(131, 96, 140, 94);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = sw(1.9);
    ctx.lineCap = 'round';
    ctx.stroke();

    // 4. Cheeky 1950s sports-mascot eye, furrow brow & squint cheek
    ctx.save();
    ctx.translate(93, 68);
    ctx.rotate(-0.14);

    // Eye white
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.6, 10.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(3.0);
    ctx.stroke();

    // Bold pie-cut vintage cartoon pupil
    ctx.beginPath();
    ctx.ellipse(2.6, 0.2, 4.7, 6.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();

    // Classic pie-cut highlight wedge in pupil
    tracePoly([
      [2.8, -0.4],
      [7.8, -4.4],
      [8.0, 0.5],
    ]);
    ctx.fillStyle = PAPER;
    ctx.fill();

    ctx.restore();

    // Fierce cheeky angled eyebrow cutting across top of eye
    tracePoly([
      [80, 56],
      [108, 60],
      [106, 65],
      [79, 61],
    ]);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.4);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Expressive cheek-squint crease pushing up under eye from the scream
    ctx.beginPath();
    ctx.moveTo(84, 80);
    ctx.quadraticCurveTo(95, 76, 103, 79);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.5);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Three tiny halftone cheek-blush dots
    const blush = [
      [83, 86, 1.8],
      [89, 85, 1.6],
      [86, 90, 1.5],
    ];
    ctx.fillStyle = ACCENT;
    for (let i = 0; i < blush.length; i++) {
      ctx.beginPath();
      ctx.arc(blush[i][0], blush[i][1], blush[i][2], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCrown() {
    ctx.save();
    ctx.translate(83, 49);
    ctx.rotate(-0.245);

    // Subtle dark rear crown spikes for woodcut 3D depth
    tracePoly([
      [-14, -4],
      [-11, -20],
      [-4, -8],
      [4, -8],
      [11, -20],
      [14, -4],
    ]);
    ctx.fillStyle = INK;
    ctx.fill();

    // Main 3-point royal crown body
    ctx.beginPath();
    ctx.moveTo(-16.5, 2);
    ctx.lineTo(-21, -21);
    ctx.lineTo(-8.5, -10);
    ctx.lineTo(0, -27);
    ctx.lineTo(8.5, -10);
    ctx.lineTo(21, -21);
    ctx.lineTo(16.5, 2);
    ctx.quadraticCurveTo(0, 6.5, -16.5, 2);
    ctx.closePath();

    ctx.fillStyle = ACCENT;
    ctx.fill();

    // Paper crown headband inset
    ctx.beginPath();
    ctx.moveTo(-16.5, 2);
    ctx.lineTo(-17.3, -4.5);
    ctx.quadraticCurveTo(0, -0.5, 17.3, -4.5);
    ctx.lineTo(16.5, 2);
    ctx.quadraticCurveTo(0, 6.5, -16.5, 2);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.5);
    ctx.stroke();

    // Woodcut vertical shadow hatching on left crown facet
    drawWoodcutHatch(
      [
        [-14, -13, -12.5, -5.5],
        [-10, -10, -9, -4.5],
        [-4.5, -16, -4, -5.5],
      ],
      1.6,
    );

    // Bold center diamond jewel & side rivets on crown band
    tracePoly([
      [0, -13.5],
      [3.8, -8.5],
      [0, -3.5],
      [-3.8, -8.5],
    ]);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.0);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Master crown ink outline
    ctx.beginPath();
    ctx.moveTo(-16.5, 2);
    ctx.lineTo(-21, -21);
    ctx.lineTo(-8.5, -10);
    ctx.lineTo(0, -27);
    ctx.lineTo(8.5, -10);
    ctx.lineTo(21, -21);
    ctx.lineTo(16.5, 2);
    ctx.quadraticCurveTo(0, 6.5, -16.5, 2);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(3.8);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Chunky round pearl finials at the 3 crown tips
    const pearls = [
      [-21.2, -22.5, 3.2],
      [0, -28.8, 3.7],
      [21.2, -22.5, 3.2],
    ];
    for (let i = 0; i < pearls.length; i++) {
      ctx.beginPath();
      ctx.arc(pearls[i][0], pearls[i][1], pearls[i][2], 0, Math.PI * 2);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = sw(2.8);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFoldedNewspaper() {
    ctx.save();
    ctx.translate(141, 134);
    ctx.rotate(-0.245);

    // 1. Folded back pages & rolled top spine peeking behind front sheet
    ctx.beginPath();
    ctx.moveTo(-22, -22);
    ctx.quadraticCurveTo(3, -29.5, 32, -24.5);
    ctx.lineTo(35.5, 17.5);
    ctx.quadraticCurveTo(30, 20.5, 27, 21.5);
    ctx.lineTo(-22, -22);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(3.3);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Crisp stacked folded page-edge lines along upper/right spine
    ctx.beginPath();
    ctx.moveTo(-12, -23.5);
    ctx.quadraticCurveTo(10, -26.8, 30.5, -22);
    ctx.lineTo(33.2, 16.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.8);
    ctx.lineCap = 'round';
    ctx.stroke();

    // 2. Front folded broadsheet page (slight energetic paper bow)
    ctx.beginPath();
    ctx.moveTo(-26, -21);
    ctx.quadraticCurveTo(1, -24, 28, -20.5);
    ctx.quadraticCurveTo(30.5, 1, 29, 22);
    ctx.quadraticCurveTo(2, 24.5, -25, 22.5);
    ctx.quadraticCurveTo(-27.5, 1, -26, -21);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();

    // Masthead banner block (pure graphic bar + center diamond, zero letters)
    ctx.fillStyle = ACCENT;
    ctx.fillRect(-13.5, -16.5, 37.5, 6.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.6);
    ctx.strokeRect(-13.5, -16.5, 37.5, 6.2);

    // Tiny geometric diamond emblem centered inside red masthead
    tracePoly([
      [5.2, -15.3],
      [7.8, -13.4],
      [5.2, -11.5],
      [2.6, -13.4],
    ]);
    ctx.fillStyle = PAPER;
    ctx.fill();

    // Double masthead divider rule
    ctx.beginPath();
    ctx.moveTo(-14, -7.8);
    ctx.lineTo(24.5, -7.8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.6);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Heavy abstract sports headline bars (no letters)
    ctx.fillStyle = INK;
    ctx.fillRect(-13.5, -5.2, 37.5, 3.2);
    ctx.fillRect(-13.5, -0.4, 27.5, 2.7);

    // Left column: halftone editorial photo block
    ctx.save();
    ctx.beginPath();
    ctx.rect(-13.5, 4.6, 16.5, 11.4);
    ctx.clip();
    ctx.fillStyle = PAPER;
    ctx.fillRect(-13.5, 4.6, 16.5, 11.4);

    // Accent diagonal graphic wedge + Ben-Day dots inside photo box
    tracePoly([
      [-13.5, 16],
      [-2.5, 7.5],
      [3.5, 16],
    ]);
    ctx.fillStyle = ACCENT;
    ctx.fill();

    ctx.fillStyle = INK;
    for (let gy = 6.2; gy <= 14.5; gy += 3.2) {
      for (let gx = -11.5; gx <= 1.5; gx += 3.2) {
        ctx.beginPath();
        ctx.arc(gx, gy, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.7);
    ctx.strokeRect(-13.5, 4.6, 16.5, 11.4);

    // Caption rule under photo box
    ctx.beginPath();
    ctx.moveTo(-13.2, 18.8);
    ctx.lineTo(2.4, 18.8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.8);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center column divider rule
    ctx.beginPath();
    ctx.moveTo(5.8, 4.6);
    ctx.lineTo(5.8, 19.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(1.4);
    ctx.stroke();

    // Right column: crisp horizontal article copy rules (zero letters)
    const colLines = [
      [8.6, 6.2, 23.6, 6.2],
      [8.6, 10.0, 23.6, 10.0],
      [8.6, 13.8, 23.6, 13.8],
      [8.6, 17.6, 18.8, 17.6],
    ];
    drawWoodcutHatch(colLines, 1.85);

    // Paper-pinch woodcut shadow hatch near the left edge where the wing clutches
    drawWoodcutHatch(
      [
        [-22, -12, -17, -9],
        [-22, -4, -16, -2],
        [-21, 5, -16, 7],
        [-21, 13, -16, 15],
      ],
      1.6,
    );

    // Master front-page ink border
    ctx.beginPath();
    ctx.moveTo(-26, -21);
    ctx.quadraticCurveTo(1, -24, 28, -20.5);
    ctx.quadraticCurveTo(30.5, 1, 29, 22);
    ctx.quadraticCurveTo(2, 24.5, -25, 22.5);
    ctx.quadraticCurveTo(-27.5, 1, -26, -21);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(4.0);
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }

  function drawDuckWingGrip() {
    // Expressive scalloped rubber-duck wing reaching forward to clutch the newspaper
    ctx.beginPath();
    ctx.moveTo(69, 121);
    ctx.bezierCurveTo(85, 117, 102, 117, 121, 121);
    // Top gripping feather
    ctx.bezierCurveTo(125, 123, 124, 128, 113, 129);
    // Middle gripping feather
    ctx.bezierCurveTo(126, 130, 128, 136, 114, 137);
    // Lower gripping feather
    ctx.bezierCurveTo(124, 139, 123, 145, 110, 145);
    // Sweeping lower wing contour back to torso
    ctx.bezierCurveTo(96, 150, 77, 147, 68, 135);
    ctx.bezierCurveTo(64, 130, 64, 124, 69, 121);
    ctx.closePath();

    ctx.fillStyle = PAPER;
    ctx.fill();

    // Subtle woodcut underside feather hatching
    drawWoodcutHatch(
      [
        [75, 136, 85, 141],
        [84, 138, 95, 142],
        [94, 139, 104, 142],
        [79, 127, 94, 126, 105, 128],
      ],
      1.7,
    );

    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(4.1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawShoutAndSparks() {
    // 1. Dynamic comic shout wedges bursting out of the screaming duck's beak
    traceTaperedWedge(157, 64, 183, 52, 2.2, 6.2);
    ctx.fillStyle = INK;
    ctx.fill();

    traceTaperedWedge(158, 75, 188, 75, 2.6, 7.2);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = sw(2.1);
    ctx.lineJoin = 'round';
    ctx.stroke();

    traceTaperedWedge(155, 86, 181, 96, 2.1, 5.8);
    ctx.fillStyle = INK;
    ctx.fill();

    // 2. Vintage 4-point concave comic sparks around the emblem perimeter
    drawStarSpark(164, 34, 11.2, 3.0, 0.14, PAPER, INK, 2.6);
    ctx.beginPath();
    ctx.arc(164, 34, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();

    drawStarSpark(33, 42, 10.0, 2.7, -0.18, ACCENT, INK, 2.5);
    drawStarSpark(28, 152, 9.4, 2.6, 0.24, PAPER, INK, 2.5);
    drawStarSpark(176, 113, 5.6, 1.6, 0.1, INK, null, 0);
    drawStarSpark(46, 26, 5.2, 1.5, -0.15, INK, null, 0);

    // Crisp comic splatter dots for lively print energy
    const dots = [
      [176, 44, 2.3, INK],
      [149, 22, 2.0, ACCENT],
      [22, 55, 2.1, INK],
      [40, 165, 2.2, ACCENT],
      [182, 65, 1.9, INK],
    ];
    for (let i = 0; i < dots.length; i++) {
      ctx.beginPath();
      ctx.arc(dots[i][0], dots[i][1], dots[i][2], 0, Math.PI * 2);
      ctx.fillStyle = dots[i][3];
      ctx.fill();
    }
  }

  ctx.save();
  try {
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2.6;

    drawPostalSealBackdrop();
    drawPostalCancelWaves();
    drawRubberDuckBody();
    drawDuckHeadDetails();
    drawCrown();
    drawFoldedNewspaper();
    drawDuckWingGrip();
    drawShoutAndSparks();
  } finally {
    ctx.restore();
  }
}
