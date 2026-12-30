// Web Supporter Packs billing provider backed by api.whymania.com.
// Live payment checkout stays disabled until the owner activates Stripe keys.
// Paid cosmetic items are NEVER persisted in save JSON; only an optional restore code is remembered
// and re-verified against the server on every launch.

import { PACKS } from './catalog.js';
import { apiBase, fetchProducts, restoreByCode } from './api.js';

const CODE_KEY = 'fcc.restoreCode';

function readStoredCode() {
  try {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem(CODE_KEY) || '') : '';
  } catch {
    return '';
  }
}

function writeStoredCode(code) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (code) localStorage.setItem(CODE_KEY, code);
    else localStorage.removeItem(CODE_KEY);
  } catch {
    // private mode
  }
}

export function createWebProvider() {
  if (!apiBase()) return null;
  let lastCheckoutReady = false;
  return {
    id: 'web',
    async products() {
      const live = await fetchProducts();
      lastCheckoutReady = Boolean(live?.checkoutReady);
      const list = live?.products?.length ? live.products : PACKS;
      return list.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        summary: p.summary || '',
        items: Array.isArray(p.items) ? p.items : [],
        checkoutReady: lastCheckoutReady,
      }));
    },
    async purchase(id) {
      const pack = PACKS.find((p) => p.id === id);
      if (!pack) return { ok: false, items: [], message: 'Pack not found.' };
      if (!lastCheckoutReady) {
        return {
          ok: false,
          pendingSetup: true,
          items: [],
          message: 'Direct web checkout opens at launch. If you received a supporter restore code, enter it below.',
        };
      }
      return {
        ok: false,
        pendingSetup: true,
        items: [],
        message: 'Checkout session endpoint is not enabled on this preview build.',
      };
    },
    async restore(codeArg) {
      const code = String(codeArg ?? readStoredCode()).trim().toUpperCase();
      if (!code) return { ok: true, items: [], message: '' };
      const res = await restoreByCode(code);
      if (res.ok) {
        writeStoredCode(code);
        return { ok: true, items: res.items, message: `Restored ${res.items.length} cosmetic items.` };
      }
      if (codeArg) {
        return { ok: false, items: [], message: res.error || 'Restore code not found.' };
      }
      return { ok: false, items: [], message: '' };
    },
  };
}
