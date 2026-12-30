// Edition gating (Full vs Free Retail Demo) and Teen/No-Gore rating switch.
// Pure JS with guarded DOM/location access so Node tests and builds can import it directly.

const WEEK = 6048e5;
const MON = 345600000; // weeks start Monday 00:00 UTC

export const DEMO_ARENAS = ['bigtop', 'canyon'];
export const DEMO_MODES = ['school', 'match', 'zombies', 'weekly'];
export const DEMO_EGGS = ['zayde']; // Morty ("Centre Court Belongs to Morty")
export const DEMO_MAX_PLAYERS = 4;
export const FULL_MAX_PLAYERS = 8;

// 12 curated WhyWorld and Everything Disaster series IDs for the weekly rotating Demo spotlight.
export const WEEKLY_SPOTLIGHT_POOL = [17, 65, 79, 80, 81, 97, 134, 157, 213, 254, 255, 291];

export const UPGRADE_URL = 'https://whymania.com/#platforms';

export function weekNo(t = Date.now()) {
  return Math.floor((t - MON) / WEEK);
}

/** Deterministic pick of 5 unique WhyWorld/Disaster series IDs for a given UTC week number. */
export function demoSpotlightSeries(w = weekNo()) {
  const wn = Number.isFinite(w) ? Math.trunc(w) : weekNo();
  let s = (Math.imul(wn, 2654435761) >>> 0) || 0x9e3779b9;
  const pool = WEEKLY_SPOTLIGHT_POOL.slice();
  const out = [];
  while (out.length < 5 && pool.length) {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    out.push(pool.splice(s % pool.length, 1)[0]);
  }
  return out;
}

function queryParam(name) {
  try {
    if (typeof location === 'undefined' || !location?.search) return null;
    return new URLSearchParams(location.search).get(name);
  } catch {
    return null;
  }
}

export function isNoGore() {
  if (globalThis.FCC_NO_GORE === true) return true;
  return queryParam('teen') === '1';
}

/**
 * Resolves the active edition.
 * A compiled 'demo' build cannot be upgraded via ?edition=full; ?edition=demo can preview demo in full builds.
 */
export function getEdition(w = weekNo()) {
  const compiled = globalThis.FCC_EDITION === 'demo' ? 'demo' : 'full';
  const param = queryParam('edition');
  const id = compiled === 'demo' ? 'demo' : param === 'demo' ? 'demo' : 'full';
  const isDemo = id === 'demo';
  const spotlight = demoSpotlightSeries(w);
  return {
    id,
    isDemo,
    noGore: isNoGore(),
    maxPlayers: isDemo ? DEMO_MAX_PLAYERS : FULL_MAX_PLAYERS,
    arenas: isDemo ? DEMO_ARENAS.slice() : null,
    modes: isDemo ? DEMO_MODES.slice() : null,
    eggs: isDemo ? DEMO_EGGS.slice() : null,
    spotlight,
    upgradeUrl: UPGRADE_URL,
  };
}

export function isArenaAllowed(arenaId) {
  const ed = getEdition();
  return !ed.isDemo || DEMO_ARENAS.includes(arenaId);
}

export function isModeAllowed(modeId) {
  const ed = getEdition();
  return !ed.isDemo || DEMO_MODES.includes(modeId);
}

export function isEggAllowed(eggId) {
  const ed = getEdition();
  return !ed.isDemo || DEMO_EGGS.includes(eggId);
}

export function isSeriesAllowed(seriesId, w = weekNo()) {
  const ed = getEdition(w);
  if (!ed.isDemo) return true;
  const n = Number(seriesId);
  return Number.isInteger(n) && ed.spotlight.includes(n);
}

/** Clean, non-nagging upgrade dialog shown only when a player clicks a locked feature in Demo mode. */
export function showUpgradeModal(featureName = 'Full Edition') {
  if (typeof document === 'undefined') return null;
  let dlg = document.getElementById('edUpgrade');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'edUpgrade';
    dlg.setAttribute('aria-labelledby', 'edUpTitle');
    dlg.style.cssText = 'box-sizing:border-box;width:min(540px,94vw);margin:auto;padding:clamp(20px,3vw,32px);background:linear-gradient(135deg,#281346,#110d29);color:#fff6e6;border:2px solid #ffd23f;border-radius:18px;text-align:left;font-family:var(--txt,system-ui,sans-serif)';
    dlg.addEventListener('keydown', (e) => e.stopPropagation());
    dlg.innerHTML = [
      '<small style="color:#2ee6d6;font-weight:800;letter-spacing:.08em">FREE DEMO PREVIEW</small>',
      '<h2 id="edUpTitle" style="font:400 clamp(24px,4vw,38px)/1.05 var(--disp,Impact,sans-serif);color:#ffd23f;margin:8px 0 12px"></h2>',
      '<p id="edUpBody" style="font-size:19px;line-height:1.35;margin:0 0 14px;color:#e5d6ff"></p>',
      '<ul style="margin:0 0 18px;padding-left:20px;font-size:17px;line-height:1.45;color:#fff6e6">',
      '<li>17 courts (5 classic + 12 World Tour venues)</li>',
      '<li>22 Absolute Madness rule sets and 300+ WhyWorld events</li>',
      '<li>Up to 8 players online in co-op, zombies, and versus</li>',
      '<li>All 12 Absurdity Vault cutscenes unlocked by play</li>',
      '<li>Steam, PlayStation 5, and Xbox Series X|S editions coming soon</li>',
      '</ul>',
      '<div class="row" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">',
      `<a id="edUpLink" class="big" href="${UPGRADE_URL}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:#fff;display:inline-flex;align-items:center">Visit whymania.com</a>`,
      '<button type="button" class="alt" id="edUpClose">Keep playing demo</button>',
      '</div>',
    ].join('');
    document.body.append(dlg);
    dlg.querySelector('#edUpClose').addEventListener('click', () => dlg.close());
  }
  const titleEl = dlg.querySelector('#edUpTitle');
  const bodyEl = dlg.querySelector('#edUpBody');
  if (titleEl) titleEl.textContent = String(featureName || 'Full Edition');
  if (bodyEl) {
    bodyEl.textContent = 'This is in the full game, which is free. Your free demo includes Clown School, Big Top and Canyon courts, Tip Off, Zombies, the Weekly Challenge, 5 rotating WhyWorld spotlight events, 4-player rooms, and Morty in the Absurdity Vault.';
  }
  try {
    if (!dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
  } catch {
    dlg.setAttribute('open', '');
  }
  return dlg;
}
