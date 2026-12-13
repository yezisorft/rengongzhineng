<template>
  <div class="ich-page">
    <section class="ich-banner">
      <div class="ich-banner__inner">
        <h1>浙江非遗食品图册</h1>
        <p>从龙井茶的手工辉锅，到鉴湖边的立冬开酿，沿着浙江十一座城，读懂一方水土的风味。</p>
      </div>
    </section>

    <nav class="chapter-links" aria-label="图册目录">
      <router-link v-for="chapter in chapters" :key="chapter.id" :to="'/ich-foods#' + chapter.id">
        <b aria-hidden="true">{{ chapter.numeral }}</b>{{ chapter.label }}
      </router-link>
    </nav>

    <main class="ich-main">
      <section id="crafts" class="ich-section">
        <div class="sec-head">
          <h2><span>壹</span>传统技艺</h2>
          <label class="field">
            <el-icon aria-hidden="true"><Search /></el-icon>
            <input v-model="searchText" type="search" class="search-input" aria-label="搜索食品名、地区或工艺" placeholder="搜索食品、地区或工艺">
          </label>
        </div>
        <div class="atlas-controls">
          <div class="filter-pills" role="group" aria-label="按地区筛选">
            <button v-for="city in cities" :key="city" class="pill" type="button"
              :aria-pressed="regionFilter === city" @click="regionFilter = city">{{ city }}</button>
          </div>
          <label class="demo-filter">
            <input v-model="examplesOnly" type="checkbox"> 仅看标签示例
          </label>
        </div>

        <div v-if="!filteredFoods.length" class="no-food">
          <p>未找到匹配的技艺，试试其他地区或关键词。</p>
          <button class="ich-btn" type="button" @click="clearFilters">清空筛选</button>
        </div>
        <TransitionGroup v-else tag="div" class="food-grid" name="folio" appear>
          <button v-for="(item, i) in filteredFoods" :key="item.id" type="button" class="food-card"
            :style="{ '--delay': Math.min(i, 5) * 50 + 'ms' }"
            :aria-label="item.name + '，查看详情'" aria-haspopup="dialog" @click="openEntry('foods', i)">
            <span class="food-heading">
              <CraftMark :id="item.id" />
              <span class="food-title">
                <strong>{{ item.shortName }}</strong>
                <span class="food-region">{{ item.region }}</span>
              </span>
              <span v-if="item.hasDemoCase" class="has-label">标签示例</span>
            </span>
            <span class="food-intro">{{ item.craftIntro }}</span>
          </button>
        </TransitionGroup>
      </section>

      <section id="creations" class="ich-section">
        <div class="sec-head">
          <h2><span>贰</span>文创礼盒</h2>
        </div>
        <div class="wc-grid">
          <article v-for="(wc, i) in CULTURAL_CREATIONS" :key="wc.id" class="wc-card">
            <button class="artwork" type="button" aria-haspopup="dialog" :aria-label="'放大查看' + wc.title" @click="openEntry('designs', i)">
              <img :src="wc.image" :alt="wc.title" loading="lazy" width="600" height="400">
            </button>
            <h3>{{ wc.title }}</h3>
            <p>{{ wc.desc }}</p>
          </article>
        </div>
      </section>

      <section id="characters" class="ich-section">
        <div class="sec-head">
          <h2><span>叁</span>非遗 IP</h2>
        </div>
        <div class="ip-grid">
          <article v-for="(ip, i) in ICH_IP_CHARACTERS" :key="ip.id" class="ip-card">
            <button class="ip-portrait" type="button" aria-haspopup="dialog" :aria-label="'查看' + ip.name + '形象与动作'" @click="openEntry('characters', i)">
              <img :src="ip.mainImg" :alt="ip.name" loading="lazy">
              <img :src="ip.actionImg" :alt="ip.name + '动作设计'" loading="lazy">
            </button>
            <div>
              <h3>{{ ip.name }}</h3>
              <div class="ip-origin">{{ ip.ichName }}</div>
              <p>{{ ip.story }}</p>
            </div>
          </article>
        </div>
      </section>
    </main>
    <SiteFooter />

    <dialog ref="reader" class="reader" :class="{ wide: shelf !== 'foods' }" aria-labelledby="detail-title"
      @click.self="closeReader" @keydown.left.prevent="turn(-1)" @keydown.right.prevent="turn(1)" @cancel.prevent="closeReader">
      <article v-if="selected" class="sheet">
        <div class="reader-bar">
          <span>{{ shelfTitle }}<em>{{ serial(cursor + 1) }} / {{ serial(entries.length) }}</em></span>
          <div>
            <button v-if="entries.length > 1" type="button" aria-label="上一项" @click="turn(-1)"><el-icon><ArrowLeft /></el-icon></button>
            <button v-if="entries.length > 1" type="button" aria-label="下一项" @click="turn(1)"><el-icon><ArrowRight /></el-icon></button>
            <button class="modal-close" type="button" aria-label="关闭详情" autofocus @click="closeReader"><el-icon><Close /></el-icon></button>
          </div>
        </div>
        <div :key="selected.id" class="reader-body" aria-live="polite">
          <template v-if="shelf === 'foods'">
            <div class="modal-heading">
              <CraftMark :id="selected.id" />
              <div>
                <h3 id="detail-title">{{ selected.name }}</h3>
                <small class="meta"><span>{{ selected.region }}</span><span>{{ selected.level }}</span><span>{{ selected.unit }}</span></small>
              </div>
            </div>
            <div class="modal-box">
              <h4>技艺与风味</h4>
              <p>{{ selected.craftIntro }}</p>
            </div>
            <div class="modal-box">
              <h4>商品包装资料</h4>
              <p>{{ selected.packagingNote }}</p>
            </div>
            <div class="modal-actions">
              <template v-if="selected.hasDemoCase">
                <a :href="'/label/index.html?view=workshop&food=' + selected.id" class="ich-btn ich-btn--primary">核对模拟标签</a>
                <a :href="'/label/index.html?view=consumer&food=' + selected.id" class="ich-btn">查看示例商品卡</a>
              </template>
              <template v-else>
                <a href="/label/index.html?view=workshop" class="ich-btn ich-btn--primary">工坊手动核对</a>
                <a href="/label/index.html?view=consumer&tab=self" class="ich-btn">消费者选图自查</a>
              </template>
            </div>
          </template>
          <template v-else>
            <div class="gallery" :class="{ character: shelf === 'characters' }">
              <img :src="selected.image || selected.mainImg" :alt="selected.title || selected.name">
              <img v-if="selected.actionImg" :src="selected.actionImg" :alt="selected.name + '动作设计'">
            </div>
            <h3 id="detail-title">{{ selected.title || selected.name }}</h3>
            <small class="meta"><span>{{ selected.tag || selected.ichName }}</span><span>{{ unitName(selected.unit || selected.region) }}</span></small>
            <p>{{ selected.desc || selected.story }}</p>
          </template>
        </div>
      </article>
    </dialog>
  </div>
