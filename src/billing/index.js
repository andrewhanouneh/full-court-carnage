// Selects the best available billing provider without ever adding network calls to offline builds.
// Priority: Steamworks (desktop) > Capacitor StoreKit/Play (mobile) > Web API (hosted whymania.com).

import { createSteamProvider } from './steam.js';
import { createStoreProvider } from './store.js';
import { createWebProvider } from './web.js';

export function initBilling() {
  return createSteamProvider() || createStoreProvider() || createWebProvider() || null;
}

export { PACKS, PACK_BY_ID, ALL_PACK_ITEMS } from './catalog.js';
export { apiBase, pingPlay, fetchWeeklyLeaderboard, submitWeeklyScore } from './api.js';
