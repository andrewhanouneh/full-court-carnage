// Pure-Node tests for Edition gating, Supporter Pack catalog integrity, and Cloudflare D1 API Worker.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  getEdition,
  isNoGore,
  isArenaAllowed,
  isModeAllowed,
  isEggAllowed,
  isSeriesAllowed,
  demoSpotlightSeries,
  WEEKLY_SPOTLIGHT_POOL,
} from '../src/edition.js';
import { PACKS, PACK_BY_ID } from '../src/billing/catalog.js';
import worker, { verifyStripeSignature, weekNo } from '../server/api-worker.mjs';

// 1. Edition gating tests
globalThis.FCC_EDITION = 'full';
globalThis.FCC_NO_GORE = false;
assert.equal(getEdition(100).isDemo, false);
assert.equal(getEdition(100).maxPlayers, 8);
assert.equal(isNoGore(), false);
assert.equal(isArenaAllowed('moon'), true);
assert.equal(isModeAllowed('hotspot'), true);
assert.equal(isEggAllowed('opera'), true);
assert.equal(isSeriesAllowed(295, 100), true);

globalThis.FCC_EDITION = 'demo';
globalThis.FCC_NO_GORE = true;
// Simulate ?edition=full attempt to bypass compiled demo build
const origLoc = globalThis.location;
globalThis.location = { search: '?edition=full' };
const demoEd = getEdition(2974);
assert.equal(demoEd.id, 'demo', 'compiled demo build must not allow ?edition=full bypass');
assert.equal(demoEd.isDemo, true);
assert.equal(demoEd.noGore, true);
assert.equal(demoEd.maxPlayers, 4);
assert.equal(isArenaAllowed('bigtop'), true);
assert.equal(isArenaAllowed('canyon'), true);
assert.equal(isArenaAllowed('moon'), false);
assert.equal(isModeAllowed('school'), true);
assert.equal(isModeAllowed('match'), true);
assert.equal(isModeAllowed('zombies'), true);
assert.equal(isModeAllowed('weekly'), true);
assert.equal(isModeAllowed('hotspot'), false);
assert.equal(isEggAllowed('zayde'), true);
assert.equal(isEggAllowed('opera'), false);

const spotA = demoSpotlightSeries(2974);
const spotB = demoSpotlightSeries(2974);
const spotC = demoSpotlightSeries(2975);
assert.deepEqual(spotA, spotB, 'weekly spotlight must be deterministic');
assert.equal(spotA.length, 5);
assert.equal(new Set(spotA).size, 5, 'weekly spotlight must contain 5 unique events');
for (const id of spotA) assert.ok(WEEKLY_SPOTLIGHT_POOL.includes(id));
assert.notDeepEqual(spotA, spotC, 'adjacent weeks should rotate spotlight');
assert.equal(isSeriesAllowed(spotA[0], 2974), true);
const lockedSeries = WEEKLY_SPOTLIGHT_POOL.find((id) => !spotA.includes(id));
assert.equal(isSeriesAllowed(lockedSeries, 2974), false);

if (origLoc === undefined) delete globalThis.location;
else globalThis.location = origLoc;
delete globalThis.FCC_EDITION;
delete globalThis.FCC_NO_GORE;

