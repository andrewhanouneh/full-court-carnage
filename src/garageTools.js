import { appendMount, branch, cleanDesign, mountLimit } from './rigLinks.js';
import { inspectBalance } from './rigPhysics.js';
import { partName } from './garageLanguage.js';
import { valid } from './scrap.js';
import { spanish } from './disasterGuide.js';

export function copyWing(design, index, mirror = true) {
  const rows = branch(design, index);
  if (!design.pose || !design.pose[index] || rows.length + design.kit.length > mountLimit) return null;
  const next = cleanDesign(design);
  const ids = new Map();
  for (const i of rows) {
    const [p, trigger] = design.links?.[i] || [-1, 0];
    const [x, z, h, yaw] = design.pose[i];
    const pose = mirror ? [-x, z, h, -yaw] : [x, z, h + 84, yaw];
    ids.set(i, next.kit.length);
    appendMount(next, design.kit[i], pose, [ids.get(p) ?? p, trigger]);
  }
  return valid(next) ? next : null;
}
export function moveGroup(d, i, all, delta) {
  const ids = all ? branch(d, i) : [i];
  const out = cleanDesign(d);
  for (const j of ids) for (let k = 0; k < 3; k++) out.pose[j][k] += delta[k] || 0;
  return out;
}
export function quarterTurn(d, i) {
  const next = cleanDesign(d),
    [cx, cz] = d.pose[i];
  for (const j of branch(d, i)) {
    const [x, z, h, yaw] = d.pose[j];
    next.pose[j] = [cx + z - cz, cz - x + cx, h, ((yaw + 630) % 360) - 180];
  }
  return valid(next) ? next : null;
}
export function fitRigEditor(area, pad, get, redraw, change, warn) {
  let es = spanish();
  const t = (a, b) => (es ? b : a);
  const controls = document.createElement('article');
  const drawing = document.createElement('canvas');
  drawing.setAttribute('aria-hidden', 'true');
  drawing.width = drawing.height = 800;
  drawing.style.cssText = 'width:100%;height:100%;pointer-events:none;position:absolute;inset:0;z-index:1';
  pad.firstChild.append(drawing);
  const hint = document.createElement('p');
  controls.dataset.branchTools = '';
  const views = () => [t('Top', 'Arriba'), t('Front', 'Frente'), t('Side', 'Lateral')];
  const branchTitle = () => t('Move branch', 'Mover rama');
  const snapTitle = () => t('Grid', 'Cuadrícula');
  const failed = () =>
    warn(
      t(
        'No room for that branch. Leave 58 cm between mounts and check the frame limits.',
        'Falta espacio. Deja 58 cm entre soportes y revisa los límites.',
      ),
    );
  let plane = 0,
    all = false,
    snap = 1;
  function button(label, fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.type = 'button';
    b.onclick = fn;
    controls.append(b);
    return b;
  }
  const view = button(views()[plane], () => {
    plane = (plane + 1) % 3;
    redraw(get().slot);
  });
  const group = button(branchTitle(), () => {
    all = !all;
    redraw(get().slot);
  });
  const grid = button(snapTitle(), () => {
    snap = snap === 1 ? 10 : snap === 10 ? 25 : 1;
    redraw(get().slot);
  });
  const extra = document.createElement('article');
  extra.dataset.duplicate = '';
  const mirror = button(t('Mirror branch', 'Reflejar rama'), () => duplicate(true));
  const stack = button(t('Stack copy', 'Apilar copia'), () => duplicate(false));
  const turn = button(t('Rotate branch', 'Girar rama'), () => {
    const { slot, design } = get(),
      rotated = quarterTurn(design, slot);
    if (rotated) change(rotated, true, slot);
    else failed();
  });
  extra.append(mirror, stack, turn);
  const selector = document.createElement('select');
  selector.dataset.mount = '';
  selector.style.cssText = 'width:100%;min-height:44px;margin:0 0 6px';
  selector.onchange = () => redraw(+selector.value);
  const help = area.querySelector('[data-edit] p');
  pad.before(controls, selector);
  pad.after(extra, hint);
  function duplicate(flip) {
    const { slot, design } = get();
    const next = copyWing(design, slot, flip);
    if (next) change(next, true, design.kit.length);
    else failed();
  }
  function screen([x, z, h]) {
    return [400 + (plane === 2 ? z : x), plane ? 760 - (h - 65) * 2.31 : 400 - z];
  }
  function displacement(dx, dy, fine) {
    const s = fine ? 1 : snap;
    const steps = (n) => Math.round(n / s) * s;
    return [
      plane === 2 ? 0 : steps(dx),
      plane === 2 ? steps(dx) : plane ? 0 : steps(dy),
      plane ? steps(dy) : 0,
    ];
  }
  function project(node, pos) {
    const [x, y] = screen(pos);
    node.style.left = x / 8 + '%';
    node.style.top = y / 8 + '%';
  }
  function diagram(d, slot) {
    es = area.closest('#scrapLab').lang === 'es';
    const sides = [
      t('Front at top.', 'El frente está arriba.'),
      t('Front view. Up changes height.', 'De frente. Sube para elevar.'),
      t('Front at right. Up changes height.', 'El frente está a la derecha. Sube para elevar.'),
    ];
    help.textContent =
      sides[plane] +
      ' ' +
      t(
        'Drag or use arrows. Hold Shift for 1 cm steps. Pick a mount below if pieces overlap.',
        'Arrastra o usa las flechas. Con Mayús avanzas 1 cm. Elige un soporte si las piezas se superponen.',
      );
    group.textContent = branchTitle();
    mirror.textContent = t('Mirror branch', 'Reflejar rama');
    turn.textContent = t('Rotate branch', 'Girar rama');
    stack.textContent = t('Stack copy', 'Apilar copia');
    selector.setAttribute('aria-label', t('Selected mount', 'Soporte seleccionado'));
    selector.replaceChildren(
      ...d.pose.map(
        ([x, z, h], i) =>
          new Option(i + 1 + ' · ' + partName(d.kit[i], es) + ' · X ' + x + '   Z ' + z + '   Y ' + h, i),
      ),
    );
    selector.value = slot;
    const rows = branch(d, slot),
      load = inspectBalance(d);
    view.textContent = t('View · ', 'Vista · ') + views()[plane];
    grid.textContent = snapTitle() + ' · ' + snap + ' cm';
    group.setAttribute('aria-pressed', String(all));
    mirror.disabled = stack.disabled = d.kit.length + rows.length > mountLimit;
    const weak =
      load.weak >= 0
        ? ' · ' +
          t('Stress', 'Tensión') +
          ' ' +
          Math.round(load.stress * 100) +
          '% · ' +
          partName(d.kit[load.weak], es) +
          ' #' +
          (load.weak + 1)
        : '';
    hint.textContent =
      t('Gold cross · balance point. Linked pieces ', 'Cruz dorada · punto de equilibrio. Piezas unidas ') +
      rows.length +
      weak;
    const frame = pad.firstChild;
    frame.style.cssText =
      'inset:0;background:none;border:0;transform:none;width:100%;height:100%;pointer-events:none';
    const c = drawing.getContext('2d');
    c.clearRect(0, 0, 800, 800);
    c.fillStyle = '#633d8270';
    c.strokeStyle = '#b7acff';
    c.lineWidth = 3;
    const w = d.frame[plane === 2 ? 1 : 0],
      h = plane ? 48 : d.frame[1];
    const cy = plane ? 713 : 400;
    c.fillRect(400 - w, cy - h, w * 2, h * 2);
    c.strokeRect(400 - w, cy - h, w * 2, h * 2);
    c.lineCap = 'round';
    const draw = (color, x, y, x1, y1, width) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x1, y1);
      c.stroke();
    };
    for (let i = 0; i < d.pose.length; i++) {
      const p = d.links?.[i]?.[0] ?? -1;
      const [x, y] = screen(d.pose[i]);
      const [sx, sy] = p < 0 ? [400, cy] : screen(d.pose[p]);
      draw(
        rows.includes(i) ? '#8bffce' : p < 0 ? '#435475' : '#a09ada',
        sx,
        sy,
        x,
        y,
        rows.includes(i) ? 7 : p < 0 ? 2 : 4,
      );
    }
    const [x, y] = screen([load.x * 100, load.z * 100, load.y * 100]);
    draw('#fbd85f', x - 19, y, x + 19, y, 7);
    draw('#fbd85f', x, y - 19, x, y + 19, 7);
    return { load, rows };
  }
  return {
    diagram,
    project,
    keyboard(i, dx, dy, fine) {
      const step = fine ? 1 : Math.max(10, snap);
      return moveGroup(get().design, i, all, displacement(dx * step, dy * step, fine));
    },
    drag(i, dx, dy) {
      const scale = 800 / Math.max(1, pad.clientWidth);
      return moveGroup(
        get().design,
        i,
        all,
        displacement(dx * scale, (-dy * scale) / (plane ? 2.31 : 1), false),
      );
    },
    adjust(i, k, v) {
      const delta = [0, 0, 0];
      delta[k] = v - get().design.pose[i][k];
      return moveGroup(get().design, i, all, delta);
    },
  };
}
