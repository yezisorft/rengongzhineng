<template>
  <section class="landscape" :class="[scene.key, { paused: !running }]" ref="root" aria-label="浙江风物画卷" aria-roledescription="轮播"
    @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)" @touchstart.passive="touchStart" @touchend.passive="touchEnd">
    <div class="paint" aria-hidden="true">
      <img v-for="(place, i) in scenes" :key="place.key" :src="'/images/' + place.key + '.webp'"
        :fetchpriority="i ? 'low':'high'" :class="{ active:i === current }" alt="" draggable="false">
      <div class="air"></div>
      <div class="drift">
        <svg v-for="i in 6" :key="i" :style="{'--i':i}" viewBox="0 0 40 20">
          <path d="M1 18Q10 -3 39 2Q26 22 1 18" fill="currentColor"/>
        </svg>
      </div>
    </div>
    <div class="frame">
      <div class="headline">
        <h1><span>寻味浙江</span><span>守护每一口</span></h1>
        <p>工坊上架前核对食品标签，<br class="small-break">消费者选购时读懂配料与营养。</p>
        <div class="hero-actions">
          <a class="primary" href="/label/index.html?view=workshop">工坊标签核对</a>
          <a class="ghost" href="/label/index.html?view=consumer">查看商品卡</a>
        </div>
      </div>
      <div class="scenes" @pointerenter="pauseOnHover" @pointerleave="rest=false">
        <div class="places" role="group" aria-label="选择画卷">
          <button v-for="(place,i) in scenes" :key="place.key" type="button" :aria-pressed="i===current"
            :aria-label="place.city + place.craft" @click="select(i)">
            {{ place.city }}<span class="line"><i v-if="current===i" :key="generation"></i></span>
          </button>
        </div>
        <button type="button" class="play" :aria-label="play ? '暂停轮播' : '继续轮播'" @click="togglePlay">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path v-if="play" d="M4 3h2.4v10H4zm5.6 0H12v10H9.6z"/><path v-else d="M4.5 2.5l8.5 5.5-8.5 5.5z"/>
          </svg>
        </button>
      </div>
      <!-- 切换画卷时只替换题款内容，保留链接的键盘焦点。 -->
      <router-link class="inscription" :to="'/ich-foods?food='+scene.id"
        :aria-label="'查看' + scene.city + scene.craft + '的技艺档案'" @pointerenter="pauseOnHover" @pointerleave="rest=false">
        <Transition name="inscribe" mode="out-in">
          <span class="inscription-text" :key="scene.key">
            <span class="craft">{{ scene.craft }}</span>
            <span class="sign"><span class="city">{{ scene.city }}</span><i class="stamp" aria-hidden="true">{{ scene.stamp }}</i></span>
          </span>
        </Transition>
      </router-link>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
