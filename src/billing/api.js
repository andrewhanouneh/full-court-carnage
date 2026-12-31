// Lightweight client for the self-hosted Cloudflare Workers + D1 API (api.whymania.com).
// When globalThis.FCC_API is unset (offline standalone HTML build), every function cleanly no-ops.

export function apiBase() {
  const raw = String(globalThis.FCC_API || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(raw)) {
    return '';
  }
  return raw;
}

async function requestJson(path, opts = {}, timeoutMs = 6000) {
  const base = apiBase();
  if (!base || typeof fetch !== 'function') return null;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(base + path, {
      ...opts,
      headers: {
        'content-type': 'application/json',
        ...(opts.headers || {}),
      },
      signal: ctrl?.signal,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchProducts() {
  const r = await requestJson('/api/products', { method: 'GET' });
  if (!r?.ok || !Array.isArray(r.data?.products)) return null;
  return r.data;
}

export async function restoreByCode(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (clean.length < 4 || clean.length > 64) {
    return { ok: false, items: [], error: 'Enter a valid restore code.' };
  }
  const r = await requestJson('/api/restore', {
    method: 'POST',
    body: JSON.stringify({ code: clean }),
  });
  if (!r || r.status >= 500 || r.status === 429) return { ok: false, busy: true, items: [], error: r?.data?.error || 'Store server unavailable. Try again shortly.' };
  if (r.ok && Array.isArray(r.data?.items)) {
    return { ok: true, items: r.data.items, packId: r.data.packId || null };
  }
  return { ok: false, items: [], error: r.data?.error || 'Restore code not found.' };
}

export async function openCheckout(pack) {
  const r = await requestJson('/api/checkout', { method: 'POST', body: JSON.stringify({ pack }) }, 15000);
  if (r?.ok && /^https:\/\/checkout\.stripe\.com\//.test(r.data?.url || '') && r.data.code) return { ok: true, url: r.data.url, code: r.data.code };
  return { ok: false, error: r?.data?.error || 'Store server unavailable. You have not been charged.' };
}

export async function fetchWeeklyLeaderboard(week) {
  const q = Number.isInteger(week) ? `?week=${encodeURIComponent(week)}` : '';
  const r = await requestJson('/api/leaderboard' + q, { method: 'GET' });
  return r?.ok ? r.data : null;
}

export async function submitWeeklyScore({ week, mode, name, score }) {
  if (!apiBase() || !Number.isFinite(score) || score <= 0) return null;
  const r = await requestJson('/api/leaderboard', {
    method: 'POST',
    body: JSON.stringify({ week, mode, name: String(name || 'Rookie').slice(0, 14), score }),
  });
  return r?.ok ? r.data : null;
}

export function pingPlay(mode, edition) {
  if (!apiBase() || typeof fetch !== 'function') return;
  try {
    fetch(apiBase() + '/api/ping', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: String(mode || 'match').slice(0, 24), edition: String(edition || 'full').slice(0, 12) }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking telemetry ping; ignore errors in offline/restricted contexts.
  }
}
