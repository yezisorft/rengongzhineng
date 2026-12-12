<template>
  <section class="landscape" :class="[scene.key, { paused: !running }]" ref="root" aria-label="浙江风物画卷" aria-roledescription="轮播"
    @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
    <div class="paint" aria-hidden="true">
      <img v-for="(place, i) in scenes" :key="place.key" :src="'/images/' + place.key + '.webp'"
        :fetchpriority="i ? 'low':'high'" :class="{ active:i === current }" alt="" draggable="false">
      <div class="air"></div>
      <div class="drift">
        <svg v-for="i in 7" :key="i" :style="{'--i':i}" viewBox="0 0 40 20">
          <path d="M1 18Q10 -3 39 2Q26 22 1 18" fill="currentColor"/>
          <path d="M0 19Q14 9 33 5" stroke="#fff3ac" opacity=".8" fill="none"/>
        </svg>
      </div>
    </div>
    <div class="frame">
      <div class="headline">
        <div class="eyebrow">
          <svg width="32" height="21" viewBox="0 0 32 21" fill="currentColor" aria-hidden="true">
            <path d="M0 18Q14 19 27 4" stroke="currentColor" stroke-width="1.25" fill="none"/>
            <path d="M9 16Q2 14 4 6Q10 9 9 16 M15 13Q10 7 15 2Q18 8 15 13 M21 10Q22 1 32 1Q29 8 21 10M15 15Q23 11 29 15Q24 20 15 15 M5 18Q11 15 17 19Q12 22 5 18"/>
          </svg>
          浙江非遗食品助农服务平台
        </div>
        <h1>
          <span>寻味浙江<i aria-hidden="true">食安</i></span>
          <span>守护每一口</span>
        </h1>
        <p>工坊上架前核对食品标签，<br class="small-break">消费者选购时读懂配料与营养。</p>
        <div class="hero-actions">
          <a class="check" href="/label/index.html?view=workshop">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3M8 21H5q-2 0-2-2v-3M8 12l3 3 5-6"/>
            </svg>
            工坊标签核对
          </a>
          <a class="read" href="/label/index.html?view=consumer">查看商品卡<el-icon><Right/></el-icon></a>
        </div>
      </div>
      <div class="hero-controls">
        <div class="paging" @mouseenter="rest=true" @mouseleave="rest=false">
          <button class="arrow" type="button" aria-label="上一幅" @click="move(-1)"><el-icon><ArrowLeft /></el-icon></button>
          <span class="index" aria-live="off">0{{ current+1 }}</span>
          <div class="segments" role="group" aria-label="选择画卷">
            <button v-for="(place,i) in scenes" :key="place.key" :aria-label="place.caption" type="button"
              :aria-pressed="i===current" @click="select(i)"><span><i v-if="current===i" :key="generation"></i></span></button>
          </div>
          <span class="total">03</span>
          <button class="arrow" type="button" aria-label="下一幅" @click="move(1)"><el-icon><ArrowRight /></el-icon></button>
          <button type="button" class="play" :aria-label="play ? '暂停轮播' : '自动轮播'" @click="play=!play">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path v-if="play" d="M4 3h2.5v10H4zm5.5 0H12v10H9.5z"/><path v-else d="M4 2l9 6-9 6z"/>
            </svg>
          </button>
        </div>
        <router-link class="where" :to="'/ich-foods?food='+scene.id" :aria-label="'查看'+scene.caption+'的技艺档案'"
          @mouseenter="rest=true" @mouseleave="rest=false">
          <el-icon><Location/></el-icon>
          <Transition name="place" mode="out-in"><strong :key="scene.key">{{ scene.caption }}</strong></Transition>
          <el-icon><TopRight/></el-icon>
        </router-link>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
