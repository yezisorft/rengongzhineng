<template>
  <div id="app">
    <PortalHeader v-if="publicPages.includes($route.name)" />
    <router-view v-slot="{ Component, route }">
      <Transition name="sheet" :css="publicPages.includes(route.name)">
        <component :is="Component" :key="publicPages.includes(route.name) ? route.path : route.matched[0]?.path" />
      </Transition>
    </router-view>
    <AiExpertWidget />
    <AgentWidget />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import PortalHeader from '@/components/PortalHeader.vue'
import { useUserStore } from '@/stores/user'
import { getUserInfo } from '@/api/user'
import AgentWidget from '@/components/AgentWidget.vue'
import AiExpertWidget from '@/components/AiExpertWidget.vue'

const publicPages = ['PortalHome', 'Home', 'IchFoods', 'Market', 'ProductList', 'ProductDetail',
  'ExpertHelp', 'ExpertDetail', 'KnowledgeList', 'KnowledgeDetail']
const userStore = useUserStore()

// 应用启动时验证 token 有效性
onMounted(async () => {
  const token = localStorage.getItem('token')

  if (token) {
    try {
      // 验证 token 是否有效
      await getUserInfo()
    } catch (error) {
      // token 无效，清除登录状态
      console.log('Token 已失效，清除登录状态')
      userStore.logout()
    }
  }
})
</script>

<style>


* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --page-width: min(1200px, calc(100% - 96px));
  --color-primary: #2D5A3D;
  --color-primary-dark: #1F4229;
  --color-gold: #C9A661;
  --color-bg: #fbf9f3;
  --color-text: #1F2923;
  --color-text-light: #6B7280;
  --font-serif: 'Songti SC','STSong','Noto Serif SC','Source Han Serif SC','SimSun',serif;
  --ink: #123f34;
  --pine: #104c40;
  --paper: #fbf9f3;
  --seal: #b94931;
  --ease-out: cubic-bezier(.18,.78,.24,1);
  --font-sans: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

body {
  font-family: var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  min-height: 100vh;
  background-color: var(--color-bg);
}

/* 全局链接样式 */
a {
  color: inherit;
  text-decoration: none;
}

/* 全局按钮重置 */
button {
  font-family: inherit;
  font-size: inherit;
}

/* Element Plus 样式覆盖 */
.el-dropdown-menu__item {
  font-family: var(--font-sans);
}

@media (max-width: 1000px) { :root { --page-width: calc(100% - 56px) } }
@media (max-width: 760px) { :root { --page-width: calc(100% - 36px) } }
html { scroll-padding-top: 96px }
#app .site-header + :is(.product-page, .market-page, .expert-help-page, .product-detail-page, .knowledge-list-page, .expert-detail-page, .knowledge-detail-page) {
  max-width: none;
  width: var(--page-width);
  margin: auto;
  padding: 32px 0 80px;
}
#app .site-header + :is(.product-page, .market-page, .expert-help-page, .knowledge-list-page) .page-title {
  color:#1b3e2c; font:700 clamp(27px,3vw,36px)/1.3 var(--font-serif);
}
#app .site-header + :is(.product-page, .market-page, .expert-help-page, .knowledge-list-page) .page-subtitle {
  font-size:15px;line-height:1.7;
}
#app .site-header + :is(.product-page, .market-page, .expert-help-page, .knowledge-list-page) .page-header {
  margin:0 0 28px;
}
#app .site-header + :is(.expert-detail-page, .knowledge-detail-page) .container{padding:0;max-width:none}
@media(max-width:760px){
  #app .site-header + :is(.product-page, .market-page, .expert-help-page, .product-detail-page, .knowledge-list-page, .expert-detail-page, .knowledge-detail-page) { padding-top:22px }
  .el-dialog { max-width:94vw }
}

#app .site-header + :is(.knowledge-list-page, .knowledge-detail-page, .expert-detail-page) {background:var(--paper)}
#app .site-header + :is(.knowledge-list-page, .knowledge-detail-page, .expert-detail-page) :is(.el-card,.knowledge-card,.knowledge-detail){box-shadow:0 6px 23px #1f432509;border:1px solid #e7e3d9;border-radius:16px}
#app .site-header + :is(.knowledge-list-page, .knowledge-detail-page, .expert-detail-page) :is(.article-title,h1,h2){color:var(--pine);font-family:var(--font-serif)}
#app :focus-visible {outline: 2px solid #387c68; outline-offset:4px}
#app .el-input__inner:focus-visible {outline:0}
#app .sheet-enter-active {transition:opacity .34s var(--ease-out)}
#app .sheet-enter-from {opacity:.18}
html:has(dialog[open]) {overflow:hidden}
@media(prefers-reduced-motion:reduce) {
  html {scroll-behavior:auto!important}
  *,*::before,*::after {animation-duration:.01ms!important; animation-delay:0ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}
}
</style>