</template>

<script setup>
import { computed, h, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ICH_FOODS_22, CULTURAL_CREATIONS, ICH_IP_CHARACTERS } from '@/data/ichPortalData'
import SiteFooter from '@/components/SiteFooter.vue'

const serial = n => String(n).padStart(2, '0')
const unitName = text => text.replace(/单元$/, '')
const chapters = [
  { id: 'crafts', label: '传统技艺', numeral: '壹' },
  { id: 'creations', label: '文创礼盒', numeral: '贰' },
  { id: 'characters', label: '非遗 IP', numeral: '叁' }
]
const cities = ['全部地区', ...new Set(ICH_FOODS_22.map(item => item.region))]
const searchText = ref('')
const regionFilter = ref(cities[0])
const examplesOnly = ref(false)

function clearFilters() {
  searchText.value = ''
  regionFilter.value = cities[0]
  examplesOnly.value = false
}

const filteredFoods = computed(() => {
  const query = searchText.value.trim().toLowerCase()
  return ICH_FOODS_22.filter(item =>
    (regionFilter.value === cities[0] || item.region === regionFilter.value)
    && (!examplesOnly.value || item.hasDemoCase)
    && [item.name, item.shortName, item.region, item.craftIntro, item.unit, item.category, item.level]
      .some(value => value.toLowerCase().includes(query))
  )
})

