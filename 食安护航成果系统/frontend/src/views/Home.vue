<template>
  <div class="home-page showcase">
    <FoodHero :has-experts="showExpertSection" />

    <!-- Products Section -->
    <section id="products" class="products-section">
      <div class="section-inner">
        <div class="section-header">
          <div class="section-eyebrow">助农商城</div>
          <h2 class="section-title">工坊与田间好物</h2>
          <p class="section-subtitle">了解工坊食品与当季农产品，查看商品详情和包装信息。</p>
        </div>

        <div class="products-grid">
          <div v-for="product in featuredProducts" :key="product.productId"
               class="product-card"
               @click="viewProductDetail(product)">
            <div class="product-image">
              <img v-if="product.picPath" :src="product.picPath" :alt="product.title" />
              <div v-else class="image-placeholder">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7,10 12,15 17,10"/>
                  <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
              </div>
              <span class="product-tag supply">供应</span>
            </div>
            <div class="product-content">
              <h3 class="product-name">{{ product.title }}</h3>
              <p class="product-desc">{{ product.content }}</p>
              <div class="product-footer">
                <div class="product-price">¥{{ product.price }}</div>
                <div class="product-seller">
                  {{ product.ownName || '农户' }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="section-more">
          <button class="btn-link" @click="goTo('/market')">
            查看更多产品
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 8h10M10 5l3 3-3 3"/>
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- 用户预留区域，后续在这里放置新模块。 -->
    <section id="reserved" aria-hidden="true" style="min-height:52px"></section>

    <!-- Experts Section -->
    <section v-if="showExpertSection" id="experts" class="experts-section">
      <div class="section-inner">
        <div class="section-header">
          <div class="section-eyebrow">专业指导</div>
          <h2 class="section-title">专家助力</h2>
          <p class="section-subtitle">农业专家在线答疑，为您提供专业的技术指导</p>
        </div>

        <div class="experts-list">
          <div v-for="expert in featuredExperts" :key="expert.id" class="expert-card">
            <div class="expert-avatar">
              <img v-if="expert.avatar" :src="expert.avatar" :alt="expert.name" />
              <span v-else class="expert-avatar-fallback">{{ (expert.name || '专').charAt(0) }}</span>
              <span class="expert-status" :class="{ online: expert.online }"></span>
            </div>
            <div class="expert-info">
              <h3 class="expert-name">{{ expert.name }}</h3>
              <p class="expert-title">{{ expert.title }}</p>
              <p class="expert-specialty">{{ expert.specialty }}</p>
              <div class="expert-stats">
                <span class="stat-item">{{ expert.answers }} 回答</span>
              </div>
            </div>
            <button v-if="canConsultExpert" class="expert-action" @click="handleExpertClick(expert)">
              咨询
            </button>
          </div>
        </div>

        <div class="section-more">
          <button class="btn-link" @click="goTo('/expert-help')">
            查看所有专家
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 8h10M10 5l3 3-3 3"/>
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- Knowledge Section -->
    <section id="knowledge" class="knowledge-section">
      <div class="section-inner">
        <div class="section-header">
          <div class="section-eyebrow">知识库</div>
          <h2 class="section-title">农业知识与问答</h2>
          <p class="section-subtitle">专业农业知识分享，专家在线答疑解惑</p>
        </div>

        <div class="knowledge-grid">
          <!-- Knowledge Articles -->
          <div class="knowledge-articles">
            <h3 class="subsection-title">精选文章</h3>
            <div class="article-list">
              <div v-for="article in knowledgeArticles" :key="article.id"
                   class="article-card" @click="viewArticle(article)">
                <div class="article-image">
                  <img :src="article.image || '/images/field.gif'" :alt="article.title" />
                </div>
                <div class="article-content">
                  <span class="article-category">{{ article.category }}</span>
                  <h4 class="article-title">{{ article.title }}</h4>
                  <p class="article-excerpt">{{ article.excerpt }}</p>
                  <div class="article-meta">
                    <span>{{ article.author }}</span>
                    <span>{{ article.date }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div class="section-more">
          <button class="btn-link" @click="goTo('/knowledge')">
            浏览更多知识
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 8h10M10 5l3 3-3 3"/>
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="cta-section">
      <div class="cta-inner">
        <div class="cta-content">
          <h2 class="cta-title">走进浙江非遗食品工坊</h2>
          <p class="cta-subtitle">从 22 项传统技艺中了解食物的产地与制作方法。</p>
        </div>
        <div class="cta-actions">
          <router-link to="/ich-foods" class="btn-cta btn-cta-primary">查看非遗图册</router-link>
          <button class="btn-cta btn-cta-secondary" @click="goTo('/market')">
            浏览产品
          </button>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="home-footer">
      <div class="footer-inner">
        <div class="footer-section">
          <div class="footer-logo">
            <img width="36" height="36" src="/seal.svg" alt="">
            <span>食安护航</span>
          </div>
          <p class="footer-desc">连接农户与市场，助力农业发展</p>
        </div>
        <div class="footer-links">
          <div class="footer-link-group">
            <h4>产品服务</h4>
            <a href="#products">农产品交易</a>
            <a v-if="showExpertSection" href="#experts">专家咨询</a>
            <a v-else href="#knowledge">农业知识</a>
          </div>
          <div class="footer-link-group">
            <h4>关于我们</h4>
            <a href="#" @click.prevent="aboutVisible = true">平台介绍</a>
            <a href="#" @click.prevent="helpVisible = true">帮助中心</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <p>本机教学演示 · 交易数据均为模拟</p>
      </div>
    </footer>

    <!-- 平台介绍 -->
    <el-dialog v-model="aboutVisible" title="平台介绍" width="560px">
      <div class="footer-modal-content">
        <p>食安护航汇集浙江非遗食品档案、工坊标签核对和消费者商品卡，帮助工坊核对包装信息，也让消费者在选购前读懂配料与营养。</p>
        
        <ul>
          <li>📦 农产品交易：货源直达买家，价格透明</li>
          <li>🌾 专家助力：农业专家在线答疑、预约指导</li>
          <li>📚 农业知识：专业知识库持续更新</li>
        </ul>
      </div>
      <template #footer>
        <el-button type="primary" @click="aboutVisible = false">我知道了</el-button>
      </template>
    </el-dialog>

    <!-- 帮助中心 -->
    <el-dialog v-model="helpVisible" title="帮助中心" width="560px">
      <div class="footer-modal-content">
        <el-collapse>
          <el-collapse-item title="如何注册账号？" name="1">
            点击右上角「登录」，再选择「立即注册」，按页面提示填写信息并选择角色。
          </el-collapse-item>
          <el-collapse-item title="如何购买农产品？" name="3">
            在「助农商城」中选择商品，加入购物车或直接购买。确认订单后即可体验模拟付款。
          </el-collapse-item>
          <el-collapse-item title="忘记密码怎么办？" name="4">
            使用「角色体验」即可进入本机演示账号。自设账号可联系本机管理员。
          </el-collapse-item>
        </el-collapse>
      </div>
      <template #footer>
        <el-button type="primary" @click="helpVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import FoodHero from '@/components/FoodHero.vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getProducts } from '@/api/product'

import { getKnowledgeList } from '@/api/knowledge'
import { getExpertList } from '@/api/expert'

const router = useRouter()
const userStore = useUserStore()

// 只有农户/买家可以咨询提问与预约专家；银行/管理员/专家在首页不展示咨询入口
const canConsultExpert = computed(() => ['farmer', 'buyer'].includes(userStore.role))
// 首页「专家助力」区块：未登录可见（对外宣传/引导注册），登录后仅农户/买家可见。
// 银行/管理员/专家不展示该区块——其角色无需浏览与咨询专家。
const showExpertSection = computed(() => !userStore.isLoggedIn() || canConsultExpert.value)

const aboutVisible = ref(false)
const helpVisible = ref(false)

// 页面跳转
const goTo = (path) => {
  router.push(path)
}

// 精选产品（来自 API）
const featuredProducts = ref([])

// 专家列表（来自 API）
const featuredExperts = ref([])

// 知识文章（来自 API）
const knowledgeArticles = ref([])

// 点击处理
const viewProductDetail = (product) => {
  router.push('/product/' + product.productId)
}

const handleExpertClick = (expert) => {
  if (!userStore.isLoggedIn()) {
    ElMessage.info('请先登录')
    router.push('/login')
    return
  }
  if (!canConsultExpert.value) {
    ElMessage.info('仅农户与买家可咨询和预约专家')
    return
  }
  // 跳转到专家详情页（可提问/预约）
  if (expert.userName) {
    router.push('/expert/' + expert.userName)
  } else {
    router.push('/expert-help')
  }
}

const viewArticle = (article) => {
  if (!userStore.isLoggedIn()) {
    ElMessage.info('请先登录')
    router.push('/login')
    return
  }
  router.push('/knowledge/' + article.id)
}

// 去除 HTML 标签，用于知识摘要纯文本展示（避免列表里出现 <p> 等标签）
const stripHtml = (html) => {
  if (!html) return ''
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

// Load data from API
const loadHomeData = async () => {
  try {
    // Load products (8 items as per brief)
    const productRes = await getProducts({ page: 1, pageSize: 12, type: 'goods' })
    if (productRes.code === 200 && productRes.data) {
      const items = [...(productRes.data.records || productRes.data || [])]
      featuredProducts.value = items.sort((a,b) => a.title.localeCompare(b.title, 'zh-CN')).slice(0,8)
    }

    // Load knowledge articles (5 items)
    // 映射 picPath→image、content→excerpt、ownRealName→author，并只取已发布(status===1)
    const knowledgeRes = await getKnowledgeList({ page: 1, pageSize: 5 })
    if (knowledgeRes.code === 200 && knowledgeRes.data) {
      const records = knowledgeRes.data.records || knowledgeRes.data || []
      records.sort((a,b) => a.title.localeCompare(b.title, 'zh-CN'))
      knowledgeArticles.value = records
        .filter(k => k.status === 1)
        .slice(0, 5)
        .map(k => ({
          id: k.knowledgeId || k.id,
          title: k.title,
          excerpt: stripHtml(k.content).substring(0, 80),
          image: k.picPath || '',
          category: '农业知识',
          author: k.ownRealName || k.ownName || '专家',
          date: formatDate(k.createTime)
        }))
    }

    // Load experts (4 items) —— 此前 featuredExperts 从未赋值，专家区块一直空白
    const expertRes = await getExpertList()
    if (expertRes.code === 200 && expertRes.data) {
      const list = expertRes.data || []
      featuredExperts.value = list.slice(0, 4).map(e => ({
        id: e.userName,
        userName: e.userName,
        name: e.realName || e.userName || '专家',
        title: e.position || '农业专家',
        specialty: e.profession || e.belong || '',
        // 头像来自 tb_user.avatar；无图时模板用首字母兜底，避免 broken image
        avatar: e.avatar || '',
        online: false,
        // 回答数=该专家已回答问题数（后端回填）；专家不借款，不展示星级
        answers: e.answerCount || 0
      }))
    }
  } catch (error) {
    console.error('加载首页部分数据失败:', error)
  }
}

onMounted(() => {
  loadHomeData()
})
</script>

<style scoped>
/* ===== 全局变量扩展 ===== */
.home-page {
  --color-primary: #2D5A3D;
  --color-primary-light: #4A7C59;
  --color-secondary: #C9A661;
  --color-accent: #B85C38;
  --color-bg: #F7F5F0;
  --color-text: #1F2923;
  --color-text-light: #6B7280;
  --color-border: #E5E0D8;
  --color-white: #FFFFFF;
  --font-display: 'Songti SC', 'Noto Serif SC', serif;
  --font-body: 'Noto Sans SC', sans-serif;
}

/* ===== Sections Common ===== */
.products-section,
.experts-section,
.knowledge-section {
  padding: 80px 32px;
}

.section-inner {
  max-width: 1280px;
  margin: 0 auto;
}

.section-header {
  text-align: center;
  margin-bottom: 48px;
}

.section-eyebrow {
  display: inline-block;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--color-secondary);
  margin-bottom: 12px;
}

.section-title {
  font-family: var(--font-display);
  font-size: 36px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 12px;
}

.section-subtitle {
  font-size: 16px;
  color: var(--color-text-light);
  margin: 0;
}

.section-more {
  text-align: center;
  margin-top: 32px;
}

.btn-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-primary);
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 8px 16px;
  transition: gap 0.2s;
}

