import { partName, partTip, garageLanguage } from './garageLanguage.js'
import { inspectBalance } from './rigPhysics.js'
import { forge } from './forge.js';
import { preview } from './scrapArt.js';
import { parts, presets, blueprint, valid, weight, tuning, key } from './scrap.js';
const order = [0, 1, 2, 7, -1, 3, 6, 5, 4];
export function workshop(parent, g) {
  const wrap = document.createElement('details');
  wrap.id = 'scrapLab';
  wrap.innerHTML = `<summary>Scrapyard • Build your cart</summary>
 <style>
 #scrapLab{background:#15142e;border-radius:12px;border:1px solid #595475;padding:10px;text-align:left;color:#eee}
 #scrapLab summary{color:#76ffdd;cursor:pointer;font-weight:bold}
 #scrapLab [data-board]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px auto;max-width:410px}
 #scrapLab button,#scrapLab select{font:bold 15px/1.15 system-ui;letter-spacing:0;text-transform:none;padding:7px 4px;min-width:0;min-height:44px;white-space:normal;overflow-wrap:anywhere;margin:0;border-radius:7px;box-shadow:none}
 #scrapLab button{background:#362b5e;color:#fff;border:1px solid #756a9e}
 #scrapLab button[aria-pressed=true]{background:#ffd558;color:#171435;border-color:#ffeaae}
 #scrapLab :focus-visible{outline:3px solid #77ffe0;outline-offset:2px}
 #scrapLab [data-board] b{display:grid;place-items:center;font:800 12px system-ui;color:#80ffdc}
 #scrapLab [data-controls]{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
 #scrapLab select{flex:1 1 135px;width:100%;background:#26214a;color:white}
 #scrapLab output,#scrapLab p{display:block;font:600 14px/1.4 system-ui;margin:8px auto;color:#f2eefe}
 </style>
 <div data-controls><select aria-label="Starter cart"></select><button type="button">Load preset</button><button type="button">Undo</button></div>
 <canvas aria-label="Cart preview with selected socket marked in white" style="display:block;width:100%;max-width:350px;border-radius:10px;margin:8px auto" width="560" height="315"></canvas><div data-board></div>
 <div data-controls><select aria-label="Cart part"></select><button type="button">Fit part</button></div>
 <p data-info></p><output aria-live="polite"></output>`;
  parent.after(wrap);
  const board = wrap.querySelector('[data-board]'),
    [preset, choice] = wrap.querySelectorAll('select'),
    [load, undo, fit] = wrap.querySelectorAll('button'),
    out = wrap.querySelector('output');
  let design = blueprint(),
    kit = design.kit || design,
    slot = design.pose ? 0 : 1;
  const history = [];
  presets.forEach(([name], i) => preset.add(new Option(name, i)));
  parts.forEach(([name, w], i) => choice.add(new Option(name + ' · ' + w + ' kg', i)));
  const cells = [];
  for (const i of order) {
    if (i < 0) {
      const b = document.createElement('b');
      b.textContent = 'DRIVER';
      board.append(b);
      continue;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.onclick = () => {
      slot = i;
      render();
    };
    board.append(btn);
    cells[i] = btn;
  }
  const editor = forge(
    wrap,
    () => ({ design, slot, part: +choice.value }),
    change,
    (i) => {
      slot = i;
      render();
    },
  );
  let es=garageLanguage(wrap,choice)
  editor.bays()
  const t=(a,b)=>es?b:a
  wrap.addEventListener('garage-language',()=>{
    es=garageLanguage(wrap,choice)
    editor.bays()
    render()
  })
  const paint = () => {
    if (wrap.open && !wrap.hidden)
      preview(g.r, wrap.querySelector('canvas'), kit, slot, design, editor.view, editor.test);
  };
  wrap.ontoggle = paint;
  wrap.addEventListener('garage-refresh',()=>{
    history.length=0
    design=blueprint()
    slot=0
    editor.bays()
    render()
  })
  function render(message = '') {
    kit = design.kit || design;
    slot = Math.min(slot, kit.length - 1);
    editor.sync();
    board.style.display = design.pose ? 'none' : 'grid';
    [...choice.options].forEach((o) => (o.disabled = !design.pose && +o.value > 10));
    if (!design.pose)
      cells.forEach((c, i) => {
        c.textContent = i + 1 + ' ' + partName(kit[i],es);
        c.setAttribute('aria-pressed', String(i === slot));
      });
    const s = tuning(kit, design), load=design.pose&&inspectBalance(design);
    out.textContent =
      message +
      t('Mass ','Masa ') +
      weight(kit) +
      (design.pose ? ' kg • ' + kit.length + t('/48 mounts • Speed ','/48 soportes • Velocidad ') : t('/20 kg • Speed ','/20 kg • Velocidad ')) +
      s.speed.toFixed(1) +
      t(' • Grip ',' • Agarre ') +
      s.grip +
      t(' • Thrust ',' • Empuje ') +
      s.jet.toFixed(1) +
      t(' • Ram ',' • Impacto ') +
      s.ram.toFixed(1) +
      (design.pose
        ? ' • Balance ' + Math.round(s.drift * 100) + t(' • Stability ',' • Estabilidad ') + Math.round(s.stability * 100) + '%'
        : '');
    if(load&&load.weak>=0)out.textContent+=t(' • Landing stress ',' • Tensión al aterrizar ')+Math.round(load.stress*100)+t('% at mount ','% en el soporte ')+(load.weak+1)
    paint();
    choice.value = kit[slot];
    choice.onchange();
    undo.disabled = !history.length;
  }
  function change(next, save = true, index = slot) {
    if (!valid(next)) {
      out.textContent = next.pose
        ? t('Use up to 48 mounts, 58 cm apart and within the pad.','Usa hasta 48 soportes, separados 58 cm y dentro del plano.')
        : t('Over 20 kg. Remove a part or choose a lighter one.','Más de 20 kg. Quita una pieza o elige una más ligera.');
      return;
    }
    if (save) {
      history.push([design, slot]);
      if (history.length > 30) history.shift();
    }
    design = next;
    slot = index;
    try {
      localStorage.setItem(key, JSON.stringify(design));
      render(t('Saved here. ','Guardado. '));
    } catch {
      render(t('Browser storage unavailable. ','No se pudo guardar. '));
    }
  }
  load.onclick = () => change(structuredClone(presets[+preset.value][1]));
  undo.onclick = () => {
    if (history.length) {
      const [d, i] = history.pop();
      change(d, false, i);
    }
  };
  fit.onclick = () => {
    const copy = kit.slice();
    copy[slot] = +choice.value;
    const d = design.pose ? { ...design, kit: copy } : copy;
    if (!copy[slot] && d.links) d.links = d.links.map(([p, c]) => [p === slot ? -1 : p, c]);
    change(d);
  };
  choice.onchange = () => {
    wrap.querySelector('[data-info]').textContent =
      (design.pose ? t('Mount ','Soporte ') : t('Socket ','Posición ')) + (slot + 1) + ' • ' + partTip(+choice.value,es);
  };
  render();
  return (mode) => {
    wrap.hidden = !(mode === 235 || mode === 236 || mode === 213 || mode === 214 || mode >= 254);
  };
}
