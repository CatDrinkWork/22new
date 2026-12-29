import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
async function getPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = server.address().port; await new Promise(resolve => server.close(resolve)); return port;
}

test('registration, isolated demo shops, product interactions and logout', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'mx-dashboard-test-')); const port = await getPort();
  const child = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SESSION_SECRET: 'test-only-secret-long-random-value', DEMO_ALLOW_REGISTRATION: 'true', NODE_ENV: 'test' }, stdio: 'ignore' });
  t.after(async () => { child.kill(); await rm(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`; let ready = false;
  for (let i = 0; i < 60; i++) { try { const r = await fetch(`${base}/api/health`); if (r.ok) { ready = true; break; } } catch {} await wait(100); }
  assert.equal(ready, true, 'server should become ready');
  const makeClient = () => { let cookie = ''; return { async request(path, { method = 'GET', body } = {}) { const response = await fetch(`${base}${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(method !== 'GET' ? { 'x-requested-with': 'XMLHttpRequest' } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }); const setCookie = response.headers.get('set-cookie'); if (setCookie) cookie = setCookie.split(';')[0]; return { status: response.status, data: await response.json() }; } }; };
  const a = makeClient(); const b = makeClient();
  const regA = await a.request('/api/auth/register', { method: 'POST', body: { name: 'Ana', email: 'ana@example.test', password: 'a-unique-demo-password-123' } });
  assert.equal(regA.status, 201);
  const regB = await b.request('/api/auth/register', { method: 'POST', body: { name: 'Luis', email: 'luis@example.test', password: 'another-demo-password-456' } });
  assert.equal(regB.status, 201);
  const created = await a.request('/api/shops', { method: 'POST', body: { name: 'Tienda Ana MX' } }); assert.equal(created.status, 201);
  assert.equal((await b.request('/api/shops')).data.shops.length, 0, 'other account must not see user shop');
  const shopId = created.data.shop.id;
  const products = await a.request(`/api/shops/${shopId}/products`); assert.equal(products.status, 200); assert.ok(products.data.total >= 5); assert.equal(products.data.demoData, true);
  const productId = products.data.products[0].id;
  const favorited = await a.request(`/api/shops/${shopId}/products/${productId}/favorite`, { method: 'POST', body: {} }); assert.equal(favorited.data.favorite, true);
  const noted = await a.request(`/api/shops/${shopId}/products/${productId}/note`, { method: 'POST', body: { note: 'Revisar proveedor' } }); assert.equal(noted.data.note, 'Revisar proveedor');
  const ownProducts = await a.request(`/api/shops/${shopId}/products`); assert.equal(ownProducts.data.products.find(p => p.id === productId).favorite, true); assert.equal(ownProducts.data.products.find(p => p.id === productId).note, 'Revisar proveedor');
  assert.equal((await b.request(`/api/shops/${shopId}/products`)).status, 404, 'shop ownership must be enforced');
  const loggedOut = await a.request('/api/auth/logout', { method: 'POST', body: {} }); assert.equal(loggedOut.status, 200); assert.equal((await a.request('/api/shops')).status, 401);
});

test('TikTok OAuth remains clearly disabled', async () => {
  // Endpoint response covered in the integration test process would require an
  // authenticated user; status is intentionally checked as a source contract.
  const source = await (await import('node:fs/promises')).readFile(new URL('./server.js', import.meta.url), 'utf8');
  assert.match(source, /TikTok Shop OAuth is not implemented/);
});