.btn-link:hover {
  gap: 12px;
}

/* ===== Products Section ===== */
.products-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}

.product-card {
  background: var(--color-white);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.product-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
}

.product-image {
  position: relative;
  height: 200px;
  overflow: hidden;
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.product-card:hover .product-image img {
  transform: scale(1.05);
}

.product-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--color-white);
  background: var(--color-accent);
  border-radius: 4px;
}

.product-content {
  padding: 20px;
}

.product-category {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-secondary);
  margin-bottom: 8px;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-origin {
  font-size: 14px;
  color: var(--color-text-light);
  margin: 0 0 16px;
}

.product-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.product-price {
  display: flex;
  align-items: baseline;
}

.price-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-accent);
}

.price-unit {
  font-size: 14px;
  color: var(--color-text-light);
}

.product-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  color: var(--color-primary);
  background: rgba(45, 90, 61, 0.1);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.product-action:hover {
  background: var(--color-primary);
  color: var(--color-white);
}

/* ===== Experts Section ===== */
.experts-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.expert-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--color-white);
  border-radius: 12px;
  border: 1px solid var(--color-border);
  cursor: pointer;
  transition: all 0.3s;
}

.expert-card:hover {
  border-color: var(--color-primary-light);
  box-shadow: 0 4px 16px rgba(45, 90, 61, 0.1);
}

