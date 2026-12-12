<template>
  <div class="market-page">
    <!-- 页面标题区 -->
    <div class="page-header">
      <div class="header-content">
        <h1 class="page-title">助农商城<span class="ink-seal" aria-hidden="true">物产</span></h1>
        <p class="page-subtitle">从田间鲜果到工坊手作，找一份合心意的好物。</p>
      </div>
      <div class="field-art" aria-hidden="true">
        <svg viewBox="0 0 420 110" fill="none" stroke="currentColor" stroke-width="1.1">
          <circle cx="279" cy="39" r="23" fill="#ce6b42" opacity=".62" stroke="none"/>
          <path fill="#a5c0ac" stroke="none" opacity=".44" d="M23 97Q80 93 126 70T205 68Q254 85 302 49T430 17V110H10Z"/>
          <path fill="#689580" stroke="none" opacity=".35" d="M110 106Q128 82 177 87Q235 88 285 61T427 56V110H100Z"/>
          <path v-for="i in 8" :key="i" :d="'M'+(16*i)+' 112Q'+(39+18*i)+' '+(62-i*2)+' 220 '+(86+3*i)+'T430 '+(45+6*i)" opacity=".62"/>
          <path d="M194 43q9 -2 13 4q1 -7 10 -9m-40 -7q7 -2 10 3q1 -5 7 -6m41 2q5 -1 8 3q1 -6 6 -6" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </div>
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
          size="large"
          class="search-input"
          @keyup.enter="handleSearch"
          clearable
          @clear="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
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
          <span class="open-detail" aria-hidden="true"><el-icon><TopRight /></el-icon></span>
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
              <span v-if="product.ownPhone" class="seller-phone"> · {{ product.ownPhone }}</span>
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

import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { Plus, Grid, List, TopRight, User } from '@element-plus/icons-vue'
import { getProducts, publishProduct } from '@/api/product'
import { LOCAL_PRODUCT_IMAGES } from '@/config/localImages'

