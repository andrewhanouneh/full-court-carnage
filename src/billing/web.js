// Web Supporter Packs billing provider backed by api.whymania.com.
// Checkout stays off until the owner sets the Stripe keys on the server.
// Paid cosmetic items are NEVER persisted in save JSON; only restore codes are remembered
// and each one is checked with the server on every launch.

import { PACKS } from './catalog.js';
import { apiBase, fetchProducts, openCheckout, restoreByCode } from './api.js';

const CODE_KEY = 'fcc.restoreCode', WAIT_KEY = 'fcc.pendingCodes';
const DAY = 86400000;

function read(key) {
  try { return (typeof localStorage !== 'undefined' && localStorage.getItem(key)) || ''; } catch { return ''; }
}
function write(key, v) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (v) localStorage.setItem(key, v); else localStorage.removeItem(key);
  } catch {
    // private mode
  }
}
/** Every code this browser has redeemed. One code per purchase, so a second pack never replaces the first. */
export const savedCodes = () => read(CODE_KEY).split(',').filter(Boolean);
const keep = (code) => write(CODE_KEY, [...new Set([...savedCodes(), code])].join(','));
const drop = (code) => write(CODE_KEY, savedCodes().filter((c) => c !== code).join(','));

/** Codes handed out when a checkout opened. They only work once Stripe confirms the payment. A closed checkout page can be paid for up to a day. */
function pending() {
  try {
    const L = JSON.parse(read(WAIT_KEY) || '[]');
    return Array.isArray(L) ? L.filter((x) => typeof x?.code === 'string' && Date.now() - x.at < 2 * DAY).slice(-8) : [];
  } catch {
    return [];
  }
}
const setPending = (L) => write(WAIT_KEY, L.length ? JSON.stringify(L) : '');

export function createWebProvider({ wait = (ms) => new Promise((r) => setTimeout(r, ms)), go = (url) => location.assign(url) } = {}) {
  if (!apiBase()) return null;
  let ready = false;
  return {
    id: 'web',
    codes: savedCodes,
    async products() {
      const live = await fetchProducts();
      ready = Boolean(live?.checkoutReady);
      const list = live?.products?.length ? live.products : PACKS;
      return list.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        summary: p.summary || '',
        items: Array.isArray(p.items) ? p.items : [],
        checkoutReady: ready,
      }));
    },
    async purchase(id) {
      if (!PACKS.some((p) => p.id === id)) return { ok: false, items: [], message: 'Pack not found.' };
      if (!ready) {
        return {
          ok: false,
          pendingSetup: true,
          items: [],
          message: 'Direct web checkout opens at launch. If you received a supporter restore code, enter it below.',
        };
      }
      const r = await openCheckout(id);
      if (!r.ok) return { ok: false, items: [], message: r.error };
      setPending([...pending(), { code: r.code, at: Date.now() }]);
      go(r.url);
      return { ok: false, leaving: true, items: [], message: 'Opening the payment page.' };
    },
    /** With a code: redeem that one. Without: ask again for everything this browser owns, plus anything just paid for. */
    async restore(codeArg, paidNow = false) {
      if (codeArg !== undefined) {
        const code = String(codeArg).trim().toUpperCase();
        const res = await restoreByCode(code);
        if (!res.ok) return { ok: false, items: [], message: res.error };
        keep(code);
        return { ok: true, items: res.items, message: `Restored ${res.items.length} cosmetic items.` };
      }
      const items = new Set();
      let fresh = 0;
      await Promise.all(savedCodes().map(async (code) => {
        const res = await restoreByCode(code);
        if (res.ok) res.items.forEach((x) => items.add(x));
        else if (!res.busy) drop(code); // refunded or never valid. A server that is down proves nothing, so keep it then.
      }));
      // Stripe usually confirms within seconds of the player coming back.
      for (let i = 0; i < (paidNow ? 6 : 1) && pending().length; i++) {
        if (i) await wait(2500);
        const left = [];
        for (const x of pending()) {
          const res = await restoreByCode(x.code);
          if (res.ok) { res.items.forEach((y) => items.add(y)); keep(x.code); fresh++; } else left.push(x);
        }
        setPending(left);
        if (fresh) break;
      }
      const message = fresh ? 'Payment received. Your pack is unlocked.'
        : paidNow ? 'Payment is still being confirmed. Your pack unlocks by itself next time you open the game.'
        : items.size ? `Restored ${items.size} cosmetic items.` : '';
      return { ok: true, fresh, items: [...items], message };
    },
  };
}
