<template>
  <div class="market-page">
    <!-- 页面标题区 -->
    <div class="page-header">
      <h1 class="page-title">助农商城</h1>
    </div>

    <!-- 筛选区 -->
    <div class="filter-section">
      <div class="filter-tabs">
        <button
          v-for="tab in filterTabs"
          :key="tab.value"
          class="filter-tab"
          :aria-pressed="filterType === tab.value"
          :class="{ active: filterType === tab.value }"
          @click="handleFilterChange(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>
      <div class="filter-search">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索商品或求购信息" aria-label="搜索商品或求购信息"
          prefix-icon="Search"
          class="search-input"
          @keyup.enter="handleSearch"
          clearable
          @clear="handleSearch"
        />
      </div>
      <div class="switch-layout" aria-label="切换展示方式" role="group">
        <button type="button" aria-label="网格展示" :aria-pressed="!compact" @click="compact = false">
          <el-icon><Grid /></el-icon>
        </button>
        <button type="button" aria-label="列表展示" :aria-pressed="compact" @click="compact = true">
          <el-icon><List /></el-icon>
        </button>
      </div>
      <!-- 买家发布需求按钮 -->
      <el-button
        v-if="userStore.isLoggedIn() && userStore.role === 'buyer'"
        type="primary" class="publish"
        @click="showPublishDialog"
      >
        <el-icon><Plus /></el-icon>
        发布求购需求
      </el-button>
    </div>

    <!-- 商品网格 -->
    <div v-loading="loading" class="products-grid" :class="{ compact }" :key="compact">
      <div
        v-for="(product, index) in products"
        :key="product.productId"
        class="product-card"
        :style="{ '--delay': Math.min(index, 7) * 42 + 'ms' }"
        role="link"
        tabindex="0"
        @keydown.enter="handleProductClick(product)"
        @click="handleProductClick(product)"
      >
        <div class="product-image">
          <img
            v-if="product.picPath"
            :src="product.picPath"
            :style="framing[product.picPath]"
            :loading="index < 8 ? 'eager' : 'lazy'"
            :alt="product.title"
            @error="handleImageError"
          />
          <div v-else class="image-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7,10 12,15 17,10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </div>
          <div v-if="product.orderStatus === 2" class="product-status">已完成</div>
        </div>
        <div class="product-info">
          <div class="product-meta">
            <span class="product-tag" :class="{ demand: product.type === 'demand' }">
              {{ product.type === 'goods' ? '货源' : '求购' }}
            </span>
            <span class="product-time">{{ formatTime(product.createTime) }}</span>
          </div>
          <h3 class="product-name">{{ product.title }}</h3>
          <p class="product-desc">{{ product.content }}</p>
          <div class="product-footer">
            <div class="product-price">
              <template v-if="product.type === 'goods'"><small>¥</small>{{ product.price }}</template>
              <template v-else>面议</template>
            </div>
            <span class="product-seller">
              <el-icon><User /></el-icon>{{ product.ownName || '未署名' }}
              <span v-if="product.ownPhone" class="seller-phone">{{ product.ownPhone }}</span>
            </span>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-if="products.length === 0 && !loading" class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7,10 12,15 17,10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </div>
        <p>{{ searchKeyword ? '没有找到匹配的商品或需求' : filterType === 'demand' ? '暂无求购信息' : '暂无商品' }}</p>
        <button class="filter-tab" v-if="searchKeyword || filterType !== 'all'" @click="resetSearch">查看全部</button>
      </div>
    </div>

    <!-- 分页 -->
    <div v-if="pagination.total > 0" class="pagination-wrapper">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[12, 24, 48]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="loadProducts"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 发布求购需求对话框 -->
    <el-dialog v-model="publishDialogVisible" title="发布求购需求" width="600px">
      <el-form :model="publishForm" :rules="publishRules" ref="publishFormRef" label-width="100px">
        <el-form-item label="需求标题" prop="title">
          <el-input v-model="publishForm.title" placeholder="请输入需求标题，如：求购优质大米" />
        </el-form-item>
        <el-form-item label="需求描述" prop="content">
          <el-input
            v-model="publishForm.content"
            type="textarea"
            :rows="4"
            placeholder="请详细描述您的需求，包括数量、质量要求、交货时间等"
          />
        </el-form-item>
        <el-form-item label="预算价格">
          <el-input-number v-model="publishForm.price" :min="0" :precision="2" :step="0.1" />
          <span class="unit-suffix">元/kg（可选）</span>
        </el-form-item>
        <el-form-item label="商品图片">
          <div class="product-image-upload">
            <div class="image-preview">
              <img v-if="publishForm.picPath" :src="publishForm.picPath" alt="预览" />
              <div v-else class="no-image">暂无图片</div>
            </div>
            <div class="image-actions">
              <el-upload
                action="/api/upload"
                :before-upload="beforeImageUpload"
                :on-success="handleImageSuccess"
                :show-file-list="false"
                accept="image/*"
              >
                <el-button type="primary" size="small">上传图片</el-button>
              </el-upload>
              <span class="divider">或</span>
              <el-select
                v-model="publishForm.picPath"
                placeholder="选择本地图片"
                clearable
                filterable
                size="small"
              >
                <el-option
                  v-for="img in localImages"
                  :key="img.path"
                  :label="img.name"
                  :value="img.path"
                >
                  <div class="image-option">
                    <img :src="img.path" :alt="img.name" />
                    <span>{{ img.name }}</span>
                  </div>
                </el-option>
              </el-select>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="publishDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handlePublish" :loading="publishing">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>

