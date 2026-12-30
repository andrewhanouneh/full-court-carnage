// Cloudflare Workers + D1 Free Tier API for Whymania Productions (api.whymania.com).
// Hosts playtest feedback, weekly challenge leaderboard, anonymous aggregate mode pings,
// supporter pack catalog, restore-code verification, and ready-to-activate Stripe webhook.
// Zero Dell storage. Zero cookies. Zero mystery boxes.

const WEEK_MS = 604800000;
const MON_OFFSET_MS = 345600000;
const VALID_CATEGORIES = new Set(['bug', 'balance', 'idea', 'console', 'other']);
const VALID_MODES = {
  hotspot: 5000,
  glass: 2000,
  bounce: 5000,
  custard: 3600,
  boss: 200,
};
const VALID_PING_MODES = new Set([
  'match', 'zombies', 'versus', 'school', 'weekly',
  'hotspot', 'gun', 'boss', 'custard', 'glass', 'bounce', 'coop',
]);

const PACKS = [
  {
    id: 'pack_ringmaster',
    title: 'Ringmaster Supporter Pack',
    price: '$4.99',
    priceCents: 499,
    summary: 'Velvet ringmaster outfit, spotlight top hat, Curtain Call ball, and Opening Curtain banner.',
    items: ['outfit_vip_ring', 'hat_vip_top', 'ball_vip_velvet', 'banner_vip_curtain'],
  },
  {
    id: 'pack_whyworld',
    title: 'WhyWorld Founder Bundle',
    price: '$9.99',
    priceCents: 999,
    summary: 'Whymania Chrome gun finish, Showtime Gloves, Big Top Prism tracers, and Grand Finale exit effect.',
    items: ['gun_vip_chrome', 'glove_vip_gold', 'tracer_vip_prism', 'kill_vip_fireworks'],
  },
  {
    id: 'pack_founders',
    title: 'All-Access Founders Pack',
    price: '$12.99',
    priceCents: 1299,
    summary: 'Both supporter packs above plus Studio Founder outfit, Why Crown, Day One Supporter title, and Founders banner.',
    items: [
      'outfit_vip_ring', 'hat_vip_top', 'ball_vip_velvet', 'banner_vip_curtain',
      'gun_vip_chrome', 'glove_vip_gold', 'tracer_vip_prism', 'kill_vip_fireworks',
      'outfit_vip_founder', 'hat_vip_crown', 'title_vip_founder', 'banner_vip_founder',
    ],
  },
];

const PACK_MAP = Object.fromEntries(PACKS.map((p) => [p.id, p]));

export function weekNo(t = Date.now()) {
  return Math.floor((t - MON_OFFSET_MS) / WEEK_MS);
}

function allowedOrigin(req, publicRead = false) {
  const origin = req.headers.get('origin') || '';
  if (!origin) return publicRead ? '*' : 'https://whymania.com';
  if (
    origin === 'https://whymania.com' ||
    origin === 'https://www.whymania.com' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return origin;
  }
  return publicRead ? '*' : '';
}

function corsHeaders(req, publicRead = false) {
  const ao = allowedOrigin(req, publicRead);
  const h = {
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, stripe-signature',
    'access-control-max-age': '86400',
    'x-content-type-options': 'nosniff',
  };
  if (ao) h['access-control-allow-origin'] = ao;
  if (ao && ao !== '*') h['vary'] = 'Origin';
  return h;
}

function json(req, data, status = 200, publicRead = false) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...corsHeaders(req, publicRead),
    },
  });
}

function cleanText(s, maxLen) {
  return String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, maxLen);
}

function cleanPlayerName(s) {
  return String(s ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} _.\-'!?]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14) || 'Rookie';
}

