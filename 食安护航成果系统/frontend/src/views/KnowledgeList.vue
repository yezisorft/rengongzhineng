<template>
  <div class="knowledge-list-page">

    <div class="reading-head">
      <div>
        <h1>农业知识库</h1>
        <p>从田间管理到包装核对，查阅农业专家的实用指南。</p>
      </div>
      <label class="reading-search">
        <el-icon><Search /></el-icon>
        <input type="search" v-model.trim="searchKeyword" aria-label="检索已加载的知识文章" placeholder="搜索文章标题或内容">
      </label>
    </div>

    <!-- 知识列表 -->
    <div class="knowledge-grid">
      <div v-for="knowledge in filteredKnowledge" :key="knowledge.id" class="knowledge-card" role="link" tabindex="0" @keydown.enter="handleViewKnowledge(knowledge)" @click="handleViewKnowledge(knowledge)">
        <div class="knowledge-image">
          <img :src="knowledge.image || '/images/canal.webp'" alt="">
        </div>
        <div class="knowledge-content">
          <h3 class="knowledge-title">{{ knowledge.title }}</h3>
          <p class="knowledge-excerpt">{{ knowledge.excerpt }}</p>
          <div class="knowledge-meta">
            <span class="meta-author">{{ knowledge.author }}</span>
            <span class="meta-time">{{ knowledge.time }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="!loading && !filteredKnowledge.length" class="empty">
      <span>{{ searchKeyword ? '没有找到匹配的文章' : '暂时没有公开文章' }}</span>
      <button v-if="searchKeyword" @click="searchKeyword=''">清除搜索</button>
    </div>
    <div class="load-more" v-if="hasMore">
      <el-button @click="loadMore" :loading="loading">加载更多</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getKnowledgeList } from '@/api/knowledge'


const router = useRouter()
const route = useRoute()

const searchKeyword = ref('')
const loading = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const pageSize = ref(9)

const knowledgeList = ref([])
const total = ref(0)

// 加载知识列表
const loadKnowledge = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value
    }

    const res = await getKnowledgeList(params)
    if (res.code === 200) {
      const records = res.data.records || []
      const page = records.map(k => ({
        id: k.knowledgeId || k.id,
        title: k.title,
        excerpt: stripHtml(k.content).substring(0, 100),
        image: k.picPath || null,
        author: k.ownRealName || k.ownName || '专家',
        time: formatDate(k.createTime),
        status: k.status
      }))
      knowledgeList.value = currentPage.value === 1 ? page : knowledgeList.value.concat(page)
      total.value = res.data.total || 0
      hasMore.value = page.length > 0 && (total.value ? knowledgeList.value.length < total.value : page.length === pageSize.value)
    }
  } catch (error) {
    if (currentPage.value > 1) currentPage.value--
    console.error('加载知识列表失败:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

// 去除 HTML 标签，用于摘要纯文本展示（避免列表里出现 <p> 等标签）
const stripHtml = (html) => {
  if (!html) return ''
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const filteredKnowledge = computed(() => {
  let result = knowledgeList.value

  // 只显示已发布的知识
  result = result.filter(item => item.status === 1)

  // 关键词搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    result = result.filter(item =>
      item.title.toLowerCase().includes(keyword) ||
      item.excerpt.toLowerCase().includes(keyword)
    )
  }

  return result
})

const handleViewKnowledge = (knowledge) => {
  router.push({ path: `/knowledge/${knowledge.id}`, query: { from: route.fullPath } })
}

const loadMore = () => {
  currentPage.value++
  loadKnowledge()
}

onMounted(() => {
  loadKnowledge()
})
</script>

<style scoped>
.reading-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:12px 0 32px;padding-bottom:28px;border-bottom:1px solid #dedfd3}
h1{font:900 clamp(30px,2.6vw,38px)/1.45 var(--font-serif);letter-spacing:.06em}
.reading-head p{margin-top:7px;font-size:15px;line-height:1.7;color:#56655a;text-wrap:pretty}
.reading-search{display:flex;gap:10px;align-items:center;padding:0 16px;background:#fffdf8;border-radius:32px;border:1px solid #d3d8cc;color:#6b8073}
.reading-search:focus-within{border-color:var(--pine)}
.reading-search input{height:44px;width:274px;min-width:0;flex:1;border:0;background:none;font:15px var(--font-sans);color:var(--ink)}
#app .reading-search input:focus-visible{outline:0}
.knowledge-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px}
.knowledge-card{display:flex;flex-direction:column;overflow:hidden;background:#fffdf8;transition:transform .45s var(--ease-out);cursor:pointer}
.knowledge-image{aspect-ratio:1.95;overflow:hidden}
.knowledge-image img{width:100%;height:100%;object-fit:cover;filter:saturate(.85);transition:transform .74s var(--ease-out)}
.knowledge-content{padding:20px;display:flex;flex-direction:column;flex:1}
h3{font:900 21px/1.5 var(--font-serif);letter-spacing:.025em;text-wrap:pretty;color:var(--ink)}
.knowledge-content p{font-size:15px;line-height:1.8;color:#536158;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:14px 0 22px;overflow-wrap:anywhere}
.knowledge-meta{margin-top:auto;border-top:1px solid #e2e3d7;display:flex;align-items:center;gap:12px;padding-top:15px;font-size:13px;color:#687469}
.knowledge-meta:after{content:"↗";margin-left:auto;color:var(--pine);font-size:18px}
.knowledge-card:hover{transform:translateY(-4px)}.knowledge-card:hover img{transform:scale(1.05)}
.load-more,.empty{text-align:center;padding:40px 0}
.empty button{color:var(--pine);cursor:pointer;border:0;background:none;font-size:15px;margin-left:22px}
@media(prefers-reduced-motion:no-preference){.knowledge-card{animation:unfold .55s var(--ease-out) backwards}@keyframes unfold{from{opacity:0;transform:translateY(14px)}}}
@media(max-width:960px){.knowledge-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.reading-search input{width:182px}}
@media(max-width:660px){.knowledge-grid{grid-template-columns:minmax(0,1fr)}.reading-head{flex-direction:column;align-items:stretch;margin:2px 0 20px;padding-bottom:16px}.reading-head p{font-size:14px}.knowledge-content{padding:16px}h3{font-size:19px}}
</style>