import { ref, reactive, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { Plus, Grid, List, User } from '@element-plus/icons-vue'
import { getProducts, publishProduct } from '@/api/product'
import { LOCAL_PRODUCT_IMAGES } from '@/config/localImages'

const router = useRouter()
const route = useRoute()

const userStore = useUserStore()

// 本地图片列表
const localImages = LOCAL_PRODUCT_IMAGES

// 筛选标签
const filterTabs = [
  { label: '全部', value: 'all' },
  { label: '货源', value: 'goods' },
  { label: '需求', value: 'demand' }
]

const filterType = ref('all')
const searchKeyword = ref('')
const loading = ref(false)
const publishing = ref(false)
const products = ref([])
const compact = ref(false)

// 只为内置样片调整缩略图取景，详情页展示原图。
const framing = {
  '/images/东北鸡心海棠果.jpg': { objectPosition: '50% 40%' },
  '/images/福建蜜柚.jpg': { objectPosition: '50% 40%' },
  '/images/小蘑菇.jpg': { objectPosition: '0 92%', transformOrigin: '0 96%', scale: '1.6' },
  '/images/农家地瓜粉.jpg': { objectPosition: '50% 61%', scale: '1.18' },
  '/images/天然有机芒果.jpg': { objectPosition: '50% 92%' },
  '/images/山东牛奶小芋头.jpg': { objectPosition: '50% 63%', scale: '1.17' },
  '/images/吐鲁番葡萄（79元）.jpg': { objectPosition: '50% 38%', scale: '1.12' },
  '/images/水蜜桃（99元起）.jpg': { objectPosition: '50% 30%', scale: '1.4', transformOrigin: '26% 50%' }
}
const resetSearch = () => {
  searchKeyword.value = ''
  handleFilterChange('all')
}

// 分页
const pagination = reactive({
  page: 1,
  pageSize: 12,
  total: 0
})

// 发布对话框
const publishDialogVisible = ref(false)
const publishFormRef = ref(null)

const publishForm = reactive({
  title: '',
  content: '',
  price: 0,
  picPath: '',
  type: 'demand' // 买家发布的是需求
})

const publishRules = {
  title: [{ required: true, message: '请输入需求标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入需求描述', trigger: 'blur' }]
}

// 加载商品列表
let requestId = 0
let searchTimer = 0
const loadProducts = async () => {
  clearTimeout(searchTimer)
  const current = ++requestId
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: searchKeyword.value || undefined
    }

    // 根据筛选类型添加参数
    if (filterType.value !== 'all') {
      params.type = filterType.value
    }

    const res = await getProducts(params)
    if (current !== requestId) return
    if (res.code === 200) {
      const data = res.data
      products.value = data.records || []
      pagination.total = data.total || 0
      // 单页全量目录依名称展示，不改变搜索相关性或跨页次序。
      if (!params.keyword && pagination.total <= pagination.pageSize) {
        products.value.sort((a,b) => a.title.localeCompare(b.title, 'zh-CN'))
      }
    }
  } catch (error) {
    if (current !== requestId) return
    console.error('加载商品列表失败:', error)
    ElMessage.error('加载商品列表失败')
  } finally {
    if (current === requestId) loading.value = false
  }
}

