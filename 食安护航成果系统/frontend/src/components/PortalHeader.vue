<template>
  <header class="site-header" :class="{scrolled}">
    <div class="site-inner">
      <router-link to="/" class="brand">
        <img width="44" height="44" src="/seal.svg" alt="">
        <strong>食安护航</strong>
      </router-link>
      <nav aria-label="主导航">
        <router-link v-for="[url, name] in links" :key="url" :to="url"
          :class="{ current: selected === url }">{{ name }}</router-link>
      </nav>
      <div class="actions">
        <DemoRoles />
        <router-link v-if="!user.token" class="sign-in" to="/login"><el-icon><User /></el-icon>登录</router-link>
        <el-dropdown v-else trigger="click" @command="onAccount">
          <button type="button" class="sign-in">我的 <el-icon><ArrowDown /></el-icon></button>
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
function trackScroll(){ scrolled.value = window.scrollY > 15 }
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
.site-header{position:sticky;top:0;z-index:200;background:var(--paper);color:var(--pine);transition:background .32s,box-shadow .32s}
.site-header.scrolled{background:rgba(251,249,243,.94);backdrop-filter:blur(14px);box-shadow:0 3px 24px #153e3210,0 1px #1f3f2420}
.site-inner{width:var(--page-width);margin:auto;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;min-height:80px;gap:20px}
.brand,nav,.actions,.sign-in{display:flex;align-items:center}
.brand{gap:11px;justify-self:start;white-space:nowrap}
.brand img{transition:transform .52s var(--ease-out)}
.brand:hover img{transform:rotate(-9deg)}
.brand strong{font:900 25px/1.3 var(--font-serif);letter-spacing:.095em}
nav{gap:clamp(22px,3.1vw,48px)}
nav a{display:flex;justify-content:center;align-items:center;height:80px;position:relative;white-space:nowrap;font-size:16px;color:#35473f;letter-spacing:.04em;transition:color .3s}
nav a:hover,nav .current{color:var(--pine)}
nav .current{font-weight:650}
nav a:after{content:"";position:absolute;bottom:17px;height:2px;background:var(--pine);width:24px;border-radius:50%;transform:scaleX(0);transition:transform .45s var(--ease-out)}
nav .current:after,nav a:hover:after{transform:scaleX(1)}
.actions{gap:24px;justify-self:end;font-size:14px;font-weight:550;white-space:nowrap}
.actions :deep(.roles){padding:8px 0;border:0;background:none;gap:8px;font-weight:500;font-size:15px;color:#2f5144}
.actions :deep(.roles i){font-size:17px}
.actions :deep(.roles:hover){color:#a7422d}
.actions .sign-in{background:var(--pine);border:none;color:white;cursor:pointer;gap:8px;font-size:15px;justify-content:center;height:40px;min-width:92px;border-radius:30px;transition:background .25s,transform .25s}
.sign-in:hover{background:#256552;transform:translateY(-2px)}
@media(max-width:1000px){
 .site-inner{grid-template-columns:auto 1fr auto;gap:14px}nav{justify-content:center;gap:clamp(14px,2.2vw,21px)}
 nav a,.actions :deep(.roles){font-size:14px}.actions{gap:15px}.actions .sign-in{min-width:74px;height:36px}
 .brand{gap:7px}.brand strong{font-size:21px}.brand img{width:36px;height:36px}
}
@media(max-width:760px){
  .site-inner{grid-template-columns:1fr auto;gap:0;padding-top:10px}
  .brand strong{font-size:20px}.brand img{width:35px;height:35px}
  nav{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:0}
  nav a{height:50px;font-size:clamp(12px,3.48vw,15px);letter-spacing:0}
  nav a:after{bottom:6px;width:20px}
  .actions .sign-in{min-width:64px;font-size:13px;gap:5px;height:33px}.actions :deep(.roles){font-size:13px}
}
</style>
