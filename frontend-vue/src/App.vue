<script setup>
import { computed, ref } from 'vue';

const activeNav = ref('概览');
const query = ref('');
const apiState = ref('尚未检测');
const apiMessage = ref('连接 Java 服务，查看当前 API 状态');
const toast = ref('');
const busy = ref(false);

const navigation = [
  { section: '工作台', items: [{ label: '概览', icon: 'grid' }, { label: '连接管理', icon: 'link' }, { label: '店铺', icon: 'shop' }] },
  { section: '数据同步', items: [{ label: '商品', icon: 'box' }, { label: '订单', icon: 'receipt' }, { label: '同步记录', icon: 'history' }] },
  { section: '开发配置', items: [{ label: '应用凭证', icon: 'key' }, { label: 'Webhook', icon: 'webhook' }, { label: '设置', icon: 'settings' }] },
];

const products = [
  { sku: 'MX-1048', title: 'Botella térmica acero inoxidable 750 ml', category: 'Hogar y cocina', price: 'MX$ 389.00', stock: 128, state: '演示数据', tone: 'neutral', updated: '今天 10:42' },
  { sku: 'MX-1052', title: 'Organizador plegable para cocina', category: 'Organización', price: 'MX$ 249.00', stock: 46, state: '演示数据', tone: 'neutral', updated: '今天 09:18' },
  { sku: 'MX-1081', title: 'Bolsa casual urbana', category: 'Accesorios', price: 'MX$ 529.00', stock: 0, state: '库存待核对', tone: 'warning', updated: '昨天 18:06' },
];

const filteredProducts = computed(() => {
  const term = query.value.trim().toLowerCase();
  if (!term) return products;
  return products.filter((item) => `${item.title} ${item.sku} ${item.category}`.toLowerCase().includes(term));
});

function chooseNav(label) {
  activeNav.value = label;
  if (label !== '概览') toast.value = `${label}页面正在接入中，当前先展示集成概览`;
  else toast.value = '';
}

function notify(text) {
  toast.value = text;
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => { toast.value = ''; }, 3200);
}

async function checkHealth() {
  busy.value = true;
  apiState.value = '检测中';
  try {
    const response = await fetch('/api/health');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    apiState.value = '服务正常';
    apiMessage.value = `${data.service || 'Java API'} · 市场 ${data.market || 'MX'}`;
    notify('Java API 已响应。店铺授权和真实数据同步尚未接入。');
  } catch (error) {
    apiState.value = '连接失败';
    apiMessage.value = '无法连接本地 Java API，请检查后端是否已启动';
    notify(`API 检测失败：${error.message}`);
  } finally {
    busy.value = false;
  }
}