// 筛选变更
const handleFilterChange = (value) => {
  filterType.value = value
  pagination.page = 1
  loadProducts()
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadProducts()
}

// 分页大小变更
const handleSizeChange = (size) => {
  pagination.pageSize = size
  pagination.page = 1
  loadProducts()
}

// 处理产品点击
const handleProductClick = (product) => {
  // 跳转到商品详情页
  if (product.productId) {
    router.push(`/product/${product.productId}`)
  }
}

// 显示发布对话框
const showPublishDialog = () => {
  publishDialogVisible.value = true
}

// 处理发布
const handlePublish = async () => {
  if (!publishFormRef.value) return

  await publishFormRef.value.validate(async (valid) => {
    if (!valid) return

    publishing.value = true
    try {
      // 使用现有的发布商品API，类型设置为demand
      await publishProduct(publishForm)
      ElMessage.success('发布成功')
      publishDialogVisible.value = false

      // 重置表单
      Object.assign(publishForm, {
        title: '',
        content: '',
        price: 0,
        picPath: '',
        type: 'demand'
      })
      publishFormRef.value.resetFields()

      // 刷新列表
      if (filterType.value === 'demand' || filterType.value === 'all') {
        loadProducts()
      }
    } catch (error) {
      console.error('发布失败:', error)
      ElMessage.error(error.message || '发布失败')
    } finally {
      publishing.value = false
    }
  })
}

// 处理图片加载错误
const handleImageError = (e) => {
  if (!e.target.src.endsWith('/seal.svg')) {
    e.target.src = '/seal.svg'
    e.target.classList.add('fallback')
  }
}

// 图片上传前的验证
const beforeImageUpload = (raw) => {
  const isImg = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(raw.type)
  if (!isImg) {
    ElMessage.error('只能上传图片')
    return false
  }
  if (raw.size / 1024 / 1024 > 5) {
    ElMessage.error('图片不能超过 5MB')
    return false
  }
  return true
}

// 图片上传成功回调
const handleImageSuccess = (response) => {
  if (response.code === 200) {
    publishForm.picPath = response.data.url
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(response.message || '上传失败')
  }
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
  return date.toLocaleDateString()
}

// 输入后稍等片刻自动搜索，回车仍可立即搜索
watch(searchKeyword, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(handleSearch, 360)
}, { flush: 'sync' })

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  requestId++
})

onMounted(() => {
  // 买家工作台的购物车快捷入口沿用 /buyer/market?productId=…。
  const id = route.query.productId
  if (route.name === 'BuyerMarket' && typeof id === 'string' && /^[1-9]\d*$/.test(id)) {
    router.replace({ name: 'ProductDetail', params: { id } })
    return
  }
  loadProducts()
})
</script>

<style scoped>
/* 单位后缀 */
.unit-suffix {
  margin-left: var(--spacing-2, 8px);
  font-size: var(--font-size-sm, 14px);
  color: var(--color-text-tertiary, #6b7280);
}

/* 图片选择器选项样式 */
.image-option {
  display: flex;
  align-items: center;
  gap: var(--spacing-2, 8px);
}

.image-option img {
  width: 32px;
  height: 32px;
  object-fit: cover;
  border-radius: var(--radius-sm, 4px);
}

/* 商品图片上传区域 */
.product-image-upload {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3, 12px);
}