const scenes = [
  { key:'river', caption:'杭州 · 西湖龙井', id:1 },
  { key:'canal', caption:'绍兴 · 黄酒酿制', id:2 },
  { key:'sea', caption:'舟山 · 岱山鱼鲞', id:19 }
]
const root = ref(null), current = ref(0), generation = ref(0)
const scene = computed(() => scenes[current.value])
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const play = ref(!reduced.matches)
const inFrame = ref(false), visible = ref(!document.hidden), rest = ref(false)
const running = computed(() => play.value && visible.value && inFrame.value && !rest.value)
const period = 12500
let timer = 0, started = 0, remaining = period, observer, startX, startY
function schedule() {
  clearTimeout(timer)
  if (!running.value) return
  started = performance.now()
  timer = window.setTimeout(() => move(1), remaining)
}
watch(running, on => {
  if (!on) remaining = Math.max(0, remaining - (performance.now()-started))
  schedule()
})
function select(idx) {
  current.value = idx
  generation.value++
  remaining = period
  schedule()
}
function move(delta){ select((current.value+delta+scenes.length)%scenes.length) }
function touchStart(e) {
  startX = e.touches[0].clientX
  startY = e.touches[0].clientY
}
function touchEnd(e) {
  const dx = e.changedTouches[0].clientX-startX
  if (Math.abs(dx)>52 && Math.abs(dx)>1.25*Math.abs(e.changedTouches[0].clientY-startY)) move(dx<0?1:-1)
}
function motionPreference(){play.value=!reduced.matches}
function visibility(){visible.value=!document.hidden}
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => { inFrame.value=entry.isIntersecting })
  observer.observe(root.value)
  reduced.addEventListener('change',motionPreference)
  document.addEventListener('visibilitychange',visibility)
})
onUnmounted(() => {
  clearTimeout(timer)
  observer?.disconnect()
  reduced.removeEventListener('change',motionPreference)
  document.removeEventListener('visibilitychange',visibility)
})
</script>

