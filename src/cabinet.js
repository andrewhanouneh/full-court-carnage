export function cabinet(canvas, cups, names) {
  const W = 960,
    H = 570,
    CW = 320,
    RH = 190;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const unlocked = new Set(Array.isArray(cups) || cups instanceof Set ? cups : []);
  const defaults = [
    'Referee',
    'Angry Grandma',
    'Hoops Gangster',
    'Chicken Robot',
    'Angry Coach',
    'Undead Center',
    'Accountant',
    'Furious Fans',
    'Phantom Cloak',
  ];
  const titles = Array.isArray(names) ? names : defaults;

  const lg = (x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  };
  const rg = (x0, y0, r0, x1, y1, r1, stops) => {
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  };
  const poly = (pts, close = true) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
  };
  const rr = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const el = (x, y, rx, ry, rot = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  };
  const fs = (fill, stroke = '#16091f', lw = 2) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && lw > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };
  const drawEye = (x, y, rx, ry, px, py, iris = '#1f2937', lid = 0) => {
    el(x, y, rx, ry);
    fs('#f8fafc', '#16091f', 1.6);
    el(x + px, y + py, rx * 0.48, ry * 0.52);
    fs(iris, null, 0);
    el(x + px, y + py, rx * 0.24, ry * 0.28);
    fs('#09050f', null, 0);
    el(x + px - rx * 0.16, y + py - ry * 0.18, Math.max(1, rx * 0.16), Math.max(1, ry * 0.16));
    fs('#ffffff', null, 0);
    if (lid) {
      ctx.beginPath();
      ctx.moveTo(x - rx - 1, y - ry * 0.6 + (lid > 0 ? -2 : 2));
      ctx.lineTo(x + rx + 1, y - ry * 0.6 + (lid > 0 ? 2 : -2));
      ctx.strokeStyle = '#16091f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  const drawBrow = (x0, y0, x1, y1, col = '#1b0f21', lw = 3.6) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Dark purple backdrop
  ctx.fillStyle = rg(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, 620, [0, '#2a1246', 0.6, '#170a28', 1, '#0c0516']);
  ctx.fillRect(0, 0, W, H);

  function drawCubby(x0, y0, isUnlocked, label) {
    const cx = x0 + CW / 2;
    const rx = x0 + 10,
      ry = y0 + 9,
      rw = CW - 20,
      rh = 144;
    const bx = x0 + 24,
      by = y0 + 18,
      bw = CW - 48,
      bh = 122;

    // Back recessed purple wall
    ctx.fillStyle = isUnlocked
      ? rg(cx, y0 + 62, 12, cx, y0 + 82, 155, [0, '#3e1e66', 0.55, '#220f3a', 1, '#120720'])
      : rg(cx, y0 + 70, 8, cx, y0 + 84, 145, [0, '#231338', 0.6, '#150a24', 1, '#0c0516']);
    ctx.fillRect(bx, by, bw, bh);

    // Subtle velvet back wall border molding
    ctx.strokeStyle = isUnlocked ? 'rgba(240,196,112,0.16)' : 'rgba(130,104,170,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);

    // Inner wooden perspective walls
    poly([
      [rx, ry],
      [bx, by],
      [bx, by + bh],
      [rx, ry + rh],
    ]);
    fs(lg(rx, ry, bx, ry, [0, '#5a3119', 1, '#261209']), '#190b05', 1);

    poly([
      [rx + rw, ry],
      [bx + bw, by],
      [bx + bw, by + bh],
      [rx + rw, ry + rh],
    ]);
    fs(lg(rx + rw, ry, bx + bw, ry, [0, '#4d2814', 1, '#200e07']), '#190b05', 1);

    poly([
      [rx, ry],
      [rx + rw, ry],
      [bx + bw, by],
      [bx, by],
    ]);
    fs(lg(cx, ry, cx, by, [0, '#381c0e', 1, '#1a0c06']), '#140804', 1);

    // Shelf floor deck
    poly([
      [rx, ry + rh],
      [bx, by + bh],
      [bx + bw, by + bh],
      [rx + rw, ry + rh],
    ]);
    fs(lg(cx, by + bh, cx, ry + rh, [0, '#2b150a', 0.5, '#59321a', 1, '#7a4725']), '#190b05', 1);

    // Recessed overhead spotlight cone
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx + 1, ry + 1, rw - 2, rh - 1);
    ctx.clip();
    poly([
      [cx - 18, ry + 5],
      [cx + 18, ry + 5],
      [cx + 105, ry + rh],
      [cx - 105, ry + rh],
    ]);
    ctx.fillStyle = isUnlocked
      ? lg(cx, ry + 5, cx, ry + rh, [
          0,
          'rgba(255,232,165,0.34)',
          0.45,
          'rgba(255,205,115,0.13)',
          1,
          'rgba(255,190,95,0.01)',
        ])
      : lg(cx, ry + 5, cx, ry + rh, [
          0,
          'rgba(162,132,235,0.18)',
          0.5,
          'rgba(115,82,190,0.06)',
          1,
          'rgba(70,45,130,0)',
        ]);
    ctx.fill();

    // Floor spotlight pool
    el(cx, y0 + 146, 86, 8);
    ctx.fillStyle = isUnlocked
      ? rg(cx, y0 + 146, 4, cx, y0 + 146, 86, [0, 'rgba(255,224,142,0.32)', 1, 'rgba(255,200,110,0)'])
      : rg(cx, y0 + 146, 4, cx, y0 + 146, 75, [0, 'rgba(155,125,225,0.15)', 1, 'rgba(110,80,180,0)']);
    ctx.fill();
    ctx.restore();

    // Spotlight fixture housing
    rr(cx - 22, ry + 1, 44, 7, 3);
    fs('#2b1812', '#120806', 1);
    el(cx, ry + 7, 14, 3);
    fs(isUnlocked ? '#fff4c4' : '#7b63a8', null, 0);

    // Outer wooden dividers & shelf fascia
    const woodV = lg(x0, y0, x0 + 10, y0, [0, '#784624', 0.45, '#593118', 1, '#31180b']);
    ctx.fillStyle = woodV;
    ctx.fillRect(x0, y0, 10, RH);
    ctx.fillStyle = lg(x0 + CW - 10, y0, x0 + CW, y0, [0, '#31180b', 0.55, '#593118', 1, '#784624']);
    ctx.fillRect(x0 + CW - 10, y0, 10, RH);

    // Top beam
    ctx.fillStyle = lg(cx, y0, cx, y0 + 9, [0, '#6e3f20', 0.5, '#4b2713', 1, '#261208']);
    ctx.fillRect(x0, y0, CW, 9);

    // Bottom thick shelf front
    ctx.fillStyle = lg(cx, y0 + 153, cx, y0 + RH, [
      0,
      '#9c6236',
      0.09,
      '#7a4824',
      0.22,
      '#5a3218',
      0.85,
      '#3b1e0e',
      1,
      '#210f07',
    ]);
    ctx.fillRect(x0, y0 + 153, CW, RH - 153);

    // Subtle wood grain lines on shelf front
    ctx.strokeStyle = 'rgba(20,8,3,0.22)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(x0 + 8, y0 + 162 + g * 9);
      ctx.bezierCurveTo(x0 + 100, y0 + 160 + g * 9, x0 + 210, y0 + 165 + g * 9, x0 + CW - 8, y0 + 162 + g * 9);
      ctx.stroke();
    }

    // Crisp shelf edge bevel & divider seam
    ctx.strokeStyle = 'rgba(255,212,155,0.26)';
    ctx.beginPath();
    ctx.moveTo(x0 + 1, y0 + 153.5);
    ctx.lineTo(x0 + CW - 1, y0 + 153.5);
    ctx.stroke();
    ctx.strokeStyle = '#180a05';
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, CW - 1, RH - 1);

    // Brass Plinth
    el(cx, y0 + 148, 56, 6.5);
    fs('rgba(8,3,14,0.62)', null, 0);

    const brass = (w, locked) =>
      locked
        ? lg(cx - w / 2, 0, cx + w / 2, 0, [
            0,
            '#22192e',
            0.25,
            '#46385a',
            0.5,
            '#62527a',
            0.78,
            '#362a47',
            1,
            '#191124',
          ])
        : lg(cx - w / 2, 0, cx + w / 2, 0, [
            0,
            '#5a3a0e',
            0.22,
            '#c8912d',
            0.45,
            '#fae28e',
            0.65,
            '#d49d35',
            0.85,
            '#875a16',
            1,
            '#442a08',
          ]);

    // Lower plinth base
    rr(cx - 52, y0 + 140, 104, 9, 2.5);
    fs(brass(104, !isUnlocked), '#170b07', 1.4);
    // Mid plinth tier
    rr(cx - 41, y0 + 131, 82, 10, 2);
    fs(brass(82, !isUnlocked), '#170b07', 1.4);
    // Upper collar
    poly([
      [cx - 26, y0 + 131],
      [cx - 21, y0 + 123],
      [cx + 21, y0 + 123],
      [cx + 26, y0 + 131],
    ]);
    fs(brass(52, !isUnlocked), '#170b07', 1.4);

    // Plinth highlights & emblem dot
    ctx.strokeStyle = isUnlocked ? 'rgba(255,248,205,0.65)' : 'rgba(180,165,210,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 48, y0 + 141.5);
    ctx.lineTo(cx + 48, y0 + 141.5);
    ctx.moveTo(cx - 37, y0 + 132.5);
    ctx.lineTo(cx + 37, y0 + 132.5);
    ctx.stroke();

    poly([
      [cx, y0 + 133],
      [cx + 5, y0 + 136],
      [cx, y0 + 139],
      [cx - 5, y0 + 136],
    ]);
    fs(isUnlocked ? '#fff1b3' : '#4a3d5f', '#241406', 0.8);

    // Brass Nameplate on shelf front
    const px = cx - 122,
      py = y0 + 159,
      pw = 244,
      ph = 25;
    rr(px, py + 1.5, pw, ph, 3.5);
    fs('rgba(10,4,15,0.55)', null, 0);

    rr(px, py, pw, ph, 3.5);
    fs(
      isUnlocked
        ? lg(px, py, px, py + ph, [0, '#f7dd88', 0.35, '#d69f38', 0.85, '#9e6b1c', 1, '#6f480e'])
        : lg(px, py, px, py + ph, [0, '#362a47', 0.5, '#281e38', 1, '#1d152b']),
      isUnlocked ? '#3a2206' : '#120b1c',
      1.5,
    );

    rr(px + 2.5, py + 2.5, pw - 5, ph - 5, 2);
    ctx.strokeStyle = isUnlocked ? 'rgba(255,247,208,0.55)' : 'rgba(170,150,205,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (const [rxp, ryp] of [
      [px + 7, py + 6.5],
      [px + pw - 7, py + 6.5],
      [px + 7, py + ph - 6.5],
      [px + pw - 7, py + ph - 6.5],
    ]) {
      el(rxp, ryp, 2, 2);
      fs(isUnlocked ? '#5e3c0d' : '#53456b', null, 0);
    }

    // Legible bold condensed title scaled to fit
    const text = String(label || '').toUpperCase();
    const maxW = pw - 28;
    let size = 16.5;
    const fontFor = (s) => `800 ${s}px "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif`;
    ctx.font = fontFor(size);
    const m = ctx.measureText(text).width;
    if (m > maxW && m > 0) {
      size = Math.max(9.5, Math.floor(size * (maxW / m) * 10) / 10);
      ctx.font = fontFor(size);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isUnlocked) {
      ctx.fillStyle = 'rgba(255,244,195,0.65)';
      ctx.fillText(text, cx, py + ph / 2 + 1.5, maxW);
      ctx.fillStyle = '#231305';
      ctx.fillText(text, cx, py + ph / 2 + 0.5, maxW);
    } else {
      ctx.fillStyle = 'rgba(8,4,14,0.75)';
      ctx.fillText(text, cx, py + ph / 2 + 1.5, maxW);
      ctx.fillStyle = '#b9acd0';
      ctx.fillText(text, cx, py + ph / 2 + 0.5, maxW);
    }
  }

  function drawLockedHead() {
    el(0, 0, 50, 48);
    fs(rg(0, -6, 6, 0, 0, 50, [0, 'rgba(128,96,196,0.26)', 1, 'rgba(50,30,90,0)']), null, 0);

    // Shoulders silhouette
    poly([
      [-34, 48],
      [-27, 32],
      [-12, 26],
      [12, 26],
      [27, 32],
      [34, 48],
    ]);
    fs(lg(0, 26, 0, 48, [0, '#221636', 1, '#120a1f']), '#473663', 1.5);

    // Head silhouette
    el(0, -2, 29, 34);
    fs(rg(-8, -14, 4, 0, 0, 38, [0, '#2c1e45', 0.65, '#191029', 1, '#0d0717']), '#534073', 1.8);

    // Embossed question mark
    ctx.font = '900 40px "Arial Narrow", "Impact", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,4,14,0.75)';
    ctx.fillText('?', 1.5, 2);
    ctx.fillStyle = lg(0, -20, 0, 20, [0, '#cfc2e6', 0.55, '#8f7eb0', 1, '#5d4e78']);
    ctx.fillText('?', 0, 0);
  }

  // 0: Referee — black striped hat, whistle
  function drawReferee() {
    // Striped shirt collar
    ctx.save();
    poly([
      [-30, 48],
      [-24, 31],
      [24, 31],
      [30, 48],
    ]);
    ctx.clip();
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-32, 30, 64, 20);
    ctx.fillStyle = '#14151c';
    for (let x = -28; x <= 26; x += 10) ctx.fillRect(x, 30, 5, 20);
    ctx.restore();
    poly([
      [-30, 48],
      [-24, 31],
      [24, 31],
      [30, 48],
    ]);
    fs(null, '#15091f', 2);

    // Black undershirt V & neck
    poly([
      [-11, 31],
      [0, 44],
      [11, 31],
    ]);
    fs('#181822', '#15091f', 1.6);
    rr(-10, 21, 20, 14, 4);
    fs('#d99b72', '#15091f', 1.8);

    // Ears
    el(-30, 3, 5.5, 9);
    fs('#e4a77d', '#15091f', 1.8);
    el(30, 3, 5.5, 9);
    fs('#d4936a', '#15091f', 1.8);

    // Head
    rr(-29, -20, 58, 50, 22);
    fs(rg(-9, -6, 6, 0, 4, 38, [0, '#f7c59f', 0.65, '#e29e74', 1, '#bd754e']), '#15091f', 2.2);

    // Striped ref cap
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -16, 31, Math.PI, 0);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#171923';
    ctx.fillRect(-34, -50, 68, 36);
    ctx.fillStyle = '#f8fafc';
    for (let sx = -24; sx <= 24; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, -50);
      ctx.quadraticCurveTo(sx * 1.15, -32, sx * 1.1, -14);
      ctx.lineTo(sx * 1.1 + 5, -14);
      ctx.quadraticCurveTo(sx * 1.15 + 5, -32, sx + 5, -50);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, -16, 31, Math.PI, 0);
    ctx.closePath();
    fs(null, '#15091f', 2.2);

    // Cap button & glossy visor
    el(0, -47, 4, 3);
    fs('#181822', '#15091f', 1.5);
    ctx.beginPath();
    ctx.moveTo(-34, -17);
    ctx.quadraticCurveTo(0, -25, 36, -16);
    ctx.quadraticCurveTo(2, -7, -34, -17);
    fs(lg(0, -24, 0, -10, [0, '#34384a', 0.5, '#171922', 1, '#090a10']), '#100717', 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-22, -17);
    ctx.quadraticCurveTo(0, -21, 24, -16);
    ctx.stroke();

    // Stern eyes, brows, nose & puffed cheeks
    drawEye(-12, -2, 6, 4.6, 1, 0, '#2c3e50', 1);
    drawEye(12, -2, 6, 4.6, -1, 0, '#2c3e50', -1);
    drawBrow(-22, -10, -4, -5, '#181822', 4);
    drawBrow(22, -10, 4, -5, '#181822', 4);
    poly(
      [
        [0, -2],
        [-3, 9],
        [4, 9],
      ],
      false,
    );
    fs(null, '#8f4f32', 2);
    el(-14, 15, 7, 5);
    fs('rgba(235,105,95,0.32)', null, 0);

    // Puckered mouth blowing whistle
    el(2, 18, 6.5, 5);
    fs('#7f2a2a', '#15091f', 1.8);

    // Lanyard cord
    ctx.beginPath();
    ctx.moveTo(35, 22);
    ctx.quadraticCurveTo(32, 38, 13, 47);
    ctx.strokeStyle = '#14151c';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Silver whistle
    rr(4, 14, 24, 7, 2.5);
    fs(lg(4, 14, 4, 21, [0, '#ffffff', 0.45, '#b8c4d4', 1, '#546173']), '#15091f', 1.8);
    el(29, 19.5, 7.5, 7.5);
    fs(rg(27, 17, 1, 29, 19.5, 8, [0, '#ffffff', 0.5, '#b7c4d6', 1, '#4c596b']), '#15091f', 1.8);
    el(28, 19.5, 2.5, 2.5);
    fs('#2d3748', null, 0);

    // Crisp whistle sound puffs
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(39, 12);
    ctx.lineTo(46, 8);
    ctx.moveTo(41, 18);
    ctx.lineTo(49, 17);
    ctx.moveTo(39, 24);
    ctx.lineTo(46, 27);
    ctx.stroke();
  }

  // 1: Angry Grandma — bun, glasses
  function drawGrandma() {
    // Lace shawl collar
    poly([
      [-33, 48],
      [-27, 33],
      [27, 33],
      [33, 48],
    ]);
    fs('#5b326e', '#15091f', 2);
    ctx.fillStyle = '#f8f0ff';
    for (let x = -22; x <= 22; x += 9) {
      el(x, 36, 5.5, 4.5);
      fs('#f3e8ff', '#3d2252', 1.3);
    }

    // High hair bun & crossed gold hairpins
    ctx.strokeStyle = '#e5a93c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-25, -49);
    ctx.lineTo(25, -31);
    ctx.moveTo(25, -49);
    ctx.lineTo(-25, -31);
    ctx.stroke();
    el(-25, -49, 3.3, 3.3);
    fs('#fde047', '#15091f', 1.3);
    el(25, -49, 3.3, 3.3);
    fs('#fde047', '#15091f', 1.3);

    el(0, -40, 20, 14);
    fs(rg(-6, -45, 3, 0, -40, 22, [0, '#f1f5f9', 0.6, '#cbd5e1', 1, '#64748b']), '#15091f', 2.2);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -40, 11, 0.4, 2.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -41, 6, 3.2, 5.9);
    ctx.stroke();

    // Side silver hair puffs
    el(-26, -11, 13, 18, -0.2);
    fs('#cbd5e1', '#15091f', 2);
    el(26, -11, 13, 18, 0.2);
    fs('#b6c2d1', '#15091f', 2);

    // Face
    el(0, 4, 29, 31);
    fs(rg(-9, -6, 4, 0, 4, 34, [0, '#ffe0cc', 0.65, '#f0b695', 1, '#c98566']), '#15091f', 2.2);

    // Silver forehead bangs
    ctx.beginPath();
    ctx.moveTo(-29, -8);
    ctx.quadraticCurveTo(-15, -32, 0, -25);
    ctx.quadraticCurveTo(15, -32, 29, -8);
    ctx.quadraticCurveTo(14, -20, 0, -17);
    ctx.quadraticCurveTo(-14, -20, -29, -8);
    fs(lg(0, -30, 0, -10, [0, '#f8fafc', 1, '#94a3b8']), '#15091f', 2);

    // Wrinkles & rosy angry cheeks
    ctx.strokeStyle = 'rgba(138,70,50,0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-9, -15);
    ctx.lineTo(9, -15);
    ctx.moveTo(-23, 12);
    ctx.quadraticCurveTo(-16, 15, -14, 22);
    ctx.moveTo(23, 12);
    ctx.quadraticCurveTo(16, 15, 14, 22);
    ctx.stroke();
    el(-18, 9, 6, 4);
    fs('rgba(239,68,68,0.34)', null, 0);
    el(18, 9, 6, 4);
    fs('rgba(239,68,68,0.34)', null, 0);

    // Eyes
    drawEye(-13, -1, 5.8, 5, 1, 0, '#334155', 1);
    drawEye(13, -1, 5.8, 5, -1, 0, '#334155', -1);

    // Vintage cat-eye glasses
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 3, -4);
      ctx.lineTo(s * 31, -11);
      ctx.quadraticCurveTo(s * 28, 7, s * 14, 7);
      ctx.quadraticCurveTo(s * 3, 7, s * 3, -4);
      ctx.closePath();
      fs('rgba(186,230,253,0.34)', '#9f1239', 2.8);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s * 10, -5);
      ctx.lineTo(s * 17, 3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-3, -3);
    ctx.lineTo(3, -3);
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Fierce angry eyebrows above glasses
    drawBrow(-25, -15, -3, -8, '#64748b', 4);
    drawBrow(25, -15, 3, -8, '#64748b', 4);

    // Nose & furious scowl
    el(0, 8, 4.5, 3.2);
    fs('#e29a78', '#8c4b32', 1.4);
    ctx.beginPath();
    ctx.moveTo(-13, 22);
    ctx.quadraticCurveTo(0, 13, 13, 22);
    ctx.quadraticCurveTo(0, 19, -13, 22);
    fs('#881337', '#15091f', 1.8);

    // Pearl necklace
    for (let i = -3; i <= 3; i++) {
      el(i * 6.5, 37 + Math.abs(i) * -0.7, 3.4, 3.4);
      fs(rg(i * 6.5 - 1, 35.5, 0.5, i * 6.5, 37, 3.5, [0, '#ffffff', 1, '#cbd5e1']), '#475569', 0.9);
    }
  }

  // 2: Basketball Gangster — fedora
  function drawGangster() {
    // Pinstripe collar & crimson tie
    poly([
      [-34, 48],
      [-27, 32],
      [27, 32],
      [34, 48],
    ]);
    fs('#1e1d2b', '#100817', 2);
    ctx.strokeStyle = 'rgba(226,232,240,0.22)';
    ctx.lineWidth = 1;
    for (let x = -24; x <= 24; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 33);
      ctx.lineTo(x * 1.12, 48);
      ctx.stroke();
    }
    poly([
      [-11, 32],
      [0, 46],
      [11, 32],
    ]);
    fs('#f8fafc', '#15091f', 1.5);
    poly([
      [-4, 34],
      [4, 34],
      [6, 48],
      [-6, 48],
    ]);
    fs('#b91c1c', '#15091f', 1.5);

    // Basketball head
    ctx.save();
    el(0, 4, 33, 33);
    fs(rg(-11, -7, 4, 0, 4, 36, [0, '#ff9f43', 0.52, '#e05a17', 0.88, '#962b08', 1, '#5e1704']), '#15091f', 2.4);
    el(0, 4, 32, 32);
    ctx.clip();
    ctx.strokeStyle = '#1b0d09';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, 40);
    ctx.moveTo(-34, 5);
    ctx.quadraticCurveTo(0, 11, 34, 5);
    ctx.moveTo(-24, -26);
    ctx.quadraticCurveTo(-8, 4, -24, 34);
    ctx.moveTo(24, -26);
    ctx.quadraticCurveTo(8, 4, 24, 34);
    ctx.stroke();
    // Cast shadow from tilted hat
    ctx.fillStyle = 'rgba(15,6,24,0.42)';
    ctx.fillRect(-35, -30, 70, 23);
    ctx.restore();

    // Menacing gangster eyes
    poly([
      [-22, -4],
      [-5, 0],
      [-9, 6],
      [-21, 4],
    ]);
    fs('#f8fafc', '#15091f', 1.8);
    poly([
      [22, -4],
      [5, 0],
      [9, 6],
      [21, 4],
    ]);
    fs('#f8fafc', '#15091f', 1.8);
    el(-13, 1.5, 2.5, 2.5);
    fs('#110817', null, 0);
    el(13, 1.5, 2.5, 2.5);
    fs('#110817', null, 0);
    drawBrow(-24, -7, -4, -1, '#14091a', 4.2);
    drawBrow(24, -7, 4, -1, '#14091a', 4.2);

    // Tough clenched sneer with gleaming gold tooth
    ctx.beginPath();
    ctx.moveTo(-17, 17);
    ctx.quadraticCurveTo(0, 14, 18, 15);
    ctx.quadraticCurveTo(16, 26, 2, 25);
    ctx.quadraticCurveTo(-15, 25, -17, 17);
    fs('#f8fafc', '#15091f', 2);
    ctx.fillStyle = lg(4, 15, 11, 25, [0, '#fef08a', 0.5, '#eab308', 1, '#a16207']);
    ctx.fillRect(4, 16, 6.5, 8.5);
    ctx.strokeStyle = '#15091f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-16, 20.5);
    ctx.lineTo(16, 19.5);
    for (const tx of [-9, -2, 4, 10.5]) {
      ctx.moveTo(tx, 15.5);
      ctx.lineTo(tx, 24.5);
    }
    ctx.stroke();

    // Tilted Fedora Hat
    ctx.save();
    ctx.translate(-2, -23);
    ctx.rotate(-0.14);
    el(0, 7, 46, 10.5);
    fs(lg(-45, 7, 45, 7, [0, '#181826', 0.35, '#3b3c54', 0.7, '#242538', 1, '#12121d']), '#0c0612', 2.2);
    poly([
      [-29, 5],
      [-23, -24],
      [-7, -27],
      [0, -21],
      [7, -27],
      [23, -24],
      [29, 5],
    ]);
    fs(lg(-28, -24, 28, 5, [0, '#464863', 0.45, '#28293d', 1, '#141421']), '#0c0612', 2.2);
    // Crimson band & brass pin
    poly([
      [-27.5, -2],
      [27.5, -2],
      [29, 5.5],
      [-29, 5.5],
    ]);
    fs(lg(-28, 0, 28, 0, [0, '#7f1d1d', 0.45, '#dc2626', 0.8, '#991b1b', 1, '#450a0a']), '#15091f', 1.6);
    rr(-20, -1, 10, 5.5, 1.5);
    fs('#facc15', '#422006', 1);
    ctx.restore();
  }

  // 3: Chicken Robot
  function drawChickenRobot() {
    // Industrial caution collar & steel neck
    poly([
      [-28, 48],
      [-22, 33],
      [22, 33],
      [28, 48],
    ]);
    fs('#eab308', '#15091f', 2);
    ctx.save();
    poly([
      [-28, 48],
      [-22, 33],
      [22, 33],
      [28, 48],
    ]);
    ctx.clip();
    ctx.fillStyle = '#18181f';
    for (let x = -34; x <= 32; x += 13) {
      poly([
        [x, 32],
        [x + 6, 32],
        [x - 1, 50],
        [x - 7, 50],
      ]);
      ctx.fill();
    }
    ctx.restore();
    rr(-10, 24, 20, 12, 3);
    fs(lg(-10, 0, 10, 0, [0, '#475569', 0.5, '#cbd5e1', 1, '#334155']), '#15091f', 1.8);

    // Metallic red serrated comb on top
    poly([
      [-16, -21],
      [-22, -45],
      [-7, -33],
      [0, -52],
      [9, -34],
      [22, -46],
      [17, -21],
    ]);
    fs(lg(0, -52, 0, -20, [0, '#ff5252', 0.55, '#dc2626', 1, '#7f1d1d']), '#15091f', 2.2);

    // Chrome angular robot head
    poly([
      [-29, -12],
      [-21, -28],
      [21, -28],
      [29, -12],
      [27, 20],
      [15, 31],
      [-15, 31],
      [-27, 20],
    ]);
    fs(lg(-29, -24, 29, 28, [0, '#f1f5f9', 0.35, '#94a3b8', 0.72, '#64748b', 1, '#334155']), '#15091f', 2.3);

    // Panel seam & cheek vents
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, -11);
    for (const s of [-1, 1]) {
      for (let v = 0; v < 3; v++) {
        ctx.moveTo(s * 16, 12 + v * 4);
        ctx.lineTo(s * 24, 10 + v * 4);
      }
    }
    ctx.stroke();
    for (const [rx, ry] of [
      [-18, -22],
      [18, -22],
      [-23, 18],
      [23, 18],
    ]) {
      el(rx, ry, 2, 2);
      fs('#1e293b', null, 0);
    }

    // Glowing red cybernetic visor
    rr(-25, -12, 50, 13, 4);
    fs('#120a18', '#09050f', 2);
    rr(-21, -9.5, 42, 8, 3);
    fs(lg(-21, -5, 21, -5, [0, '#991b1b', 0.3, '#ff2e2e', 0.5, '#ff8080', 0.7, '#ff2e2e', 1, '#991b1b']), null, 0);
    el(-11, -5.5, 4, 3);
    fs('#fff1f2', null, 0);
    el(11, -5.5, 4, 3);
    fs('#fff1f2', null, 0);

    // Mechanical red wattle
    el(-8, 30, 5.5, 7, -0.15);
    fs('#dc2626', '#15091f', 1.8);
    el(8, 30, 5.5, 7, 0.15);
    fs('#b91c1c', '#15091f', 1.8);

    // Articulated metallic golden beak
    poly([
      [-11, 14],
      [11, 14],
      [0, 29],
    ]);
    fs('#1a0c1c', '#15091f', 1.8);
    poly([
      [-9, 17],
      [9, 17],
      [0, 28],
    ]);
    fs(lg(0, 17, 0, 28, [0, '#d97706', 1, '#78350f']), '#15091f', 1.8);
    poly([
      [-15, 4],
      [0, 0],
      [15, 4],
      [0, 21],
    ]);
    fs(lg(-12, 2, 12, 18, [0, '#fef08a', 0.45, '#f59e0b', 1, '#92400e']), '#15091f', 2.1);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 20);
    ctx.stroke();
  }

  // 4: Angry Coach — sweatband
  function drawCoach() {
    // Polo collar & whistle cord
    poly([
      [-34, 48],
      [-27, 32],
      [27, 32],
      [34, 48],
    ]);
    fs('#1d4ed8', '#15091f', 2);
    poly([
      [-16, 32],
      [-6, 44],
      [0, 36],
      [6, 44],
      [16, 32],
    ]);
    fs('#f8fafc', '#15091f', 1.6);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 33);
    ctx.lineTo(0, 47);
    ctx.lineTo(11, 33);
    ctx.stroke();

    // Thick neck & ears
    rr(-14, 24, 28, 13, 4);
    fs('#d97a63', '#15091f', 1.8);
    el(-34, 2, 6, 9);
    fs('#ec9076', '#15091f', 1.8);
    el(34, 2, 6, 9);
    fs('#d4755d', '#15091f', 1.8);

    // Spiky buzz hair above sweatband
    poly([
      [-30, -24],
      [-25, -42],
      [-15, -36],
      [-8, -46],
      [0, -37],
      [9, -46],
      [17, -36],
      [26, -42],
      [30, -24],
    ]);
    fs('#3b2316', '#15091f', 2);

    // Flushed burly head
    rr(-32, -26, 64, 60, 22);
    fs(rg(-10, -4, 6, 0, 6, 40, [0, '#ffae94', 0.55, '#eb7f67', 1, '#b84937']), '#15091f', 2.3);

    // Terrycloth sweatband
    rr(-33, -29, 66, 15, 5);
    fs('#f8fafc', '#15091f', 2.1);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-32, -24, 64, 5.5);
    ctx.strokeStyle = 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 1;
    for (let x = -26; x <= 26; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, -28);
      ctx.lineTo(x, -15);
      ctx.stroke();
    }

    // Popping angry vein on temple
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -12);
    ctx.lineTo(22, -9);
    ctx.lineTo(26, -12);
    ctx.moveTo(18, -5);
    ctx.lineTo(22, -8);
    ctx.lineTo(26, -5);
    ctx.stroke();

    // Furious eyes & heavy furrowed brows
    drawEye(-13, 1, 6.5, 5.5, 1.2, 0.5, '#1e293b', 1);
    drawEye(13, 1, 6.5, 5.5, -1.2, 0.5, '#1e293b', -1);
    drawBrow(-26, -10, -3, -2, '#2d180e', 5);
    drawBrow(26, -10, 3, -2, '#2d180e', 5);

    // Nose
    el(0, 8, 6.5, 4.5);
    fs('#de6c54', '#7f2f21', 1.6);

    // Wide roaring open mouth
    rr(-20, 14, 40, 17, 7);
    fs('#450a0a', '#15091f', 2.2);
    el(0, 27, 13, 5);
    fs('#f43f5e', null, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, 15, 32, 4.5);
    ctx.fillRect(-14, 27, 28, 3.5);
    ctx.strokeStyle = '#15091f';
    ctx.lineWidth = 1.2;
    for (let tx = -10; tx <= 10; tx += 6.5) {
      ctx.beginPath();
      ctx.moveTo(tx, 15);
      ctx.lineTo(tx, 19.5);
      ctx.stroke();
    }
  }

  // 5: Green Undead Center
  function drawUndead() {
    // Torn purple/gold basketball jersey collar
    poly([
      [-34, 48],
      [-27, 33],
      [-15, 36],
      [-8, 32],
      [0, 41],
      [9, 32],
      [18, 37],
      [27, 33],
      [34, 48],
    ]);
    fs('#581c87', '#15091f', 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 34);
    ctx.lineTo(0, 44);
    ctx.lineTo(18, 34);
    ctx.stroke();

    // Steel neck bolts
    for (const s of [-1, 1]) {
      rr(s > 0 ? 25 : -36, 16, 11, 7, 2);
      fs(lg(0, 16, 0, 23, [0, '#e2e8f0', 0.5, '#94a3b8', 1, '#334155']), '#15091f', 1.8);
    }

    // Tall gaunt flat-topped undead head
    poly([
      [-28, -34],
      [-22, -43],
      [22, -43],
      [28, -34],
      [30, -4],
      [24, 12],
      [26, 26],
      [14, 34],
      [-14, 34],
      [-26, 26],
      [-24, 12],
      [-30, -4],
    ]);
    fs(rg(-9, -15, 6, 0, 0, 44, [0, '#a3e635', 0.55, '#65a30d', 0.88, '#365314', 1, '#1a2e05']), '#15091f', 2.3);

    // Messy dark undead hair fringe
    poly([
      [-27, -34],
      [-22, -44],
      [22, -44],
      [27, -34],
      [18, -37],
      [9, -32],
      [0, -38],
      [-11, -32],
      [-19, -37],
    ]);
    fs('#1a1224', '#0f0817', 1.8);

    // Stitched forehead scar
    ctx.strokeStyle = '#1e2910';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -31);
    ctx.lineTo(22, -20);
    for (let t = 0.2; t <= 0.85; t += 0.22) {
      const sx = 4 + 18 * t,
        sy = -31 + 11 * t;
      ctx.moveTo(sx - 2.5, sy + 3.5);
      ctx.lineTo(sx + 2.5, sy - 3.5);
    }
    ctx.stroke();

    // Sunken eye sockets & glowing amber eyes
    el(-13, -5, 9.5, 8);
    fs('#27143b', '#15091f', 1.6);
    el(13, -5, 9.5, 8);
    fs('#27143b', '#15091f', 1.6);
    el(-13, -5, 4.5, 4);
    fs('#fde047', '#ca8a04', 1);
    el(13, -5, 4.5, 4);
    fs('#fde047', '#ca8a04', 1);
    el(-13, -5, 1.7, 1.7);
    fs('#15091f', null, 0);
    el(13, -5, 1.7, 1.7);
    fs('#15091f', null, 0);
    drawBrow(-24, -14, -3, -9, '#1f360d', 4);
    drawBrow(24, -14, 3, -9, '#1f360d', 4);

    // Hollow skeletal nose
    poly([
      [0, 1],
      [-4, 10],
      [4, 10],
    ]);
    fs('#1e2d10', null, 0);

    // Snarling uneven undead teeth
    rr(-18, 15, 36, 13, 4);
    fs('#1c0d1f', '#15091f', 2);
    const teeth = [
      [-15, 16, 6, 6],
      [-8, 16, 6, 5],
      [5, 16, 6, 6],
      [12, 16, 5, 5],
      [-12, 23, 6, 4.5],
      [-2, 22, 6, 5.5],
      [8, 23, 6, 4.5],
    ];
    for (const [tx, ty, tw, th] of teeth) {
      rr(tx, ty, tw, th, 1.2);
      fs('#fef08a', '#3f3f16', 1);
    }
  }

  // 6: Accountant — glasses
  function drawAccountant() {
    // Charcoal jacket, crisp white collar & green tie
    poly([
      [-33, 48],
      [-26, 33],
      [26, 33],
      [33, 48],
    ]);
    fs('#334155', '#15091f', 2);
    poly([
      [-14, 33],
      [0, 47],
      [14, 33],
    ]);
    fs('#f8fafc', '#15091f', 1.6);
    poly([
      [-4, 35],
      [4, 35],
      [6, 48],
      [-6, 48],
    ]);
    fs('#059669', '#15091f', 1.5);
    rr(-9, 23, 18, 13, 4);
    fs('#e2ab85', '#15091f', 1.6);

    // Pencil tucked behind right ear
    ctx.save();
    ctx.translate(29, -12);
    ctx.rotate(-0.48);
    rr(-16, -3.5, 34, 7, 1.5);
    fs('#facc15', '#15091f', 1.6);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-16, -3, 6, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-10, -3, 4, 6);
    poly([
      [18, -3.5],
      [26, 0],
      [18, 3.5],
    ]);
    fs('#fed7aa', '#15091f', 1.5);
    poly([
      [23, -1.4],
      [26, 0],
      [23, 1.4],
    ]);
    fs('#1e293b', null, 0);
    ctx.restore();

    // Ears
    el(-28, 4, 5, 8);
    fs('#f3be9a', '#15091f', 1.8);
    el(28, 4, 5, 8);
    fs('#e0a682', '#15091f', 1.8);

    // Neat oval face
    el(0, 3, 27, 33);
    fs(rg(-8, -8, 4, 0, 3, 36, [0, '#ffdfc8', 0.65, '#f0b892', 1, '#cc8b66']), '#15091f', 2.2);

    // Combed side-part hair
    ctx.beginPath();
    ctx.moveTo(-28, -4);
    ctx.quadraticCurveTo(-30, -34, -6, -38);
    ctx.quadraticCurveTo(22, -41, 29, -12);
    ctx.quadraticCurveTo(24, -22, 12, -23);
    ctx.lineTo(-10, -18);
    ctx.quadraticCurveTo(-22, -20, -28, -4);
    fs(lg(0, -40, 0, -10, [0, '#5c3a21', 1, '#2b180c']), '#15091f', 2.1);
    ctx.strokeStyle = 'rgba(255,220,185,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -33);
    ctx.quadraticCurveTo(8, -34, 18, -26);
    ctx.stroke();

    // Focused intense eyes
    drawEye(-13, -1, 5.2, 4.6, 0.5, 0, '#1e3a5f', 0);
    drawEye(13, -1, 5.2, 4.6, -0.5, 0, '#1e3a5f', 0);

    // Large rectangular thick-framed accountant glasses
    for (const gx of [-27, 3]) {
      rr(gx, -11, 24, 18, 3.5);
      fs('rgba(209,250,229,0.28)', '#14151c', 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx + 5, -7);
      ctx.lineTo(gx + 13, 3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-3, -3);
    ctx.lineTo(3, -3);
    ctx.strokeStyle = '#14151c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Pinched stressed brows, straight nose & tight disapproving mouth
    drawBrow(-22, -15, -5, -12, '#2b180c', 3.4);
    drawBrow(22, -15, 5, -12, '#2b180c', 3.4);
    poly(
      [
        [0, -2],
        [-2, 10],
        [4, 10],
      ],
      false,
    );
    fs(null, '#9c6244', 1.8);
    ctx.beginPath();
    ctx.moveTo(-10, 20);
    ctx.quadraticCurveTo(0, 17, 10, 20);
    ctx.strokeStyle = '#5c2424';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 7: Three Furious Cheering Fans
  function drawFans() {
    // Shared crowd jerseys
    poly([
      [-62, 48],
      [-55, 31],
      [55, 31],
      [62, 48],
    ]);
    fs(lg(-60, 32, 60, 48, [0, '#b91c1c', 0.5, '#6b21a8', 1, '#ca8a04']), '#15091f', 2);

    const fanHead = (tx, ty, sc, skin, hair, hat, paint) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(sc, sc);

      el(0, 2, 26, 28);
      fs(rg(-7, -8, 3, 0, 2, 30, [0, skin[0], 1, skin[1]]), '#15091f', 2.4);

      if (hat === 'cap') {
        // Backward red cap
        ctx.beginPath();
        ctx.arc(0, -12, 25, Math.PI, 0);
        ctx.closePath();
        fs('#dc2626', '#15091f', 2.2);
        rr(-34, -17, 16, 7, 3);
        fs('#991b1b', '#15091f', 2);
      } else if (hat === 'band') {
        // Spiky hair + gold headband
        poly([
          [-24, -14],
          [-22, -38],
          [-9, -27],
          [0, -42],
          [11, -27],
          [23, -37],
          [24, -14],
        ]);
        fs(hair, '#15091f', 2.2);
        rr(-26, -20, 52, 9, 3);
        fs('#facc15', '#15091f', 2);
      } else {
        // Purple & gold knit beanie with pom
        el(0, -40, 8, 8);
        fs('#facc15', '#15091f', 2);
        ctx.beginPath();
        ctx.arc(0, -14, 26, Math.PI, 0);
        ctx.closePath();
        fs('#7e22ce', '#15091f', 2.2);
        rr(-27, -20, 54, 10, 4);
        fs('#facc15', '#15091f', 2);
      }

      // Face war-paint stripes
      ctx.fillStyle = paint;
      ctx.fillRect(-20, 3, 9, 3.5);
      ctx.fillRect(11, 3, 9, 3.5);

      // Furious eyes & brows
      drawEye(-10, -4, 5, 4.4, 0.8, 0, '#1e293b', 1);
      drawEye(10, -4, 5, 4.4, -0.8, 0, '#1e293b', -1);
      drawBrow(-19, -11, -2, -6, '#16091f', 3.6);
      drawBrow(19, -11, 2, -6, '#16091f', 3.6);

      // Screaming cheering mouth
      el(0, 14, 13.5, 9.5);
      fs('#450a0a', '#15091f', 2.2);
      el(0, 19, 8, 4);
      fs('#fb7185', null, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, 6, 20, 4);
      ctx.restore();
    };

    fanHead(-42, 10, 0.72, ['#f4b991', '#c77c52'], '#291a12', 'cap', '#18181b');
    fanHead(42, 10, 0.72, ['#b8734b', '#7c4324'], '#18141c', 'band', '#f8fafc');
    fanHead(0, 0, 0.84, ['#ffd6b8', '#d9936a'], '#3b2316', 'beanie', '#7e22ce');

    // Raised cheering fists flanking the trio
    for (const s of [-1, 1]) {
      rr(s * 62 - 7, 17, 14, 14, 4);
      fs(s < 0 ? '#e6a377' : '#a8653f', '#15091f', 1.8);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(s * 66, 12);
      ctx.lineTo(s * 71, 6);
      ctx.moveTo(s * 57, 10);
      ctx.lineTo(s * 59, 4);
      ctx.stroke();
    }
  }

  // 8: Ghost in Cloak
  function drawGhostCloak() {
    // Ethereal cyan/violet spectral aura
    el(0, 0, 56, 54);
    fs(
      rg(0, -2, 6, 0, 0, 56, [0, 'rgba(56,189,248,0.34)', 0.55, 'rgba(139,92,246,0.16)', 1, 'rgba(30,10,60,0)']),
      null,
      0,
    );

    // Sweeping tattered hooded cloak hovering over plinth
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(28, -42, 36, -12, 39, 14);
    ctx.lineTo(46, 44);
    ctx.lineTo(31, 39);
    ctx.lineTo(22, 47);
    ctx.lineTo(9, 40);
    ctx.lineTo(0, 47);
    ctx.lineTo(-9, 40);
    ctx.lineTo(-22, 47);
    ctx.lineTo(-31, 39);
    ctx.lineTo(-46, 44);
    ctx.lineTo(-39, 14);
    ctx.bezierCurveTo(-36, -12, -28, -42, 0, -52);
    ctx.closePath();
    fs(lg(-42, -48, 42, 46, [0, '#4c1d95', 0.35, '#2e1065', 0.72, '#1e1b4b', 1, '#0f0a24']), '#0b0518', 2.3);

    // Spectral rim highlight along hood edges
    ctx.strokeStyle = 'rgba(125,211,252,0.58)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, 16);
    ctx.bezierCurveTo(-34, -12, -26, -40, 0, -50);
    ctx.bezierCurveTo(26, -40, 34, -12, 36, 16);
    ctx.stroke();

    // Inner cloak drape folds
    ctx.strokeStyle = 'rgba(167,139,250,0.32)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, 18);
    ctx.quadraticCurveTo(-28, 30, -34, 41);
    ctx.moveTo(24, 18);
    ctx.quadraticCurveTo(28, 30, 34, 41);
    ctx.stroke();

    // Pitch-black hollow hood interior
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(21, -28, 25, 2, 16, 25);
    ctx.quadraticCurveTo(0, 32, -16, 25);
    ctx.bezierCurveTo(-25, 2, -21, -28, 0, -36);
    ctx.closePath();
    fs('#07030f', '#5b21b6', 2);

    // Subtle ghostly mist inside lower hood
    el(0, 14, 15, 11);
    fs(rg(0, 14, 1, 0, 14, 15, [0, 'rgba(56,189,248,0.35)', 1, 'rgba(56,189,248,0)']), null, 0);

    // Piercing glowing ethereal eyes
    for (const s of [-1, 1]) {
      el(s * 9.5, -5, 10, 7);
      fs(rg(s * 9.5, -5, 1, s * 9.5, -5, 10, [0, 'rgba(103,232,249,0.75)', 1, 'rgba(56,189,248,0)']), null, 0);
      poly([
        [s * 4, -2],
        [s * 14.5, -9],
        [s * 13.5, -2.5],
      ]);
      fs('#e0f2fe', '#38bdf8', 0.9);
    }

    // Eerie spectral phantom grin & floating wisps
    ctx.strokeStyle = 'rgba(165,243,252,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, 12);
    ctx.quadraticCurveTo(0, 19, 9, 12);
    ctx.stroke();
    for (const [wx, wy, wr] of [
      [-38, -22, 2.4],
      [41, -14, 2],
      [-44, 12, 1.8],
      [39, 20, 2.2],
    ]) {
      el(wx, wy, wr, wr);
      fs('#a5f3fc', null, 0);
    }
  }

  const artists = [
    drawReferee,
    drawGrandma,
    drawGangster,
    drawChickenRobot,
    drawCoach,
    drawUndead,
    drawAccountant,
    drawFans,
    drawGhostCloak,
  ];

  for (let i = 0; i < 9; i++) {
    const col = i % 3;
    const row = (i / 3) | 0;
    const x0 = col * CW;
    const y0 = row * RH;
    const isUnlocked = unlocked.has(i);
    const rawName = titles[i] != null && String(titles[i]).trim() !== '' ? titles[i] : defaults[i];
    const displayName = !isUnlocked && i === 8 ? 'Secret' : rawName;

    drawCubby(x0, y0, isUnlocked, displayName);

    ctx.save();
    ctx.translate(x0 + CW / 2, y0 + 75);
    if (isUnlocked) {
      // Soft trophy rim glow behind unlocked head
      el(0, 2, 46, 44);
      fs(rg(0, -4, 4, 0, 2, 46, [0, 'rgba(255,222,140,0.22)', 1, 'rgba(255,200,100,0)']), null, 0);
      artists[i]();
    } else {
      drawLockedHead();
    }
    ctx.restore();
  }

  // Outer cabinet wooden trim frame
  ctx.strokeStyle = '#2d160b';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
  ctx.strokeStyle = 'rgba(255,215,155,0.2)';
  ctx.lineWidth = 1;
  ctx.strokeRect(5.5, 5.5, W - 11, H - 11);
}
