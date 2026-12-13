<template>
  <div class="portal-page">
    <ScenicHero />
    <main class="portal-main">
      <ServiceStrip />
      <section class="stories" ref="stories" aria-labelledby="story-title">
        <h2 id="story-title" class="section-title">非遗与食安专题</h2>
        <div class="story-grid">
          <button type="button" class="lead" @click="openArticle(lead)">
            <span class="art-image"><img :src="lead.image" alt="" loading="lazy" fetchpriority="low"></span>
            <span class="tag">{{ lead.tag }}</span>
            <strong>{{ lead.title }}</strong>
            <span class="abstract">{{ lead.summary }}</span>
          </button>
          <ul class="story-list">
            <li v-for="art in others" :key="art.id">
              <button type="button" @click="openArticle(art)">
                <span class="thumb"><img :src="art.image" alt="" loading="lazy"></span>
                <span class="entry"><span class="tag">{{ art.tag }}</span><strong>{{ art.title }}</strong></span>
              </button>
            </li>
          </ul>
        </div>
      </section>

      <section class="roles" ref="services" aria-label="使用指南">
        <article v-for="entry in entries" :key="entry.name" class="role-entry">
          <h2>{{ entry.name }}</h2>
          <p>{{ entry.lead }}</p>
          <div class="role-actions">
            <a class="primary" :href="entry.primary[1]">{{ entry.primary[0] }}</a>
            <component :is="entry.secondary[1].startsWith('/label') ? 'a' : 'router-link'"
              v-bind="entry.secondary[1].startsWith('/label') ? { href:entry.secondary[1] } : { to:entry.secondary[1] }"
              class="text-link">{{ entry.secondary[0] }}</component>
          </div>
        </article>
      </section>
    </main>
    <SiteFooter />
    <dialog ref="reader" aria-labelledby="art-title" @close="selected=null" @click.self="reader.close()">
      <article v-if="selected" class="article-modal">
        <div class="reader-toolbar">
          <button aria-label="关闭文章" class="modal-close" @click="reader.close()"><el-icon><Close /></el-icon></button>
        </div>
        <div class="cover"><img :src="selected.image" :alt="selected.tag"></div>
        <div class="body-copy">
          <span class="tag">{{ selected.tag }}</span>
          <h2 id="art-title">{{ selected.title }}</h2>
          <p v-for="para in selected.content" :key="para">{{ para }}</p>
          <a :href="selected.actionUrl">{{ selected.actionLabel }}</a>
        </div>
      </article>
    </dialog>
  </div>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import ScenicHero from '@/components/ScenicHero.vue'
import ServiceStrip from '@/components/ServiceStrip.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { PORTAL_ARTICLES } from '@/data/ichPortalData'
const [lead, ...others] = [0,1,3,2,4].map(i => PORTAL_ARTICLES[i])
const entries = [
  { name:'我是工坊经营者', lead:'上传包装图，核对配料、致敏提示和营养参考值，人工复核后生成商品卡。',
    primary:['工坊核对','/label/index.html?view=workshop'], secondary:['咨询专家','/expert-help'] },
  { name:'我是消费者', lead:'查看工坊确认的商品卡，按食用量换算营养，也可以用手边的包装单独核对。',
    primary:['查看商品卡','/label/index.html?view=consumer'], secondary:['选图自查','/label/index.html?view=consumer&tab=self'] }
]
const selected = ref(null), reader = ref(null), stories = ref(null), services = ref(null)
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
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
  }, {threshold:0.08})
  for (const el of [stories.value, services.value]) {
    el.classList.add('await')
    observer.observe(el)
  }
})
onUnmounted(()=>observer?.disconnect())
</script>

<style scoped>
.portal-page{background:var(--paper);color:var(--ink);overflow:clip}
.portal-main{position:relative;padding-bottom:96px}
.stories,.roles{width:var(--page-width);margin-inline:auto}
.portal-page button{cursor:pointer;border:0;color:inherit;background:transparent;font:inherit;text-align:left}
.section-title{display:flex;align-items:center;gap:28px;font:600 clamp(26px,2.2vw,34px)/1.4 var(--font-serif);letter-spacing:.12em}
.section-title::after{content:"";flex:1;height:1px;background:var(--rule)}
.tag{display:block;font-size:13px;letter-spacing:.2em;color:var(--seal)}