// 2. Supporter Packs catalog integrity against src/cosmetics.js
const cosSrc = readFileSync('src/cosmetics.js', 'utf8');
const knownCos = new Map();
for (const re of cosSrc.matchAll(/add\('([a-z]+)',\s*\[([\s\S]*?)\]\)/g)) {
  const slot = re[1];
  for (const m of re[2].matchAll(/\[\s*'([a-z0-9_]+)',\s*(?:'([^']+)'|"([^"]+)")\s*,\s*(null|\d+)/g)) {
    knownCos.set(`${slot}_${m[1]}`, { name: m[2] || m[3], price: m[4] === 'null' ? null : Number(m[4]) });
  }
}
assert.equal(PACKS.length, 3);
assert.ok(PACK_BY_ID.pack_ringmaster && PACK_BY_ID.pack_whyworld && PACK_BY_ID.pack_founders);
for (const pack of PACKS) {
  assert.equal(new Set(pack.items).size, pack.items.length, `${pack.id} has duplicate items`);
  for (const id of pack.items) {
    assert.ok(knownCos.has(id), `${pack.id} references unknown cosmetic ${id}`);
    assert.equal(knownCos.get(id).price, null, `${id} must be price: null (pack-only, not Honks)`);
  }
}

// 3. Cloudflare D1 API Worker unit test with lightweight mock D1
function createMockDb() {
  const state = {
    feedback: [],
    leaderboard: [],
    telemetry: new Map(),
    entitlements: new Map(),
    rate: new Map(),
  };
  return {
    state,
    prepare(sql) {
      return {
        _args: [],
        bind(...args) { this._args = args; return this; },
        async first() {
          const a = this._args;
          if (sql.includes('SELECT 1 AS ok')) return { ok: 1 };
          if (sql.includes('FROM rate_limits')) return state.rate.get(a[0]) || null;
          if (sql.includes('SELECT COUNT(*) AS c FROM leaderboard')) {
            return { c: state.leaderboard.filter((r) => r.week === a[0] && r.score > a[1]).length };
          }
          if (sql.includes('FROM entitlements')) {
            const row = state.entitlements.get(a[0]);
            return row && row.active === 1 ? row : null;
          }
          return null;
        },
        async all() {
          const a = this._args;
          if (sql.includes('FROM leaderboard')) {
            const rows = state.leaderboard
              .filter((r) => r.week === a[0] && (sql.includes('AND mode = ?2') ? r.mode === a[1] : true))
              .sort((x, y) => y.score - x.score)
              .slice(0, 20);
            return { results: rows };
          }
          return { results: [] };
        },
        async run() {
          const a = this._args;
          if (sql.includes('INSERT INTO rate_limits')) {
            state.rate.set(a[0], { count: 1, expires_at: a[1] });
          } else if (sql.includes('UPDATE rate_limits')) {
            const cur = state.rate.get(a[0]);
            if (cur) cur.count++;
          } else if (sql.includes('INSERT INTO feedback')) {
            state.feedback.push({ created_at: a[0], category: a[1], message: a[2], contact: a[3] });
            return { meta: { last_row_id: state.feedback.length } };
          } else if (sql.includes('INSERT INTO leaderboard')) {
            const idx = state.leaderboard.findIndex((r) => r.week === a[0] && r.mode === a[1] && r.player_name === a[2] && r.ip_hash === a[5]);
            if (idx >= 0) {
              if (a[3] > state.leaderboard[idx].score) {
                state.leaderboard[idx].score = a[3];
                state.leaderboard[idx].created_at = a[4];
              }
            } else {
              state.leaderboard.push({ week: a[0], mode: a[1], player_name: a[2], score: a[3], created_at: a[4], ip_hash: a[5] });
            }
          } else if (sql.includes('INSERT INTO telemetry')) {
            const key = `${a[0]}|${a[1]}|${a[2]}`;
            state.telemetry.set(key, (state.telemetry.get(key) || 0) + 1);
          } else if (sql.includes('UPDATE entitlements')) {
            for (const r of state.entitlements.values()) if (r.source === a[1]) r.active = a[0];
          } else if (sql.includes('INSERT INTO entitlements')) {
            if (!state.entitlements.has(a[0])) {
              state.entitlements.set(a[0], { pack_id: a[1], items_json: a[2], source: a[3], active: 1 });
            }
          }
          return { meta: { changes: 1 } };
        },
      };
    },
  };
}

const mockDb = createMockDb();
const env = { DB: mockDb };
const call = (path, init = {}) => worker.fetch(new Request('https://api.whymania.com' + path, init), env);

// Health
let res = await call('/health');
assert.equal(res.status, 200);
assert.equal((await res.json()).d1, true);

// Products
res = await call('/api/products');
assert.equal(res.status, 200);
const prodJson = await res.json();
assert.equal(prodJson.products.length, 3);
assert.equal(prodJson.checkoutReady, false);

// Feedback valid + short reject + honeypot silent drop
res = await call('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ category: 'bug', message: 'hi' }) });
assert.equal(res.status, 400);
res = await call('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ category: 'idea', message: 'Spam message', website: 'https://bot.example' }) });
assert.equal(res.status, 200);
assert.equal(mockDb.state.feedback.length, 0, 'honeypot must drop silently');
res = await call('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ category: 'idea', message: 'Add a giant rubber duck skin!', contact: '@test' }) });
assert.equal(res.status, 200);
assert.equal(mockDb.state.feedback.length, 1);

// Leaderboard validation + upsert + GET
const curW = weekNo();
res = await call('/api/leaderboard', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ week: curW, mode: 'hotspot', name: 'Tester', score: 999999 }) });
assert.equal(res.status, 400, 'out-of-bounds score must reject');
res = await call('/api/leaderboard', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ week: curW, mode: 'hotspot', name: 'Tester', score: 88 }) });
assert.equal(res.status, 200);
res = await call(`/api/leaderboard?week=${curW}`);
const lb = await res.json();
assert.equal(lb.entries.length, 1);
assert.equal(lb.entries[0].score, 88);

