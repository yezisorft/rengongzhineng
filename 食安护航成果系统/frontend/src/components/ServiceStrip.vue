<template>
  <nav aria-label="快捷服务" class="services">
    <component v-for="(link,i) in links" :key="link.title" :is="link.external ? 'a' : 'router-link'"
      v-bind="link.external ? { href:link.path } : { to:link.path }" :style="{ '--index': i }">
      <i class="print" aria-hidden="true"></i>
      <strong>{{ link.title }}</strong>
    </component>
  </nav>
</template>
<script setup>
const links = [
  {title:'非遗图册',path:'/ich-foods'},
  {title:'包装自查',path:'/label/index.html?view=consumer&tab=self',external:true},
  {title:'助农商城',path:'/market'},
  {title:'专家助力',path:'/expert-help'}
]
</script>
<style scoped>
.services{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:var(--page-width);margin:auto;border-bottom:1px solid var(--rule)}
.services a{position:relative;min-width:0;display:flex;align-items:center;justify-content:center;gap:clamp(10px,1.3vw,20px);padding:30px 10px;color:var(--ink)}
.services a+a::before{content:"";position:absolute;left:0;top:32%;height:36%;width:1px;background:var(--rule)}
.print{display:block;flex-shrink:0;width:clamp(52px,4.6vw,68px);aspect-ratio:3/3.55;background:url('/images/journal.webp') calc(var(--index)*100%/3) center/400% auto no-repeat;mix-blend-mode:multiply;transition:transform .9s var(--ease-soft)}
.services a:hover .print{transform:translateY(-5px) rotate(-6deg)}
.services a:nth-child(2n):hover .print{transform:translateY(-5px) rotate(5deg)}
strong{font:600 clamp(18px,1.5vw,21px)/1.4 var(--font-serif);letter-spacing:.16em;transition:color .35s}
.services a:hover strong{color:var(--seal)}
@media(max-width:760px){
 .services a{flex-direction:column;gap:4px;padding:16px 0 18px}
 .services a+a::before{top:30%;height:40%}
 strong{font:500 clamp(13px,3.6vw,15px)/1.5 var(--font-sans);letter-spacing:.04em}
 .print{width:clamp(40px,11vw,56px)}
}
@media(prefers-reduced-motion:no-preference){
 .services a{animation:arrive .8s calc(.42s + var(--index) * .07s) var(--ease-soft) backwards}
}
@keyframes arrive{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
</style>