.stories{margin-top:84px}
.story-grid{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:56px;margin-top:36px}
.lead{display:flex;flex-direction:column;min-width:0}
.art-image,.thumb{display:block;overflow:hidden;background:#e7e1d3}
.art-image img,.thumb img{display:block;width:100%;height:100%;object-fit:cover;transition:transform 1.4s var(--ease-soft)}
.art-image img{aspect-ratio:16/10}
.lead .tag{margin-top:26px}
.lead strong{margin-top:10px;font:600 clamp(24px,2.1vw,31px)/1.5 var(--font-serif);letter-spacing:.05em;color:var(--ink);text-wrap:balance}
.abstract{margin-top:12px;font-size:15px;line-height:1.9;color:#56625c;max-width:34em}
.story-list{list-style:none;display:flex;flex-direction:column}
.story-list li+li{border-top:1px solid var(--rule)}
.story-list button{display:grid;grid-template-columns:clamp(92px,9vw,124px) minmax(0,1fr);gap:22px;align-items:center;width:100%;padding:22px 0}
.story-list li:first-child button{padding-top:0}
.thumb{aspect-ratio:4/3}
.entry strong{display:block;margin-top:6px;font:600 clamp(17px,1.4vw,19px)/1.6 var(--font-serif);letter-spacing:.04em;color:var(--ink);text-wrap:pretty}
.lead strong,.entry strong{background-image:linear-gradient(currentColor,currentColor);background-size:0 1px;background-position:0 96%;background-repeat:no-repeat;transition:background-size .7s var(--ease-soft),color .3s}
.lead:hover img,.story-list button:hover img{transform:scale(1.04)}
.lead:hover strong,.story-list button:hover strong{background-size:100% 1px}

.roles{display:grid;grid-template-columns:1fr 1fr;margin-top:96px;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.role-entry{padding:52px clamp(24px,4vw,64px) 56px 0;display:flex;flex-direction:column;align-items:flex-start}
.role-entry+.role-entry{padding-left:clamp(24px,4vw,64px);padding-right:0;border-left:1px solid var(--rule)}
.role-entry h2{font:600 clamp(24px,2vw,30px)/1.4 var(--font-serif);letter-spacing:.12em}
.role-entry p{margin:14px 0 30px;font-size:15px;line-height:1.9;color:#4e5a54;max-width:25em;text-wrap:pretty}
.role-actions{display:flex;align-items:center;gap:28px;margin-top:auto;font-size:15px;letter-spacing:.1em}
.primary{display:inline-flex;align-items:center;height:46px;padding:0 26px;background:var(--pine);color:#fbf7ee;border-radius:var(--radius);transition:background-color .35s}
.primary:hover{background:var(--pine-deep)}
.text-link{padding:6px 0;color:var(--ink);background-image:linear-gradient(currentColor,currentColor);background-size:100% 1px;background-position:0 100%;background-repeat:no-repeat;transition:color .3s,background-size .6s var(--ease-soft)}
.text-link:hover{color:var(--seal);background-size:40% 1px}

dialog{border:0;border-radius:4px;margin:auto;width:min(720px,92vw);max-height:88dvh;color:var(--ink);background:var(--paper);overscroll-behavior:contain;box-shadow:0 30px 90px #0a221b40}
dialog[open]{animation:open .55s var(--ease-soft) backwards}
dialog::backdrop{background:#0e2c2599;backdrop-filter:blur(6px)}
.reader-toolbar{position:sticky;top:0;height:0;z-index:2}
.reader-toolbar button{position:absolute;right:16px;top:16px;display:grid;place-items:center;width:38px;height:38px;font-size:18px;border-radius:50%;background:var(--paper);box-shadow:0 2px 10px #1c29231f;transition:background-color .3s,color .3s}
.reader-toolbar button:hover{background:var(--ink);color:var(--paper)}
.cover img{display:block;aspect-ratio:2.4;width:100%;object-fit:cover}
.body-copy{padding:34px clamp(22px,5vw,52px) 44px}
.body-copy h2{font:600 clamp(22px,2.4vw,28px)/1.5 var(--font-serif);letter-spacing:.04em;text-wrap:balance;margin:10px 0 22px}
.body-copy p{font-size:16px;line-height:2;color:#3c4a43;margin-bottom:16px}
.body-copy a{display:inline-flex;align-items:center;height:44px;padding:0 24px;margin-top:10px;font-size:15px;letter-spacing:.1em;background:var(--pine);color:#fbf7ee;border-radius:var(--radius);transition:background-color .3s}
.body-copy a:hover{background:var(--pine-deep)}
@keyframes open{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:no-preference){
 .await .section-title,.await .lead,.await .story-list li,.await .role-entry{opacity:0}
 .arrive .section-title,.arrive .lead,.arrive .story-list li,.arrive .role-entry{animation:open .9s var(--ease-soft) backwards}
 .arrive .lead{animation-delay:.08s}
 .arrive .story-list li:nth-child(1){animation-delay:.14s}
 .arrive .story-list li:nth-child(2){animation-delay:.2s}
 .arrive .story-list li:nth-child(3){animation-delay:.26s}
 .arrive .story-list li:nth-child(4){animation-delay:.32s}
 .arrive .role-entry+.role-entry{animation-delay:.1s}
 .arrive :is(.section-title,.lead,.story-list li,.role-entry){opacity:1}
}
@media(max-width:1000px){
 .story-grid{grid-template-columns:1fr;gap:36px}
 .story-list{display:grid;grid-template-columns:1fr 1fr;column-gap:32px}
 .story-list li+li{border-top:0}
 .story-list li{border-top:1px solid var(--rule)}
 .story-list li:nth-child(-n+2){border-top:0}
 .story-list li:nth-child(2) button{padding-top:0}
}
@media(max-width:760px){
 .portal-main{padding-bottom:56px}
 .stories{margin-top:48px}
 .section-title{gap:16px;font-size:24px}
 .story-grid{margin-top:24px;gap:24px}
 .lead .tag{margin-top:16px}
 .lead strong{font-size:22px}
 .abstract{font-size:14px}
 .story-list{grid-template-columns:1fr}
 .story-list li:nth-child(2){border-top:1px solid var(--rule)}
 .story-list li:nth-child(2) button{padding-top:18px}
 .story-list button{gap:16px;padding:18px 0}
 .roles{grid-template-columns:1fr;margin-top:56px}
 .role-entry,.role-entry+.role-entry{padding:36px 0 38px}
 .role-entry+.role-entry{border-left:0;border-top:1px solid var(--rule)}
 .role-entry p{margin:10px 0 22px;font-size:14px}
 .role-actions{gap:22px;font-size:14px}
 .primary{height:42px;padding:0 20px}
 .body-copy p{font-size:15px}
 .cover img{aspect-ratio:1.9}
}
</style>
