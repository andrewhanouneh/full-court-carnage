import { removeMount, linkRows, cleanDesign, switches } from './rigLinks.js';
import { parts, valid, free, paints } from './scrap.js';

export function forge(wrap, get, change, redraw) {
  const area = document.createElement('section');
  area.innerHTML = `<style>
 #scrapLab section {max-width:460px;margin:auto}
 #scrapLab [data-pad]{position:relative;container-type:inline-size;aspect-ratio:1;touch-action:none;background:linear-gradient(#8cafff22 1px,transparent 1px),linear-gradient(90deg,#8cafff22 1px,transparent 1px),#10122b;background-size:12.5% 12.5%;border:1px solid #62709b;border-radius:12px;overflow:hidden}
 #scrapLab [data-pad] button{position:absolute;width:8%;padding:0;min-height:0;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;font-size:12px;touch-action:none}
 #scrapLab [data-pad] button:before{content:"";position:absolute;transform:rotate(var(--yaw));transform-origin:50% calc(4cqw + 5px);top:-6px;left:39%;border-bottom:6px solid #fff;border-left:3px solid transparent;border-right:3px solid transparent}
 #scrapLab [data-pad] i{position:absolute;background:#53479b73;border:2px solid #a599ff;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:8px}
 #scrapLab section label{display:flex;align-items:center;gap:6px;font:600 13px system-ui;flex:1 1 155px}
 #scrapLab section input{width:50%;min-width:0;flex:1;accent-color:#57efd4;margin:0}
 #scrapLab section article{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
 #scrapLab section article button{flex:1}
 #scrapLab [data-mode]{background:#70ffdf;color:#15142e;width:100%;margin-top:8px}
 #scrapLab section [hidden]{display:none!important}
 </style>
 <button type="button" data-mode>Go freeform</button>
 <section data-edit>
 <p>Front at top. Drag a number or use arrow keys. Shift moves 1 cm. Choose a part below, then add it or replace the selection.</p>
 <strong data-caption></strong><article><button data-prev>Previous</button><button data-next>Next</button><button data-turn>Orbit view</button></article>
 <div data-pad><i></i></div>
 <article data-sliders></article>
 <article><label>Support<select aria-label="Support"></select></label><label>Trigger<select aria-label="Trigger"></select></label></article>
 <article><button data-sim>Test switch</button><button data-all>All on</button></article>
 <article><button data-add>Add part</button><button data-mirror>Mirror copy</button><button data-remove>Remove</button></article>
 <article><select aria-label="Body paint"></select><button data-clear>New chassis</button></article>
 </section>
 <details><summary>Fleet &amp; share codes</summary>
 <article><select aria-label="Garage bay"></select><button data-save>Park here</button><button data-load>Drive this</button></article>
 <article><button data-recover>Recover last race layout</button></article><article><input aria-label="Build code" placeholder="Build code" maxlength="2800"><button data-export>Show code</button><button data-import>Import</button></article></details>`;
  wrap.querySelector('[data-board]').before(area);
  const el = (s) => area.querySelector(s),
    pad = el('[data-pad]'),
    sliders = el('[data-sliders]'),
    paint = el('[aria-label="Body paint"]'),
    bay = el('[aria-label="Garage bay"]'),
    support = el('[aria-label="Support"]'),
    trigger = el('[aria-label="Trigger"]'),
    code = el('[maxlength]'),
    out = wrap.querySelector('output');
  const warn = (s) => (out.textContent = s);
  const action = (name, fn) => {
    const b = el('[data-' + name + ']');
    b.type = 'button';
    b.onclick = fn;
  };
  const copy = () => structuredClone(get().design);
  let view = 0,
    test = 0;
  switches.forEach((label, i) => trigger.add(new Option(label, i)));
  support.onchange = trigger.onchange = () => {
    const d = copy();
    d.links ??= linkRows(d.kit.length);
    d.links[get().slot] = [+support.value, +trigger.value];
    change(d);
  };
  for (const [name, flag] of [
    ['sim', 1],
    ['all', 2],
  ])
    action(name, () => {
      test = test === flag ? 0 : flag;
      redraw(get().slot);
    });
  action('mode', () => {
    const d = get().design;
    change(Array.isArray(d) ? free(d) : [0, 0, 0, 0, 0, 0, 0, 0], true, 0);
  });
  action('turn', () => {
    view += Math.PI / 4;
    redraw(get().slot);
  });
  for (const [name, direction] of [
    ['prev', -1],
    ['next', 1],
  ])
    action(name, () => {
      const { slot, design } = get();
      redraw((slot + direction + design.kit.length) % design.kit.length);
    });
  action('clear', () => change({ kit: [0], pose: [[0, 125, 95, 0]], frame: [120, 145, 0] }, true, 0));
  action('remove', () => {
    const d = copy(),
      i = get().slot;
    if (d.kit.length === 1) d.kit[0] = 0;
    else {
      removeMount(d, i);
    }
    change(d, true, Math.min(i, d.kit.length - 1));
  });
  action('mirror', () => {
    const d = copy(),
      i = get().slot,
      [x, z, h, a] = d.pose[i];
    d.pose.push([-x, z, h, -a]);
    d.kit.push(d.kit[i]);
    if (d.links) d.links.push(d.links[i].slice());
    change(d, true, d.kit.length - 1);
  });
  action('add', () => {
    const d = copy();
    if (d.kit.length >= 24) return warn('Full frame. Replace or remove a part.');
    d.kit.push(get().part);
    if (d.links) d.links.push([-1, 0]);
    for (const h of [95, 175, 255, 335])
      for (let z = 200; z >= -300; z -= 100)
        for (const x of [0, -100, 100, -200, 200, -300, 300]) {
          d.pose[d.kit.length - 1] = [x, z, h, 0];
          if (valid(d)) return change(d, true, d.kit.length - 1);
        }
  });
  const fields = [
    ['Height', 65, 360, 2],
    ['Yaw', -180, 180, 3],
    ['Half width', 70, 210, 0],
    ['Half length', 90, 265, 1],
  ];
  fields.forEach(([name, min, max, j], i) => {
    const label = document.createElement('label');
    label.innerHTML =
      name +
      ' <input type="range" min="' +
      min +
      '" max="' +
      max +
      '" aria-label="' +
      name +
      '"><span></span>';
    const input = label.querySelector('input');
    input.oninput = () => (label.lastChild.textContent = input.value);
    input.onchange = () => {
      const d = copy();
      (i < 2 ? d.pose[get().slot] : d.frame)[j] = +input.value;
      change(d);
      sync();
    };
    sliders.append(label);
  });
  paints.forEach((_, i) => paint.add(new Option(['Mint', 'Cherry', 'Yolk', 'Sky', 'Grape', 'Ice'][i], i)));
  paint.onchange = () => {
    const d = copy();
    d.frame[2] = +paint.value;
    change(d);
  };
  const bayKey = () => 'why-fleet-' + bay.value;
  function bays() {
    const prev = bay.selectedIndex;
    bay.replaceChildren();
    for (let i = 1; i <= 6; i++) {
      let title = 'Empty';
      try {
        const d = JSON.parse(localStorage.getItem('why-fleet-' + i));
        if (valid(d)) title = (d.kit || d).filter(Boolean).length + ' parts';
      } catch {}
      bay.add(new Option('Bay ' + i + ' · ' + title, i));
    }
    bay.selectedIndex = Math.max(0, prev);
  }
  bays();
  action('save', () => {
    try {
      localStorage.setItem(bayKey(), JSON.stringify(get().design));
      bays();
      warn('Parked in bay ' + bay.value + '.');
    } catch {
      warn('Storage unavailable. Use a share code.');
    }
  });
  action('load', () => {
    try {
      const d = JSON.parse(localStorage.getItem(bayKey()));
      if (valid(d)) return change(d, true, 0);
    } catch {}
    warn('No saved cart in this bay.');
  });
  action('recover', () => {
    try {
      const d = JSON.parse(localStorage.getItem('why-wreck'));
      if (valid(d)) return change(d, true, 0);
    } catch {}
    warn('Drive a Derby first to recover your mounted parts.');
  });
  action('export', () => {
    code.value = 'WM1-' + btoa(JSON.stringify(get().design));
    code.focus();
    code.select();
  });
  action('import', () => {
    try {
      if (code.value.startsWith('WM1-')) {
        const d = JSON.parse(atob(code.value.slice(4)));
        if (valid(d)) return change(cleanDesign(d), true, 0);
      }
    } catch {}
    warn('Invalid build code. Your cart is unchanged.');
  });
  function sync() {
    const { design: d, slot } = get(),
      active = !!d.pose;
    el('[data-mode]').textContent = active ? 'Return to bare classic cart' : 'Go freeform · 24 parts';
    el('[data-edit]').hidden = !active;
    if (!active) return;
    support.replaceChildren(new Option('Chassis', -1));
    for (let n = 0; n < slot; n++) if (d.kit[n]) support.add(new Option(n + 1 + ' ' + parts[d.kit[n]][0], n));
    const [p, c] = d.links?.[slot] || [-1, 0];
    support.value = d.kit[p] ? p : -1;
    trigger.value = c;
    el('[data-sim]').setAttribute('aria-pressed', String(test === 1));
    el('[data-all]').setAttribute('aria-pressed', String(test === 2));
    paint.value = d.frame[2];
    const [x, z] = d.pose[slot];
    el('[data-caption]').textContent =
      slot + 1 + ' · ' + parts[d.kit[slot]][0] + ' · X ' + x + ' / Z ' + z + ' cm';
    pad.firstChild.style.width = d.frame[0] / 4 + '%';
    pad.firstChild.style.height = d.frame[1] / 4 + '%';
    fields.forEach(([, min, max, j], i) => {
      const l = sliders.children[i],
        val = (i < 2 ? d.pose[slot] : d.frame)[j];
      l.firstElementChild.value = val;
      l.lastChild.textContent = val + (i === 1 ? '°' : '');
    });
    while (pad.children.length > d.kit.length + 1) pad.lastChild.remove();
    d.pose.forEach(([x, z, h, a], i) => {
      let b = pad.children[i + 1];
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.textContent = i + 1;
        pad.append(b);
        b.onclick = () => {
          if (get().slot !== i) redraw(i);
        };
        b.onkeydown = (e) => {
          const move = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
          if (!move) return;
          e.preventDefault();
          e.stopPropagation();
          const next = copy();
          move.forEach((n, j) => (next.pose[i][j] += n * (e.shiftKey ? 1 : 10)));
          change(next, true, i);
        };
        let drag;
        b.onpointerdown = (e) => {
          b.setPointerCapture(e.pointerId);
          drag = [e.clientX, e.clientY, ...get().design.pose[i]];
          redraw(i);
        };
        b.onpointermove = (e) => {
          if (!drag) return;
          const s = 800 / pad.clientWidth;
          const x = Math.max(-360, Math.min(360, Math.round(drag[2] + s * (e.clientX - drag[0])))),
            z = Math.max(-360, Math.min(360, Math.round(drag[3] - s * (e.clientY - drag[1]))));
          place(b, x, z);
          drag.point = [x, z];
        };
        b.onpointerup = () => {
          const xy = drag?.point;
          drag = null;
          if (!xy) return;
          const next = copy();
          next.pose[i].splice(0, 2, ...xy);
          if (!valid(next)) sync();
          change(next, true, i);
        };
        b.onpointercancel = () => {
          drag = null;
          sync();
        };
      }
      place(b, x, z);
      b.title = parts[d.kit[i]][0];
      b.style.setProperty('--yaw', a + 'deg');
      b.style.zIndex = slot === i ? 400 : h;
      b.setAttribute('aria-label', parts[d.kit[i]][0] + ' ' + (i + 1) + ' at ' + x + ', ' + z);
      b.setAttribute('aria-pressed', String(i === slot));
    });
  }
  function place(b, x, z) {
    b.style.left = 50 + x / 8 + '%';
    b.style.top = 50 - z / 8 + '%';
  }
  return {
    sync,
    get test() {
      return test;
    },
    get view() {
      return view;
    },
  };
}
