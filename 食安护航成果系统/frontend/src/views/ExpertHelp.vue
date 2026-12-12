<template>
  <div class="expert-help-page">

    <!-- 页面标题区 -->
    <div class="page-header">
      <div class="title-section">
        <h1 class="page-title">专家助力<span class="ink-seal" aria-hidden="true">问农</span></h1>
        <p class="page-subtitle">按专长找到合适的专家，在线提问或预约咨询。</p>
      </div>
      <div class="hills" aria-hidden="true">
        <svg viewBox="0 0 420 110" fill="none" stroke="currentColor" stroke-linecap="round">
          <circle cx="285" cy="38" r="23" fill="#ce6b42" opacity=".62" stroke="none"/>
          <path fill="#a5c0ac" stroke="none" opacity=".42" d="M0 95Q58 100 120 70T220 72Q251 89 309 51T430 25V112H0Z"/>
          <path d="M0 110Q62 72 126 85T259 79T357 55L420 58V110Z" fill="#648d77" stroke="none" opacity=".34"/>
          <path v-for="i in 9" :key="i" :d="'M'+(14*i)+' 112Q'+(108+7*i)+' '+(54+6*i)+' 211 '+(89+2*i)+'T420 '+(64+4*i)" opacity=".65"/>
          <path d="M194 43q9 -2 13 4q1 -7 10 -9m-40 -7q7 -2 10 3q1 -5 7 -6m41 2q5 -1 8 3q1 -6 6 -6" stroke-width="1.6"/>
        </svg>
      </div>
    </div>

    <!-- 内容区 -->
    <div class="content-grid" v-loading="loading">
      <!-- 专家列表 -->
      <div class="experts-section">
        <div class="section-top"><h2 class="section-title">认证专家</h2><span v-if="experts.length">{{ experts.length }} 位专家</span></div>
        <div class="experts-list">
          <article v-for="(expert,i) in experts" :key="expert.id" class="expert-card" :style="{'--delay': i * 70 + 'ms'}" @click="goToExpertDetail(expert.id)">
            <div class="expert-avatar" aria-hidden="true">
              <img v-if="expert.avatar" :src="expert.avatar" :alt="expert.name" @error="expert.avatar = ''" />
              <span v-else>{{ expert.name?.charAt(0) }}</span>
            </div>
            <div class="expert-info">
              <div class="expert-byline">
                <h3 class="expert-name">{{ expert.name }}</h3>
                <span class="expert-title">{{ expert.title }}</span>
              </div>
              <p class="expert-stats">{{ expert.belong || '农业专家' }}</p>
              <span class="expert-specialty"><el-icon><Collection /></el-icon>{{ expert.specialty }}</span>
            </div>
            <div class="expert-actions">
              <button type="button" class="profile-link" @click.stop="goToExpertDetail(expert.id)">查看主页 <el-icon><Right /></el-icon></button>
              <el-button v-if="canConsultEntry" type="primary" round @click.stop="handleAskExpert(expert)"><el-icon><ChatDotRound /></el-icon>提问</el-button>
              <span v-else class="consult-disabled-tip">仅农户和买家可提问</span>
            </div>
          </article>
          <p v-if="!experts.length && !loading" class="empty">暂无可咨询的专家</p>
        </div>
      </div>

      <!-- 知识推荐（问答为农户与专家的私下咨询，不对外公开；此处仅推荐公开的知识库内容） -->
      <div class="questions-section">
        <div class="section-top">
          <h2 class="section-title">知识推荐</h2>
          <router-link to="/knowledge">全部文章 <el-icon><Right /></el-icon></router-link>
        </div>
        <div class="knowledge-list">
          <button v-for="(knowledge, i) in knowledgeList" :key="knowledge.id" type="button" class="knowledge-item" :style="{'--delay': i * 50 + 'ms'}" @click="goToKnowledge(knowledge.id)">
            <span class="article-number">{{ String(i+1).padStart(2, '0') }}</span>
            <span class="knowledge-content">
              <span class="knowledge-title">{{ knowledge.title }}</span>
              <span class="knowledge-author">{{ knowledge.author }}</span>
            </span>
            <el-icon><TopRight /></el-icon>
          </button>
          <p v-if="!knowledgeList.length && !loading" class="empty">暂无推荐文章</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { ChatDotRound, Collection, Right, TopRight } from '@element-plus/icons-vue'


const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loading = ref(false)

// 仅农户/买家可向专家提问；未登录时展示按钮并引导登录
const canConsultEntry = computed(() => !userStore.isLoggedIn() || ['farmer', 'buyer'].includes(userStore.role))

