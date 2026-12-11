'use strict';
// Shopee Open Platform v2 client (no dependencies, Node 18+).
const crypto = require('node:crypto');

const HOSTS = {
  production: 'https://partner.shopeemobile.com',
  test: 'https://partner.test-stable.shopeemobile.com',
};

function sign(partnerKey, parts) {
  return crypto.createHmac('sha256', partnerKey).update(parts.join('')).digest('hex');
}

class ShopeeClient {
  constructor({ partnerId, partnerKey, env = 'test', now = () => Math.floor(Date.now() / 1000) }) {
    if (!partnerId || !partnerKey) {
      throw new Error('ต้องตั้งค่า SHOPEE_PARTNER_ID และ SHOPEE_PARTNER_KEY ก่อน');
    }
    if (!HOSTS[env]) throw new Error(`SHOPEE_ENV ต้องเป็น "test" หรือ "production" (ได้รับ "${env}")`);
    this.partnerId = Number(partnerId);
    this.partnerKey = partnerKey;
    this.host = HOSTS[env];
    this.now = now;
  }

  // Common query params + signature. Shop-level calls include access_token and shop_id in the signature.
  signedQuery(path, { accessToken, shopId } = {}) {
    const timestamp = this.now();
    const parts = [this.partnerId, path, timestamp];
    const query = { partner_id: this.partnerId, timestamp };
    if (accessToken) {
      parts.push(accessToken, shopId);
      query.access_token = accessToken;
      query.shop_id = Number(shopId);
    }
    query.sign = sign(this.partnerKey, parts);
    return query;
  }

  // Step 1: URL the shop owner opens to authorize this app. Shopee redirects back with ?code=...&shop_id=...
  authUrl(redirectUrl) {
    const path = '/api/v2/shop/auth_partner';
    const q = new URLSearchParams({ ...this.signedQuery(path), redirect: redirectUrl });
    return `${this.host}${path}?${q}`;
  }

  // Step 2: exchange the code for tokens (access_token lasts ~4 hours, refresh_token ~30 days).
  getAccessToken(code, shopId) {
    return this.request('POST', '/api/v2/auth/token/get', {
      body: { code, shop_id: Number(shopId), partner_id: this.partnerId },
    });
  }

  refreshAccessToken(refreshToken, shopId) {
    return this.request('POST', '/api/v2/auth/access_token/get', {
      body: { refresh_token: refreshToken, shop_id: Number(shopId), partner_id: this.partnerId },
    });
  }

  // Shop-level API call, e.g. call('GET', '/api/v2/shop/get_shop_info', { accessToken, shopId })
  call(method, path, { accessToken, shopId, params = {}, body } = {}) {
    if (!accessToken || !shopId) throw new Error('ยังไม่มี access_token / shop_id: ต้องเชื่อมร้านก่อน (คำสั่ง auth-url แล้ว token)');
    return this.request(method, path, { accessToken, shopId, params, body });
  }

  async request(method, path, { accessToken, shopId, params = {}, body } = {}) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...this.signedQuery(path, { accessToken, shopId }) })) {
      if (Array.isArray(v)) v.forEach((x) => q.append(k, x));
      else if (v !== undefined) q.append(k, v);
    }
    const res = await fetch(`${this.host}${path}?${q}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Shopee ตอบกลับไม่ใช่ JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
    }
    if (!res.ok || data.error) {
      const err = new Error(`Shopee error ${data.error || res.status}: ${data.message || text.slice(0, 300)} (request_id ${data.request_id || '-'})`);
      err.response = data;
      throw err;
    }
    return data;
  }
}

module.exports = { ShopeeClient, sign, HOSTS };