async function sha256Hex(input) {
  const buf = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256Hex(secret, payload) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function ipHash(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const salt = env.RATE_SALT || 'whymania-api-default-salt';
  return (await sha256Hex(`${salt}:${ip}`)).slice(0, 24);
}

async function allowRate(env, bucket, limit, windowSec) {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare('SELECT count, expires_at FROM rate_limits WHERE bucket = ?1').bind(bucket).first();
  if (!row || row.expires_at <= now) {
    await env.DB.prepare(
      'INSERT INTO rate_limits (bucket, count, expires_at) VALUES (?1, 1, ?2) ON CONFLICT(bucket) DO UPDATE SET count = 1, expires_at = ?2',
    ).bind(bucket, now + windowSec).run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket = ?1').bind(bucket).run();
  return true;
}

async function readJson(req, maxBytes = 16384) {
  const raw = await req.text();
  if (raw.length > maxBytes) return { error: 'Payload too large', status: 413 };
  try {
    const data = JSON.parse(raw || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'Invalid JSON body', status: 400 };
    return { data, raw };
  } catch {
    return { error: 'Malformed JSON', status: 400 };
  }
}

export async function verifyStripeSignature(rawBody, sigHeader, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (!sigHeader || !secret) return false;
  let ts = '';
  const sigs = [];
  for (const part of String(sigHeader).split(',')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === 't') ts = v;
    if (k === 'v1') sigs.push(v);
  }
  if (!ts || !/^\d+$/.test(ts) || !sigs.length) return false;
  const age = Math.abs(nowSec - Number(ts));
  if (age > 300) return false;
  const expected = await hmacSha256Hex(secret, `${ts}.${rawBody}`);
  return sigs.some((s) => timingSafeEqualHex(s.toLowerCase(), expected));
}

// Letters and digits that cannot be mistaken for each other when read off a receipt.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return 'WHY-' + [...b].map((x) => CODE_CHARS[x % 32]).join('').replace(/(.{4})(?=.)/g, '$1-');
}

/** Buying needs the switch, the key that opens a checkout and the key that proves a payment. */
export function canSell(env) {
  return env.STRIPE_CHECKOUT_ENABLED === '1' && Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}