// 处理向专家提问
const handleAskExpert = (expert) => {
  if (!userStore.isLoggedIn()) {
    ElMessage.info('请先登录后向专家提问')
    router.push({ path: '/login', query: { redirect: `/question/ask?expert=${expert.id}` } })
    return
  }
  if (!['farmer', 'buyer'].includes(userStore.role)) {
    ElMessage.info('仅农户与买家可向专家提问')
    return
  }
  router.push(`/question/ask?expert=${expert.id}`)
}

// 跳转专家详情
const goToExpertDetail = (userName) => {
  if (userName) router.push({ path: `/expert/${userName}`, query: { from: route.fullPath } })
}

// 跳转知识详情
const goToKnowledge = (id) => {
  router.push({ path: `/knowledge/${id}`, query: { from: route.fullPath } })
}

// 加载专家数据
const loadExperts = async () => {
  loading.value = true
  try {
    const { getExpertList } = await import('@/api/expert')
    const { getKnowledgeList } = await import('@/api/knowledge')

    // 获取专家列表（/expert/list 返回的是数组，不是分页对象）
    const expertRes = await getExpertList()
    if (expertRes.code === 200) {
      const list = expertRes.data || []
      // 拿到真实数据时填充列表
      if (list.length > 0) {
        experts.value = list.map(e => ({
          id: e.userName,
          name: e.realName,
          title: e.position || '农业专家',
          specialty: e.profession || '农业技术',
          belong: e.belong || '',
          avatar: e.avatar && !e.avatar.includes('(专家)头像4') ? e.avatar : ''
        }))
      }
    }

    // 获取知识推荐
    const knowledgeRes = await getKnowledgeList({ page: 1, pageSize: 5 })
    if (knowledgeRes.code === 200) {
      const kList = knowledgeRes.data.records || []
      if (kList.length > 0) {
        knowledgeList.value = kList.sort((a,b) => a.title.localeCompare(b.title, 'zh-CN')).map(k => ({
          id: k.knowledgeId,
          title: k.title,
          author: k.ownRealName || k.ownName || '专家'
        }))
      }
    }
  } catch (error) {
    console.error('加载专家数据失败:', error)
    // API 返回空时各列表保持空状态（不再使用兜底假数据）
  } finally {
    loading.value = false
  }
}

const experts = ref([])

const knowledgeList = ref([])

onMounted(() => {
  loadExperts()
})
</script>

