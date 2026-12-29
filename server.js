import http from 'node:http';
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile, mkdir } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Interactive MVP scaffold. Local JSON storage is for development only; it is
 * not suitable for a horizontally scaled or production deployment.
 */
const root = fileURLToPath(new URL('.', import.meta.url));
const dataDir = process.env.DATA_DIR || join(root, 'data');
const dbPath = join(dataDir, 'dev-store.json');
const port = Number(process.env.PORT || 3000);
const sessionSecret = process.env.SESSION_SECRET || 'local-development-only-change-me';
const cookieSecure = process.env.NODE_ENV === 'production';
const allowDemoRegistration = process.env.DEMO_ALLOW_REGISTRATION === 'true';
const scrypt = promisify(scryptCb);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
let store;
let writeChain = Promise.resolve();
let mutationChain = Promise.resolve();

const nowIso = () => new Date().toISOString();
const id = (prefix) => `${prefix}_${randomBytes(9).toString('base64url')}`;
const demoProducts = [
  { id: 'mx-demo-1001', title: 'Botella térmica acero inoxidable 750 ml', category: 'Hogar', status: 'active', price: 389, currency: 'MXN', stock: 48, sku: 'BOT-750-NEG', updatedAt: '2026-12-27T18:10:00Z', description: 'Botella reutilizable de acero inoxidable, ejemplo para probar búsqueda y favoritos.' },
  { id: 'mx-demo-1002', title: 'Organizador plegable para cocina', category: 'Hogar', status: 'review', price: 249, currency: 'MXN', stock: 12, sku: 'ORG-COC-01', updatedAt: '2026-12-26T13:05:00Z', description: 'Producto ficticio. No representa datos de ninguna tienda real.' },
  { id: 'mx-demo-1003', title: 'Bolsa casual urbana', category: 'Moda', status: 'active', price: 529, currency: 'MXN', stock: 6, sku: 'BOL-URB-02', updatedAt: '2026-12-25T09:40:00Z', description: 'Producto ficticio para explorar el catálogo de demostración.' },
  { id: 'mx-demo-1004', title: 'Set de cuidado facial diario', category: 'Belleza', status: 'draft', price: 319, currency: 'MXN', stock: 0, sku: 'BEL-SET-04', updatedAt: '2026-12-20T11:15:00Z', description: 'Contenido de ejemplo únicamente; sin relación con TikTok Shop.' },
  { id: 'mx-demo-1005', title: 'Lámpara LED de escritorio', category: 'Hogar', status: 'active', price: 459, currency: 'MXN', stock: 31, sku: 'LAM-LED-05', updatedAt: '2026-12-19T15:35:00Z', description: 'Producto ficticio para validar filtros, detalle y notas.' },
  { id: 'mx-demo-1006', title: 'Playera básica algodón', category: 'Moda', status: 'draft', price: 199, currency: 'MXN', stock: 70, sku: 'PLA-ALG-M', updatedAt: '2026-12-18T16:20:00Z', description: 'Producto de demostración ficticio.' },
];

