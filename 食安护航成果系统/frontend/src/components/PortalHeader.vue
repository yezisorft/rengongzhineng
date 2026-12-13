<template>
  <header class="site-header" :class="{scrolled}">
    <div class="site-inner">
      <router-link to="/" class="brand" aria-label="食安护航首页">
        <img width="40" height="40" src="/seal.svg" alt="">
        <strong>食安护航</strong>
      </router-link>
      <nav aria-label="主导航">
        <router-link v-for="[url, name] in links" :key="url" :to="url"
          :class="{ current: selected === url }">{{ name }}</router-link>
      </nav>
      <div class="actions">
        <DemoRoles />
        <router-link v-if="!user.token" class="sign-in" to="/login">登录</router-link>
        <el-dropdown v-else trigger="click" @command="onAccount">
          <button type="button" class="sign-in">我的<el-icon><ArrowDown /></el-icon></button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="dashboard">个人中心</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import DemoRoles from './DemoRoles.vue'

const scrolled = ref(false)
function trackScroll(){ scrolled.value = window.scrollY > 8 }
onMounted(() => { trackScroll(); window.addEventListener('scroll', trackScroll, { passive:true }) })
onUnmounted(() => window.removeEventListener('scroll', trackScroll))
const route = useRoute(), router = useRouter(), user = useUserStore()
const links = [['/', '首页'], ['/hub', '平台大厅'], ['/ich-foods', '非遗图册'], ['/market', '助农商城'], ['/expert-help', '专家助力']]
const selected = computed(() => {
  if (route.path.startsWith('/product')) return '/market'
  if (/^\/(expert|knowledge)/.test(route.path)) return '/expert-help'
  return route.path
})
function onAccount(command) {
  if (command === 'dashboard') router.push(user.getDashboardPath())
  else { user.logout(); router.push('/') }
}
</script>

<style scoped>
.site-header{position:sticky;top:0;z-index:200;background:var(--paper);color:var(--ink);transition:background-color .4s,box-shadow .4s}
.site-header.scrolled{background:rgba(248,245,238,.9);backdrop-filter:saturate(1.1) blur(12px);box-shadow:0 1px 0 var(--rule)}
.site-inner{width:var(--page-width);margin:auto;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;min-height:76px;gap:20px}
.brand,nav,.actions,.sign-in{display:flex;align-items:center}
.brand{gap:12px;justify-self:start;white-space:nowrap}
.brand img{transition:transform .9s var(--ease-soft)}
.brand:hover img{transform:rotate(-14deg)}
.brand strong{font:600 23px/1 var(--font-serif);letter-spacing:.16em;color:var(--ink)}
nav{gap:clamp(24px,3vw,46px)}
nav a{position:relative;display:flex;align-items:center;height:76px;white-space:nowrap;font-size:15px;color:#4d5953;letter-spacing:.1em;transition:color .3s}
nav a:hover,nav .current{color:var(--ink)}
nav .current{font-weight:600}
nav a::after{content:"";position:absolute;left:0;right:.1em;bottom:23px;height:1px;background:currentColor;transform:scaleX(0);transition:transform .55s var(--ease-soft)}
nav .current::after,nav a:hover::after{transform:scaleX(1)}
.actions{gap:26px;justify-self:end;font-size:14px;white-space:nowrap}
.sign-in{gap:4px;height:36px;padding:0 20px;border:1px solid var(--ink);border-radius:var(--radius);background:transparent;color:var(--ink);font:inherit;letter-spacing:.12em;cursor:pointer;transition:background-color .3s,color .3s}
.sign-in:hover{background:var(--ink);color:var(--paper)}
@media(max-width:1000px){
 .site-inner{grid-template-columns:auto 1fr auto;gap:14px}
 nav{justify-content:center;gap:clamp(14px,2.2vw,22px)}
 nav a{font-size:14px;letter-spacing:.04em}
 .actions{gap:16px}
 .brand{gap:8px}.brand strong{font-size:20px;letter-spacing:.1em}.brand img{width:34px;height:34px}
}
@media(max-width:760px){
 .site-inner{grid-template-columns:1fr auto;gap:0;padding-top:8px}
 .brand img{width:32px;height:32px}
 nav{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:0}
 nav a{height:46px;font-size:clamp(13px,3.6vw,15px);letter-spacing:0}
 nav a::after{bottom:8px}
 .actions{gap:14px;font-size:13px}
 .sign-in{height:32px;padding:0 14px;letter-spacing:.06em}
}
</style>