.image-preview {
  width: 120px;
  height: 120px;
  border: 2px dashed var(--color-border, #e5e0d8);
  border-radius: var(--radius-base, 8px);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-secondary, #f7f5f0);
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  color: var(--color-text-tertiary, #6b7280);
  font-size: var(--font-size-sm, 14px);
}

.image-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-2, 8px);
}

.divider {
  color: var(--color-text-tertiary, #6b7280);
  font-size: var(--font-size-sm, 14px);
}

.market-page {
  --el-color-primary: var(--pine);
  --el-color-primary-light-3: #266854;
  --el-color-primary-light-9: #eff4ed;
  --el-color-primary-dark-2: #103c34;
  container-type: inline-size;
  min-width: 0;
  color: var(--ink);
}
.page-header { padding: 18px 0 24px; border-bottom: 1px solid var(--ink); margin-bottom: 8px }
.page-title { font: 700 clamp(30px,3vw,40px)/1.3 var(--font-serif); color: var(--ink); letter-spacing: .1em }
.filter-section,.filter-tabs,.filter-search,.switch-layout,.product-meta,.product-footer,.product-seller,.pagination-wrapper {
  display: flex;
  align-items: center;
}
.filter-section { flex-wrap:wrap; gap:14px 28px; padding:14px 0; margin-bottom:34px; border-bottom:1px solid var(--rule) }
.filter-tabs { margin-right:auto; gap:28px }
.filter-tab,.switch-layout button { position:relative; cursor:pointer; border:0; background:none; color:#6a746e; font-size:15px; letter-spacing:.08em; padding:8px 0; transition:color .3s }
.filter-tab::after { content:""; position:absolute; left:0; right:0; bottom:2px; height:1px; background:currentColor; transform:scaleX(0); transition:transform .5s var(--ease-soft) }
.filter-tab:hover,.switch-layout button:hover { color: var(--ink) }
.filter-tab.active { color:var(--ink); font-weight:600 }
.filter-tab.active::after { transform:scaleX(1) }
.filter-search { width:min(300px,38%); border-bottom:1px solid var(--rule-strong); transition:border-color .3s }
.filter-search:focus-within { border-color: var(--ink) }
.search-input { flex:1; min-width:0 }
.search-input :deep(.el-input__wrapper) { background:none; box-shadow:none !important; padding:0 2px; min-height:38px }
.search-input :deep(.el-input__inner) { font-size:15px; letter-spacing:.04em }
.publish { height:38px; padding:0 18px; border-radius:2px; letter-spacing:.08em }
.switch-layout { gap:6px }
.switch-layout button { display:grid; place-items:center; width:32px; height:32px; padding:0; font-size:17px; color:#8a938d }
.switch-layout button[aria-pressed=true] { color:var(--ink) }
.switch-layout button[aria-pressed=true]::after { content:""; position:absolute; left:6px; right:6px; bottom:0; height:1px; background:currentColor }
.products-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:44px 28px; min-height:300px; align-content:start }
.product-card { display:flex; flex-direction:column; min-width:0; cursor:pointer }
.product-card:focus-visible { outline:2px solid var(--pine); outline-offset:6px }
.product-image { position:relative; aspect-ratio:4/3; overflow:hidden; isolation:isolate; background:#ece5d6; flex-shrink:0 }
.product-image img { display:block; width:100%; height:100%; position:absolute; object-fit:cover; filter:saturate(.88); transition: transform 1.3s var(--ease-soft),filter .6s }
.product-image img.fallback,.image-placeholder { object-fit:contain; width:24%; height:100%; margin:0 38%; color:#799380; opacity:.6 }
.image-placeholder { display:grid; align-items:center }
.product-status { position:absolute; top:12px; left:12px; padding:2px 10px; font-size:12px; letter-spacing:.08em; background:var(--paper); color:var(--ink) }
.product-info { padding:16px 0 0; display:flex; flex-direction:column; flex:1; min-width:0 }
.product-meta,.product-footer { gap:8px; justify-content:space-between }
.product-meta { color:var(--muted); font-size:12px }
.product-tag { color:var(--pine); letter-spacing:.14em }
.product-tag.demand { color:var(--seal) }
.product-name { font:600 19px/1.5 var(--font-serif); letter-spacing:.04em; margin:6px 0 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--ink) }
.product-desc { font-size:13px; line-height:1.75; min-height:3.5em; color:var(--muted); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; margin-bottom:12px }
.product-footer { margin-top:auto; border-top:1px solid var(--rule); padding-top:10px }
.product-price { color:var(--seal); font-size:19px; font-weight:600; line-height:1.3; font-variant-numeric:tabular-nums; overflow-wrap:anywhere }
.product-price small { font-size:14px; margin-right:2px }
.product-seller { color:var(--muted); font-size:13px; gap:4px; min-width:0; overflow-wrap:anywhere }
.product-seller .el-icon { display:none }
.seller-phone { display:none }
.compact { grid-template-columns:minmax(0,1fr); gap:0; border-top:1px solid var(--rule) }
.compact .product-card { display:grid; grid-template-columns:clamp(200px,24%,260px) 1fr; gap:32px; align-items:center; padding:24px 0; border-bottom:1px solid var(--rule) }
.compact .product-info { padding:0 }
.compact .product-desc { min-height:0 }
.compact .seller-phone { display:inline; margin-left:10px; padding-left:10px; border-left:1px solid var(--rule) }
.empty-state { grid-column:1/-1; text-align:center; font-size:15px; line-height:2; color:var(--muted); padding:64px 0 }
.empty-icon { width:52px; margin:0 auto 12px; opacity:.5 }
.empty-state .filter-tab { margin-top:12px; color:var(--ink); text-decoration:underline; text-underline-offset:5px }
.pagination-wrapper { justify-content:center; margin-top:48px; --el-fill-color-blank:transparent }
.pagination-wrapper :deep(.el-pagination) { flex-wrap:wrap; justify-content:center; row-gap:12px }
.image-actions { flex-wrap:wrap }
.product-image-upload { min-width:0 }
@media(hover:hover) {
  .product-card:hover .product-image img { transform:scale(1.05); filter:saturate(1) }
  .product-card:hover .product-name { color:var(--seal) }
}
@container(max-width:1024px) {
  .products-grid:not(.compact) { grid-template-columns:repeat(3,minmax(0,1fr)); gap:36px 20px }
}
@container(max-width:730px) {
  .products-grid:not(.compact) { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .filter-search { order:4; width:100% }
  .compact .product-card { grid-template-columns:38% 1fr; gap:16px; padding:18px 0 }
  .compact .seller-phone { display:none }
  .pagination-wrapper :deep(.el-pagination__jump) { display:none }
}
@container(max-width:510px) {
  .page-header { padding:6px 0 16px }
  .page-title { font-size:28px }
  .filter-section { gap:10px 18px; margin-bottom:24px }
  .filter-tabs { gap:20px }
  .filter-tab { font-size:14px }
  .publish { width:100%; order:5 }
  .products-grid:not(.compact) { gap:28px 14px }
  .product-info { padding-top:10px }
  .product-name { font-size:16px; margin-top:4px }
  .product-meta,.product-seller { font-size:11px }
  .product-desc { display:none }
  .product-footer { padding-top:8px; flex-wrap:wrap; gap:2px 6px }
  .product-price { font-size:16px }
  .product-price small { font-size:12px }
  .compact .product-footer { margin-top:5px; padding-top:7px }
}
@keyframes openMarket { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
@media(prefers-reduced-motion:no-preference) {
  .product-card { animation:openMarket .7s var(--ease-soft) var(--delay) backwards }
}
@media(prefers-reduced-motion:reduce) {
  .market-page * { transition:none }
  .product-card:hover .product-image img { transform:none }
}
</style>
