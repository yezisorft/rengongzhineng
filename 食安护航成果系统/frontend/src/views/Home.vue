<template>
  <div class="home-page showcase">
    <FoodHero />

    <section id="products" class="hall-section">
      <div class="section-head">
        <h2 class="section-title">工坊与田间好物</h2>
        <router-link to="/market" class="more">全部商品</router-link>
      </div>
      <div class="products-grid">
        <button v-for="product in featuredProducts" :key="product.productId" type="button"
          class="product-card" @click="viewProductDetail(product)">
          <span class="product-image">
            <img v-if="product.picPath" :src="product.picPath" :alt="product.title" loading="lazy" />
          </span>
          <strong class="product-name">{{ product.title }}</strong>
          <span class="product-desc">{{ product.content }}</span>
          <span class="product-footer">
            <span class="product-price">¥{{ product.price }}</span>
            <span class="product-seller">{{ product.ownName || '农户' }}</span>
          </span>
        </button>
      </div>
    </section>

    <!-- 用户预留区域，后续在这里放置新模块。 -->
    <section id="reserved" aria-hidden="true" style="min-height:52px"></section>

    <section v-if="showExpertSection" id="experts" class="hall-section">
      <div class="section-head">
        <h2 class="section-title">专家助力</h2>
        <router-link to="/expert-help" class="more">全部专家</router-link>
      </div>
      <ul class="experts-list">
        <li v-for="expert in featuredExperts" :key="expert.id" class="expert-card">
          <span class="expert-avatar">
            <img v-if="expert.avatar" :src="expert.avatar" :alt="expert.name" loading="lazy" />
            <span v-else class="expert-avatar-fallback">{{ (expert.name || '专').charAt(0) }}</span>
          </span>
          <span class="expert-info">
            <strong class="expert-name">{{ expert.name }}</strong>
            <span class="expert-title">{{ expert.title }}</span>
            <span class="expert-specialty">{{ expert.specialty }}</span>
          </span>
          <span class="expert-stats">{{ expert.answers }} 条回答</span>
          <button v-if="canConsultExpert" type="button" class="expert-action" @click="handleExpertClick(expert)">咨询</button>
        </li>
      </ul>
    </section>

    <section id="knowledge" class="hall-section">
      <div class="section-head">
        <h2 class="section-title">农业知识</h2>
        <router-link to="/knowledge" class="more">更多知识</router-link>
      </div>
      <div class="article-list">
        <button v-for="article in knowledgeArticles" :key="article.id" type="button"
          class="article-card" @click="viewArticle(article)">
          <span class="article-image">
            <img :src="article.image || '/images/field.gif'" :alt="article.title" loading="lazy" />
          </span>
          <span class="article-content">
            <strong class="article-title">{{ article.title }}</strong>
            <span class="article-excerpt">{{ article.excerpt }}</span>
            <span class="article-meta">{{ article.author }}<i></i>{{ article.date }}</span>
          </span>
        </button>
      </div>
    </section>

    <SiteFooter />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FoodHero from '@/components/FoodHero.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { getProducts } from '@/api/product'

import { getKnowledgeList } from '@/api/knowledge'
import { getExpertList } from '@/api/expert'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 只有农户/买家可以咨询提问与预约专家；银行/管理员/专家在首页不展示咨询入口
const canConsultExpert = computed(() => ['farmer', 'buyer'].includes(userStore.role))
// 首页「专家助力」区块：未登录可见（对外宣传/引导注册），登录后仅农户/买家可见。
// 银行/管理员/专家不展示该区块——其角色无需浏览与咨询专家。
const showExpertSection = computed(() => !userStore.isLoggedIn() || canConsultExpert.value)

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
    router.push({ name: 'ExpertDetail', params: { userName: expert.userName }, query: { from: route.fullPath } })
  } else {
    router.push('/expert-help')
  }
}