// 阅读时保留筛选顺序，弹窗关闭后原来的触发按钮重新获得焦点。
const reader = ref(null)
const shelf = ref('')
const cursor = ref(0)
const entries = computed(() => ({
  foods: filteredFoods.value, designs: CULTURAL_CREATIONS, characters: ICH_IP_CHARACTERS
})[shelf.value] || [])
const shelfTitle = computed(() => ({ foods: '传统技艺', designs: '文创礼盒', characters: '非遗 IP' })[shelf.value])
const selected = computed(() => entries.value[cursor.value])
const route = useRoute()
const router = useRouter()

function foodLocation(id) {
  const query = { ...route.query }
  if (id) query.food = String(id)
  else delete query.food
  return { path: route.path, hash: route.hash, query }
}
async function displayEntry(group, index) {
  shelf.value = group
  cursor.value = index
  await nextTick()
  if (!reader.value || !selected.value) return
  if (!reader.value.open) reader.value.showModal()
  reader.value.scrollTop = 0
}
function openEntry(group, index) {
  if (group !== 'foods') return displayEntry(group, index)
  // 只为首次打开新增一条历史记录。同一篇章内翻页时替换当前地址。
  router.push({ ...foodLocation(filteredFoods.value[index].id), state: { atlasList: route.fullPath } })
}
function turn(direction) {
  const index = (cursor.value + direction + entries.value.length) % entries.value.length
  if (shelf.value === 'foods') router.replace(foodLocation(entries.value[index].id))
  else displayEntry(shelf.value, index)
}
function dismiss() {
  reader.value?.close()
  shelf.value = ''
}
function closeReader() {
  if (shelf.value !== 'foods') return dismiss()
  // 从本页目录进入时回退到目录，站外或首页深链则仅移除 food 参数。
  const history = router.options.history.state
  const list = foodLocation()
  if (history.atlasList === router.resolve(list).fullPath && history.back === history.atlasList) router.back()
  else router.replace({ ...list, state: { atlasList: null } })
}
watch(() => route.query.food, value => {
  if (route.path !== '/ich-foods') return
  if (value === undefined) {
    if (shelf.value === 'foods') dismiss()
    return
  }
  const record = ICH_FOODS_22.find(item => String(item.id) === value)
  if (!record) {
    router.replace(foodLocation())
    return
  }
  if (!filteredFoods.value.includes(record)) clearFilters()
  displayEntry('foods', filteredFoods.value.indexOf(record))
}, { immediate: true })
onBeforeUnmount(dismiss)

