<template>
  <div v-loading="loading" class="product-detail-page">
    <div v-if="product" class="detail-container">
      <!-- 返回按钮 -->
      <div class="back-section">
        <el-button text :icon="ArrowLeft" @click="goBack">返回列表</el-button>

        <el-button v-if="isBuyer" @click="router.push('/buyer/cart')">购物车</el-button>

      </div>

      <!-- 商品详情主体 -->
      <div class="detail-main">
        <!-- 左侧图片区 -->
        <div class="image-section">
          <div class="main-image">
            <button v-if="product.picPath && !imageFailed" class="zoom" @click="previewOpen=true" aria-label="查看商品原图">
              <img :src="product.picPath" :alt="product.title" @error="imageFailed=true"/>
              <span><el-icon><ZoomIn /></el-icon>查看原图</span>
            </button>
            <div v-else class="missing-image"><img src="/seal.svg" alt="" width="64"/>暂无图片</div>
            <el-image-viewer v-if="previewOpen" :url-list="[product.picPath]" teleported hide-on-click-modal @close="previewOpen=false"/>
            <div v-if="product.stock <= 0" class="out-of-stock-badge">缺货</div>
          </div>
        </div>

        <!-- 右侧信息区 -->
        <div class="info-section">
          <div class="product-badges">
            <span class="badge-type" :class="product.type === 'goods' ? 'supply' : 'demand'">
              {{ product.type === 'goods' ? '货源供应' : '求购需求' }}
            </span>
            <span class="badge-status" :class="getStatusClass(product.orderStatus)">
              {{ getStatusText(product.orderStatus) }}
            </span>
          </div>

          <h1 class="product-name">{{ product.title }}</h1>
          <div class="product-meta">
            <span>编号 {{ product.productId }}</span>
            <span>{{ formatTime(product.createTime) }} 发布</span>
          </div>
          <div class="price-section" v-if="product.type === 'goods'">
            <span class="price-label">价格</span>
            <span class="price-value">¥{{ product.price }}</span>
            <span class="price-unit">/ {{ (demo && linkedSample(product)?.saleUnit) || 'kg' }}</span>
          </div>

          <div class="price-section" v-else>
            <span class="price-label">预算</span>
            <span class="price-value">{{ product.price ? '¥' + product.price : '面议' }}</span>
          </div>

          <div class="divider"></div>

          <div class="description-section">
            <h3 class="section-title">{{ product.type === 'goods' ? '商品描述' : '需求描述' }}</h3>
            <p class="description">{{ product.content }}</p>
          </div>

          <LabelSummary v-if="product.type==='goods'" :product="product" :owner="isOwner && userStore.role === 'farmer'"/>
          <div class="action-section" v-if="product.type === 'goods' && product.orderStatus !== 2 && isBuyer">
            <div class="quantity-selector">
              <span class="quantity-label">数量</span>
              <el-input-number
                v-model="quantity"
                :min="1"
                :step-strictly="true"
                size="large"
              />
            </div>
            <div class="action-buttons">
              <el-button
                type="primary"
                size="large"
                :disabled="!validQuantity"
                :loading="adding"
                @click="addToCart"
              >
                <el-icon><ShoppingCart /></el-icon>
                加入购物车
              </el-button>
              <el-button
                type="success"
                size="large"
                :disabled="!validQuantity || adding"
                @click="buyNow"
              >
                立即购买
              </el-button>
            </div>
          </div>

          <div class="action-section" v-else-if="product.type === 'goods' && product.orderStatus !== 2 && !isBuyer">
            <div class="non-buyer-tip">在顶部切换至买家，即可体验模拟购买。</div>
          </div>

          <div class="action-section" v-else-if="product.type === 'demand'">
            <template v-if="isOwner">
              <div class="non-buyer-tip">这是您自己发布的求购信息。</div>
            </template>
            <el-button v-else type="primary" size="large" :loading="contacting" @click="contactSeller">
              <el-icon><ChatLineSquare /></el-icon>
              联系发布方
            </el-button>
          </div>

          <div class="seller-section">
            <div class="seller-info">
              <span class="seller-label">发布方</span>
              <span class="seller-name">{{ product.ownName || '农户' }}</span>
              <span v-if="product.ownPhone" class="seller-phone">{{ product.ownPhone }}</span>
            </div>
            <el-button v-if="!isOwner && product.type==='goods'" type="primary" link :loading="contacting" @click="contactSeller">联系卖家</el-button>
            <span v-if="isOwner" class="seller-self">我发布的</span>
          </div>
        </div>
      </div>

      <!-- 商品详情/评价标签页 -->
      <div class="detail-tabs">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="商品详情" name="detail">
            <div class="tab-content">
              <div class="detail-item">
                <h4>{{ product.type === 'goods' ? '商品名称' : '需求标题' }}</h4>
                <p>{{ product.title }}</p>
              </div>
              <div class="detail-item">
                <h4>{{ product.type === 'goods' ? '商品描述' : '需求描述' }}</h4>
                <p>{{ product.content }}</p>
              </div>
              <div class="detail-item">
                <h4>价格</h4>
                <p>{{ product.type === 'goods' ? `¥${product.price} / ${(demo && linkedSample(product)?.saleUnit) || 'kg'}` : (product.price ? `¥${product.price} / ${(demo && linkedSample(product)?.saleUnit) || 'kg'}` : '面议') }}</p>
              </div>
              <div class="detail-item">
                <h4>类型</h4>
                <p>{{ product.type === 'goods' ? '货源供应' : '求购需求' }}</p>
              </div>
              <div class="detail-item">
                <h4>交易状态</h4>
                <p>{{ getStatusText(product.orderStatus) }}</p>
              </div>
              <div class="detail-item">
                <h4>发布方</h4>
                <p>
                  {{ product.ownName || '未知' }}
                  <span v-if="product.ownPhone" class="detail-phone">（电话：{{ product.ownPhone }}）</span>
                </p>
              </div>
              <div class="detail-item">
                <h4>发布时间</h4>
                <p>{{ formatTime(product.createTime) }}</p>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 加载失败或不存在 -->
    <div v-else-if="!loading" class="not-found">
      <div class="not-found-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12" y2="16"/>
        </svg>
      </div>
      <h2>商品不存在</h2>
      <el-button type="primary" @click="goBack">返回列表</el-button>

        <el-button v-if="isBuyer" @click="router.push('/buyer/cart')">购物车</el-button>
        <DemoRoles/>
    </div>
  </div>
