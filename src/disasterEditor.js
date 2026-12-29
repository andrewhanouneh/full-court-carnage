import { width, height, tileNames, tileColors, layouts, layout } from './disasterGrounds.js';
import { loadCity, saveCity } from './disasterSave.js';
import { arenas } from './disasterData.js';

// A layout lives with a local city, separate from the active campaign map.
// Saving updates just that property, so an imported town survives kit edits.
export function editorFor(anchor, slot, select) {
  const root = document.createElement('details');
  root.id = 'edPark';
  anchor.after(root);
  root.innerHTML = `<style>
 #edPark{margin:14px 0}
 #edPark p{font:550 14px/1.4 system-ui;color:#edeafc;margin:8px 0}
 #edPark .epRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}
 #edPark label{display:grid;gap:5px;min-width:110px;flex:1}
 #edPark .epRow button:not(#epChange){color:#f3efff;background:#353552;border:1px solid #6a6b8a}
 #edPark .epRow button:disabled{opacity:.55}
 #festival #edPark .epRow button{font:720 14px system-ui;min-height:44px}
 @media(max-width:540px){#edPark .epRow label{flex:1 0 100%}#edPark .epRow button{flex:auto}}
 #edPark select{width:100%;font-size:14px;min-height:42px}
 #edPark .epField{width:min(100%,525px);display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:3px;touch-action:manipulation}
 #edPark .epField button{margin:0;padding:0;min-height:0;height:auto;width:100%;aspect-ratio:1;border-radius:5px;color:#111634;border:2px solid #ffffff14;box-shadow:none;font:950 clamp(13px,4vw,19px)/1 system-ui;display:grid;place-items:center}
 #edPark button:focus-visible{outline:3px solid #ffce39;outline-offset:1px;z-index:1}
 #edPark #epChange{background:#81fadd;color:#181529}
 #edPark .epRow button{font-size:14px;min-height:42px;letter-spacing:0;text-transform:none;border-radius:9px;padding:8px 12px}
 #epStatus{color:#ffce39}
 </style><summary>Design an arena</summary>
 <p>Choose a tile, then tap a square to place it. Open removes the tile. Portals connect in reading order. Use two or more for a shortcut.</p>
 <div class="epRow"><label>Starting layout<select id="epLayout"></select></label><label>Terrain<select id="epMap"></select></label>
 <label>Tile<select id="epTile"></select></label></div>
 <div class="epField" role="group" aria-label="Arena floor, 9 columns by 7 rows"></div>
 <div class="epRow"><button id="epChange" type="button">Save and use arena</button><button id="epBack" type="button">Undo</button><button type="button" id="epRestore">Load saved</button></div><p id="epStatus" role="status"></p>`;
  const get = (k) => root.querySelector('#ep' + k);
  const base = get('Layout'),
    map = get('Map'),
    tool = get('Tile'),
    grid = root.querySelector('.epField');
  const symbols = ['', '▥', '+', '❄', '◎', 'E', 'N', '✹', '◉', '×'];
  const status = (s) => (get('Status').textContent = s);
  const history = [];
  base.add(new Option('City layout', ''));
  layouts.forEach(([s], i) => base.add(new Option(s, i)));
  arenas.forEach(([s], i) => map.add(new Option(s, i)));
  tileNames.forEach((s, i) => tool.add(new Option((symbols[i] ? symbols[i] + '   ' : '') + s, i)));
  tool.value = '2';
  let state = layout(0),
    id = -1,
    saved;
  const cells = Array.from({ length: width * height }, (_, n) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.onclick = () => {
      const k = tool.value;
      if (k === state.tiles[n]) return;
      change({ ...state, tiles: state.tiles.slice(0, n) + k + state.tiles.slice(n + 1) });
      el.focus({ preventScroll: true });
    };
    el.onkeydown = (e) => {
      const dx = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width }[e.key];
      if (dx) {
        e.stopPropagation();
        e.preventDefault();
        cells[(n + dx + cells.length) % cells.length].focus();
      }
    };
    el.onfocus = () => cells.forEach((a, i) => (a.tabIndex = i === n ? 0 : -1));
    el.tabIndex = n ? -1 : 0;
    grid.append(el);
    return el;
  });
  function paint() {
    map.value = state.map;
    for (const [i, el] of cells.entries()) {
      const k = +state.tiles[i];
      const text = tileNames[k] + ' • ' + ((i % width) + 1) + ', ' + (Math.floor(i / width) + 1);
      el.textContent = symbols[k];
      el.style.background = tileColors[k];
      el.title = text;
      el.setAttribute('aria-label', text);
    }
    get('Back').disabled = !history.length;
    status(
      'City ' +
        (id + 1) +
        (state === saved ? ' • Saved layout' : ' • Preview only. Save to host this layout.'),
    );
  }
  function load() {
    id = slot();
    state = saved = loadCity(id).field;
    base.value = '';
    history.length = 0;
    paint();
  }
  function change(next) {
    history.push(state);
    if (history.length > 64) history.shift();
    state = next;
    paint();
  }
  get('Back').onclick = () => {
    if (history.length) {
      state = history.pop();
      paint();
    }
  };
  get('Restore').onclick = load;
  map.onchange = () => change({ ...state, map: +map.value });
  base.onchange = () => change(base.value === '' ? saved : layout(+base.value));
  get('Change').onclick = () => {
    try {
      const city = loadCity(id);
      city.field = state;
      saveCity(id, false, city);
      saved = state;
      select.value = '13';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      paint();
      status('Ready in City ' + (id + 1) + '. Play solo or host to use your design.');
    } catch {
      status('Could not save. Your design is still here.');
    }
  };
  const reload = (active, force = false) => {
    root.hidden = !active;
    if (active && (force || id !== slot())) load();
  };
  return reload;
}