// 每种技艺一枚线描图记，依照档案编号查找，筛选和排序不改变图文对应关系。
const motifs = {
  1: 'M8 27h47c-1 11-9 19-19 20h-9C16 45 10 38 8 27ZM22 47v4h19v-4M14 33h35M29 27C31 17 38 8 49 8c0 10-8 16-20 19ZM29 27 41 16M28 25C19 25 12 20 12 12c9 0 16 4 16 13ZM20 19l8 6',
  2: 'M22 12h20l4 6-3 3c4 5 10 9 10 17 0 7-4 13-9 16H20C14 51 11 45 11 38c0-8 6-13 10-17l-3-3 4-6ZM20 18h24M22 22h20M26 22l-5 10M25 23l6 7M32 29l10 10-10 10-10-10ZM31 36v6M29 39h5',
  3: 'M39 16c3-4 7-11 12-7 4 3-1 7-4 10l-3 4c-2 5 2 7-2 15-6 12-22 19-30 11-7-8-3-22 7-26 8-3 15-1 20-7ZM39 16l7 6M17 30c-5 4-6 12 1 15 8 4 22-9 20-15-2-5-16-5-21 0ZM21 34c-2 1-4 6 0 7 4 0 8-3 9-6M11 13q9-6 17 0M15 17q5-4 10 0',
  4: 'M9 42 21 17 38 9l17 30-17 15ZM21 17l17 37M9 42l20-8M30 38 53 34M15 28l19 20M24 22l21-3M31 13l17 32M38 32q-12-11-13-4t13 4q13-13 12-5t-12 5ZM38 32l-5 13m5-13 9 7',
  5: 'M9 38v6c0 6 11 10 23 10s23-4 23-10v-6M9 38c0 6 11 10 23 10s23-4 23-10-11-10-23-10S9 32 9 38ZM17 30a17 17 0 1 1 31 0M20 21l3 1m5-7 1 2m6-4 2 2m5 4-2 1m-8 1 2 2M20 38l2-1m6-3 2 2m8-2 1 2m5 3-2 1m-12 1 2 1',
  6: 'M8 34l13-6 15 6v13l-13 6-15-6ZM8 34l15 6 13-6M23 40v13M36 34l6-3 14 6v12l-12 5-8-4M36 40l8 2 12-5M44 42v12M19 26V15l13-6 14 6v13l-9 4M19 15l15 6 12-6M34 21v11M12 40l6 2M41 22v3',
  7: 'M10 38C9 24 22 11 37 11c13 0 20 9 17 21-3 11-14 20-29 20C14 52 10 45 10 38ZM13 42c18 7 36-5 41-20M17 30c6-8 13-13 24-14M40 24l3-2m-12 5-2 1m9 4-2 2m-14 2 2-1m9-16 1 1',
  8: 'M6 40h52l-7 6H13ZM19 36a13 13 0 1 1 26 0M12 40c0-26 40-26 40 0M29 19a3 3 0 1 1 6 0M25 54h14M24 11l-2-4m20 0-2 4M43 33l2 3M20 33q5-7 12-7',
  9: 'M10 17 32 9l22 8v8l-8 4v6l8 4v8l-22 8-22-8v-8l8-4v-6l-8-4ZM10 17l22 8 22-8M32 25v8l-8 4v6l8 4v8M24 37l-6-2M24 43l-14-4M32 33l14-4M32 47l22-8M28 17l4-2 5 2-5 2Z',
  10: 'M30 13c-6-6-15-2-19 6-4 10-3 25 9 31 7 3 11 2 13-2 6 7 20-1 22-16 2-13-8-26-17-22l-7 5M31 14c-5 7 3 10-2 18s6 10 4 16M18 17q-6 9-1 15t4 12M23 19q-3 6 0 10m16-12q9 6 5 13t1 10M37 24q3 4-1 10t1 8',
  11: 'M8 33l28-15 19 6v11L28 51 8 44ZM8 33l20 7 27-16M28 40v11M26 23l19 7M17 28l19 7M19 16l15-8 20 7v7M19 16v10M19 16l13 4M46 20l8-5M17 36v11M36 35v11M45 30v11',
  12: 'M9 39a23 13 0 1 0 46 0M9 39c0-9 11-15 23-15 13 0 23 5 23 15M9 39c8 8 37 9 46 0M17 26l2-11 20-6 13 13-3 5M19 15l17 6 16 1M15 35l12-5 8 5 12-3M22 38l3-1m14 2 3-1',
  13: 'M7 29c9-7 41-7 50 0-1 16-13 23-25 23S8 45 7 29ZM7 29c13 8 37 8 50 0M23 51v3h18v-3M14 31a8 8 0 1 1 14-1M29 30a8 8 0 1 1 14 2M40 18l12-10M44 21l12-8M19 25l2-2m11 4 1-2',
  14: 'M6 35c20-4 15-19 24-19s9 13 17 11c5-1 10 0 10 6-3 11-25 21-39 16C12 47 7 43 6 35ZM7 35c10 3 22 4 31-9M22 27l3 3M26 22l4 4M25 47q14-1 24-12M12 20l5-7m32 4-5-7',
  15: 'M14 33a18 18 0 1 0 34 0c4-8-3-18-12-18 4-8-8-11-8 0-9 0-16 10-12 18M15 29l-9 4 9 4m10-11v2m14 0v-2M24 38q6-6 13 0-6 13-13 0ZM45 25l8-7-2 11 6 3-8 7M23 51l-4 4m19-4 4 4',
  16: 'M16 12h32v8H16ZM19 20l-6 6v20c0 5 2 7 8 7h22c6 0 8-2 8-7V26l-6-6M13 29h38M13 45h38M20 33h8v8h-8Zm15 0h9v8h-9ZM21 15v2m6-2v2m6-2v2m6-2v2',
  17: 'M8 35h48c-4 15-12 18-24 18S12 50 8 35ZM12 42h40M16 48h32M12 14l43-6M12 19l43-6M24 35V16q0-5 5-6M30 35V16q0-6 6-7M36 35V16q0-5 6-8M42 35V15M24 28q-6 0-8 7m25-6q5 0 9 6',
  18: 'M6 39h52L46 49H18ZM18 39V22h29v17M14 22l17-11 21 11ZM25 39V25m8 0v14m7 0v-14M13 54q5 3 10 0t10 0 10 0 10 0M10 28l7 10m36-10-7 10',
  19: 'M19 32Q34 10 56 32 34 54 19 32ZM19 32 7 22v20ZM43 23c-5 6-5 12 0 18M46 30h1m-16-8-4-8 15 8M31 42l-2 7 11-7M27 27l5 5-5 5m7-10 4 5-4 5',
  20: 'M6 40h52l-7 7H14ZM11 39c-7-12 11-17 11-26q10 5 12 13M24 39c-4-13 13-16 15-25 2 7 20 12 15 25M32 34q0-8 7-14m8 15q1-7-7-15m-25 9 7-11M18 53h28',
  21: 'M9 39 36 12q6-6 14 2t2 14L24 55q-6 4-13-3T9 39ZM9 39q6-4 13 3t2 13M18 32q7-4 14 5t1 10M36 12q-4 5 4 13t12 3M40 14l7 9m-6-6 3-3M15 43l5 6',
  22: 'M26 8h12v8H26ZM28 16v9c0 4-12 5-12 14v10q0 5 5 5h22q5 0 5-5V39c0-9-12-10-12-14v-9M17 35h30M16 47h32M24 41h16M8 23l6 7m36 0 6-7'
}
function CraftMark({ id }) {
  return h('svg', {
    viewBox: '0 0 64 64', class: 'craft-mark', 'aria-hidden': 'true',
    'stroke-width': '1.8', stroke: 'currentColor', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  }, [h('path', { d: motifs[id] || motifs[8] })])
}
</script>