</template>

<script setup>
import { linkedSample } from '@/data/ichPortalData'
import LabelSummary from '@/components/LabelSummary.vue'
import DemoRoles from '@/components/DemoRoles.vue'
const demo = import.meta.env.MODE==='demo'
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, ShoppingCart, ChatLineSquare, ZoomIn } from '@element-plus/icons-vue'
import { getProductDetail, contactSeller as contactSellerApi } from '@/api/product'
import { addToCart as addCartItem } from '@/api/cart'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loading = ref(false)
const product = ref(null)
const quantity = ref(1)
const validQuantity = computed(() => Number.isSafeInteger(quantity.value) && quantity.value > 0)
const adding = ref(false)
const activeTab = ref('detail')
const contacting = ref(false)
const imageFailed = ref(false)
const previewOpen = ref(false)

// 仅买家可购买/加购物车；农户等角色不展示购买入口
const isBuyer = computed(() => userStore.role === 'buyer')

// 是否为当前用户自己发布的信息（发布方 ownName 存真实姓名）：禁止联系自己
const isOwner = computed(() => {
  if (!product.value || !userStore.userInfo) return false
  const me = userStore.userInfo
  return product.value.ownName === me.realName || product.value.ownName === me.userName
})

onMounted(() => {
  loadProductDetail()
})

