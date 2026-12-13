<template>
  <footer class="site-foot">
    <div class="foot-inner">
      <router-link to="/" class="foot-brand"><img src="/seal.svg" width="30" height="30" alt="">食安护航</router-link>
      <nav aria-label="更多服务">
        <router-link to="/hub">平台大厅</router-link>
        <router-link to="/ich-foods">非遗图册</router-link>
        <router-link to="/market">助农商城</router-link>
        <router-link to="/expert-help">专家助力</router-link>
        <router-link to="/knowledge">知识库</router-link>
      </nav>
      <p>教学演示平台，标签与交易数据均为模拟</p>
    </div>
  </footer>
</template>

<style scoped>
.site-foot{color:var(--ink);padding:0 0 40px}
/* 文武线：粗细两道版框线，取自古籍刻本。 */
.foot-inner{width:var(--page-width);margin:auto;padding-top:34px;display:flex;align-items:center;gap:20px 40px;flex-wrap:wrap;background:linear-gradient(var(--ink),var(--ink)) 0 0/100% 2px no-repeat,linear-gradient(var(--ink),var(--ink)) 0 5px/100% 1px no-repeat}
.foot-brand{display:flex;align-items:center;gap:10px;font:600 20px/1 var(--font-serif);letter-spacing:.14em}
nav{display:flex;flex-wrap:wrap;gap:8px 28px;font-size:14px;letter-spacing:.06em}
nav a{color:#4d5953;transition:color .3s}
nav a:hover{color:var(--seal)}
p{margin-left:auto;font-size:13px;color:var(--muted);letter-spacing:.04em}
@media(max-width:760px){
 .site-foot{padding-bottom:84px}
 .foot-inner{gap:18px}
 nav{width:100%;gap:8px 20px;font-size:13px}
 p{margin-left:0}
}
</style>
