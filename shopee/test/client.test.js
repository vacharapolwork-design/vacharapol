'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { ShopeeClient, HOSTS } = require('../client');

const hmac = (s) => crypto.createHmac('sha256', 'secret').update(s).digest('hex');
const client = new ShopeeClient({ partnerId: '1000', partnerKey: 'secret', now: () => 1700000000 });

test('public signature = partner_id + path + timestamp', () => {
  const q = client.signedQuery('/api/v2/auth/token/get');
  assert.deepStrictEqual(q, { partner_id: 1000, timestamp: 1700000000, sign: hmac('1000/api/v2/auth/token/get1700000000') });
});

test('shop signature adds access_token + shop_id', () => {
  const q = client.signedQuery('/api/v2/shop/get_shop_info', { accessToken: 'tok', shopId: '42' });
  assert.strictEqual(q.sign, hmac('1000/api/v2/shop/get_shop_info1700000000tok42'));
  assert.strictEqual(q.shop_id, 42);
});

test('auth url carries sign and redirect', () => {
  const u = new URL(client.authUrl('https://example.com/cb'));
  assert.strictEqual(u.origin, HOSTS.test);
  assert.strictEqual(u.pathname, '/api/v2/shop/auth_partner');
  assert.strictEqual(u.searchParams.get('redirect'), 'https://example.com/cb');
  assert.strictEqual(u.searchParams.get('sign'), hmac('1000/api/v2/shop/auth_partner1700000000'));
});

test('rejects missing credentials and unknown env', () => {
  assert.throws(() => new ShopeeClient({}), /SHOPEE_PARTNER_ID/);
  assert.throws(() => new ShopeeClient({ partnerId: 1, partnerKey: 'k', env: 'live' }), /SHOPEE_ENV/);
});

test('shop call without tokens fails loudly', () => {
  assert.throws(() => client.call('GET', '/api/v2/shop/get_shop_info'), /access_token/);
});

test('request sends signed query and surfaces Shopee errors', async (t) => {
  let seen;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    seen = { url: new URL(url), opts };
    return new Response(JSON.stringify({ error: 'error_auth', message: 'Invalid sign', request_id: 'r1' }), { status: 403 });
  });
  await assert.rejects(client.getAccessToken('abc', 42), /error_auth: Invalid sign/);
  assert.strictEqual(seen.opts.method, 'POST');
  assert.deepStrictEqual(JSON.parse(seen.opts.body), { code: 'abc', shop_id: 42, partner_id: 1000 });
  assert.strictEqual(seen.url.searchParams.get('partner_id'), '1000');
});