.expert-avatar {
  position: relative;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.expert-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.expert-status {
  position: absolute;
  bottom: 4px;
  right: 4px;
  width: 12px;
  height: 12px;
  background: var(--color-text-light);
  border: 2px solid var(--color-white);
  border-radius: 50%;
}

.expert-status.online {
  background: #10B981;
}

/* 无头像时用首字母圆形兜底，避免 broken image */
.expert-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-white);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
}

.expert-info {
  flex: 1;
}

.expert-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 4px;
}

.expert-title {
  font-size: 13px;
  color: var(--color-secondary);
  margin: 0 0 8px;
}

.expert-specialty {
  font-size: 14px;
  color: var(--color-text-light);
  margin: 0 0 12px;
}

.expert-stats {
  display: flex;
  gap: 16px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--color-accent);
}

.expert-action {
  padding: 8px 20px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-white);
  background: var(--color-primary);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.expert-action:hover {
  background: var(--color-primary-dark, #1F4229);
}

/* ===== Knowledge Section ===== */
.knowledge-section {
  background: linear-gradient(180deg, rgba(201, 166, 97, 0.05) 0%, transparent 100%);
}

.knowledge-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 48px;
}

.subsection-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 24px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--color-secondary);
}

.article-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.article-card {
  display: flex;
  gap: 16px;
  padding: 16px;
  background: var(--color-white);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.article-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.article-image {
  width: 120px;
  height: 80px;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 8px;
}

.article-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.article-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.article-category {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-secondary);
  margin-bottom: 6px;
}

