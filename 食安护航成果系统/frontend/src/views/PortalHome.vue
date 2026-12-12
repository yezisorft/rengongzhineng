<template>
  <div class="portal-page">
    <ScenicHero />
    <main class="portal-main">
      <ServiceStrip />
      <section class="stories" ref="stories" aria-labelledby="story-title">
        <div class="section-head">
          <div class="head-text">
            <h2 id="story-title">非遗与食安专题</h2>
            <svg class="twig" viewBox="0 0 70 26" fill="currentColor" aria-hidden="true">
              <path d="M0 15Q25 18 52 8" fill="none" stroke="currentColor" stroke-width="1.25"/>
              <path d="M37 13Q42 0 55 2Q48 9 37 13M45 11Q59 5 67 8Q61 15 45 11M32 14Q46 15 52 23Q41 23 32 14"/>
            </svg>
          </div>
          <div class="article-controls">
            <button aria-label="上一篇" @click="move(-1)"><el-icon><Back/></el-icon></button>
            <button aria-label="下一篇" @click="move(1)"><el-icon><Right/></el-icon></button>
          </div>
        </div>
        <div ref="rail" class="rail" aria-label="专题文章" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
          <button type="button" class="article-card" v-for="art in articles" :key="art.id" @click="openArticle(art)">
            <span class="art-image">
              <img :src="art.image" alt="" />
              <span>{{ art.tag }}</span>
            </span>
            <span class="art-body">
              <strong>{{ art.title }}</strong>
              <span class="abstract">{{ art.summary }}</span>
              <span class="byline">{{ art.date }}<el-icon><TopRight/></el-icon></span>
            </span>
          </button>
        </div>
      </section>

      <section class="roles" ref="services" aria-label="使用指南">
        <article v-for="(entry,i) in entries" :key="entry.name" :class="['role-entry',{'buyer':i}]">
          <span class="role-label">{{ entry.category }}</span>
          <h2>{{ entry.name }}</h2>
          <p>{{ entry.lead }}</p>
          <div class="role-actions">
            <component v-for="[text,url] in entry.links" :key="url" :is="url.startsWith('/label') ? 'a' : 'router-link'"
              v-bind="url.startsWith('/label') ? { href:url } : { to:url }">
              {{ text }}<el-icon><Right/></el-icon>
            </component>
          </div>
        </article>
      </section>
    </main>
    <footer class="site-foot">
      <div>
        <router-link to="/" class="foot-brand"><img src="/seal.svg" width="32" height="32" alt="">食安护航</router-link>
        <nav aria-label="更多服务">
          <router-link to="/hub">平台大厅</router-link>
          <router-link to="/ich-foods#creations">文创礼盒</router-link>
          <router-link to="/market">助农商城</router-link>
          <router-link to="/expert-help">专家助力</router-link>
          <router-link to="/knowledge">知识库</router-link>
        </nav>
        <button @click="toTop">回到顶部 <el-icon><Top /></el-icon></button>
      </div>
    </footer>
    <dialog ref="reader" aria-labelledby="art-title" @close="selected=null" @click.self="reader.close()">
      <article v-if="selected" class="article-modal">
        <div class="reader-toolbar">
          <button aria-label="关闭文章" class="modal-close" @click="reader.close()"><el-icon><Close /></el-icon></button>
        </div>
        <div class="cover"><img :src="selected.image" :alt="selected.tag"></div>
        <div class="body-copy">
          <small>{{ selected.tag }}　/　{{ selected.date }}</small>
          <h2 id="art-title">{{ selected.title }}</h2>
          <p v-for="para in selected.content" :key="para">{{ para }}</p>
          <a :href="selected.actionUrl">{{ selected.actionLabel }} <el-icon><Right/></el-icon></a>
        </div>
      </article>
    </dialog>
  </div>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import ScenicHero from '@/components/ScenicHero.vue'
