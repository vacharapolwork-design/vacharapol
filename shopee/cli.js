#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { ShopeeClient } = require('./client');

const TOKEN_FILE = path.join(__dirname, '.tokens.json');

function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const readTokens = () => (fs.existsSync(TOKEN_FILE) ? JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')) : null);
function saveTokens(data, shopId) {
  const t = {
    shop_id: Number(shopId),
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + data.expire_in,
  };
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(t, null, 2), { mode: 0o600 });
  return t;
}

// Returns valid tokens, refreshing automatically when the access token is near expiry.
async function tokens(client) {
  const t = readTokens();
  if (!t) throw new Error('ยังไม่ได้เชื่อมร้าน: รัน "node cli.js auth-url" แล้ว "node cli.js token <code> <shop_id>"');
  if (t.expires_at - 300 > Date.now() / 1000) return t;
  const data = await client.refreshAccessToken(t.refresh_token, t.shop_id);
  return saveTokens(data, t.shop_id);
}

const DAY = 86400;
const commands = {
  'auth-url': async (c) => {
    const redirect = process.env.SHOPEE_REDIRECT_URL;
    if (!redirect) throw new Error('ต้องตั้งค่า SHOPEE_REDIRECT_URL');
    console.log(c.authUrl(redirect));
  },
  token: async (c, [code, shopId]) => {
    if (!code || !shopId) throw new Error('ใช้: node cli.js token <code> <shop_id>');
    const t = saveTokens(await c.getAccessToken(code, shopId), shopId);
    console.log(`เชื่อมร้าน ${t.shop_id} สำเร็จ บันทึก token ไว้ที่ ${TOKEN_FILE}`);
  },
  refresh: async (c) => {
    const t = readTokens();
    if (!t) throw new Error('ยังไม่มี token');
    saveTokens(await c.refreshAccessToken(t.refresh_token, t.shop_id), t.shop_id);
    console.log('ต่ออายุ token แล้ว');
  },
  'shop-info': async (c) => {
    const t = await tokens(c);
    return c.call('GET', '/api/v2/shop/get_shop_info', { accessToken: t.access_token, shopId: t.shop_id });
  },
  items: async (c, [status = 'NORMAL']) => {
    const t = await tokens(c);
    return c.call('GET', '/api/v2/product/get_item_list', {
      accessToken: t.access_token, shopId: t.shop_id,
      params: { offset: 0, page_size: 100, item_status: status },
    });
  },
  // Shopee allows at most a 15-day window per get_order_list request.
  orders: async (c, [days = '7', status]) => {
    const d = Number(days);
    if (!(d > 0 && d <= 15)) throw new Error('จำนวนวันต้องอยู่ระหว่าง 1-15 (ข้อจำกัดของ Shopee)');
    const t = await tokens(c);
    const to = Math.floor(Date.now() / 1000);
    return c.call('GET', '/api/v2/order/get_order_list', {
      accessToken: t.access_token, shopId: t.shop_id,
      params: { time_range_field: 'create_time', time_from: to - d * DAY, time_to: to, page_size: 100, order_status: status },
    });
  },
};

async function main() {
  loadEnv();
  const [cmd, ...args] = process.argv.slice(2);
  if (!commands[cmd]) {
    console.log('คำสั่ง: auth-url | token <code> <shop_id> | refresh | shop-info | items [status] | orders [days] [status]');
    process.exit(cmd ? 1 : 0);
  }
  const client = new ShopeeClient({
    partnerId: process.env.SHOPEE_PARTNER_ID,
    partnerKey: process.env.SHOPEE_PARTNER_KEY,
    env: process.env.SHOPEE_ENV || 'test',
  });
  const out = await commands[cmd](client, args);
  if (out) console.log(JSON.stringify(out, null, 2));
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
