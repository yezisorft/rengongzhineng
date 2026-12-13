<template>
  <div class="expert-help-page">

    <!-- 页面标题区 -->
    <div class="page-header">
      <h1 class="page-title">专家助力</h1>
    </div>

    <!-- 内容区 -->
    <div class="content-grid" v-loading="loading">
      <!-- 专家列表 -->
      <div class="experts-section">
        <div class="section-top"><h2 class="section-title">认证专家</h2></div>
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
              <p class="expert-stats">{{ expert.belong || '农业专家' }}<span v-if="expert.specialty">{{ expert.specialty }}</span></p>
            </div>
            <div class="expert-actions">
              <button type="button" class="profile-link" @click.stop="goToExpertDetail(expert.id)">查看主页</button>
              <el-button v-if="canConsultEntry" type="primary" @click.stop="handleAskExpert(expert)">提问</el-button>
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
          <router-link to="/knowledge">全部文章</router-link>
        </div>
        <div class="knowledge-list">
          <button v-for="(knowledge, i) in knowledgeList" :key="knowledge.id" type="button" class="knowledge-item" :style="{'--delay': i * 50 + 'ms'}" @click="goToKnowledge(knowledge.id)">
            <span class="knowledge-title">{{ knowledge.title }}</span>
            <span class="knowledge-author">{{ knowledge.author }}</span>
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


const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loading = ref(false)

// 仅农户/买家可向专家提问；未登录时展示按钮并引导登录
const canConsultEntry = computed(() => !userStore.isLoggedIn() || ['farmer', 'buyer'].includes(userStore.role))

// 处理向专家提问
const handleAskExpert = (expert) => {
  const target = { name: 'QuestionAsk', query: { expert: expert.id } }
  if (!userStore.isLoggedIn()) {
    ElMessage.info('请先登录后向专家提问')
    router.push({ path: '/login', query: { redirect: router.resolve(target).fullPath } })
    return
  }
  if (!['farmer', 'buyer'].includes(userStore.role)) {
    ElMessage.info('仅农户与买家可向专家提问')
    return
  }
  router.push(target)
}

// 跳转专家详情
const goToExpertDetail = (userName) => {
  if (userName) router.push({ name: 'ExpertDetail', params: { userName }, query: { from: route.fullPath } })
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
  --el-color-primary:var(--pine);
  --el-color-primary-light-3:#316f5c;
  --el-color-primary-dark-2:#133d32;
  color:var(--ink);
}
.page-header { padding:18px 0 24px; border-bottom:1px solid var(--ink) }
.content-grid { display:grid; grid-template-columns:1fr 1fr; gap:clamp(32px,5.4vw,90px); padding-top:16px; min-height:260px }
.content-grid>*,.expert-info { min-width:0; overflow-wrap:anywhere }
.section-top,.expert-byline,.expert-actions { display:flex; align-items:center; gap:8px }
.section-top { justify-content:space-between; padding:10px 0 14px }
.section-title { font:600 24px/1.45 var(--font-serif); letter-spacing:.12em; color:var(--ink) }
.section-top a,.profile-link { color:var(--ink); font-size:14px; letter-spacing:.08em; background-image:linear-gradient(currentColor,currentColor); background-size:100% 1px; background-position:0 100%; background-repeat:no-repeat; transition:color .3s,background-size .6s var(--ease-soft) }
.section-top a:hover,.profile-link:hover { color:var(--seal); background-size:40% 1px }
.experts-list,.knowledge-list { border-top:1px solid var(--rule) }
.expert-card {
  display:grid;
  grid-template-columns:72px minmax(0,1fr);
  align-items:center;
  gap:16px 24px;
  padding:26px 0 22px;
  border-bottom:1px solid var(--rule);
  cursor:pointer;
}
.expert-avatar { position:relative; width:100%; aspect-ratio:1; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:var(--pine); font:600 30px/1 var(--font-serif); color:#fbf7ee }
.expert-card:nth-child(even) .expert-avatar { background:#9c522f }
.expert-avatar img { position:absolute; width:100%; height:100%; object-fit:cover }
.expert-byline { flex-wrap:wrap; gap:4px 14px; align-items:baseline }
.expert-name { font:600 22px/1.4 var(--font-serif); letter-spacing:.1em; color:var(--ink) }
.expert-title { font-size:13px; color:var(--grain); letter-spacing:.06em }
.expert-stats { display:flex; flex-wrap:wrap; gap:4px 25px; overflow:hidden; margin-top:6px; color:var(--muted); font-size:14px }
.expert-stats span { position:relative }
.expert-stats span::before { content:""; position:absolute; left:-13px; top:50%; width:1px; height:11px; margin-top:-6px; background:var(--rule-strong) }
.expert-actions { grid-column:2; gap:24px }
.profile-link { border:none; cursor:pointer; padding:4px 0 }
.expert-actions .el-button { height:34px; padding-inline:20px; letter-spacing:.1em }
.consult-disabled-tip { font-size:12px; color:var(--muted) }
.knowledge-item {
  display:flex;
  flex-direction:column;
  gap:4px;
  width:100%;
  padding:20px 0;
  border:0;
  border-bottom:1px solid var(--rule);
  background:none;
  color:var(--ink);
  text-align:left;
  cursor:pointer;
}
.knowledge-title { font:600 17px/1.55 var(--font-serif); letter-spacing:.04em; width:fit-content; max-width:100%; background-image:linear-gradient(currentColor,currentColor); background-size:0 1px; background-position:0 96%; background-repeat:no-repeat; transition:background-size .7s var(--ease-soft) }
.knowledge-author { color:var(--muted); font-size:13px }
.knowledge-item:hover .knowledge-title { background-size:100% 1px }
.empty { color:var(--muted); padding:42px 0; text-align:center; font-size:14px }
@media(max-width:820px) {
  .content-grid { grid-template-columns:minmax(0,1fr); gap:26px }
}
@media(max-width:560px) {
  .page-header { padding:6px 0 16px }
  .section-title { font-size:21px }
  .expert-card { grid-template-columns:56px minmax(0,1fr); gap:12px 16px; padding:20px 0 18px }
  .expert-avatar { font-size:24px }
  .expert-name { font-size:19px }
  .expert-actions { grid-column:1/-1; justify-content:space-between }
  .knowledge-title { font-size:16px }
}
@keyframes showExperts { from { opacity:0;transform:translateY(12px) } to { opacity:1;transform:none } }
@media(prefers-reduced-motion:no-preference) {
  .expert-card,.knowledge-item { animation:showExperts .7s var(--ease-soft) var(--delay) backwards }
}
@media(prefers-reduced-motion:reduce) {
  .expert-help-page * { transition:none }
}
</style>