const loadProductDetail = async () => {
  const id = route.params.id

  if (!id) {
    ElMessage.error('商品ID不存在')
    goBack()
    return
  }

  loading.value = true
  try {
    const res = await getProductDetail(id)
    product.value = res.data
  } catch (error) {
    console.error('加载商品详情失败:', error)
    ElMessage.error('加载商品详情失败')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  // 返回来源页。此前用 router.push 固定跳「市场页」，会与市场页自身的 router.back()
  // 互相追加历史记录，造成「市场 ↔ 商品详情」来回跳转的死循环。
  // 改为回退到来源页（pop 当前详情页）；仅当无历史（直接打开/刷新进入）时才兜底跳到角色对应市场。
  if (window.history.state?.back) {
    router.back()
  } else {
    router.replace(userStore.role === 'buyer' ? '/buyer/market' : '/market')
  }
}

const addToCart = async () => {
  if (!validQuantity.value || adding.value) return
  if (!userStore.isLoggedIn()) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  if (!isBuyer.value) {
    ElMessage.warning('仅买家账号可加入购物车')
    return
  }

  if (!product.value) {
    ElMessage.warning('商品信息未加载')
    return
  }

  if (product.value.orderStatus === 2) {
    ElMessage.warning('该商品已完成交易，无法加入购物车')
    return
  }

  if (product.value.type !== 'goods') {
    ElMessage.warning('求购信息无法加入购物车')
    return
  }

  if (!product.value.productId) {
    ElMessage.warning('商品ID无效')
    return
  }

  try {
    adding.value = true
    await addCartItem({
      orderId: product.value.productId,
      count: quantity.value
    })
    ElMessage.success('已加入购物车')
  } catch (error) {
    console.error('加入购物车失败:', error)
    ElMessage.error(error.message || '加入购物车失败')
  } finally {
    adding.value = false
  }
}

const buyNow = async () => {
  if (!validQuantity.value || adding.value) return
  if (!userStore.isLoggedIn()) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }

  if (!isBuyer.value) {
    ElMessage.warning('仅买家账号可购买')
    return
  }

  if (!product.value) {
    ElMessage.warning('商品信息未加载')
    return
  }

  if (product.value.orderStatus === 2) {
    ElMessage.warning('该商品已完成交易')
    return
  }

  if (product.value.type !== 'goods') {
    ElMessage.warning('求购信息无法直接购买')
    return
  }

  if (!product.value.productId) {
    ElMessage.warning('商品ID无效')
    return
  }

  // 立即购买：直接进入结算页走「直接购买」(purchaseType=2)，不再先加入购物车
  // Checkout.vue 从 route.query.items(JSON) 读取待结算商品，提交时 createOrder({purchaseType:2,...})
  const item = {
    orderId: product.value.productId,
    productId: product.value.productId,
    title: product.value.title,
    content: product.value.content,
    price: product.value.price,
    count: quantity.value,
    picPath: product.value.picPath
  }
  router.push({
    path: '/buyer/checkout',
    query: { items: JSON.stringify([item]) }
  })
}