import ServiceStrip from '@/components/ServiceStrip.vue'
import { PORTAL_ARTICLES } from '@/data/ichPortalData'
const articles = [0,1,3,2,4].map(i => PORTAL_ARTICLES[i])
const entries = [
  { category:'生产与销售', name:'我是工坊经营者', lead:'上传包装图，核对配料、致敏提示和营养参考值。人工复核后生成商品卡，保存核对记录。',
    links:[['工坊核对','/label/index.html?view=workshop'],['平台大厅','/hub'],['咨询专家','/expert-help']] },
  { category:'浏览与选购', name:'我是消费者', lead:'查看工坊确认的商品卡，按食用量换算营养。也可以用自己的包装照片单独核对。',
    links:[['查看商品卡','/label/index.html?view=consumer'],['选图自查','/label/index.html?view=consumer&tab=self'],['非遗图册','/ich-foods']] }
]
const selected = ref(null), reader = ref(null), rail = ref(null), stories = ref(null), services = ref(null)
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
function toTop(){ window.scrollTo({top:0,behavior:motion.matches ? 'auto' : 'smooth'}) }
function move(dir){
  const el = rail.value
  const distance = el.children[1].offsetLeft - el.children[0].offsetLeft
  const end = el.scrollWidth - el.clientWidth
  let left = el.scrollLeft + dir*distance
  if(dir > 0 && el.scrollLeft >= end-2) left = 0
  if(dir < 0 && el.scrollLeft <= 2) left = end
  el.scrollTo({left,behavior:motion.matches ? 'auto' : 'smooth'})
}
async function openArticle(art){
  selected.value=art
  await nextTick()
  reader.value.showModal()
  reader.value.scrollTop=0
}
let observer
onMounted(()=>{
  if (motion.matches || !window.IntersectionObserver) return
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) if(entry.isIntersecting) {
      entry.target.classList.add('arrive')
      observer.unobserve(entry.target)
    }
  }, {threshold:0.04})
  observer.observe(stories.value)
  observer.observe(services.value)
})
onUnmounted(()=>observer?.disconnect())
</script>

