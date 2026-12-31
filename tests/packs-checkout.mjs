// Buying a pack from start to finish: the game's web provider talks to the real API worker, with only Stripe and the database faked.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import worker, { newCode } from '../server/api-worker.mjs';

const rows = new Map(), rate = new Map(), store = new Map();
const DB = {
  prepare: (sql) => ({
    a: [],
    bind(...a) { this.a = a; return this; },
    async first() {
      if (sql.includes('rate_limits')) return rate.get(this.a[0]) || null;
      const r = rows.get(this.a[0]);
      return r?.active ? r : null;
    },
    async run() {
      const a = this.a;
      if (sql.includes('INSERT INTO rate_limits')) rate.set(a[0], { count: 1, expires_at: a[1] });
      else if (sql.includes('UPDATE rate_limits')) rate.get(a[0]).count++;
      else if (sql.includes('INSERT INTO entitlements') && !rows.has(a[0])) rows.set(a[0], { pack_id: a[1], items_json: a[2], source: a[3], active: 1 });
      else if (sql.includes('UPDATE entitlements')) for (const r of rows.values()) if (r.source === a[1]) r.active = a[0];
    },
  }),
};
const off = { DB }, env = { DB, STRIPE_CHECKOUT_ENABLED: '1', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' };
let live = env, down = false, sent = null, stripeOk = true;
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.FCC_API = 'https://api.whymania.com';
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://api.stripe.com/')) {
    sent = { body: new URLSearchParams(init.body), auth: init.headers.authorization };
    return stripeOk ? Response.json({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/1' }) : Response.json({ error: {} }, { status: 400 });
  }
  if (down) throw new Error('offline');
  return worker.fetch(new Request(url, init), live);
};
const hook = (type, object, secret = env.STRIPE_WEBHOOK_SECRET) => {
  const raw = JSON.stringify({ type, data: { object } }), t = Math.floor(Date.now() / 1000);
  const v1 = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  return worker.fetch(new Request('https://api.whymania.com/api/webhooks/stripe', { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${v1}` }, body: raw }), env);
};
const { createWebProvider } = await import('../src/billing/web.js');
let went = '';
const start = () => createWebProvider({ wait: async () => {}, go: (u) => { went = u; } });
const buy = async (id, pi, status = 'paid') => {
  const p = start(); await p.products();
  const r = await p.purchase(id); assert.equal(r.leaving, true); assert.equal(r.ok, false, 'nothing unlocks before payment');
  const o = { id: 'cs_' + pi, payment_intent: pi, payment_status: status, metadata: { pack_id: sent.body.get('metadata[pack_id]'), restore_code: sent.body.get('metadata[restore_code]') } };
  assert.equal((await hook('checkout.session.completed', o)).status, 200);
  return o;
};

assert.match(newCode(), /^WHY(-[A-HJ-NP-Z2-9]{4}){4}$/);
assert.notEqual(newCode(), newCode());

// Closed until the switch and both keys are there.
for (const e of [off, { ...env, STRIPE_SECRET_KEY: '' }, { ...env, STRIPE_WEBHOOK_SECRET: '' }]) {
  live = e; const p = start();
  assert.equal((await p.products())[0].checkoutReady, false);
  assert.equal((await fetch('https://api.whymania.com/api/checkout', { method: 'POST', body: '{"pack":"pack_founders"}' })).status, 503);
}
live = env;

// The server sets the price, whatever the browser asks for.
await fetch('https://api.whymania.com/api/checkout', { method: 'POST', body: '{"pack":"pack_founders","priceCents":1}' });
assert.equal(sent.body.get('line_items[0][price_data][unit_amount]'), '1299');
assert.equal(sent.auth, 'Bearer sk_test_x');
assert.equal((await fetch('https://api.whymania.com/api/checkout', { method: 'POST', body: '{"pack":"constructor"}' })).status, 404);

// First pack.
await buy('pack_ringmaster', 'pi_1');
assert.equal(went, 'https://checkout.stripe.com/c/pay/1');
let r = await start().restore(undefined, true);
assert.equal(r.fresh, 1); assert.equal(r.items.length, 4);

// A second pack keeps the first one, also after a restart.
await buy('pack_whyworld', 'pi_2');
await start().restore(undefined, true);
r = await start().restore();
assert.equal(r.items.length, 8, 'both packs survive a restart'); assert.equal(start().codes().length, 2);

// The store being down must not forget anything.
down = true; r = await start().restore(); assert.equal(r.items.length, 0); assert.equal(start().codes().length, 2);
down = false; assert.equal((await start().restore()).items.length, 8);

// Slow payment: nothing until the money arrives.
const slow = await buy('pack_founders', 'pi_3', 'unpaid');
r = await start().restore(undefined, true);
assert.equal(r.fresh, 0); assert.equal(r.items.length, 8); assert.match(r.message, /still being confirmed/);
await hook('checkout.session.async_payment_succeeded', { ...slow, payment_status: 'paid' });
assert.equal((await start().restore()).items.length, 12);

// Part refund keeps the pack. Full refund removes it, and a repeated payment event does not bring it back.
await hook('charge.refunded', { payment_intent: 'pi_3', refunded: false });
assert.equal((await start().restore()).items.length, 12);
await hook('charge.refunded', { payment_intent: 'pi_3', refunded: true });
await hook('checkout.session.completed', { ...slow, payment_status: 'paid' });
assert.equal((await start().restore()).items.length, 8);

// Dispute, then a dispute we win.
const code2 = start().codes()[1];
await hook('charge.dispute.created', { payment_intent: 'pi_2' });
assert.equal((await start().restore()).items.length, 4);
await hook('charge.dispute.closed', { payment_intent: 'pi_2', status: 'won' });
assert.equal((await start().restore(code2.toLowerCase())).items.length, 4);

// Forged event, failed Stripe call, cancelled purchase.
assert.equal((await hook('checkout.session.completed', slow, 'wrong')).status, 400);
stripeOk = false; const p = start(); await p.products();
r = await p.purchase('pack_founders'); assert.equal(r.leaving, undefined); assert.match(r.message, /not been charged/);
stripeOk = true; await p.purchase('pack_founders');
r = await start().restore(); assert.equal(r.fresh, 0); assert.equal(r.items.length, 8, 'an abandoned checkout unlocks nothing');

console.log('packs-checkout PASSED: pricing, payment, two packs, slow payment, refund, dispute, outage, forgery.');