const router = useRouter()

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
const loadProducts = async () => {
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

onMounted(() => {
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
  --pine: #104c40;
  --rule: #deded2;
  --red: #b94931;
  --el-color-primary: var(--pine);
  --el-color-primary-light-3: #266854;
  --el-color-primary-light-9: #eff4ed;
  --el-color-primary-dark-2: #103c34;
  container-type: inline-size;
  min-width: 0;
  color: #233f34;
}
.page-header {
  position: relative;
  display: flex;
  align-items: center;
  padding: 12px 0 27px;
  border-bottom: 1px solid var(--rule);
  margin-bottom: 26px;
}
.header-content { position: relative; z-index: 1 }
.page-title { display: flex; align-items: center; gap: 15px; font: 700 36px/1.3 var(--font-serif); color: var(--pine); letter-spacing: .07em }
.ink-seal { color: var(--red); font: 600 12px/1 var(--font-serif); letter-spacing: 2px; border: 1px solid; padding: 4px 3px 2px; border-radius: 4px 3px 4px 2px; writing-mode: vertical-rl; transform: rotate(4deg) }
.page-subtitle { margin-top: 10px; font-size: 15px; line-height: 1.7; color: #69766a }
.field-art { position:absolute; width: min(420px,45%); right:0; bottom:0; color:#487f65; mask-image:linear-gradient(90deg, transparent,#000 30%,#000 93%,transparent) }
.field-art svg { width: 100%; display:block }
.filter-section,.filter-tabs,.filter-search,.switch-layout,.product-meta,.product-footer,.product-seller,.pagination-wrapper {
  display: flex;
  align-items: center;
}
.filter-section { flex-wrap:wrap; gap:14px; margin-bottom: 26px }
.filter-tabs { margin-right:auto; gap:6px }
.filter-tab,.switch-layout button { cursor:pointer; border:0; background:none; color:#566a5c; font-size:14px; border-radius:24px; line-height:40px; padding:0 21px; transition:color .22s, background .22s }
.filter-tab:hover,.switch-layout button:hover { background: #ebefe5; color: var(--pine) }
.filter-tab.active { background:var(--pine); color:#fff; font-weight:600 }
.filter-search { width:min(336px,38%); background:#fffc; border:1px solid #d5dbd0; border-radius:25px; padding:2px 4px 2px 0 }
.filter-search:focus-within { border-color: #5e927b; box-shadow:0 0 0 3px #598e7217 }
.search-input { flex:1; min-width:0 }
.search-input :deep(.el-input__wrapper) { background:none; box-shadow:none; padding-right:8px; min-height:36px; height:36px }
.filter-search .el-button,.publish { height:34px; padding:0 19px; border-radius:24px; font-weight:500 }
.publish { height:40px; background:#fff8; color:var(--pine) }
.switch-layout { padding:2px; background:#e9ece3; border-radius:22px }
.switch-layout button { padding:0; display:grid; place-items:center; width:37px; height:36px; font-size:17px }
.switch-layout button[aria-pressed=true] { background:#fff; color:var(--pine); box-shadow:0 1px 6px #15312110 }
.products-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:28px 22px; min-height:300px; align-content:start }
.product-card { display:flex; flex-direction:column; min-width:0; background:#fffef9; border-radius:16px; overflow:hidden; border:1px solid var(--rule); cursor:pointer; transition:transform .35s, box-shadow .35s,border-color .35s }
.product-card:focus-visible { outline:2px solid var(--pine); outline-offset:3px }
.product-image { position:relative; aspect-ratio:1.58; overflow:hidden; isolation:isolate; background:#f0efe6; flex-shrink:0 }
.product-image img { display:block; width:100%; height:100%; position:absolute; object-fit:cover; filter:saturate(.85); transition: transform .75s cubic-bezier(.22,.59,.24,.97),filter .4s }
.product-image img.fallback,.image-placeholder { object-fit:contain; width:24%; height:100%; margin:0 38%; color:#799380; opacity:.6 }
.image-placeholder { display:grid; align-items:center }
.open-detail,.product-status { position:absolute; top:14px; background:#fffef6f2; color:var(--pine); border-radius:30px }
.open-detail { display:grid; place-items:center; right:14px; width:34px; height:34px; opacity:0; transform:translate(-6px,6px); transition:opacity .26s,transform .3s }
.product-status { left:14px; font-size:12px; padding:4px 10px }
.product-info { padding:18px 20px; display:flex; flex-direction:column; flex:1; min-width:0 }
.product-meta,.product-footer { gap:8px; justify-content:space-between }
.product-meta { color:#718077; font-size:12px }
.product-tag { color:#3b6950; font-weight:500; letter-spacing:.12em; display:inline-flex; align-items:center; gap:6px }
.product-tag:before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor }
.product-tag.demand { color:#a2592c }
.product-name { font:700 20px/1.5 var(--font-serif); margin:8px 0 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#163e33 }
.product-desc { font-size:13px; line-height:1.7; min-height:3.4em; color:#69736b; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; margin-bottom:16px }
.product-footer { margin-top:auto; border-top:1px solid #e9e9df; padding-top:14px }
.product-price { color:var(--red); font:600 23px/1.25 Georgia,serif; font-variant-numeric:tabular-nums; overflow-wrap:anywhere }
.product-price small { font-size:15px; margin-right:3px }
.product-seller { color:#64756b; font-size:12px; gap:4px; min-width:0; overflow-wrap:anywhere }
.seller-phone { display:none }
.compact { grid-template-columns:minmax(0,1fr); gap:16px }
.compact .product-card { display:grid; grid-template-columns:clamp(260px,28%,306px) 1fr; align-items:center }
.compact .product-image { border-radius:12px; margin-left:12px }
.compact .product-info { padding:20px 27px }
.compact .product-desc { min-height:0 }
.compact .seller-phone { display:inline }
.empty-state { grid-column:1/-1; text-align:center; font-size:15px; line-height:2; color:#75877b; padding:64px 0 }
.empty-icon { width:58px; margin:0 auto 12px; opacity:.58 }
.empty-state .filter-tab { background:#e6efe5; margin-top:16px; color:var(--pine) }
.pagination-wrapper { justify-content:center; margin-top:36px; --el-fill-color-blank:transparent }
.pagination-wrapper :deep(.el-pagination) { flex-wrap:wrap; justify-content:center; row-gap:12px }
.image-actions { flex-wrap:wrap }
.product-image-upload { min-width:0 }
@media(hover:hover) {
  .product-card:hover { transform: translateY(-4px); box-shadow:0 14px 28px -12px #264c3729; border-color:#bacbbd }
  .product-card:hover .product-image img { transform:scale(1.055); filter:saturate(.98) }
  .product-card:hover .open-detail { opacity:1; transform:translate(0) }
}
@container(max-width:1024px) {
  .products-grid:not(.compact) { grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px 16px }
  .filter-tab { padding-inline:17px }
  .product-info { padding:16px }
}
@container(max-width:730px) {
  .field-art { width:33% }
  .products-grid:not(.compact) { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .filter-search { order:4; width:100% }
  .compact .product-card { grid-template-columns:36% 1fr }
  .compact .product-info { padding:15px }
  .compact .seller-phone { display:none }
  .pagination-wrapper :deep(.el-pagination__jump) { display:none }
}
@container(max-width:510px) {
  .field-art { width:42%; top:0; bottom:auto }
  .page-header { padding:7px 0 19px; margin-bottom:18px }
  .page-title { font-size:28px; gap:10px }
  .ink-seal { font-size:10px }
  .header-content .page-subtitle { font-size:13px; margin-top:12px }
  .filter-section { gap:12px 6px; margin-bottom:18px }
  .filter-tabs { gap:2px }
  .filter-tab { line-height:36px; padding-inline:14px; font-size:14px }
  .publish { width:100%; order:5 }
  .switch-layout button { width:33px; height:32px }
  .products-grid:not(.compact) { gap:15px 10px }
  .product-info { padding:12px }
  .product-name { font-size:16px; margin-top:6px }
  .product-meta,.product-seller { font-size:11px }
  .product-desc { font-size:12px; margin-bottom:12px }
  .product-footer { padding-top:10px; flex-wrap:wrap; gap:4px }
  .product-price { font-size:18px }
  .product-price small { font-size:13px }
  .product-card { border-radius:12px }
  .compact .product-info { padding:12px }
  .compact .product-image { margin-left:8px; border-radius:7px }
  .compact .product-desc { display:none }
  .compact .product-footer { margin-top:5px; padding-top:7px }
}
@container(max-width:335px) {
  .product-info { padding:10px 8px }
  .filter-tab { padding-inline:11px }
  .product-seller .el-icon { display:none }
}
@keyframes openMarket { from { opacity:0; transform:translateY(11px) } to { opacity:1; transform:translateY(0) } }
@media(prefers-reduced-motion:no-preference) {
  .product-card { animation:openMarket .48s cubic-bezier(.2,.74,.29,1) var(--delay) backwards }
  .field-art { animation:openMarket .85s ease-out backwards }
}
@media(prefers-reduced-motion:reduce) {
  .market-page * { transition:none }
  .product-card:hover,.product-card:hover .product-image img { transform:none }
}
</style>