async function loadStore() {
  await mkdir(dataDir, { recursive: true });
  try { store = JSON.parse(await readFile(dbPath, 'utf8')); }
  catch { store = { users: [], sessions: [], shops: [], notes: [], favorites: [], syncJobs: [] }; await persist(); }
}
async function withMutationLock(callback) {
  let release;
  const previous = mutationChain;
  mutationChain = new Promise(resolve => { release = resolve; });
  await previous;
  try { return await callback(); }
  finally { release(); }
}
function persist() {
  writeChain = writeChain.then(async () => {
    const tmp = `${dbPath}.${process.pid}.tmp`;
    const { writeFile, rename } = await import('node:fs/promises');
    await writeFile(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    await rename(tmp, dbPath);
  });
  return writeChain;
}
function send(res, status, body, headers = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'content-type': typeof body === 'string' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', ...headers });
  res.end(text);
}
function cookieValue(req, key) {
  const part = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(`${key}=`));
  return part ? decodeURIComponent(part.slice(key.length + 1)) : '';
}
function sign(value) { return createHmac('sha256', sessionSecret).update(value).digest('base64url'); }
function sessionCookie(token, maxAge = 60 * 60 * 24 * 7) {
  return `mx_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${cookieSecure ? '; Secure' : ''}`;
}
function currentUser(req) {
  const token = cookieValue(req, 'mx_session');
  if (!token) return null;
  const [sid, signature] = token.split('.');
  if (!sid || !signature) return null;
  const expected = Buffer.from(sign(sid)); const supplied = Buffer.from(signature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  const session = store.sessions.find(s => s.id === sid && Date.parse(s.expiresAt) > Date.now());
  return session ? store.users.find(u => u.id === session.userId) || null : null;
}
function publicUser(user) { return { id: user.id, email: user.email, name: user.name, workspaceName: user.workspaceName, createdAt: user.createdAt }; }
async function bodyJson(req, limit = 64 * 1024) {
  let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > limit) throw Object.assign(new Error('body_too_large'), { status: 413 }); }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('invalid_json'), { status: 400 }); }
}
function requireUser(req, res) { const user = currentUser(req); if (!user) { send(res, 401, { error: 'authentication_required' }); return null; } return user; }
function ownedShop(user, shopId) { return store.shops.find(s => s.id === shopId && s.userId === user.id); }
function statusLabel(status) { return ({ active: '在售', draft: '草稿', review: '审核中' })[status] || status; }
function sampleShops(user) { return store.shops.filter(s => s.userId === user.id); }
function shopSummary(shop) { return { id: shop.id, name: shop.name, market: 'MX', sellerType: 'local', connectionStatus: 'demo', createdAt: shop.createdAt }; }
function productView(p, shop, user) {
  const favorite = store.favorites.some(f => f.userId === user.id && f.shopId === shop.id && f.productId === p.id);
  const note = store.notes.find(n => n.userId === user.id && n.shopId === shop.id && n.productId === p.id)?.text || '';
  return { ...p, statusLabel: statusLabel(p.status), favorite, note, shopId: shop.id, demo: true };
}
function listForShop(shop, user) { return demoProducts.map(p => productView(p, shop, user)); }
function csrfGuard(req, res) {
  if (req.headers['x-requested-with'] !== 'XMLHttpRequest') { send(res, 403, { error: 'request_header_required' }); return false; }
  return true;
}
function cleanString(value, max = 120) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok: true, service: 'tiktok-mx-dashboard', mode: 'interactive-demo', market: 'MX', store: 'local-json-development-only', shopConnection: 'demo-only' });
  if (req.method === 'GET' && url.pathname === '/api/session') {
    const user = currentUser(req);
    return send(res, 200, { authenticated: !!user, user: user ? publicUser(user) : null });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/register') {
    if (!allowDemoRegistration) return send(res, 403, { error: 'registration_disabled', message: 'This interactive demo is not enabled for public registration.' });
    const data = await bodyJson(req); const email = cleanString(data.email, 254).toLowerCase(); const password = typeof data.password === 'string' ? data.password : ''; const name = cleanString(data.name, 80) || email.split('@')[0];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'invalid_email' });
    if (password.length < 12 || password.length > 200) return send(res, 400, { error: 'password_length', message: '密码需为 12–200 个字符。' });
    const salt = randomBytes(16).toString('base64url'); const hash = (await scrypt(password, salt, 64)).toString('base64url');
    const result = await withMutationLock(async () => {
      if (store.users.some(u => u.email === email)) return { conflict: true };
      const user = { id: id('usr'), email, name, workspaceName: `${name} 的工作区`, passwordSalt: salt, passwordHash: hash, createdAt: nowIso() };
      const sessionId = id('ses'); store.users.push(user); store.sessions.push({ id: sessionId, userId: user.id, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString() }); await persist();
      return { user, sessionId };
    });
    if (result.conflict) return send(res, 409, { error: 'email_already_registered' });
    return send(res, 201, { user: publicUser(result.user) }, { 'set-cookie': sessionCookie(`${result.sessionId}.${sign(result.sessionId)}`) });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/login') {
    const data = await bodyJson(req); const email = cleanString(data.email, 254).toLowerCase(); const password = typeof data.password === 'string' ? data.password : '';
    const user = store.users.find(u => u.email === email);
    if (!user) return send(res, 401, { error: 'invalid_credentials' });
    const candidate = Buffer.from((await scrypt(password, user.passwordSalt, 64)).toString('base64url')); const actual = Buffer.from(user.passwordHash);
    if (candidate.length !== actual.length || !timingSafeEqual(candidate, actual)) return send(res, 401, { error: 'invalid_credentials' });
    const sessionId = id('ses'); await withMutationLock(async () => { store.sessions.push({ id: sessionId, userId: user.id, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString() }); await persist(); });
    return send(res, 200, { user: publicUser(user) }, { 'set-cookie': sessionCookie(`${sessionId}.${sign(sessionId)}`) });
  }
  if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
    const token = cookieValue(req, 'mx_session'); const sid = token.split('.')[0]; await withMutationLock(async () => { store.sessions = store.sessions.filter(s => s.id !== sid); await persist(); });
    return send(res, 200, { ok: true }, { 'set-cookie': sessionCookie('', 0) });
  }
  if (url.pathname.startsWith('/api/auth/tiktok/')) return send(res, 501, { error: 'oauth_not_configured', message: 'TikTok Shop OAuth is not implemented. This demo cannot authorize or access a real shop.' });

  const user = requireUser(req, res); if (!user) return;
  if (req.method === 'GET' && url.pathname === '/api/me') return send(res, 200, { user: publicUser(user) });
  if (req.method === 'GET' && url.pathname === '/api/shops') return send(res, 200, { shops: sampleShops(user).map(shopSummary), demoData: true });
  if (req.method === 'POST' && url.pathname === '/api/shops') {
    if (!csrfGuard(req, res)) return;
    const data = await bodyJson(req); const name = cleanString(data.name, 80);
    if (name.length < 2) return send(res, 400, { error: 'shop_name_required' });
    if (store.shops.filter(s => s.userId === user.id).length >= 20) return send(res, 409, { error: 'shop_demo_limit', message: '演示环境最多创建 20 个模拟店铺。' });
    const shop = { id: id('shop'), userId: user.id, name, market: 'MX', sellerType: 'local', createdAt: nowIso() }; await withMutationLock(async () => { store.shops.push(shop); await persist(); });
    return send(res, 201, { shop: shopSummary(shop), demoData: true });
  }
  const shopProductsMatch = url.pathname.match(/^\/api\/shops\/([^/]+)\/products$/);
  if (req.method === 'GET' && shopProductsMatch) {
    const shop = ownedShop(user, shopProductsMatch[1]); if (!shop) return send(res, 404, { error: 'shop_not_found' });
    const q = (url.searchParams.get('q') || '').toLowerCase().slice(0, 100); const status = url.searchParams.get('status') || 'all'; const category = url.searchParams.get('category') || 'all';
    let products = listForShop(shop, user).filter(p => (!q || `${p.title} ${p.id} ${p.sku}`.toLowerCase().includes(q)) && (status === 'all' || p.status === status) && (category === 'all' || p.category === category));
    const sort = url.searchParams.get('sort') || 'updated'; products.sort((a, b) => sort === 'price-asc' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const offset = Math.max(0, Number(url.searchParams.get('offset') || 0)); const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)));
    return send(res, 200, { products: products.slice(offset, offset + limit), total: products.length, offset, limit, demoData: true });
  }
  const productAction = url.pathname.match(/^\/api\/shops\/([^/]+)\/products\/([^/]+)\/(favorite|note)$/);
  if (productAction && req.method === 'POST') {
    if (!csrfGuard(req, res)) return;
    const shop = ownedShop(user, productAction[1]); if (!shop) return send(res, 404, { error: 'shop_not_found' });
    const product = demoProducts.find(p => p.id === productAction[2]); if (!product) return send(res, 404, { error: 'product_not_found' });
    if (productAction[3] === 'favorite') {
      const index = store.favorites.findIndex(f => f.userId === user.id && f.shopId === shop.id && f.productId === product.id);
      await withMutationLock(async () => { if (index >= 0) store.favorites.splice(index, 1); else store.favorites.push({ userId: user.id, shopId: shop.id, productId: product.id, createdAt: nowIso() }); await persist(); });
      return send(res, 200, { favorite: index < 0, demoData: true });
    }
    const data = await bodyJson(req); const text = cleanString(data.note, 1000); const index = store.notes.findIndex(n => n.userId === user.id && n.shopId === shop.id && n.productId === product.id);
    if (!text && index >= 0) store.notes.splice(index, 1); else if (index >= 0) store.notes[index].text = text; else if (text) store.notes.push({ userId: user.id, shopId: shop.id, productId: product.id, text, updatedAt: nowIso() });
    await withMutationLock(async () => { const current = store.notes.findIndex(n => n.userId === user.id && n.shopId === shop.id && n.productId === product.id); if (!text && current >= 0) store.notes.splice(current, 1); else if (current >= 0) store.notes[current].text = text; else if (text) store.notes.push({ userId: user.id, shopId: shop.id, productId: product.id, text, updatedAt: nowIso() }); await persist(); }); return send(res, 200, { note: text, demoData: true });
  }
  const statsMatch = url.pathname.match(/^\/api\/shops\/([^/]+)\/summary$/);
  if (req.method === 'GET' && statsMatch) {
    const shop = ownedShop(user, statsMatch[1]); if (!shop) return send(res, 404, { error: 'shop_not_found' });
    const products = listForShop(shop, user); return send(res, 200, { total: products.length, active: products.filter(p => p.status === 'active').length, attention: products.filter(p => p.status === 'review' || p.stock < 10).length, lastSync: '演示数据 · 非实时', demoData: true });
  }
  if (req.method === 'POST' && url.pathname.startsWith('/api/shops/') && url.pathname.endsWith('/sync')) return send(res, 501, { error: 'real_sync_not_configured', message: '真实店铺同步需要先实现 TikTok Shop OAuth；此处没有调用 TikTok API。' });
  if (req.method === 'GET' && url.pathname === '/api/sync-jobs') return send(res, 200, { jobs: store.syncJobs.filter(j => j.userId === user.id), demoData: true });
  return send(res, 404, { error: 'not_found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method_not_allowed' });
    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    const safePath = normalize(requested).replace(/^([/\\]*\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    const content = await readFile(join(root, safePath));
    res.writeHead(200, { 'content-type': mime[extname(safePath)] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin' });
    return req.method === 'HEAD' ? res.end() : res.end(content);
  } catch (error) {
    if (!res.headersSent) send(res, error.status || 500, { error: error.message === 'body_too_large' || error.message === 'invalid_json' ? error.message : 'internal_error' }); else res.destroy();
  }
});

await loadStore();
server.listen(port, '0.0.0.0', () => {
  console.log(`Interactive demo listening on port ${port}; local JSON data: ${dbPath}`);
  if (sessionSecret === 'local-development-only-change-me') console.warn('WARNING: set SESSION_SECRET before deploying to any shared environment.');
  console.warn(`Demo mode only: public registration ${allowDemoRegistration ? 'enabled' : 'disabled'}; JSON storage is not production-safe; TikTok OAuth and live product reads are not configured.`);
});