const viewArticle = (article) => {
  // 与知识列表共用公开阅读入口，登录要求留给评论等操作。
  router.push({ name: 'KnowledgeDetail', params: { id: article.id }, query: { from: route.fullPath } })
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
.showcase{background:var(--paper);color:var(--ink)}
.hall-section{width:var(--page-width);margin:0 auto;padding-top:72px;scroll-margin-top:84px}
.showcase button{font:inherit;color:inherit;background:none;border:0;text-align:left;cursor:pointer}
.section-head{display:flex;align-items:center;gap:28px;margin-bottom:34px}
.section-title{flex:1;display:flex;align-items:center;gap:28px;font:600 clamp(26px,2.2vw,32px)/1.4 var(--font-serif);letter-spacing:.12em}
.section-title::after{content:"";flex:1;height:1px;background:var(--rule)}
.more{font-size:14px;letter-spacing:.1em;padding:4px 0;color:var(--ink);background-image:linear-gradient(currentColor,currentColor);background-size:100% 1px;background-position:0 100%;background-repeat:no-repeat;transition:color .3s,background-size .6s var(--ease-soft)}
.more:hover{color:var(--seal);background-size:40% 1px}

.products-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:44px 28px}
.product-card{display:flex;flex-direction:column;min-width:0}
.product-image{display:block;overflow:hidden;aspect-ratio:4/3;background:#ece5d6}
.product-image img{display:block;width:100%;height:100%;object-fit:cover;filter:saturate(.88);transition:transform 1.3s var(--ease-soft),filter .6s}
.product-card:hover img{transform:scale(1.05);filter:saturate(1)}
.product-name{margin-top:16px;font:600 18px/1.5 var(--font-serif);letter-spacing:.04em;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.product-desc{margin-top:4px;font-size:13px;line-height:1.7;color:var(--muted);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.product-footer{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:10px;padding-top:10px;border-top:1px solid var(--rule)}
.product-price{color:var(--seal);font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}
.product-seller{font-size:13px;color:var(--muted)}

.experts-list{list-style:none;display:grid;grid-template-columns:1fr 1fr;column-gap:56px;border-top:1px solid var(--rule)}
.expert-card{display:flex;align-items:center;gap:20px;padding:24px 0;border-bottom:1px solid var(--rule)}
.expert-avatar{width:60px;height:60px;flex-shrink:0;border-radius:50%;overflow:hidden;background:var(--pine)}
.expert-avatar img{width:100%;height:100%;object-fit:cover}
.expert-avatar-fallback{display:grid;place-items:center;width:100%;height:100%;color:#fbf7ee;font:600 22px/1 var(--font-serif)}
.expert-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.expert-name{font:600 18px/1.5 var(--font-serif);letter-spacing:.08em;color:var(--ink)}
.expert-title{font-size:13px;color:var(--grain)}
.expert-specialty{font-size:14px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.expert-stats{font-size:13px;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}
.expert-action{height:34px;padding:0 18px !important;border:1px solid var(--ink) !important;border-radius:var(--radius);font-size:14px;letter-spacing:.1em;transition:background-color .3s,color .3s}
.expert-action:hover{background:var(--ink) !important;color:var(--paper) !important}

.article-list{display:flex;flex-direction:column;border-top:1px solid var(--rule)}
.article-card{display:grid;grid-template-columns:150px minmax(0,1fr);gap:28px;align-items:center;padding:24px 0;border-bottom:1px solid var(--rule)}
.article-image{display:block;overflow:hidden;aspect-ratio:3/2;background:#ece5d6}
.article-image img{display:block;width:100%;height:100%;object-fit:cover;transition:transform 1.3s var(--ease-soft)}
.article-card:hover img{transform:scale(1.05)}
.article-content{display:flex;flex-direction:column;gap:6px;min-width:0}
.article-title{font:600 19px/1.5 var(--font-serif);letter-spacing:.04em;color:var(--ink);background-image:linear-gradient(currentColor,currentColor);background-size:0 1px;background-position:0 96%;background-repeat:no-repeat;transition:background-size .7s var(--ease-soft);width:fit-content;max-width:100%}
.article-card:hover .article-title{background-size:100% 1px}
.article-excerpt{font-size:14px;line-height:1.8;color:#56625c;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.article-meta{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--muted)}
.article-meta i{width:1px;height:11px;background:var(--rule-strong)}
#knowledge{padding-bottom:96px}

@media(max-width:1024px){
  .products-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .experts-list{grid-template-columns:1fr}
}
@media(max-width:760px){
  .hall-section{padding-top:44px}
  .section-head{gap:16px;margin-bottom:22px}
  .section-title{gap:16px;font-size:23px}
  .products-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 14px}
  .product-name{font-size:16px;margin-top:10px;white-space:normal}
  .product-desc{display:none}
  .product-footer{flex-wrap:wrap;gap:2px 8px}
  .product-price{font-size:16px}
  .product-seller{font-size:12px}
  .expert-card{flex-wrap:wrap;gap:12px 14px;padding:18px 0}
  .expert-info{flex:1 1 150px}
  .expert-stats{order:4}
  .article-card{grid-template-columns:96px minmax(0,1fr);gap:16px;padding:18px 0}
  .article-title{font-size:16px}
  .article-excerpt{font-size:13px}
  #knowledge{padding-bottom:56px}
}
</style>