<style scoped>
.landscape{position:relative;background:#f7efdb;isolation:isolate;--tint:#fbf6e9;--tone:#0e493c;--frond:#768739;overflow:hidden}
.landscape.canal{--tone:#593c26;--tint:#fff2dc;--frond:#c37319}
.landscape.sea{--tone:#153f52;--tint:#fbf4e7;--frond:#fff}
.paint,.paint img,.air,.drift{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.paint{z-index:-1}
.paint img{object-fit:cover;object-position:65% 49%;opacity:0;transition:opacity .48s .55s;user-select:none}
.paint img.active{z-index:1;opacity:1;transition:opacity .95s ease}
.air{z-index:2;background:linear-gradient(90deg,var(--tint) -6%,color-mix(in srgb,var(--tint) 87%,transparent) 18%,color-mix(in srgb,var(--tint) 64%,transparent) 34%,transparent 54%);transition:background .6s}
.drift{z-index:3}
.drift svg{position:absolute;width:calc(7px + var(--i) * 1.7px);top:0;left:calc(44% + var(--i) * 8%);opacity:0;color:var(--frond);animation:fall calc(13s + var(--i) * 1.1s) linear calc(-2.8s * var(--i)) infinite}
.drift svg:nth-child(even){filter:blur(1px)}
.sea .drift svg{width:4px}
@keyframes fall{
  0%{transform:translate(32px,-20px) rotate(43deg)}
  12%{opacity:.58}
  38%{transform:translate(-8vw,18vh) rotate(140deg)}
  64%{opacity:.62;transform:translate(-5vw,330px) rotate(280deg)}
  85%,100%{opacity:0;transform:translate(-13vw,540px) rotate(390deg)}
}
.frame{width:var(--page-width);position:relative;margin:auto;min-height:clamp(548px,40vw,680px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:44px 0 102px;color:var(--tone);transition:color .75s}
.headline{width:fit-content;position:relative}
.eyebrow{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600;letter-spacing:.17em;line-height:1.45}
h1{font:900 clamp(66px,5.48vw,88px)/1.17 var(--font-serif);margin:19px 0 17px;letter-spacing:.048em}
h1 span{display:flex;align-items:center}
h1 i{font:700 .235em/1 var(--font-serif);display:inline-grid;place-items:center;letter-spacing:.12em;writing-mode:vertical-rl;border:1px solid #b74229;box-shadow:inset 0 0 0 1.7px #ffe5c2;border-radius:5px 4px 6px 3px;padding:.32em .24em .22em;background:#bc4931;color:#fff6e5;margin-left:.65em;transform:rotate(4deg);align-self:center}
.headline p{font-size:16px;line-height:1.8;color:#42564b;letter-spacing:.035em}
.small-break{display:none}
.hero-actions,.hero-controls,.hero-actions a,.paging,.where,.paging button{display:flex;align-items:center}
.hero-actions{gap:16px;margin-top:29px}
.hero-actions a{justify-content:center;gap:10px;height:50px;padding:0 26px;border:1px solid var(--tone);border-radius:30px;font-size:16px;font-weight:600;letter-spacing:.02em;transition:transform .35s var(--ease-out),box-shadow .4s,background .3s,border-color .5s}
.hero-actions .check{background:var(--tone);color:white;box-shadow:0 6px 16px #214b361a}
.hero-actions .read{background:#fffcf393}
.read i,.where i:last-child{transition:transform .36s var(--ease-out)}
.read i{font-size:19px}
.hero-actions a:hover{transform:translateY(-3px);box-shadow:0 8px 17px #0c372922}
.hero-actions .read:hover{background:#fffaf0}
.read:hover i{transform:translateX(4px)}
.hero-actions a:active{transform:translateY(0)}
.hero-controls{width:100%;justify-content:space-between;margin-top:clamp(28px,2.7vw,45px)}
.paging{gap:12px;font:600 15px/1.4 Georgia,serif;font-variant-numeric:tabular-nums}
.paging button{border:0;background:none;color:inherit;justify-content:center;cursor:pointer}
.paging .arrow{height:32px;width:32px;border:1px solid #284f444a;font-size:13px;border-radius:50%;transition:background .25s,color .25s}
.arrow:hover{color:var(--paper);background:var(--tone)}
.index{margin-left:3px}.total{margin-right:3px;opacity:.6;font-size:14px}
.segments{display:flex;gap:4px}
.segments button{height:32px;width:25px;transition:width .46s var(--ease-out)}
.segments button[aria-pressed=true]{width:52px}
.segments span{overflow:hidden;position:relative;width:100%;height:2px;background:#244b3a36;border-radius:2px}
.segments button:hover span{background:#28533b94}
.segments i{position:absolute;inset:0;background:var(--tone);transform-origin:left center;animation:progress 12.5s linear both}
.paging .play{width:26px;height:32px;opacity:.7}
.paging .play:hover{opacity:1}
.paused .drift svg,.paused .segments i{animation-play-state:paused}
.paused .segments button[aria-pressed=true] span{background:#28533b7a}
.where{gap:8px;background:#0d352db5;color:#fffced;padding:10px 17px;border-radius:40px;font-size:14px;letter-spacing:.055em;backdrop-filter:blur(12px);border:1px solid #ffffff50;transition:background .35s,transform .35s var(--ease-out)}
.where strong{font-weight:500;min-width:7.5em;text-align:center}
.where i{font-size:17px}
.where:hover{background:#10392fee;transform:translateY(-2px)}
.where:hover i:last-child{transform:translate(2px,-2px)}
.place-enter-active,.place-leave-active{transition:opacity .22s,transform .28s var(--ease-out)}
.place-enter-from{opacity:0;transform:translateY(5px)}
.place-leave-to{opacity:0;transform:translateY(-5px)}
@keyframes progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes unroll{from{opacity:0;transform:translateY(17px)}to{opacity:1;transform:none}}
@keyframes stamp{from{opacity:0;transform:scale(1.65) rotate(12deg)}to{opacity:1;transform:rotate(4deg)}}
@media(prefers-reduced-motion:no-preference){
 .eyebrow,h1 span,.headline p,.hero-actions,.hero-controls{animation:unroll .74s var(--ease-out) backwards}
 h1 span{animation-delay:.07s}h1 span+span{animation-delay:.15s}
 h1 i{animation:stamp .45s .56s var(--ease-out) backwards}
 .headline p{animation-delay:.21s}.hero-actions{animation-delay:.28s}.hero-controls{animation-delay:.34s}
}
@media(prefers-reduced-motion:reduce){.drift{display:none}.segments button[aria-pressed=true] span{background:var(--tone)}}
@media(min-width:1800px){.paint img{object-position:50% 41%}.air{background:linear-gradient(90deg,#fbf6e9e0 15%,#fbf6e98c 38%,transparent 61%)}}
@media(max-width:1200px){
 .paint img{object-position:61% 50%}.air{background:linear-gradient(90deg,#fbf6e9f2 2%,#fbf6e9bd 32%,transparent 61%)}
 h1{font-size:clamp(54px,6vw,67px)}.headline p{font-size:15px}.frame{min-height:512px;padding:44px 0 96px}
}
@media(max-width:1000px){
 .small-break{display:inline}.headline p{line-height:1.6}
 .frame{padding:38px 0 81px;min-height:486px}.hero-actions{gap:12px;margin-top:22px}
 .hero-actions a{padding:0 20px;font-size:15px;height:46px}.eyebrow{font-size:13px}
 .paint img{object-position:64% 50%}.air{background:linear-gradient(90deg,#fbf6e9f9 0%,#fbf6e9c9 32%,#fbf6e960 50%,transparent 70%)}
}
@media(max-width:760px){
 .frame{min-height:0;padding:32px 0 0;display:block}
 .headline{text-align:center;margin:auto}
 .eyebrow,h1 span,.hero-actions{justify-content:center}
 .eyebrow{font-size:12px;letter-spacing:.13em;gap:7px}.eyebrow svg{width:25px}
 h1{margin:10px 0 12px;font-size:clamp(40px,9.4vw,55px);line-height:1.16}
 h1 i{font-size:.28em}
 .headline p{font-size:14px;line-height:1.65;max-width:350px;text-wrap:balance;letter-spacing:0}
 .small-break{display:inline}
 .hero-actions{margin:18px 0 0;gap:10px}
 .hero-actions a{height:43px;font-size:14px;padding:0 18px;gap:6px}
 .hero-actions svg,.hero-actions i{width:16px;font-size:16px}
 .paint{background:linear-gradient(170deg,#fbf8f0,#faebd3)}
 .paint img{height:clamp(280px,64vw,385px);top:auto;object-position:85% 48%;mask-image:linear-gradient(0deg,#000 65%,transparent)}
 .air{background:linear-gradient(0deg,#0a251daf 0%,transparent 19%);top:auto;height:100%}
 .hero-controls{margin-top:clamp(157px,36vw,245px);padding-bottom:49px;color:white;gap:9px}
 .where{font-size:12px;padding:8px 10px;gap:4px;letter-spacing:0}
 .where i{font-size:14px}
 .paging{gap:6px;order:2;padding:2px 4px;background:#062e257d;backdrop-filter:blur(6px);border-radius:30px}.paging .arrow{width:29px;height:29px;background:#112e26a3;border-color:#fff8}
 .paging .segments{display:none}.paging .total{opacity:.9;margin-right:0;font-weight:400;font-size:13px}
 .paging .index,.paging .total{line-height:1}.paging .total:before{content:"/";margin-right:7px}
 .paging .index{margin-left:1px}
 .paging .play{opacity:1;width:20px}
 .drift{top:37%}
}
@media(max-width:365px){
 .hero-actions a{padding:0 13px;font-size:13px}
 .where{padding-inline:8px}.where i:last-child{display:none}
 .paging{gap:4px}.hero-controls{gap:4px}
}
</style>