.article-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-excerpt {
  font-size: 13px;
  color: var(--color-text-light);
  margin: 0 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-meta {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: var(--color-text-light);
}

.qa-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qa-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: var(--color-white);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.qa-card:hover {
  border-color: var(--color-primary);
}

.qa-status {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--color-text-light);
  background: var(--color-bg);
  border-radius: 50%;
  flex-shrink: 0;
}

.qa-status.answered {
  color: var(--color-primary);
  background: rgba(45, 90, 61, 0.1);
}

.qa-content {
  flex: 1;
}

.qa-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 6px;
}

.qa-question {
  font-size: 13px;
  color: var(--color-text-light);
  margin: 0 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qa-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
}

.qa-expert {
  color: var(--color-secondary);
}

.qa-answers {
  color: var(--color-text-light);
}

/* ===== CTA Section ===== */
.cta-section {
  padding: 80px 32px;
  background: var(--color-primary);
  color: var(--color-white);
}

.cta-inner {
  max-width: 1280px;
  margin: 0 auto;
  text-align: center;
}

.cta-title {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 16px;
}

.cta-subtitle {
  font-size: 16px;
  opacity: 0.9;
  margin: 0 0 32px;
}

.cta-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.btn-cta {
  padding: 14px 40px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cta-primary {
  color: var(--color-primary);
  background: var(--color-white);
  border: none;
}

.btn-cta-primary:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: translateY(-2px);
}

