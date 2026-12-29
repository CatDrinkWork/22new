const state = { user: null, shops: [], shopId: null, products: [], total: 0, offset: 0, limit: 20, authMode: 'login' };
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let toastTimer;

async function api(path, options = {}) {
  const headers = { ...(options.body ? { 'content-type': 'application/json' } : {}), ...(options.method && options.method !== 'GET' ? { 'x-requested-with': 'XMLHttpRequest' } : {}), ...(options.headers || {}) };
  const response = await fetch(path, { credentials: 'same-origin', ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.message || data.error || `HTTP ${response.status}`); error.status = response.status; error.code = data.error; throw error; }
  return data;
}
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 2800); }
function showAuth(message = '') { $('#authView').classList.remove('hidden'); $('#appView').classList.add('hidden'); $('#authMessage').textContent = message; $('#authMessage').classList.toggle('visible', Boolean(message)); }
function showApp() { $('#authView').classList.add('hidden'); $('#appView').classList.remove('hidden'); $('#userName').textContent = state.user.name; $('#userEmail').textContent = state.user.email; $('#userAvatar').textContent = (state.user.name || 'MX').slice(0, 2).toUpperCase(); }
function setAuthMode(mode) { state.authMode = mode; const register = mode === 'register'; $('#loginTab').classList.toggle('active', !register); $('#registerTab').classList.toggle('active', register); $('#nameField').classList.toggle('hidden', !register); $('#authSubmit').textContent = register ? '创建账号' : '登录'; $('#authForm [name=password]').autocomplete = register ? 'new-password' : 'current-password'; $('#authForm [name=password]').minLength = register ? 12 : 1; $('#authMessage').textContent = ''; $('#authMessage').classList.remove('visible'); }
async function submitAuth(event) {
  event.preventDefault(); const form = new FormData($('#authForm')); const payload = { email: form.get('email'), password: form.get('password'), name: form.get('name') };
  $('#authSubmit').disabled = true;
  try { const result = await api(state.authMode === 'register' ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }); state.user = result.user; $('#authForm').reset(); await enterApp(); }
  catch (error) { showAuth(error.code === 'password_length' ? '密码需要 12–200 个字符。' : error.code === 'email_already_registered' ? '这个邮箱已注册，请切换到登录。' : error.code === 'invalid_credentials' ? '邮箱或密码不正确。' : error.code === 'invalid_email' ? '请输入有效的邮箱地址。' : '操作失败，请检查网络后再试。'); }
  finally { $('#authSubmit').disabled = false; }
}
async function enterApp() { showApp(); await loadShops(); }
async function checkSession() { try { const session = await api('/api/session'); if (session.authenticated) { state.user = session.user; await enterApp(); } else showAuth(); } catch { showAuth('暂时无法连接服务，请刷新重试。'); } }
async function loadShops(preferredId) {
  const data = await api('/api/shops'); state.shops = data.shops; if (!state.shops.length) { state.shopId = null; state.products = []; renderShopPicker(); renderShops(); renderProducts(); renderSummary(); return; }
  state.shopId = state.shops.some(s => s.id === preferredId) ? preferredId : state.shops.some(s => s.id === state.shopId) ? state.shopId : state.shops[0].id;
  renderShopPicker(); renderShops(); await loadProducts(true); await renderSummary();
}
function renderShopPicker() {
  const picker = $('#shopPicker'); picker.innerHTML = state.shops.map(shop => `<option value="${escapeHtml(shop.id)}">🇲🇽 ${escapeHtml(shop.name)} · 演示</option>`).join(''); picker.disabled = !state.shops.length; if (state.shopId) picker.value = state.shopId;
  $('#crumbShop').textContent = state.shops.find(s => s.id === state.shopId)?.name || '尚未添加店铺';
}
function renderShops() {
  const root = $('#shopsList');
  if (!state.shops.length) { root.innerHTML = '<div class="shops-empty">还没有演示店铺。点击“添加”创建一张本地模拟店铺卡片。</div>'; return; }
  root.innerHTML = state.shops.map(shop => `<div class="shop-row ${shop.id === state.shopId ? 'selected' : ''}"><button type="button" class="shop-row-main" data-select-shop="${escapeHtml(shop.id)}"><span class="shop-flag">🇲🇽</span><span><b>${escapeHtml(shop.name)}</b><small>墨西哥本地 · 模拟店铺</small></span></button><span class="tag gray">未授权</span></div>`).join('');
  root.querySelectorAll('[data-select-shop]').forEach(button => button.addEventListener('click', () => selectShop(button.dataset.selectShop)));
}
async function selectShop(shopId) { state.shopId = shopId; state.offset = 0; renderShopPicker(); renderShops(); await loadProducts(true); await renderSummary(); }
function filters() { return new URLSearchParams({ q: $('#search').value, status: $('#statusFilter').value, category: $('#categoryFilter').value, sort: $('#sortFilter').value, limit: String(state.limit), offset: String(state.offset) }); }
async function loadProducts(reset = false) {
  if (!state.shopId) { state.products = []; state.total = 0; renderProducts(); return; }
  if (reset) state.offset = 0;
  try { const data = await api(`/api/shops/${encodeURIComponent(state.shopId)}/products?${filters()}`); state.products = data.products; state.total = data.total; renderProducts(); }
  catch { toast('商品列表读取失败，请稍后再试'); }
}
async function renderSummary() {
  if (!state.shopId) { $('#metricTotal').textContent = '0'; $('#metricActive').textContent = '0'; $('#metricAttention').textContent = '0'; return; }
  try { const summary = await api(`/api/shops/${encodeURIComponent(state.shopId)}/summary`); $('#metricTotal').textContent = summary.total; $('#metricActive').textContent = summary.active; $('#metricAttention').textContent = summary.attention; } catch { /* summary can be retried via changing shop */ }
}
function renderProducts() {
  const tbody = $('#productRows'); const empty = $('#emptyState');
  tbody.innerHTML = state.products.map(p => `<tr><td class="product-cell"><button class="product-title" type="button" data-detail="${escapeHtml(p.id)}">${escapeHtml(p.title)}</button><small>${escapeHtml(p.id)} · SKU ${escapeHtml(p.sku)}</small></td><td><span class="tag ${p.status === 'active' ? 'green' : p.status === 'review' ? 'orange' : 'gray'}">${escapeHtml(p.statusLabel)}</span></td><td>${Number(p.price).toLocaleString('es-MX')} ${escapeHtml(p.currency)}</td><td>${p.stock}</td><td>${new Date(p.updatedAt).toLocaleDateString('zh-CN')}</td><td class="row-actions"><button type="button" class="table-action ${p.favorite ? 'favorited' : ''}" data-favorite="${escapeHtml(p.id)}" title="${p.favorite ? '取消收藏' : '收藏'}">${p.favorite ? '★' : '☆'}</button><button type="button" class="table-action" data-detail="${escapeHtml(p.id)}" title="查看详情">详情</button></td></tr>`).join('');
  empty.classList.toggle('hidden', state.products.length > 0); if (!state.products.length) { $('#emptyTitle').textContent = state.shops.length ? '没有匹配的演示商品' : '先添加一个演示店铺'; $('#emptyText').textContent = state.shops.length ? '试试调整搜索文字、状态或分类。' : '添加店铺后会出现模拟商品，可体验目录交互。'; }
  $('#resultCount').textContent = `显示 ${state.products.length} 个，共 ${state.total} 个演示商品`; const pages = Math.max(1, Math.ceil(state.total / state.limit)); $('#pageInfo').textContent = `${Math.floor(state.offset / state.limit) + 1} / ${pages}`; $('#prevPage').disabled = state.offset <= 0; $('#nextPage').disabled = state.offset + state.limit >= state.total;
  tbody.querySelectorAll('[data-detail]').forEach(button => button.addEventListener('click', () => openProduct(button.dataset.detail)));
  tbody.querySelectorAll('[data-favorite]').forEach(button => button.addEventListener('click', () => toggleFavorite(button.dataset.favorite)));
}
async function toggleFavorite(productId) { try { await api(`/api/shops/${encodeURIComponent(state.shopId)}/products/${encodeURIComponent(productId)}/favorite`, { method: 'POST', body: '{}' }); await loadProducts(); } catch { toast('收藏操作失败'); } }
function openProduct(productId) {
  const p = state.products.find(product => product.id === productId); if (!p) return;
  $('#productDialogContent').innerHTML = `<div class="eyebrow">DEMO PRODUCT · ${escapeHtml(p.category)}</div><h2>${escapeHtml(p.title)}</h2><p class="modal-sub">${escapeHtml(p.description)}</p><div class="detail-grid"><div><small>商品 ID</small><b>${escapeHtml(p.id)}</b></div><div><small>SKU</small><b>${escapeHtml(p.sku)}</b></div><div><small>状态</small><b>${escapeHtml(p.statusLabel)}</b></div><div><small>价格</small><b>${Number(p.price).toLocaleString('es-MX')} ${escapeHtml(p.currency)}</b></div><div><small>演示库存</small><b>${p.stock}</b></div><div><small>店铺</small><b>${escapeHtml(state.shops.find(s => s.id === state.shopId)?.name || '')}</b></div></div><label class="form-field note-field">我的备注<textarea id="productNote" maxlength="1000" rows="4" placeholder="记录选品或运营想法">${escapeHtml(p.note)}</textarea></label><div class="modal-actions"><button id="favoriteFromModal" class="secondary" type="button">${p.favorite ? '★ 已收藏' : '☆ 收藏商品'}</button><button id="saveNote" class="primary" type="button">保存备注</button></div><p class="demo-inline-note">以上均为模拟内容，不是 TikTok Shop 返回的数据。</p>`;
  $('#favoriteFromModal').addEventListener('click', async () => { await toggleFavorite(p.id); $('#productDialog').close(); });
  $('#saveNote').addEventListener('click', async () => { try { await api(`/api/shops/${encodeURIComponent(state.shopId)}/products/${encodeURIComponent(p.id)}/note`, { method: 'POST', body: JSON.stringify({ note: $('#productNote').value }) }); $('#productDialog').close(); toast('备注已保存在当前演示工作区'); await loadProducts(); } catch { toast('保存备注失败'); } });
  $('#productDialog').showModal();
}
function openShopDialog() { $('#shopNameInput').value = ''; $('#shopDialog').showModal(); setTimeout(() => $('#shopNameInput').focus(), 0); }
async function createShop(event) { event.preventDefault(); const name = $('#shopNameInput').value.trim(); if (name.length < 2) return; const submit = $('#shopForm button[type=submit]'); submit.disabled = true; try { const data = await api('/api/shops', { method: 'POST', body: JSON.stringify({ name }) }); $('#shopDialog').close(); toast('已创建演示店铺；尚未连接 TikTok'); await loadShops(data.shop.id); } catch (error) { toast(error.code === 'shop_demo_limit' ? '演示店铺已达上限' : '创建演示店铺失败'); } finally { submit.disabled = false; } }
async function logout() { try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } finally { state.user = null; state.shops = []; state.shopId = null; showAuth('已退出登录'); setAuthMode('login'); } }
function bindEvents() {
  $('#authForm').addEventListener('submit', submitAuth); $('#loginTab').addEventListener('click', () => setAuthMode('login')); $('#registerTab').addEventListener('click', () => setAuthMode('register'));
  $('#logoutButton').addEventListener('click', logout); $('#shopPicker').addEventListener('change', (e) => selectShop(e.target.value));
  $('#connectShopButton').addEventListener('click', openShopDialog); $('#topAddShop').addEventListener('click', openShopDialog); $('#addShopButton').addEventListener('click', openShopDialog); $('#panelAddShop').addEventListener('click', openShopDialog);
  $('#shopForm').addEventListener('submit', createShop); $('#closeShopDialog').addEventListener('click', () => $('#shopDialog').close()); $('#cancelShop').addEventListener('click', () => $('#shopDialog').close());
  let filterTimer; for (const selector of ['#search', '#statusFilter', '#categoryFilter', '#sortFilter']) $(selector).addEventListener(selector === '#search' ? 'input' : 'change', () => { clearTimeout(filterTimer); filterTimer = setTimeout(() => loadProducts(true), 150); });
  $('#prevPage').addEventListener('click', () => { state.offset = Math.max(0, state.offset - state.limit); loadProducts(); }); $('#nextPage').addEventListener('click', () => { state.offset += state.limit; loadProducts(); });
  $('#syncButton').addEventListener('click', async () => { if (!state.shopId) return toast('请先添加演示店铺'); const b = $('#syncButton'); b.disabled = true; $('#syncStatus').textContent = '演示列表已刷新'; await loadProducts(true); await renderSummary(); setTimeout(() => { b.disabled = false; }, 350); toast('已刷新模拟数据；未调用 TikTok API'); });
  $('#dismissNotice').addEventListener('click', () => $('.notice').classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', () => { document.querySelectorAll('.nav-item').forEach(x => x.classList.remove('active')); link.classList.add('active'); }));
}
bindEvents(); checkSession();
