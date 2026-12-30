// Capacitor mobile store adapter (Apple StoreKit 2 / Google Play Billing).
// Active only when a native Billing Capacitor plugin is registered in the iOS/Android shell.

import { PACKS } from './catalog.js';

export function createStoreProvider() {
  const plugin = globalThis.Capacitor?.Plugins?.Billing;
  if (!plugin) return null;
  return {
    id: 'store',
    async products() {
      try {
        const res = await plugin.getProducts({ skus: PACKS.map((p) => p.storeSku) });
        const bySku = new Map((res?.products || []).map((x) => [x.sku, x]));
        return PACKS.map((p) => {
          const live = bySku.get(p.storeSku);
          return {
            id: p.id,
            title: live?.title || p.title,
            price: live?.priceString || p.price,
            summary: p.summary,
            items: p.items,
            checkoutReady: Boolean(live),
          };
        });
      } catch {
        return PACKS.map((p) => ({ id: p.id, title: p.title, price: p.price, summary: p.summary, items: p.items, checkoutReady: false }));
      }
    },
    async purchase(id) {
      const pack = PACKS.find((p) => p.id === id);
      if (!pack) return { ok: false, items: [] };
      const res = await plugin.purchase({ sku: pack.storeSku });
      return { ok: Boolean(res?.ok), items: Array.isArray(res?.items) ? res.items : [] };
    },
    async restore() {
      const res = await plugin.restore();
      return { ok: true, items: Array.isArray(res?.items) ? res.items : [] };
    },
  };
}
