<script setup>
import { ref } from 'vue';

const email = ref('');
const password = ref('');
const loggedIn = ref(false);
const products = ref([]);
const message = ref('');

async function register() {
  message.value = 'Java 后端骨架已连接；注册、店铺授权和商品读取将在下一阶段接入 PostgreSQL。';
}
async function checkHealth() {
  const response = await fetch('/api/health');
  const data = await response.json();
  message.value = `${data.service} · 市场 ${data.market}`;
  loggedIn.value = true;
  products.value = [
    { title: 'Botella térmica acero inoxidable 750 ml', status: '演示商品', price: '389 MXN' },
    { title: 'Organizador plegable para cocina', status: '演示商品', price: '249 MXN' },
    { title: 'Bolsa casual urbana', status: '演示商品', price: '529 MXN' }
  ];
}
</script>

<template>
  <div class="shell">
    <aside><div class="brand"><b>T</b><strong>Mercado MX</strong></div><span class="market">🇲🇽 墨西哥本地卖家</span><nav><a class="active">商品概览</a><a>商品目录</a><a>同步任务</a><a>店铺管理</a></nav></aside>
    <main><header><span>商品工作台 / Java API</span><span class="badge">Vue 3 + Spring Boot</span></header>
      <section v-if="!loggedIn" class="auth"><div class="card"><div class="eyebrow">MEXICO · LOCAL SELLER</div><h1>进入商品工作台</h1><p>这是 Vue 前端与 Java 后端的迁移骨架。</p><input v-model="email" type="email" placeholder="邮箱"/><input v-model="password" type="password" placeholder="密码"/><button @click="checkHealth">登录并检查 API</button><button class="secondary" @click="register">创建账号</button><p class="hint">当前不会保存真实账号，也不会连接 TikTok。</p></div></section>
      <section v-else class="workspace"><div class="hero"><div><div class="eyebrow">MEXICO · LOCAL SELLER</div><h1>商品概览</h1><p>前端已切换到 Vue 3，接口由 Spring Boot 提供。</p></div><button @click="register">＋ 添加店铺</button></div><div class="notice">{{ message }}</div><div class="metrics"><div><small>商品总数</small><b>{{ products.length }}</b></div><div><small>在售商品</small><b>—</b></div><div><small>需要关注</small><b>—</b></div><div><small>数据库</small><b>PostgreSQL</b></div></div><div class="card table"><div class="table-head"><div><h2>商品目录</h2><p>当前展示迁移骨架演示数据</p></div><button class="secondary" @click="checkHealth">刷新 API</button></div><table><thead><tr><th>商品</th><th>状态</th><th>价格</th></tr></thead><tbody><tr v-for="product in products" :key="product.title"><td>{{ product.title }}</td><td><span class="tag">{{ product.status }}</span></td><td>{{ product.price }}</td></tr></tbody></table></div></section>
    </main>
  </div>
</template>