// Telemetry ping
res = await call('/api/ping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'match', edition: 'demo' }) });
assert.equal(res.status, 200);
assert.equal([...mockDb.state.telemetry.values()][0], 1);

// Restore code hit & miss
const testCode = 'WHY-TEST-9999';
const testHash = crypto.createHash('sha256').update(testCode).digest('hex');
mockDb.state.entitlements.set(testHash, { pack_id: 'pack_ringmaster', items_json: JSON.stringify(PACK_BY_ID.pack_ringmaster.items), active: 1 });
res = await call('/api/restore', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'why-test-9999' }) });
assert.equal(res.status, 200);
assert.equal((await res.json()).items.length, 4);
res = await call('/api/restore', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'NOPE-0000' }) });
assert.equal(res.status, 404);

// Stripe webhook 503 when unset + real HMAC verification when set
res = await call('/api/webhooks/stripe', { method: 'POST', body: '{}' });
assert.equal(res.status, 503, 'unconfigured stripe webhook must return 503');
const secret = 'whsec_test_secret';
const rawEvt = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid', metadata: { pack_id: 'pack_whyworld', restore_code: 'WHY-STRIPE-1234' } } } });
const ts = Math.floor(Date.now() / 1000);
const goodSig = crypto.createHmac('sha256', secret).update(`${ts}.${rawEvt}`).digest('hex');
assert.equal(await verifyStripeSignature(rawEvt, `t=${ts},v1=${goodSig}`, secret, ts), true);
assert.equal(await verifyStripeSignature(rawEvt, `t=${ts},v1=deadbeef`, secret, ts), false);
assert.equal(await verifyStripeSignature(rawEvt, `t=${ts - 900},v1=${goodSig}`, secret, ts), false);

const stripeRes = await worker.fetch(new Request('https://api.whymania.com/api/webhooks/stripe', {
  method: 'POST',
  headers: { 'stripe-signature': `t=${ts},v1=${goodSig}` },
  body: rawEvt,
}), { DB: mockDb, STRIPE_WEBHOOK_SECRET: secret });
assert.equal(stripeRes.status, 200);
res = await call('/api/restore', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'WHY-STRIPE-1234' }) });
assert.equal(res.status, 200);
assert.equal((await res.json()).packId, 'pack_whyworld');

console.log('edition-billing PASSED: edition gating, supporter catalog, D1 worker endpoints, restore codes & Stripe HMAC.');