async function openCheckout(env, pack, code) {
  const back = String(env.GAME_URL || 'https://whymania.com/play/').split('#')[0];
  const name = 'Full Court Carnage: ' + pack.title;
  const f = new URLSearchParams({
    mode: 'payment',
    success_url: back + '#pack=paid',
    cancel_url: back + '#pack=cancelled',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(pack.priceCents),
    'line_items[0][price_data][product_data][name]': name,
    'line_items[0][price_data][product_data][description]': pack.summary + ' Looks only.',
    'metadata[pack_id]': pack.id,
    'metadata[restore_code]': code,
    'payment_intent_data[description]': `${name}. Restore code ${code}`,
  });
  if (env.STRIPE_TAX === '1') f.set('automatic_tax[enabled]', 'true');
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' },
    body: f,
  });
  const d = await r.json().catch(() => null);
  return r.ok && /^https:\/\//.test(d?.url || '') ? d.url : '';
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = req.method.toUpperCase();

    if (method === 'OPTIONS') {
      const publicPath = path === '/' || path === '/health' || path === '/api/products' || path === '/api/leaderboard';
      return new Response(null, { status: 204, headers: corsHeaders(req, publicPath) });
    }

    if (!env?.DB) {
      return json(req, { ok: false, error: 'Database binding missing' }, 503, true);
    }

    try {
      if (method === 'GET' && (path === '/' || path === '/health')) {
        await env.DB.prepare('SELECT 1 AS ok').first();
        return json(req, {
          ok: true,
          service: 'whymania-api',
          d1: true,
          week: weekNo(),
          endpoints: ['/api/products', '/api/feedback', '/api/leaderboard', '/api/ping', '/api/checkout', '/api/restore', '/api/webhooks/stripe'],
        }, 200, true);
      }

      if (method === 'GET' && path === '/api/products') {
        return json(req, {
          ok: true,
          checkoutReady: canSell(env),
          policy: 'Named cosmetics only. Zero mystery boxes. Zero Honks for money. Zero gameplay stats.',
          products: PACKS,
        }, 200, true);
      }

      if (method === 'POST' && path === '/api/feedback') {
        const parsed = await readJson(req, 8192);
        if (parsed.error) return json(req, { ok: false, error: parsed.error }, parsed.status);
        const d = parsed.data;
        if (String(d.website || '').trim()) {
          return json(req, { ok: true, id: null }, 200);
        }
        const cat = VALID_CATEGORIES.has(d.category) ? d.category : 'other';
        const message = cleanText(d.message, 2000);
        if (message.length < 5) {
          return json(req, { ok: false, error: 'Please write at least 5 characters.' }, 400);
        }
        const hash = await ipHash(req, env);
        if (!(await allowRate(env, `fb:${hash}`, 5, 3600))) {
          return json(req, { ok: false, error: 'Too many notes sent recently. Please try again later.' }, 429);
        }
        const contact = cleanText(d.contact, 120) || null;
        const page = cleanText(d.page, 180) || null;
        const lang = d.lang === 'es' ? 'es' : 'en';
        const ua = cleanText(req.headers.get('user-agent'), 220) || null;
        const now = new Date().toISOString();
        const res = await env.DB.prepare(
          'INSERT INTO feedback (created_at, category, message, contact, page, user_agent, lang) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)',
        ).bind(now, cat, message, contact, page, ua, lang).run();
        return json(req, { ok: true, id: res?.meta?.last_row_id ?? null }, 200);
      }

      if (method === 'GET' && path === '/api/leaderboard') {
        const curWeek = weekNo();
        const rawWeek = url.searchParams.get('week');
        const week = rawWeek && /^-?\d+$/.test(rawWeek) ? Number(rawWeek) : curWeek;
        const modeFilter = url.searchParams.get('mode');
        const rows = modeFilter && Object.hasOwn(VALID_MODES, modeFilter)
          ? await env.DB.prepare(
              'SELECT player_name, mode, score, created_at FROM leaderboard WHERE week = ?1 AND mode = ?2 ORDER BY score DESC, created_at ASC LIMIT 20',
            ).bind(week, modeFilter).all()
          : await env.DB.prepare(
              'SELECT player_name, mode, score, created_at FROM leaderboard WHERE week = ?1 ORDER BY score DESC, created_at ASC LIMIT 20',
            ).bind(week).all();
        const entries = (rows?.results || []).map((r, i) => ({
          rank: i + 1,
          name: r.player_name,
          mode: r.mode,
          score: r.score,
          createdAt: r.created_at,
        }));
        return json(req, { ok: true, week, entries }, 200, true);
      }

      if (method === 'POST' && path === '/api/leaderboard') {
        const parsed = await readJson(req, 4096);
        if (parsed.error) return json(req, { ok: false, error: parsed.error }, parsed.status);
        const d = parsed.data;
        const curWeek = weekNo();
        const week = Number.isInteger(d.week) ? d.week : curWeek;
        if (Math.abs(week - curWeek) > 1) {
          return json(req, { ok: false, error: 'Week out of active range.' }, 400);
        }
        const mode = String(d.mode || '');
        if (!Object.hasOwn(VALID_MODES, mode)) {
          return json(req, { ok: false, error: 'Invalid challenge mode.' }, 400);
        }
        const score = Number(d.score);
        const maxScore = VALID_MODES[mode];
        if (!Number.isFinite(score) || score <= 0 || score > maxScore) {
          return json(req, { ok: false, error: 'Score out of valid bounds.' }, 400);
        }
        const hash = await ipHash(req, env);
        if (!(await allowRate(env, `lb:${hash}`, 15, 3600))) {
          return json(req, { ok: false, error: 'Too many score submissions. Try later.' }, 429);
        }
        const name = cleanPlayerName(d.name);
        const now = new Date().toISOString();
        const rounded = Math.round(score * 10) / 10;
        await env.DB.prepare(
          'INSERT INTO leaderboard (week, mode, player_name, score, created_at, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(week, mode, player_name, ip_hash) DO UPDATE SET score = MAX(score, excluded.score), created_at = CASE WHEN excluded.score > score THEN excluded.created_at ELSE created_at END',
        ).bind(week, mode, name, rounded, now, hash).run();
        const higher = await env.DB.prepare(
          'SELECT COUNT(*) AS c FROM leaderboard WHERE week = ?1 AND score > ?2',
        ).bind(week, rounded).first();
        return json(req, { ok: true, week, mode, name, score: rounded, rank: (higher?.c || 0) + 1 }, 200);
      }

      if (method === 'POST' && path === '/api/ping') {
        const parsed = await readJson(req, 1024);
        if (parsed.error) return json(req, { ok: false, error: parsed.error }, parsed.status);
        const mode = VALID_PING_MODES.has(parsed.data.mode) ? parsed.data.mode : 'other';
        const edition = parsed.data.edition === 'demo' ? 'demo' : 'full';
        const hash = await ipHash(req, env);
        if (!(await allowRate(env, `pg:${hash}`, 60, 3600))) {
          return json(req, { ok: true, throttled: true }, 200);
        }
        const day = new Date().toISOString().slice(0, 10);
        await env.DB.prepare(
          'INSERT INTO telemetry (day, mode, edition, plays) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, mode, edition) DO UPDATE SET plays = plays + 1',
        ).bind(day, mode, edition).run();
        return json(req, { ok: true }, 200);
      }

      if (method === 'POST' && path === '/api/checkout') {
        if (!canSell(env)) return json(req, { ok: false, error: 'Checkout is not open yet.' }, 503);
        const parsed = await readJson(req, 1024);
        if (parsed.error) return json(req, { ok: false, error: parsed.error }, parsed.status);
        const pack = Object.hasOwn(PACK_MAP, parsed.data.pack) ? PACK_MAP[parsed.data.pack] : null;
        if (!pack) return json(req, { ok: false, error: 'Pack not found.' }, 404);
        if (!(await allowRate(env, `co:${await ipHash(req, env)}`, 20, 3600))) {
          return json(req, { ok: false, error: 'Too many tries. Wait a while and try again.' }, 429);
        }
        const code = newCode();
        const url = await openCheckout(env, pack, code);
        if (!url) return json(req, { ok: false, error: 'The payment page did not open. You have not been charged.' }, 502);
        return json(req, { ok: true, url, code }, 200);
      }

      if (method === 'POST' && path === '/api/restore') {
        const parsed = await readJson(req, 1024);
        if (parsed.error) return json(req, { ok: false, error: parsed.error }, parsed.status);
        const hash = await ipHash(req, env);
        if (!(await allowRate(env, `rs:${hash}`, 60, 900))) {
          return json(req, { ok: false, items: [], error: 'Too many code attempts. Wait a few minutes.' }, 429);
        }
        const code = String(parsed.data.code || '').trim().toUpperCase();
        if (code.length < 4 || code.length > 64) {
          return json(req, { ok: false, items: [], error: 'Enter a valid restore code.' }, 400);
        }
        const codeHash = await sha256Hex(code);
        const row = await env.DB.prepare(
          'SELECT pack_id, items_json FROM entitlements WHERE code_hash = ?1 AND active = 1',
        ).bind(codeHash).first();
        if (!row) {
          return json(req, { ok: false, items: [], error: 'Restore code not found.' }, 404);
        }
        let items = [];
        try { items = JSON.parse(row.items_json); } catch { items = []; }
        return json(req, { ok: true, packId: row.pack_id, items: Array.isArray(items) ? items : [] }, 200);
      }

      if (method === 'POST' && path === '/api/webhooks/stripe') {
        if (!env.STRIPE_WEBHOOK_SECRET) {
          return json(req, { ok: false, error: 'Stripe webhook not activated yet.' }, 503);
        }
        const raw = await req.text();
        const sig = req.headers.get('stripe-signature') || '';
        const ok = await verifyStripeSignature(raw, sig, env.STRIPE_WEBHOOK_SECRET);
        if (!ok) {
          return json(req, { ok: false, error: 'Invalid webhook signature.' }, 400);
        }
        let evt;
        try { evt = JSON.parse(raw); } catch { return json(req, { ok: false, error: 'Invalid JSON' }, 400); }
        const obj = evt?.data?.object || {};
        const type = String(evt?.type || '');
        // A completed checkout can still be unpaid with slow payment methods. Those send async_payment_succeeded later.
        if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(type) && obj.payment_status === 'paid') {
          const packId = String(obj.metadata?.pack_id || '');
          const restoreCode = String(obj.metadata?.restore_code || '').trim().toUpperCase();
          const pack = PACK_MAP[packId];
          if (pack && restoreCode.length >= 8) {
            const codeHash = await sha256Hex(restoreCode);
            await env.DB.prepare(
              'INSERT INTO entitlements (code_hash, pack_id, items_json, source, active, created_at) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT(code_hash) DO NOTHING',
            ).bind(codeHash, pack.id, JSON.stringify(pack.items), 'stripe:' + String(obj.payment_intent || obj.id || ''), new Date().toISOString()).run();
          }
        }
        // Money back takes the pack back. A dispute we win returns it. Part refunds change nothing.
        const back = (type === 'charge.refunded' && obj.refunded === true) || type === 'charge.dispute.created';
        const won = type === 'charge.dispute.closed' && obj.status === 'won';
        if ((back || won) && obj.payment_intent) {
          await env.DB.prepare('UPDATE entitlements SET active = ?1 WHERE source = ?2')
            .bind(won ? 1 : 0, 'stripe:' + String(obj.payment_intent)).run();
        }
        return json(req, { ok: true }, 200);
      }

      return json(req, { ok: false, error: 'Not found' }, 404, true);
    } catch (e) {
      return json(req, { ok: false, error: 'Server error' }, 500, true);
    }
  },
};
