<template>
  <section class="hall">
    <div class="panorama">
      <img src="/images/sea.webp" fetchpriority="high" alt="舟山渔港风物插画">
      <div class="intro">
        <span>平台大厅</span>
        <h1>从工坊到餐桌<br>读懂食品标签</h1>
        <p>核对配料和营养信息，查看每一份食品的致敏提示。</p>
        <div class="actions">
          <a href="/label/index.html?view=workshop">工坊核对 <el-icon><Right/></el-icon></a>
          <a href="/label/index.html?view=consumer">消费者看卡</a>
        </div>
      </div>
    </div>
    <nav aria-label="大厅目录">
      <a v-for="(s,i) in visibleTopics" :key="s[0]" :href="'#'+s[0]">
        <span>0{{ i+1 }}</span>{{ s[1] }}<el-icon><BottomRight/></el-icon>
      </a>
    </nav>
  </section>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({hasExperts:Boolean})
const visibleTopics = computed(() => topics.filter(([id])=>props.hasExperts || id !== 'experts'))
const topics = [['products','田间好物'],['experts','专家助力'],['knowledge','农业知识']]
</script>

<style scoped>
.hall{width:var(--page-width);margin:auto;padding-top:24px}
.panorama{isolation:isolate;position:relative;overflow:hidden;border-radius:20px;background:#f8f2e3}
.panorama img,.panorama:after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:66% 47%;z-index:-1}
.panorama:after{content:"";background:linear-gradient(90deg,#faf5e8 0%,#faf5e8df 25%,#faf5e882 40%,transparent 62%)}
.intro{color:#163e41;padding:clamp(32px,3vw,54px) 5%}
.intro span{display:flex;align-items:center;gap:13px;letter-spacing:.12em;font-size:14px;font-weight:600}
.intro span:before{content:"";height:2px;width:26px;background:var(--seal)}
h1{font:900 clamp(42px,3.7vw,54px)/1.23 var(--font-serif);letter-spacing:.06em;margin:14px 0}
.intro p{font-size:15px;line-height:1.75;text-wrap:pretty}
.actions{display:flex;gap:12px;margin-top:24px}
.actions a{display:flex;gap:8px;align-items:center;border:1px solid #143f42;border-radius:30px;background:#fffdf1b3;padding:0 22px;height:44px;font-weight:550;font-size:15px;transition:transform .3s var(--ease-out),box-shadow .3s}
.actions a:first-child{color:white;background:#143f42}
.actions a:hover{transform:translateY(-3px);box-shadow:0 6px 14px #214b361e}
nav{display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:22px 0;border-bottom:1px solid #dcded1}
nav a{display:flex;align-items:center;gap:16px;padding:6px 7%;font:900 20px/1.4 var(--font-serif);color:var(--ink);letter-spacing:.09em}
nav a+a{border-left:1px solid #dcded1}
nav span{font:italic 16px Georgia,serif;color:#9d5739}
nav i{margin-left:auto;font-size:17px;transition:transform .3s}
nav a:hover i{transform:translate(3px,3px)}
@media(prefers-reduced-motion:no-preference){
  .intro{animation:in .8s var(--ease-out) both}
  @keyframes in{from{opacity:0;transform:translateY(15px)}}
}
@media(max-width:940px){.intro p{max-width:18em}.panorama:after{background:linear-gradient(90deg,#faf5e8ff,#faf5e8c9 38%,transparent 75%)}}
@media(max-width:700px){
  .hall{padding-top:12px}
  .panorama{border-radius:14px;padding-bottom:clamp(120px,38vw,200px)}
  .panorama img{height:65%;top:auto;object-position:79% 55%}
  .panorama:after{background:linear-gradient(180deg,#faf5e8 36%,#faf5e8ce 55%,transparent 77%)}
  .intro{padding:24px 22px 0}
  h1{font-size:clamp(32px,8vw,40px);margin-block:9px}
  .intro p{font-size:14px;max-width:18em}
  .actions{margin-top:15px;gap:9px}.actions a{height:40px;font-size:14px;padding-inline:14px}
  nav{padding:15px 0}nav a{font-size:15px;letter-spacing:.03em;justify-content:center;gap:6px}nav span{font-size:13px;letter-spacing:0}nav i{display:none}
}
@media(max-width:368px){nav span{display:none}}
</style>
