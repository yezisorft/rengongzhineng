<template>
  <div class="main-layout">
    <AppHeader :menu-open="menuOpen" @toggle-menu="menuOpen = !menuOpen" />
    <button class="shade" v-if="menuOpen" aria-label="关闭工作台菜单" @click="menuOpen = false"></button>
    <div class="layout-container">
      <AppSidebar id="role-nav" :class="{ 'mobile-open': menuOpen }"
        :title="sidebarTitle"
        :menu-items="menuItems"
        @toggle-collapse="handleCollapse"
      />
      <main class="layout-main" :class="{ 'expanded': isCollapsed }">
        <div class="main-content">
          <router-view v-slot="{ Component, route }">
            <component :is="Component" :key="route.path" />
          </router-view>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import AppSidebar from './components/AppSidebar.vue'

const props = defineProps({
  sidebarTitle: {
    type: String,
    default: '工作台'
  },
  menuItems: {
    type: Array,
    default: () => []
  }
})

const route = useRoute()
const isCollapsed = ref(false)
const menuOpen = ref(false)
const closeMenu = () => { menuOpen.value = false }
const onKey = event => { if (event.key === 'Escape') closeMenu() }
watch(() => route.fullPath, closeMenu)
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const handleCollapse = (collapsed) => {
  isCollapsed.value = collapsed
}
</script>

<style scoped>
.main-layout {
  min-height: 100vh;
  background: var(--color-bg-secondary, #f7f5f0);
}

.layout-container {
  display: flex;
  padding-top: var(--header-height, 64px);
}

.layout-main {
  flex: 1;
  margin-left: var(--sidebar-width, 240px);
  transition: margin-left var(--transition-base, 250ms ease);
  min-height: calc(100vh - var(--header-height, 64px));
}

.layout-main.expanded {
  margin-left: var(--sidebar-collapsed-width, 64px);
}

.main-content {
  padding: var(--spacing-6, 24px);
  max-width: 1440px;
  margin: 0 auto;
}

/* ===== 页面切换动画 ===== */
.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--transition-base, 250ms ease);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ===== 响应式 ===== */
@media (max-width: 768px) {
  .layout-main {
    margin-left: 0;
  }

  .main-content {
    padding: var(--spacing-4, 16px);
  }
}

.layout-main,.main-content{min-width:0}
.main-content{padding-bottom:96px}
.main-content :deep(.el-pagination){flex-wrap:wrap;row-gap:10px;max-width:100%}
.main-content :deep(.pagination),.main-content :deep(.pagination-wrapper){max-width:100%;overflow:auto;flex-wrap:wrap}
.main-content :deep(.header),.main-content :deep(.header-tools),.main-content :deep(.page-header){flex-wrap:wrap;gap:12px}
.main-content :deep(.market-page){padding-inline:0}
.main-content :deep(.content-grid)>*,.main-content :deep(.stats-grid)>*{min-width:0}
.shade{display:none}
@media(max-width:1000px){
 .main-layout .layout-main,.main-layout .layout-main.expanded{margin-left:0;width:100%}
 #role-nav{display:none}
 #role-nav.mobile-open{display:flex}
 .shade{display:block;position:fixed;inset:var(--header-height,64px) 0 0;background:#142a2052;border:0;z-index:1019}
}
@media(max-width:700px){
 .main-content :deep(.el-radio-group){flex-wrap:wrap;row-gap:8px}
 .main-content :deep(.el-radio-button__inner){padding:9px 12px}
 .main-content :deep(.el-table-fixed-column--right){position:static!important;box-shadow:none}
 .main-content :deep(.el-table-fixed-column--right)::before{display:none}
 .main-content :deep(.el-pagination__jump){margin:0}
 .main-content :deep(.el-pagination .el-select){width:100px}
 .main-content :deep(.header-tools){display:flex;justify-content:start}
 .main-content :deep(.header-tools>*),.main-content :deep(.filter-bar>*),.main-content :deep(.el-input){max-width:100%}
 .main-content :deep(.quick-actions){grid-template-columns:repeat(2,minmax(0,1fr))}
 .main-content :deep(.content-grid){grid-template-columns:minmax(0,1fr)}
 .main-content :deep(.card-header){flex-wrap:wrap;gap:8px}
 .main-content :deep(.card-header>*),.main-content :deep(.stat-content){min-width:0}
}
</style>
