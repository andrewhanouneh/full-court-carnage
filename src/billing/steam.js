// Steamworks DLC adapter for Electron desktop builds.
// Active only when platforms/desktop/preload.cjs exposes window.fccDesktop.steam.available === true.

import { PACKS } from './catalog.js';

export function createSteamProvider() {
  const steam = globalThis.fccDesktop?.steam;
  if (!steam?.available) return null;
  return {
    id: 'steam',
    async products() {
      return PACKS.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        summary: p.summary,
        items: p.items,
        checkoutReady: Boolean(p.steamDlcId),
      }));
    },
    async purchase(id) {
      const pack = PACKS.find((p) => p.id === id);
      if (!pack?.steamDlcId) {
        return { ok: false, pendingSetup: true, items: [], message: 'Steam DLC launches with the Steam store page.' };
      }
      const res = await steam.openStoreOverlay(pack.steamDlcId);
      if (!res?.ok) return { ok: false, items: [], message: 'Steam overlay could not be opened.' };
      return this.restore();
    },
    async restore() {
      const ownedDlc = (await steam.listDlc?.()) || [];
      const set = new Set(ownedDlc.map((x) => Number(x)));
      const items = [];
      for (const p of PACKS) {
        if (p.steamDlcId && set.has(Number(p.steamDlcId))) items.push(...p.items);
      }
      return { ok: true, items: [...new Set(items)] };
    },
  };
}