const contactSeller = async () => {
  if (!userStore.isLoggedIn()) {
    ElMessage.warning('请先登录')
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  if (!product.value) return
  // 询问留言（选填），确认后通过站内通知把联系方式发给发布方
  let message = ''
  try {
    const { value } = await ElMessageBox.prompt(
      '确认后系统会把您的姓名和电话通过通知发给发布方，对方会主动与您联系。可附留言（选填）：',
      product.value.type === 'demand' ? '联系发布方' : '联系卖家',
      {
        confirmButtonText: '发送联系请求',
        cancelButtonText: '取消',
        inputPlaceholder: '留言（选填，如：想了解规格/物流/供货量等）',
        inputType: 'textarea',
        inputValue: ''
      }
    )
    message = (value || '').trim()
  } catch (e) {
    return // 用户取消
  }

  contacting.value = true
  try {
    await contactSellerApi(product.value.productId, message)
    ElMessage.success('已通知发布方，请保持电话畅通')
  } catch (error) {
    ElMessage.error(error?.response?.data?.message || error?.message || '发送联系请求失败')
  } finally {
    contacting.value = false
  }
}


const getStatusText = (status) => {
  const statusMap = {
    0: '待交易',
    1: '交易中',
    2: '已完成'
  }
  return statusMap[status] || '未知'
}

const getStatusClass = (status) => {
  const classMap = {
    0: 'pending',
    1: 'trading',
    2: 'completed'
  }
  return classMap[status] || ''
}

const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
.product-detail-page {
  --el-color-primary:var(--pine);
  --el-color-primary-light-3:#357360;
  --el-color-primary-dark-2:#113c31;
  --el-color-primary-light-9:#eff4ed;
  color:var(--text);
  min-height:50vh;
  overflow-wrap:anywhere;
}
.back-section,.product-badges,.price-section,.product-meta,.seller-section,.seller-info,.action-buttons,.quantity-selector {
  display:flex; align-items:center; gap:12px;
}
.back-section { justify-content:space-between; margin-bottom:24px; padding-bottom:16px; border-bottom:1px solid var(--rule) }
.back-section .el-button { color:var(--ink); letter-spacing:.06em }
.back-section .el-button:first-child { margin-left:-12px }
.detail-main { display:grid; grid-template-columns:minmax(0, .93fr) minmax(0,1fr); gap:clamp(32px,5vw,86px); align-items:start }
.main-image { position:relative; width:100%; aspect-ratio:1; background:#efe9dd; overflow:hidden }
.zoom { background:none; border:none; position:relative; display:block; width:100%; height:100%; cursor:zoom-in; overflow:hidden }
.zoom img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; transition:transform 1.3s var(--ease-soft) }
.zoom:hover img { transform:scale(1.03) }
.zoom span,.out-of-stock-badge { position:absolute; bottom:16px; right:16px; display:inline-flex; align-items:center; gap:6px; background:var(--paper); color:var(--ink); border-radius:2px; padding:6px 12px; font-size:13px; letter-spacing:.06em; opacity:0; transition:opacity .4s }
.zoom:hover span,.zoom:focus-visible span,.out-of-stock-badge { opacity:1 }
.out-of-stock-badge { right:auto; bottom:auto; top:22px; left:22px; color:#a6432b }
.missing-image { color:#809086; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; gap:12px; font-size:14px }
.missing-image img { opacity:.6 }
.info-section { padding-top:8px; min-width:0 }
.product-badges { font-size:13px; letter-spacing:.12em; color:var(--muted); gap:0 }
.badge-type { color:var(--pine) }
.badge-type.demand { color:var(--seal) }
.badge-status:before { content:''; display:inline-block; width:1px; height:11px; margin:0 12px; vertical-align:-1px; background:var(--rule-strong) }
.product-name { margin:14px 0 10px; font:700 clamp(28px,2.8vw,40px)/1.35 var(--font-serif); color:var(--ink); letter-spacing:.06em }
.product-meta { font-size:13px; color:var(--muted); flex-wrap:wrap; gap:6px 18px }
.price-section { margin-top:24px; justify-content:flex-start; gap:6px; align-items:baseline }
.price-label { font-size:14px; color:#69786c; margin-right:10px }
.price-value { font:600 34px/1.3 var(--font-serif); color:var(--seal); font-variant-numeric:tabular-nums }
.price-unit { font-size:15px; color:#69786c }
.divider { height:1px; background:var(--rule); margin:20px 0 }
.section-title { color:var(--ink); font:600 18px/1.4 var(--font-serif); letter-spacing:.12em }
.description { margin:9px 0 20px; font-size:15px; line-height:1.85; color:#53675c; white-space:pre-line }
.action-section { margin:24px 0 }
.quantity-label,.non-buyer-tip { color:#64776b; font-size:14px; line-height:1.7 }
.quantity-selector { margin-bottom:18px }
.action-buttons .el-button { flex:1; margin:0; min-height:46px; font-size:15px; letter-spacing:.03em }
.action-section .el-button { border-radius:2px; letter-spacing:.1em }
.action-buttons .el-button:first-child { background:transparent; color:var(--pine) }
.action-buttons .el-button:last-child { background:var(--pine); border-color:var(--pine) }
.seller-section { justify-content:space-between; border-top:1px solid var(--rule); padding-top:20px; flex-wrap:wrap; font-size:14px }
.seller-info { flex-wrap:wrap; gap:8px }
.seller-label,.seller-self,.seller-phone { color:#64776b; font-size:13px }
.seller-name { font-weight:600 }
.detail-tabs { margin-top:42px }
.detail-tabs :deep(.el-tabs__nav-wrap::after) { height:1px; background:var(--rule) }
.detail-tabs :deep(.el-tabs__item) { font:600 20px/1.6 var(--font-serif); letter-spacing:.1em; padding-bottom:10px; color:var(--ink) }
.tab-content { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:52px }
.detail-item { display:grid; grid-template-columns:84px 1fr; gap:10px; padding:17px 0; border-bottom:1px solid #e7e4d9; font-size:14px; line-height:1.8 }
.detail-item h4 { font-weight:500; color:#69786c }
.not-found { margin:70px auto; text-align:center; display:grid; justify-items:center; gap:20px }
.not-found-icon { width:52px; color:#799180 }
@media(max-width:830px) {
  .detail-main { grid-template-columns:minmax(0,1fr); gap:20px }
  .image-section { width:min(100%,480px); margin:auto }
  .tab-content { grid-template-columns:1fr }
  .back-section { margin-bottom:16px; padding-bottom:12px }
  .price-section { margin-top:15px }
  .product-name { margin-top:12px }
  .action-buttons .el-button { padding-inline:9px; font-size:14px }
  .detail-tabs { margin-top:32px }
}
@media(hover:hover) {
  .zoom:hover span { transform:translateY(-3px) }
  .action-buttons .el-button:first-child:hover { background:var(--ink); color:var(--paper) }
}
@keyframes productAppear { from { opacity:0; transform:translateY(11px) } to { opacity:1; transform:none } }
@media(prefers-reduced-motion:no-preference) {
  .image-section { animation:productAppear .48s ease-out backwards }
  .info-section { animation:productAppear .55s ease-out .08s backwards }
  .detail-tabs { animation:productAppear .55s ease-out .12s backwards }
}
@media(prefers-reduced-motion:reduce) { .zoom span { transition:none } }
</style>
