<template>
  <div id="app">
    <PortalHeader v-if="publicPages.includes($route.name)" />
    <router-view v-slot="{ Component, route }">
      <Transition name="sheet" :css="publicPages.includes(route.name)">
        <component :is="Component" :key="publicPages.includes(route.name) ? route.path : route.matched[0]?.path" />
      </Transition>
    </router-view>
    <AiExpertWidget :key="assistantAccount" />
    <AgentWidget v-if="showAgent" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted } from 'vue'
import PortalHeader from '@/components/PortalHeader.vue'
import { useUserStore } from '@/stores/user'
import { getUserInfo } from '@/api/user'
import AiExpertWidget from '@/components/AiExpertWidget.vue'

const AgentWidget = defineAsyncComponent(() => import('@/components/AgentWidget.vue'))
const publicPages = ['PortalHome', 'Home', 'IchFoods', 'Market', 'ProductList', 'ProductDetail',
  'ExpertHelp', 'ExpertDetail', 'KnowledgeList', 'KnowledgeDetail']
const userStore = useUserStore()
const showAgent = computed(() => userStore.isLoggedIn() && userStore.hasRole(['farmer', 'buyer']))
// 换账号或角色后不能复用上一个人的会话、输入草稿或内存密钥。
const assistantAccount = computed(() => userStore.isLoggedIn()
  ? [userStore.role, userStore.userInfo?.userName].join('/') : 'guest')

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

/* 风物册页：宣纸底、松烟绿、朱砂点睛。线条分隔，少用圆角卡片。 */
:root {
  --page-width: min(1200px, calc(100% - 96px));
  --paper: #f8f5ee;
  --paper-deep: #f0ebe0;
  --ink: #16352d;
  --text: #2c3a34;
  --muted: #69736d;
  --pine: #104c40;
  --pine-deep: #0b3a31;
  --seal: #b03e2a;
  --grain: #9a742b;
  --rule: #ddd6c7;
  --rule-strong: #bfb6a2;
  --radius: 2px;
  --font-serif: 'Noto Serif SC','Source Han Serif SC','Songti SC','STSong','SimSun',serif;
  --font-sans: 'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif;
  --font-kai: 'Kaiti SC','STKaiti','KaiTi',var(--font-serif);
  --ease-out: cubic-bezier(.22,.61,.36,1);
  --ease-soft: cubic-bezier(.16,1,.3,1);
  --color-primary: var(--pine);
  --color-primary-dark: var(--pine-deep);
  --color-gold: #b08a3e;
  --color-bg: var(--paper);
  --color-text: var(--text);
  --color-text-light: var(--muted);
  --el-font-family: var(--font-sans);
  --el-border-radius-base: 2px;
  --el-border-radius-small: 2px;
  --el-border-color: var(--rule);
  --el-border-color-light: #e4dfd3;
  --el-border-color-lighter: #ebe6db;
  --el-text-color-primary: var(--text);
  --el-text-color-regular: #47534d;
  --el-bg-color-page: var(--paper);
}

body {
  font-family: var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: var(--text);
  background: var(--paper);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

#app {
  min-height: 100vh;
  background-color: var(--paper);
}

::selection { color: #fff; background: var(--pine) }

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
  color:var(--ink); font:700 clamp(28px,3vw,40px)/1.3 var(--font-serif); letter-spacing:.1em;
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
#app .site-header + :is(.knowledge-list-page, .knowledge-detail-page, .expert-detail-page) :is(.el-card,.knowledge-card,.knowledge-detail){box-shadow:none;border:1px solid var(--rule);border-radius:var(--radius)}
#app .site-header + :is(.knowledge-list-page, .knowledge-detail-page, .expert-detail-page) :is(.article-title,h1,h2){color:var(--ink);font-family:var(--font-serif)}
#app .site-header + :is(.product-page, .market-page, .expert-help-page, .product-detail-page, .knowledge-list-page, .expert-detail-page, .knowledge-detail-page) :is(.page-title,h1,h2,h3){font-family:var(--font-serif);letter-spacing:.04em}
#app :focus-visible {outline: 2px solid var(--pine); outline-offset:3px}
#app .el-input__inner:focus-visible {outline:0}
#app .sheet-enter-active {transition:opacity .5s var(--ease-out),transform .6s var(--ease-soft)}
#app .sheet-enter-from {opacity:0;transform:translateY(10px)}
html:has(dialog[open]) {overflow:hidden}
@media(prefers-reduced-motion:reduce) {
  html {scroll-behavior:auto!important}
  *,*::before,*::after {animation-duration:.01ms!important; animation-delay:0ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}
}
</style>
