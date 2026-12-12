<template>
  <nav aria-label="快捷服务" class="services">
    <template v-for="(link,i) in links" :key="link.title">
      <component :is="link.external ? 'a' : 'router-link'" v-bind="link.external ? { href:link.path } : { to:link.path }" :style="{ '--index': i }">
        <i class="print" aria-hidden="true"></i>
        <span><strong>{{ link.title }}</strong><small>{{ link.hint }}</small></span>
        <el-icon class="go"><ArrowRight /></el-icon>
      </component>
    </template>
  </nav>
</template>
<script setup>
const links = [
  {title:'非遗图册',hint:'探寻 22 项传统技艺',path:'/ich-foods'},
  {title:'包装自查',hint:'选图核对配料与营养',path:'/label/index.html?view=consumer&tab=self',external:true},
  {title:'助农商城',hint:'选购工坊与田间好物',path:'/market'},
  {title:'专家助力',hint:'在线问答与预约',path:'/expert-help'}
]
</script>
<style scoped>
.services{display:grid;width:var(--page-width);margin:auto;grid-template-columns:repeat(4,minmax(0,1fr));box-shadow:0 12px 38px #56411a0e,0 1px 4px #48382006;background:#fffdf8;border-radius:18px;isolation:isolate;border:1px solid #ece6d9;padding:0 8px}
.services a{min-width:0;display:flex;position:relative;align-items:center;gap:clamp(10px,1.1vw,18px);padding:25px clamp(12px,1.7vw,26px);color:var(--ink)}
.services a+a:before{content:"";width:1px;height:49%;background:#e6e2d6;position:absolute;left:0;top:25%}
.print{display:block;flex-shrink:0;width:clamp(56px,5vw,75px);aspect-ratio:3/3.55;background:url('/images/journal.webp') calc(var(--index)*100%/3) center/400% auto no-repeat;mix-blend-mode:multiply;transition:transform .5s var(--ease-out)}
.services a:hover .print{transform:translateY(-4px) rotate(-5deg)}
.services a:nth-child(2n):hover .print{transform:translateY(-4px) rotate(4deg)}
strong,small{display:block}
strong{font:900 clamp(19px,1.55vw,23px)/1.5 var(--font-serif);letter-spacing:.065em}
small{font-size:13px;color:#67756d;line-height:1.55;margin-top:3px}
.go{color:#7c8c7f;margin-left:auto;font-size:14px;transition:transform .3s,color .3s}
.services a:hover .go{transform:translateX(3px);color:var(--pine)}
@media(max-width:1160px){.services a{padding:20px 14px}.go{display:none}small{font-size:12px}}
@media(max-width:940px){.print{width:46px}.services a{padding:20px 9px;gap:8px}.services{padding:0 3px}strong{font-size:18px}small{font-size:11px}}
@media(max-width:760px){
 .services{border-radius:15px;padding:0 3px}
 .services a{flex-direction:column;gap:2px;padding:9px 0 15px}
 .services a+a:before{height:33%;top:34%}
 .services small{display:none}strong{font:600 clamp(12px,3.5vw,16px)/1.5 var(--font-sans);letter-spacing:.02em}
 .print{width:clamp(41px,11.5vw,63px)}
}
@media(prefers-reduced-motion:no-preference){
 .services{animation:arrive .73s .3s var(--ease-out) backwards}
 .services a{animation:arrive .55s calc(.37s + var(--index) * .067s) var(--ease-out) backwards}
}
@keyframes arrive{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
</style>