<style scoped>
.expert-help-page {
  --pine: #104c40;
  --rule: #deded2;
  --red: #b94931;
  --el-color-primary:var(--pine);
  --el-color-primary-light-3:#316f5c;
  --el-color-primary-dark-2:#133d32;
  color:#233f34;
}
.page-header { display:flex; align-items:center; position:relative; padding:12px 0 27px; border-bottom:1px solid var(--rule) }
.title-section { position:relative; z-index:1 }
.page-title { display:flex; align-items:center; gap:15px; letter-spacing:.07em }
.ink-seal { color:var(--red); font:600 12px/1 var(--font-serif); letter-spacing:2px; border:1px solid; padding:4px 3px 2px; border-radius:4px 3px 4px 2px; writing-mode:vertical-rl; transform:rotate(4deg) }
.page-subtitle { color:#69766a; margin-top:10px }
.hills { position:absolute; bottom:0; right:0; width:min(420px,45%); color:#487f65; mask-image:linear-gradient(90deg,transparent,#000 30%,#000 94%,transparent) }
.hills svg { width:100%; display:block }
.content-grid { display:grid; grid-template-columns:1fr 1fr; gap:clamp(32px,5.4vw,90px); padding-top:6px; min-height:260px }
.content-grid>*,.expert-info,.knowledge-content { min-width:0; overflow-wrap:anywhere }
.section-top,.section-top a,.profile-link,.expert-byline,.expert-specialty,.expert-actions { display:flex; align-items:center; gap:8px }
.section-top { justify-content:space-between; font-size:13px; font-weight:500; color:#6a7a6e }
.section-title { font:700 24px/1.45 var(--font-serif); letter-spacing:.055em; color:var(--pine) }
.section-top a,.profile-link { color:var(--pine); font-size:14px }
.experts-list,.knowledge-list { margin-top:20px }
.expert-card {
  --accent:#195446;
  --pale:#ebf0e6;
  display:grid;
  grid-template-columns:80px minmax(0,1fr);
  align-items:center;
  gap:18px 24px;
  background:linear-gradient(118deg,var(--pale),#fffef9 52%);
  border:1px solid var(--rule);
  border-radius:16px;
  padding:26px 26px 18px;
  margin-bottom:18px;
  cursor:pointer;
  transition:transform .3s,box-shadow .3s;
}
.expert-card:nth-child(even) { --accent:#9c522f; --pale:#f6ebd9 }
.expert-avatar { position:relative; width:100%; aspect-ratio:1; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:var(--accent); font:600 33px/1 var(--font-serif); color:#fffdf4; outline:1px solid var(--accent); outline-offset:4px; margin:5px }
.expert-avatar img { position:absolute; width:100%; height:100%; object-fit:cover }
.expert-avatar:after { position:absolute; content:''; width:115%; height:52%; top:83%; left:-22%; border-radius:50%; box-shadow:0 -4px 0 #ffffff30,0 -8px 0 #ffffff1c,0 -12px 0 #ffffff15; transform:rotate(12deg) }
.expert-byline { flex-wrap:wrap; gap:4px 12px }
.expert-name { font:700 22px/1.4 var(--font-serif); color:#133d32 }
.expert-title { font-size:12px; color:var(--accent) }
.expert-stats { color:#65776b; margin:4px 0 12px; font-size:14px }
.expert-specialty { color:var(--accent); font-size:13px; font-weight:500; gap:5px }
.expert-actions { grid-column:1/-1; justify-content:space-between; border-top:1px solid var(--rule); padding-top:16px }
.profile-link { border:none; background:none; cursor:pointer; padding:6px 0 }
.expert-actions .el-button { height:36px; padding-inline:21px }
.expert-actions .el-button .el-icon { margin-right:7px }
.consult-disabled-tip { font-size:12px; color:#677369 }
.knowledge-list { border-top:1px solid var(--rule) }
.knowledge-item {
  display:grid;
  grid-template-columns:40px 1fr 22px;
  gap:18px;
  align-items:center;
  background:none;
  color:#1d3e32;
  border:0;
  border-bottom:1px solid var(--rule);
  text-align:left;
  width:100%;
  cursor:pointer;
  padding:20px 5px;
  transition:background .3s;
}
.article-number { font:italic 24px/1 Georgia,serif; color:#718578; font-variant-numeric:tabular-nums }
.knowledge-item:first-child .article-number { color:var(--red) }
.knowledge-title { font-size:16px; font-weight:500; line-height:1.55 }
.knowledge-author { display:block; margin-top:6px; color:#6e7a70; font-size:13px }
.knowledge-item .el-icon { color:#6a8373; font-size:19px }
.knowledge-item .el-icon,.profile-link .el-icon,.section-top .el-icon { transition:transform .25s }
.empty { color:#6c796f; padding:42px 0; text-align:center; font-size:14px }
@media(hover:hover) {
  .expert-card:hover { transform:translateY(-4px); box-shadow:0 14px 26px -15px #1d482d30 }
  .expert-card:hover .profile-link .el-icon,.section-top a:hover .el-icon { transform:translateX(4px) }
  .knowledge-item:hover { background:#edf1e980 }
  .knowledge-item:hover .el-icon { transform:translate(3px,-3px); color:var(--pine) }
}
@media(max-width:820px) {
  .content-grid { grid-template-columns:minmax(0,1fr); gap:26px }
  .hills { width:34% }
}
@media(max-width:560px) {
  .hills { width:42%; top:0; bottom:auto }
  .page-header { padding:7px 0 19px }
  .page-title { gap:10px }
  .ink-seal { font-size:10px }
  .section-title { font-size:21px }
  .content-grid { padding-top:0 }
  .expert-card { padding:19px 18px 15px; grid-template-columns:58px minmax(0,1fr); gap:16px 24px }
  .expert-avatar { font-size:27px }
  .expert-name { font-size:20px }
  .expert-actions { padding-top:13px }
  .knowledge-item { grid-template-columns:29px 1fr 18px; gap:10px; padding:16px 1px }
  .knowledge-title { font-size:15px }
  .article-number { font-size:21px }
}
@keyframes showExperts { from { opacity:0;transform:translateY(11px) } to { opacity:1;transform:none } }
@media(prefers-reduced-motion:no-preference) {
  .expert-card,.knowledge-item { animation:showExperts .48s cubic-bezier(.2,.7,.26,1) var(--delay) backwards }
  .hills { animation:showExperts .85s ease-out backwards }
}
@media(prefers-reduced-motion:reduce) {
  .expert-help-page * { transition:none }
  .expert-card:hover,.knowledge-item:hover .el-icon,.expert-card:hover .profile-link .el-icon,.section-top a:hover .el-icon { transform:none }
}
</style>