<style scoped>
.portal-page{background:var(--paper);color:var(--ink);overflow:clip}
.portal-main{position:relative;margin:-57px auto 86px}
.stories,.roles,.site-foot>div{width:var(--page-width);margin-inline:auto}
.stories{margin-top:58px}
.section-head,.head-text,.article-controls,.byline,.role-actions,.site-foot>div,.site-foot nav,.foot-brand,.site-foot button,.role-actions a,.body-copy a{display:flex;align-items:center}
.section-head,.byline,.site-foot>div{justify-content:space-between}
.section-head{margin-bottom:23px}
h2{font:900 clamp(28px,2.32vw,36px)/1.35 var(--font-serif);letter-spacing:.065em}
.twig{width:59px;color:#899564;margin-left:15px}
.article-controls{gap:10px}
.portal-page button{cursor:pointer;border:0;color:inherit;background:transparent}
.article-controls button,.reader-toolbar button{display:grid;place-items:center;height:39px;width:39px;font-size:19px;border-radius:50%;border:1px solid #c9d1c5;transition:color .3s,background .3s,border-color .3s}
.article-controls button:hover,.body-copy a:hover{background:#27624d;color:white;border-color:#27624d}
.rail{display:grid;position:relative;grid-auto-flow:column;gap:26px;grid-auto-columns:calc((100% - 52px)/3);overflow:auto hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.rail::-webkit-scrollbar{display:none}
.article-card{text-align:left;scroll-snap-align:start;display:flex;flex-direction:column;min-width:0;border-radius:14px 14px 0 0}
.portal-page .article-card:focus-visible{outline-offset:-3px}
.art-image{width:100%;display:block;position:relative;overflow:hidden;border-radius:14px;isolation:isolate;background:#e5e0d3}
.art-image img{display:block;width:100%;aspect-ratio:1.77;object-fit:cover;transition:transform .7s var(--ease-out)}
.article-card:nth-child(4) img{object-position:center 37%}
.art-image>span{position:absolute;left:16px;top:16px;padding:6px 12px;background:#fffdf1ef;border-radius:4px;font-weight:600;color:#1e503e;font-size:13px;letter-spacing:.06em}
.art-body{display:flex;flex-direction:column;flex:1;width:100%;padding:18px 0 0}
.art-body strong{font:900 clamp(19px,1.4vw,22px)/1.52 var(--font-serif);color:#193e32;text-wrap:pretty;min-height:3.04em}
.abstract{margin:8px 0 18px;line-height:1.8;color:#52635b;font-size:14px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.byline{color:#728074;margin-top:auto;font-size:13px;padding:14px 0;border-top:1px solid #dfe1d8}
.byline i{font-size:18px;color:var(--ink);transition:transform .35s}
.article-card:hover img{transform:scale(1.045)}
.article-card:hover strong{color:#26735a}
.article-card:hover .byline i{transform:translate(0,-3px)}
.roles{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:64px}
.role-entry{background:linear-gradient(90deg,#ebf1e9 28%,#eef3e7bf 77%,#eef3e763),url('/images/river.webp') 65% center/cover;border:1px solid #d7e2d5;padding:36px 38px;border-radius:18px;display:flex;flex-direction:column;align-items:flex-start}
.role-entry.buyer{background:linear-gradient(90deg,#f8f0e2 28%,#fbf1dfc9 77%,#fbf1df67),url('/images/canal.webp') 65% center/cover;border-color:#eddfc8}
.role-label{color:#46624d;font-size:13px;font-weight:600;letter-spacing:.13em}
.buyer .role-label{color:#965f37}
.role-entry h2{font-size:28px;margin:10px 0 14px}
.role-entry p{font-size:15px;line-height:1.85;color:#3f5148;margin-bottom:24px;max-width:24em;text-wrap:pretty}
.role-actions{gap:24px;flex-wrap:wrap;margin-top:auto;row-gap:14px;font-size:14px;font-weight:600}
.role-actions a{gap:7px}
.role-actions a:first-child,.body-copy a{color:white;background:var(--pine);border-radius:24px;padding:12px 19px}
.role-actions a:not(:first-child) i{display:none}
.role-actions a:hover{color:#8b4528}
.role-actions a:first-child:hover{background:#256b55;color:#fff}
.site-foot{padding:32px 0;border-top:1px solid #dfe1d5;background:#f2f2e8}
.site-foot>div{gap:20px;padding-right:40px}
.site-foot nav{gap:26px;font-size:14px}
.foot-brand{font:900 21px var(--font-serif);gap:10px;letter-spacing:.08em}
.site-foot button{gap:8px;font-size:14px}
.site-foot button:hover,.site-foot nav a:hover{color:var(--seal)}
dialog{border:0;border-radius:20px;margin:auto;width:min(700px,92vw);max-height:86dvh;color:var(--ink);background:var(--paper);overscroll-behavior:contain}
dialog[open]{animation:open .4s var(--ease-out) backwards}
dialog::backdrop{background:#0e2c25a1;backdrop-filter:blur(7px)}
.reader-toolbar{position:sticky;top:0;height:0;z-index:2}
.cover img{display:block;aspect-ratio:2.72;width:100%;object-fit:cover}
.reader-toolbar button{position:absolute;right:16px;top:16px;background:var(--paper);box-shadow:0 2px 9px #1c29231a;z-index:1}
.body-copy{padding:30px 38px 35px}
.body-copy small{color:#8a5d3c}
.body-copy h2{font-size:26px;text-wrap:balance;margin:14px 0 22px}
.body-copy p{font-size:16px;line-height:1.95;color:#3a4f44;margin-bottom:16px}
.body-copy a{display:inline-flex;gap:12px;font-size:15px;margin-top:8px}
@keyframes open{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){
 .arrive .article-card,.arrive .role-entry{animation:open .64s var(--ease-out) backwards}
 .arrive .article-card:nth-child(2),.arrive .role-entry:nth-child(2){animation-delay:.09s}
 .arrive .article-card:nth-child(3){animation-delay:.18s}
}
@media(max-width:1080px){
 .role-entry{padding:28px}.role-actions{gap:14px}.role-actions a:first-child{padding:11px 14px}
 .art-body strong{font-size:18px}.site-foot>div{padding-right:64px}
}
@media(max-width:940px){
 .rail{gap:20px;grid-auto-columns:calc((100% - 20px)/2)}.roles{grid-template-columns:1fr;gap:16px}
 .role-entry p{max-width:70%}.site-foot nav{gap:16px}.stories{margin-top:42px}
 .site-foot>div{flex-wrap:wrap}
}
@media(max-width:760px){
 .portal-main{margin-top:-25px;margin-bottom:42px}
 .stories{margin-top:33px}.section-head{margin-bottom:16px}h2{font-size:24px}.twig{width:40px;margin-left:8px}
 .article-controls{gap:8px}.article-controls button{width:33px;height:33px;font-size:16px}
 .art-image>span{font-size:12px;top:12px;left:12px}
 .art-body{padding-top:12px}.art-body strong{min-height:auto}
 .roles{margin-top:31px}.role-entry{padding:24px 20px}
 .role-entry h2{font-size:24px;margin:7px 0}
 .role-entry p{font-size:14px;max-width:95%;margin:4px 0 18px}
 .role-actions{font-size:13px;gap:16px}
 .site-foot>div{padding-right:0;row-gap:20px}.site-foot nav{width:100%;order:3;flex-wrap:wrap;font-size:13px;padding-right:40px}
 .site-foot{padding:25px 0 50px}
 .body-copy{padding:22px}.body-copy h2{font-size:21px}.body-copy p{font-size:15px}
 .cover img{aspect-ratio:1.85}
}
@media(max-width:620px){.rail{grid-auto-columns:100%}.art-body strong{font-size:19px}}
@media(max-width:360px){.role-actions{gap:11px}.role-entry{padding:19px 14px}.article-controls button{width:31px;height:31px}.twig{display:none}}
</style>