function addConnection() {
  notify('连接配置界面暂未接入；当前版本不会发起 TikTok 授权。');
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand-row">
        <div class="brand-mark"><span></span><span></span><span></span></div>
        <div class="brand-copy"><strong>MX Connect</strong><small>商家集成工作台</small></div>
        <button class="icon-button side-collapse" aria-label="收起侧栏"><svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button>
      </div>

      <button class="workspace-switch">
        <span class="workspace-avatar">M</span>
        <span class="workspace-name"><b>Mercado MX</b><small>个人工作空间</small></span>
        <svg class="chevron" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg>
      </button>

      <nav class="main-nav" aria-label="主导航">
        <div v-for="group in navigation" :key="group.section" class="nav-group">
          <div class="nav-caption">{{ group.section }}</div>
          <button v-for="item in group.items" :key="item.label" class="nav-item" :class="{ selected: activeNav === item.label }" @click="chooseNav(item.label)">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <template v-if="item.icon === 'grid'"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></template>
              <template v-else-if="item.icon === 'link'"><path d="M10 13.5 14 9.5M8.5 15H7a4 4 0 0 1 0-8h4M15.5 9H17a4 4 0 1 1 0 8h-4"/></template>
              <template v-else-if="item.icon === 'shop'"><path d="M4 10h16l-1 10H5L4 10Z"/><path d="m5 10 1.4-6h11.2l1.4 6M9 10v2m6-2v2"/></template>
              <template v-else-if="item.icon === 'box'"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21"/></template>
              <template v-else-if="item.icon === 'receipt'"><path d="M7 3h10v18l-2.5-1.8L12 21l-2.5-1.8L7 21V3Z"/><path d="M10 8h4m-4 4h4"/></template>
              <template v-else-if="item.icon === 'history'"><path d="M4 11a8 8 0 1 1 2 5.3M4 5v6h6"/><path d="M12 7v5l3 2"/></template>
              <template v-else-if="item.icon === 'key'"><circle cx="8" cy="15" r="4"/><path d="m11 12 7-7 2 2-2 2 2 2-2 2-2-2-2 2"/></template>
              <template v-else-if="item.icon === 'webhook'"><path d="M8 8a4 4 0 1 1 7.5 2M7 12l-3 5h6m4 0h6l-3-5M10 8l2 4-2 4"/></template>
              <template v-else><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1.9-1.5 2.6-1.4-.5a7.8 7.8 0 0 1-1.7 1l-.3 1.5h-3l-.3-1.5a7.8 7.8 0 0 1-1.7-1l-1.4.5-1.5-2.6 1.1-.9a7 7 0 0 1 0-2L5.8 12l1.5-2.6 1.4.5a7.8 7.8 0 0 1 1.7-1l.3-1.5h3l.3 1.5a7.8 7.8 0 0 1 1.7 1l1.4-.5 1.5 2.6-1.1.9a7 7 0 0 1-.1 2.1Z"/></template>
            </svg>
            <span>{{ item.label }}</span>
            <span v-if="item.label === '同步记录'" class="nav-count">3</span>
          </button>
        </div>
      </nav>

      <div class="sidebar-bottom">
        <div class="help-card">
          <div class="help-icon">?</div>
          <div><b>需要帮助？</b><small>查看接入指南与 API 文档</small></div>
          <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>
        </div>
        <div class="profile-row"><div class="profile-avatar">MX</div><div class="profile-copy"><b>MX 管理员</b><small>开发者账号</small></div><button class="icon-button" aria-label="更多账户操作"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button></div>
      </div>
    </aside>

    <main class="main-panel">
      <header class="topbar">
        <div class="breadcrumbs"><span>工作台</span><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg><strong>{{ activeNav }}</strong></div>
        <div class="topbar-actions">
          <label class="search-box"><svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></svg><input v-model="query" placeholder="搜索商品或 SKU" aria-label="搜索商品或 SKU"/><kbd>⌘ K</kbd></label>
          <button class="icon-button notification-button" aria-label="通知"><svg viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></svg><i></i></button>
          <div class="top-user"><div class="profile-avatar">MX</div><svg class="chevron" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg></div>
        </div>
      </header>

      <div class="content-wrap">
        <section class="welcome-row">
          <div><div class="eyebrow"><span class="live-dot"></span> INTEGRATION CENTER <span class="demo-pill">演示环境</span></div><h1>集成概览</h1><p>统一查看店铺连接、数据同步与 API 服务状态。</p></div>
          <div class="welcome-actions"><button class="button-secondary" @click="checkHealth" :disabled="busy"><svg viewBox="0 0 24 24"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3"/></svg>{{ busy ? '检测中…' : '检测 API' }}</button><button class="button-primary" @click="addConnection"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>新建连接</button></div>
        </section>

        <section class="summary-grid">
          <article class="summary-card"><div class="summary-top"><span>已连接店铺</span><span class="summary-icon violet"><svg viewBox="0 0 24 24"><path d="M4 10h16l-1 10H5L4 10Zm1-1 1.5-5h11L19 9M9 10v2m6-2v2"/></svg></span></div><div class="summary-value">0 <small>家</small></div><div class="summary-foot"><span class="muted-dot"></span>尚未完成店铺授权</div></article>
          <article class="summary-card"><div class="summary-top"><span>待同步商品</span><span class="summary-icon blue"><svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21"/></svg></span></div><div class="summary-value">{{ products.length }} <small>条</small></div><div class="summary-foot"><span class="tiny-chip">本地演示数据</span></div></article>
          <article class="summary-card"><div class="summary-top"><span>今日同步任务</span><span class="summary-icon green"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 2.3 5.6M4 5v7h7"/><path d="m9 12 2 2 4-4"/></svg></span></div><div class="summary-value">0 <small>次</small></div><div class="summary-foot">等待连接店铺后开始同步</div></article>
          <article class="summary-card"><div class="summary-top"><span>API 服务状态</span><span class="summary-icon amber"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18" cy="17" r="2"/></svg></span></div><div class="summary-value status-value"><span class="status-dot" :class="{ ok: apiState === '服务正常', fail: apiState === '连接失败' }"></span>{{ apiState }}</div><div class="summary-foot">{{ apiMessage }}</div></article>
        </section>

        <section class="content-grid">
          <article class="panel connection-panel">
            <div class="panel-heading"><div><h2>连接状态</h2><p>管理平台与 TikTok Shop 的数据通道</p></div><button class="text-button" @click="chooseNav('连接管理')">查看连接<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div>
            <div class="empty-connection">
              <div class="connect-visual"><div class="connect-node mx-node">MX</div><div class="connect-line"><i></i><span></span><i></i></div><div class="connect-node shop-node"><span class="tiktok-note">♪</span></div></div>
              <h3>还没有连接店铺</h3><p>完成授权后，即可在这里查看店铺状态并同步商品与订单。</p>
              <button class="button-primary compact" @click="addConnection"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>添加 TikTok Shop 店铺</button>
              <div class="security-note"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>授权信息将由服务端安全处理</div>
            </div>
          </article>

          <article class="panel api-panel">
            <div class="panel-heading"><div><h2>服务与环境</h2><p>当前项目运行概况</p></div><span class="environment-tag">LOCAL DEV</span></div>
            <div class="service-row"><div class="service-symbol java-symbol">J</div><div class="service-copy"><b>Java API</b><small>Spring Boot · :8080</small></div><span class="service-state" :class="{ healthy: apiState === '服务正常', unhealthy: apiState === '连接失败' }"><i></i>{{ apiState }}</span></div>
            <div class="service-row"><div class="service-symbol db-symbol"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg></div><div class="service-copy"><b>PostgreSQL</b><small>数据库连接配置</small></div><span class="service-state neutral"><i></i>待启动</span></div>
            <div class="service-row"><div class="service-symbol app-symbol"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/></svg></div><div class="service-copy"><b>TikTok Shop API</b><small>应用授权与接口访问</small></div><span class="service-state neutral"><i></i>未配置</span></div>
            <div class="service-footer"><span>最近检测：{{ apiState === '尚未检测' ? '尚未运行' : '刚刚' }}</span><button class="text-button" @click="checkHealth" :disabled="busy">立即检测<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div>
          </article>
        </section>

        <section class="panel products-panel">
          <div class="panel-heading product-heading"><div><h2>商品数据预览</h2><p>用于界面展示的本地样例，不是 TikTok Shop 实时数据</p></div><div class="table-tools"><span class="sample-label"><i></i>样例数据</span><button class="text-button" @click="chooseNav('商品')">进入商品管理<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div></div>
          <div class="table-wrap"><table><thead><tr><th>商品信息</th><th>分类</th><th>售价</th><th>库存</th><th>数据状态</th><th>最近更新</th></tr></thead><tbody><tr v-for="item in filteredProducts" :key="item.sku"><td><div class="product-cell"><span class="product-thumb" :class="item.tone"><svg viewBox="0 0 24 24"><path d="M7 5h10l1 15H6L7 5Z"/><path d="M9 5a3 3 0 0 1 6 0M9 10h6"/></svg></span><span><b>{{ item.title }}</b><small>{{ item.sku }}</small></span></div></td><td>{{ item.category }}</td><td class="price-cell">{{ item.price }}</td><td><span :class="{ zero: item.stock === 0 }">{{ item.stock }}</span></td><td><span class="data-tag" :class="item.tone"><i></i>{{ item.state }}</span></td><td class="updated-cell">{{ item.updated }}</td></tr><tr v-if="filteredProducts.length === 0"><td colspan="6" class="no-results">没有找到匹配的商品</td></tr></tbody></table></div>
          <div class="table-bottom"><span>显示 {{ filteredProducts.length }} 条样例记录</span><button class="pagination-button" disabled>1 <svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></button></div>
        </section>

        <footer class="page-footer"><span>MX Connect · 店铺集成工作台</span><span>当前为开发演示版本 <i></i> 真实 OAuth 与数据同步尚未接入</span></footer>
      </div>
    </main>

    <Transition name="toast"><div v-if="toast" class="toast-message"><span class="toast-check">i</span>{{ toast }}<button @click="toast = ''" aria-label="关闭提示">×</button></div></Transition>
  </div>
</template>