.btn-cta-secondary {
  color: var(--color-white);
  background: transparent;
  border: 2px solid var(--color-white);
}

.btn-cta-secondary:hover {
  background: rgba(255, 255, 255, 0.1);
}

/* ===== Footer ===== */
.home-footer {
  padding: 48px 32px 24px;
  background: var(--color-text);
  color: var(--color-white);
}

.footer-inner {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  margin-bottom: 32px;
}

.footer-section {
  max-width: 300px;
}

.footer-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 16px;
}

.footer-desc {
  font-size: 14px;
  opacity: 0.8;
  line-height: 1.6;
  margin: 0;
}

.footer-links {
  display: flex;
  gap: 64px;
}

.footer-link-group h4 {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 16px;
}

.footer-link-group a {
  display: block;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 12px;
  transition: color 0.2s;
}

.footer-link-group a:hover {
  color: var(--color-white);
}

.footer-bottom {
  max-width: 1280px;
  margin: 0 auto;
  padding-top: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
}

.footer-bottom p {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

/* 页脚弹窗内容 */
.footer-modal-content p {
  margin: 8px 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text, #1f2923);
}
.footer-modal-content ul {
  margin: 12px 0;
  padding-left: 20px;
}
.footer-modal-content li {
  font-size: 14px;
  line-height: 2;
  color: var(--color-text-light, #6b7280);
}
.footer-modal-content .contact-label {
  display: inline-block;
  width: 84px;
  color: var(--color-text-light, #6b7280);
}
.footer-modal-content .contact-tip {
  margin-top: 16px;
  padding: 12px;
  background: #f7f5f0;
  border-radius: 8px;
  color: var(--color-text-light, #6b7280);
  font-size: 13px;
}

/* ===== 响应式 ===== */
@media (max-width: 1024px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .experts-list {
    grid-template-columns: 1fr;
  }

  .knowledge-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .products-section,
  .experts-section,
  .knowledge-section {
    padding: 48px 20px;
  }

  .section-title {
    font-size: 28px;
  }

  .products-grid {
    grid-template-columns: 1fr;
  }

  .cta-actions {
    flex-direction: column;
  }

  .footer-inner {
    flex-direction: column;
    gap: 32px;
  }
}

.showcase .products-section {padding:65px 5.5% 78px}
.showcase .section-inner{max-width:1216px}
.showcase .products-section .section-header{margin-bottom:34px}
.showcase .section-eyebrow{color:#996627}
.showcase .section-subtitle{color:#5c6b65}
.showcase .product-image{background:#f4eadc}
section[id]{scroll-margin-top:65px}
@media(max-width:980px){.showcase .products-section{padding-top:44px}}
@media(max-width:620px){.showcase .products-section{padding-top:35px}.showcase .products-grid{grid-template-columns:1fr 1fr;gap:12px}.showcase .product-image{height:126px}.showcase .product-content{padding:12px}.showcase .product-name{font-size:15px}.showcase .product-footer{flex-wrap:wrap;gap:4px}.showcase .product-seller{font-size:11px}.showcase .section-subtitle{font-size:14px}.showcase .product-desc{font-size:12px}.showcase .section-eyebrow{margin-bottom:8px}}

.showcase :is(.products-section,.experts-section,.knowledge-section,.home-footer){padding-inline:0}
.showcase :is(.section-inner,.footer-inner,.footer-bottom){width:var(--page-width);margin-inline:auto}
.product-card,.product-content{display:flex;flex-direction:column;min-width:0}
.product-content{flex:1}.product-footer{margin-top:auto}
.product-desc{font-size:14px;line-height:1.6;color:#68746c;margin-bottom:14px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.product-tag{position:absolute;top:12px;left:12px;background:#24583f;color:white;font-size:13px;border-radius:6px;padding:4px 9px}
.product-seller{font-size:13px;color:#68746c}
@media(max-width:760px){
 .showcase .section-title{font-size:28px}
 .home-footer{overflow-wrap:anywhere}
 .footer-inner{gap:24px}.footer-links{flex-wrap:wrap;gap:20px}
}

.knowledge-articles,.article-list,.article-card,.article-content,.expert-info{min-width:0}
.article-title,.article-excerpt{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.article-card{align-items:center}
@media(max-width:620px){
  .article-card{gap:12px;padding:12px}.article-image{width:88px;height:90px}.article-title{font-size:15px;margin-bottom:6px}.article-excerpt{font-size:13px}.article-meta{flex-wrap:wrap;gap:6px}
  .expert-card{padding:14px;gap:10px;flex-wrap:wrap}.expert-info{flex:1 1 125px}
}
.showcase{--color-bg:var(--paper);--color-primary:var(--pine);--color-secondary:#905535;--font-display:var(--font-serif);background:var(--paper)}
.showcase :is(#products,#experts,#knowledge){scroll-margin-top:6px;padding-block:48px 12px}
.showcase #experts{padding:0 0 50px}
.showcase #knowledge{padding-bottom:50px}
.showcase .section-header{text-align:left;margin-bottom:24px}
.showcase .section-eyebrow{color:#955032;letter-spacing:.12em;margin-bottom:9px}
.showcase .section-title{font-weight:900;letter-spacing:.06em;color:var(--ink);margin:0 0 9px}
.showcase .section-subtitle{margin:0;font-size:15px;line-height:1.72;text-wrap:pretty}
.showcase :is(.product-card,.expert-card,.article-card){background:#fffdf8;box-shadow:none;border:1px solid #e5e3d9;border-radius:15px;transition:transform .4s var(--ease-out),box-shadow .4s,border-color .4s}
.showcase :is(.product-card,.expert-card,.article-card):hover{transform:translateY(-4px);box-shadow:0 10px 24px #42351d0c;border-color:#bec9bb}
.showcase :is(.product-name,.expert-name,.article-title){font:900 19px/1.5 var(--font-serif);color:var(--ink)}
.showcase .product-image{height:auto;aspect-ratio:1.58}
.showcase .product-image img{filter:saturate(.86);transition:transform .7s var(--ease-out)}
.showcase .product-tag{display:none}
.showcase .product-price{color:var(--seal);font:600 20px/1.4 Georgia,serif}
.showcase .section-more{margin-top:24px}
.showcase .btn-link{border:1px solid #cdd7ca;border-radius:40px;padding:11px 21px;font-size:14px}
.showcase .btn-link:hover{color:var(--paper);background:var(--pine)}
.showcase .cta-section{background:linear-gradient(#0d392cdc,#0d392ced),url(/images/canal.webp) center 55%/cover}
.showcase .cta-actions{margin-top:24px}
.showcase .home-footer{background:#10342c}
@media(max-width:760px){
  .showcase :is(#products,#knowledge){padding-block:32px 8px}
  .showcase .products-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  .showcase .product-image{aspect-ratio:1.3}
  .showcase .product-content{padding:12px}
  .showcase :is(.product-name,.expert-name,.article-title){font-size:16px}
  .showcase .product-name{white-space:normal;overflow-wrap:anywhere}
  .showcase .product-desc,.showcase .product-seller{font-size:12px}
  .showcase .product-footer{flex-wrap:wrap;gap:4px}.showcase .product-price{font-size:18px}
  .showcase .section-subtitle{font-size:14px}.showcase #knowledge{padding-bottom:36px}
}
</style>