<style scoped>
.ich-page {
  --ink: #16352d;
  --muted: #64706a;
  --cinnabar: var(--seal);
  --ease: var(--ease-soft);
  min-height: 100vh;
  color: var(--ink);
  background: var(--paper);
}
button {
  cursor: pointer;
  color: inherit;
  border: 0;
  background: none;
  font: inherit;
}
:is(button, a, input):focus-visible { outline: 2px solid var(--pine); outline-offset: 3px }
h1, h2, h3, h4, .food-heading strong { font-family: var(--font-serif); font-weight: 600 }
h1, h2, h3, h4, p { margin: 0 }
.ich-main, .ich-banner__inner, .chapter-links { width: var(--page-width); margin-inline: auto }

.ich-banner { position: relative; isolation: isolate; overflow: hidden; background: #f3efe3 }
.ich-banner::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(90deg, #f8f5ee 6%, #f8f5eeee 26%, #f8f5ee99 44%, transparent 70%),
    url('/images/river.webp') center 59% / cover no-repeat;
  animation: spread 9s var(--ease-out) both;
}
.ich-banner__inner { padding-block: clamp(64px, 6.4vw, 108px); animation: lift .9s var(--ease) both }
h1 { font-size: clamp(36px, 3.8vw, 58px); font-weight: 700; letter-spacing: .08em; line-height: 1.2 }
.ich-banner p { max-width: min(28em, 50%); margin-top: 20px; color: #3f5249; font-size: 16px; line-height: 2; letter-spacing: .04em; text-wrap: pretty }

.chapter-links { display: flex; gap: clamp(28px, 5vw, 72px); border-bottom: 1px solid var(--rule) }
.chapter-links a { display: flex; align-items: center; gap: 12px; padding: 22px 0; font: 500 17px/1.4 var(--font-serif); letter-spacing: .12em; color: #3d4c45; transition: color .3s }
.chapter-links b { font-weight: 600; color: var(--cinnabar) }
.chapter-links a:hover { color: var(--ink) }

.ich-main { padding-block: 64px 112px; display: grid; grid-template-columns: minmax(0,1fr); gap: 104px }
.ich-section { scroll-margin-top: 96px }
.sec-head { display: flex; align-items: center; flex-wrap: wrap; gap: 24px; padding-bottom: 22px; border-bottom: 1px solid var(--ink) }
.sec-head h2 { display: inline-flex; align-items: center; gap: 16px; font-size: clamp(26px, 2.2vw, 34px); letter-spacing: .12em }
.sec-head h2 span {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-size: 16px;
  letter-spacing: 0;
  color: #fbf1e4;
  background-color: var(--cinnabar);
  border-radius: 2px;
  box-shadow: inset 0 0 0 2px var(--cinnabar), inset 0 0 0 3px #fbf1e4aa;
}
.field {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
  width: min(300px, 46%);
  border-bottom: 1px solid var(--rule-strong);
  color: var(--muted);
  transition: border-color .3s;
}
.field:focus-within { border-color: var(--ink) }
.field .search-input { background: none; color: var(--ink); border: 0; outline: none; min-width: 0; flex: 1; height: 40px; font-size: 15px; letter-spacing: .04em }
.search-input::placeholder { color: #8a938d }
.atlas-controls, .filter-pills, .demo-filter { display: flex; align-items: center; flex-wrap: wrap }
.atlas-controls { padding-block: 18px 8px; justify-content: space-between; gap: 12px 24px }
.filter-pills { gap: 4px 24px }
.pill {
  position: relative;
  padding: 8px 0;
  font-size: 15px;
  white-space: nowrap;
  letter-spacing: .06em;
  color: #6a746e;
  transition: color .3s;
}
.pill::after { content: ""; position: absolute; left: 0; right: 0; bottom: 2px; height: 1px; background: currentColor; transform: scaleX(0); transition: transform .5s var(--ease) }
.pill:hover { color: var(--ink) }
.pill[aria-pressed=true] { color: var(--ink); font-weight: 600 }
.pill[aria-pressed=true]::after { transform: scaleX(1) }
.demo-filter { gap: 8px; cursor: pointer; color: var(--ink); font-size: 14px; letter-spacing: .06em; padding-block: 8px }
.demo-filter input { accent-color: var(--pine); width: 15px; height: 15px; cursor: pointer }
.no-food { text-align: center; padding-block: 56px; color: var(--muted) }
.no-food .ich-btn { margin-top: 18px; color: var(--ink) }

.food-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 52px }
.food-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  text-align: left;
  padding: 30px 0 32px;
  border-bottom: 1px solid var(--rule);
}
.food-heading, .modal-heading { display: flex; align-items: center; gap: 18px; width: 100% }
.craft-mark {
  flex: none;
  display: block;
  width: clamp(46px, 3.8vw, 56px);
  height: auto;
  color: var(--pine);
  transition: transform .9s var(--ease), color .4s;
}
.food-title { display: grid; gap: 4px }
.food-heading strong { font-size: clamp(20px, 1.6vw, 24px); line-height: 1.3; letter-spacing: .08em; width: fit-content; background-image: linear-gradient(currentColor,currentColor); background-size: 0 1px; background-position: 0 100%; background-repeat: no-repeat; transition: background-size .7s var(--ease) }
.food-region { color: var(--muted); font-size: 13px; letter-spacing: .14em }
.has-label { align-self: start; margin-left: auto; padding-top: 4px; color: var(--cinnabar); font-size: 13px; letter-spacing: .12em; white-space: nowrap }
.food-intro {
  font-size: 14px;
  color: #515e58;
  line-height: 1.9;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
@media (hover: hover) {
  .food-card:hover .craft-mark { transform: rotate(-8deg) scale(1.06); color: var(--cinnabar) }
  .food-card:hover strong { background-size: 100% 1px }
}
.folio-enter-active { animation: lift .6s var(--delay) var(--ease) backwards }
.folio-move { transition: transform .5s var(--ease) }

.wc-grid, .ip-grid { margin-top: 40px }
.wc-grid { display: grid; gap: 48px 28px; grid-template-columns: repeat(4, minmax(0,1fr)) }
.wc-card, .ip-card { min-width: 0 }
.artwork, .ip-portrait { position: relative; overflow: hidden; width: 100%; display: block; background: #ebe4d5 }
.artwork { margin-bottom: 18px; cursor: zoom-in }
.artwork img { width: 100%; height: auto; aspect-ratio: 1.5; object-fit: cover; display: block; transition: transform 1.4s var(--ease) }
.artwork:hover img { transform: scale(1.05) }
:is(.wc-card,.ip-card) h3 { font-size: clamp(18px,1.4vw,21px); line-height: 1.5; letter-spacing: .1em; margin-bottom: 8px }
:is(.wc-card,.ip-card,.reader-body) p { font-size: 14px; line-height: 1.9; color: #51605a }
.ip-grid { display: grid; gap: 56px; grid-template-columns: repeat(2,minmax(0,1fr)) }
.ip-card { display: grid; grid-template-columns: 40% minmax(0,1fr); align-items: center; gap: 32px }
.ip-portrait { display: grid; gap: 8px; background: none; cursor: zoom-in }
.ip-portrait img { width: 100%; object-fit: cover; aspect-ratio: 1.15; transition: transform 1.4s var(--ease) }
.ip-portrait img + img { aspect-ratio: 3.1; object-fit: contain; background: #fbf8f0 }
.ip-portrait:hover img:first-child { transform: scale(1.03) }
.ip-card h3 { font-size: 28px; letter-spacing: .16em }
.ip-origin { font-size: 14px; margin-bottom: 12px; color: var(--grain); letter-spacing: .08em }

.ich-btn {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0 22px;
  min-height: 44px;
  border-radius: var(--radius);
  border: 1px solid var(--ink);
  font-size: 15px;
  letter-spacing: .1em;
  transition: background-color .3s, color .3s;
}
.ich-btn:hover { background-color: var(--ink); color: var(--paper) }
.ich-btn--primary { background-color: var(--pine); color: #fbf7ee; border-color: var(--pine) }
.ich-btn--primary:hover { background-color: var(--pine-deep); border-color: var(--pine-deep) }

:global(html:has(.ich-page dialog[open])) { overflow: hidden }
.reader {
  width: min(600px, calc(100vw - 36px));
  margin: auto;
  border: 0;
  border-radius: 4px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 30px 90px #081f2540;
  max-height: 90dvh;
  overscroll-behavior: contain;
}
.reader[open] { animation: lift .5s var(--ease) }
.reader::backdrop { background: #09241f99; backdrop-filter: blur(6px) }
.reader.wide { width: min(820px, calc(100vw - 36px)) }
.reader-bar, .reader-bar div { display: flex; align-items: center }
.reader-bar {
  position: sticky;
  top: 0;
  z-index: 1;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px 12px 28px;
  background: var(--paper);
  border-bottom: 1px solid var(--rule);
  font-size: 14px;
  letter-spacing: .1em;
}
.reader-bar em { margin-left: 14px; font-style: normal; color: var(--muted); letter-spacing: .04em; font-variant-numeric: tabular-nums }
.reader-bar div { gap: 4px }
.reader-bar button { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; font-size: 17px; transition: background-color .3s }
.reader-bar button:hover { background-color: #ebe5d8 }
.modal-close { margin-left: 8px }
.reader-body { padding: 34px 28px 36px; animation: lift .45s var(--ease) }
.reader-body h3 { font-size: 26px; letter-spacing: .06em; line-height: 1.45 }
.meta { display: flex; flex-wrap: wrap; gap: 4px 25px; overflow: hidden; margin-top: 6px; color: var(--muted); font-size: 13px; letter-spacing: .08em }
.meta span { position: relative }
.meta span + span::before { content: ""; position: absolute; left: -13px; top: 50%; width: 1px; height: 11px; margin-top: -6px; background: var(--rule-strong) }
.modal-heading .craft-mark { width: 64px; color: var(--cinnabar) }
.reader-body h4 { margin-bottom: 8px; font-size: 16px; letter-spacing: .12em; color: var(--pine) }
.modal-box { margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--rule) }
.modal-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px }
.gallery { margin-bottom: 24px; background: #f1ece1; overflow: hidden }
.gallery img { display: block; width: 100%; max-height: 52dvh; object-fit: contain }
.gallery.character img { max-height: 34dvh }
.gallery.character img + img { max-height: 14dvh }
.gallery ~ p { margin-top: 16px }

@keyframes spread { from { transform: scale(1.04) } to { transform: scale(1) } }
@keyframes lift { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
@media (max-width: 1100px) {
  .food-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 40px }
  .wc-grid { grid-template-columns: repeat(2, minmax(0,1fr)) }
  .ip-grid { grid-template-columns: minmax(0,1fr) }
  .ip-card { grid-template-columns: min(34%,260px) minmax(0,1fr) }
}
@media (max-width: 760px) {
  .ich-banner__inner { padding-block: 40px 44px }
  .ich-banner::before { background: linear-gradient(90deg, #f8f5eefa, #f8f5eedd 50%, #f8f5ee40 96%), url('/images/river.webp') 65% 60%/cover no-repeat }
  .ich-banner p { max-width: min(82%,26em); font-size: 14px; margin-top: 14px }
  .chapter-links { gap: 0; justify-content: space-between }
  .chapter-links a { gap: 8px; padding: 16px 0; font-size: 15px; letter-spacing: .06em }
  .ich-main { padding-block: 40px 72px; gap: 64px }
  .sec-head { gap: 12px; padding-bottom: 16px }
  .sec-head h2 { gap: 12px }
  .sec-head h2 span { width: 28px; height: 28px; font-size: 14px }
  .field { width: 100%; flex: 1 0 100%; margin-left: 0 }
  .sec-head:has(.field) { border-bottom: 0; padding-bottom: 0 }
  .sec-head:has(.field) .field { border-bottom-color: var(--ink) }
  .atlas-controls { padding-block: 14px 4px }
  .filter-pills { gap: 2px 18px }
  .pill { font-size: 14px }
  .food-grid { grid-template-columns: minmax(0,1fr) }
  .food-card { padding: 24px 0 26px; gap: 12px }
  .food-heading { gap: 14px }
  .food-heading strong { font-size: 21px }
  .food-intro { -webkit-line-clamp: 3 }
  .wc-grid { gap: 36px 16px }
  .ip-card { grid-template-columns: minmax(0,1fr); gap: 20px }
  .ip-portrait { max-width: 280px }
  .reader-bar { padding: 8px 10px 8px 18px }
  .reader-body { padding: 24px 20px 28px }
  .reader-body h3 { font-size: 21px }
  .modal-heading { gap: 14px }
  .modal-heading .craft-mark { width: 52px }
  .modal-actions .ich-btn { flex: 1; padding-inline: 8px; font-size: 14px; letter-spacing: .04em }
}
@media (max-width: 420px) {
  .wc-grid { grid-template-columns: minmax(0,1fr) }
  .gallery.character img, .gallery.character img + img { max-height: none }
}
@media (prefers-reduced-motion: reduce) {
  .ich-page *, .ich-banner::before, .reader[open] { animation: none !important; transition: none !important; transform: none !important }
}
</style>