// 三幅画卷对应三项技艺档案。题款上的印文取自技艺本身：茶、酒、鲞。
const scenes = [
  { key:'river', city:'杭州', craft:'西湖龙井', stamp:'茶', id:1 },
  { key:'canal', city:'绍兴', craft:'黄酒酿制', stamp:'酒', id:2 },
  { key:'sea', city:'舟山', craft:'岱山鱼鲞', stamp:'鲞', id:19 }
]
const root = ref(null), current = ref(0), generation = ref(0)
const scene = computed(() => scenes[current.value])
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const play = ref(!reduced.matches)
const inFrame = ref(false), visible = ref(!document.hidden), rest = ref(false)
const running = computed(() => play.value && visible.value && inFrame.value && !rest.value)
function pauseOnHover(event) {
  // 触屏点按会合成鼠标悬停，但通常不会同时触发鼠标离开。
  if (event.pointerType === 'mouse') rest.value = true
}
function togglePlay() {
  play.value = !play.value
  if (play.value) rest.value = false
}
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
.landscape{position:relative;background:#f7efdb;isolation:isolate;--tint:#f9f4e8;--tone:#123f35;--frond:#768739;overflow:hidden}
.landscape.canal{--tone:#4d3522;--tint:#fcf1df;--frond:#c37319}
.landscape.sea{--tone:#143b4b;--tint:#faf4e8;--frond:#fff}
.paint,.paint img,.air,.drift{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.paint{z-index:-1}
/* 交叉淡入，当前画面缓慢推近；离场画面保持原位淡出，避免跳动。 */
.paint img{object-fit:cover;object-position:65% 49%;opacity:0;transform:scale(1.06);user-select:none;transition:opacity 1.3s var(--ease-out),transform 0s 1.3s}
.paint img.active{z-index:1;opacity:1;transform:scale(1);transition:opacity 1.3s var(--ease-out),transform 14s cubic-bezier(.3,.1,.4,1)}
.air{z-index:2;background:linear-gradient(90deg,var(--tint) -6%,color-mix(in srgb,var(--tint) 88%,transparent) 20%,color-mix(in srgb,var(--tint) 60%,transparent) 36%,transparent 56%);transition:background .8s}
.drift{z-index:3}
.drift svg{position:absolute;width:calc(7px + var(--i) * 1.6px);top:0;left:calc(46% + var(--i) * 8%);opacity:0;color:var(--frond);animation:fall calc(14s + var(--i) * 1.2s) linear calc(-2.9s * var(--i)) infinite}
.sea .drift svg{width:4px}
@keyframes fall{
  0%{transform:translate(32px,-20px) rotate(43deg)}
  12%{opacity:.5}
  38%{transform:translate(-8vw,18vh) rotate(140deg)}
  64%{opacity:.5;transform:translate(-5vw,330px) rotate(280deg)}
  85%,100%{opacity:0;transform:translate(-13vw,540px) rotate(390deg)}
}
.frame{width:var(--page-width);position:relative;margin:auto;min-height:clamp(560px,41vw,700px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:40px 0 104px;color:var(--tone);transition:color .8s}
.headline{position:relative}
h1{font:700 clamp(62px,5.3vw,86px)/1.2 var(--font-serif);letter-spacing:.06em;margin:0 0 22px}
h1 span{display:block}
.headline p{font-size:17px;line-height:1.9;color:color-mix(in srgb,var(--tone) 78%,#555);letter-spacing:.06em}
.small-break{display:none}
.hero-actions{display:flex;gap:14px;margin-top:36px}
.hero-actions a{display:inline-flex;align-items:center;justify-content:center;height:50px;padding:0 30px;border:1px solid var(--tone);border-radius:var(--radius);font-size:16px;letter-spacing:.14em;transition:background-color .35s,color .35s,border-color .8s}
.hero-actions .primary{background:var(--tone);color:#fbf7ee}
.hero-actions .primary:hover{background:color-mix(in srgb,var(--tone) 86%,#000)}
.hero-actions .ghost{background:color-mix(in srgb,var(--tint) 55%,transparent)}
.hero-actions .ghost:hover{background:var(--tone);color:#fbf7ee}

.scenes{position:absolute;left:0;bottom:44px;display:flex;align-items:center;gap:30px}
.places{display:flex;gap:30px}
.places button,.play{border:0;background:none;color:inherit;cursor:pointer;font:inherit}
.places button{position:relative;padding:8px 0 12px;font-size:15px;letter-spacing:.32em;opacity:.5;transition:opacity .4s}
.places button:hover,.places button[aria-pressed=true]{opacity:1}
.line{position:absolute;left:0;right:.32em;bottom:0;height:1px;background:color-mix(in srgb,currentColor 22%,transparent);overflow:hidden}
.line i{position:absolute;inset:0;background:currentColor;transform-origin:left center;animation:progress 12.5s linear both}
.play{display:grid;place-items:center;width:28px;height:28px;opacity:.55;transition:opacity .3s}
.play:hover{opacity:1}
.paused .drift svg,.paused .line i{animation-play-state:paused}
@keyframes progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}

/* 题款：落在画面留白处，竖排技艺名与城市，下钤小印，点按进入技艺档案。 */
.inscription{position:absolute;left:43.5%;top:clamp(56px,6vw,92px);color:var(--tone);text-shadow:0 0 14px var(--tint),0 0 4px var(--tint)}
.inscription-text{display:flex;flex-direction:row-reverse;align-items:flex-start;gap:12px}
.craft{writing-mode:vertical-rl;font:400 clamp(26px,2.2vw,34px)/1.1 var(--font-kai);letter-spacing:.34em}
.sign{display:flex;flex-direction:column;align-items:center;gap:12px;padding-top:2.6em}
.city{writing-mode:vertical-rl;font:400 17px/1 var(--font-kai);letter-spacing:.5em}
.stamp{display:grid;place-items:center;width:27px;height:27px;font:700 15px/1 var(--font-serif);font-style:normal;color:#fdf1e3;background:var(--seal);border-radius:3px 2px 3px 2px;box-shadow:inset 0 0 0 2px #fdf1e33a;text-shadow:none;transition:transform .6s var(--ease-soft)}
.inscription:hover .stamp{transform:rotate(-8deg) scale(1.08)}
.inscription:hover .craft{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.4em}
.inscribe-enter-active{transition:opacity 1s .45s var(--ease-out),transform 1.2s .45s var(--ease-soft)}
.inscribe-leave-active{transition:opacity .4s var(--ease-out)}
.inscribe-enter-from{opacity:0;transform:translateY(-14px)}
.inscribe-leave-to{opacity:0}

@keyframes unroll{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){
 h1 span,.headline p,.hero-actions,.scenes{animation:unroll .9s var(--ease-soft) backwards}
 h1 span+span{animation-delay:.08s}
 .headline p{animation-delay:.18s}.hero-actions{animation-delay:.26s}.scenes{animation-delay:.34s}
}
@media(prefers-reduced-motion:reduce){.drift{display:none}.paint img,.paint img.active{transform:none}.line i{animation:none;transform:none}}
@media(min-width:1600px){.inscription{left:47%}}
@media(min-width:1800px){.paint img{object-position:50% 41%}.air{background:linear-gradient(90deg,#f9f4e8e0 15%,#f9f4e88c 38%,transparent 61%)}}
@media(max-width:1200px){
 .paint img{object-position:61% 50%}.air{background:linear-gradient(90deg,var(--tint) 2%,color-mix(in srgb,var(--tint) 74%,transparent) 32%,transparent 61%)}
 h1{font-size:clamp(52px,5.8vw,66px)}.headline p{font-size:16px}.frame{min-height:540px}
}
@media(max-width:1000px){
 .small-break{display:inline}.headline p{line-height:1.75}
 .frame{min-height:500px;padding-bottom:96px}.hero-actions{gap:12px;margin-top:28px}
 .hero-actions a{padding:0 22px;font-size:15px;height:46px;letter-spacing:.1em}
 .paint img{object-position:64% 50%}.air{background:linear-gradient(90deg,var(--tint) 0%,color-mix(in srgb,var(--tint) 80%,transparent) 32%,color-mix(in srgb,var(--tint) 40%,transparent) 50%,transparent 70%)}
 .inscription{left:auto;right:2%}
}
@media(max-width:760px){
 .frame{min-height:0;padding:28px 0 0;display:block}
 h1{margin:0 0 12px;font-size:clamp(40px,10.6vw,56px);line-height:1.2}
 .headline p{font-size:14px;line-height:1.75;letter-spacing:.04em}
 .hero-actions{margin-top:20px;gap:10px}
 .hero-actions a{height:44px;font-size:14px;padding:0 20px;letter-spacing:.08em}
 .paint{background:linear-gradient(170deg,#fbf8f0,#f6ead3)}
 .paint img{height:clamp(300px,76vw,410px);top:auto;object-position:84% 48%;-webkit-mask-image:linear-gradient(0deg,#000 68%,transparent);mask-image:linear-gradient(0deg,#000 68%,transparent)}
 .air{background:linear-gradient(0deg,#0a251d9e 0%,transparent 22%);top:auto;height:100%}
 .scenes{position:relative;left:auto;bottom:auto;margin-top:clamp(214px,58vw,320px);padding-bottom:22px;color:#fff;gap:20px}
 .places{gap:22px}
 .places button{font-size:14px;opacity:.72}
 .inscription{left:auto;right:2px;top:30px}
 .inscription-text{gap:8px}
 .craft{font-size:22px}
 .city{font-size:13px}.sign{gap:8px}
 .stamp{width:21px;height:21px;font-size:12px}
 .drift{top:40%}
}
@media(max-width:365px){
 .hero-actions a{padding:0 14px;font-size:13px}
 .places{gap:16px}
}
</style>
