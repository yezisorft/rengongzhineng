<template>
  <!-- 全站免登录可用的问答入口（位置自动避让已登录时的 AgentWidget） -->
  <button ref="launcher" type="button" :aria-expanded="isOpen" aria-label="咨询 AI 食安专家"
    @keydown.esc.stop="isOpen = false"
    class="ai-expert-fab"
    :class="{ 'ai-expert-fab--raised': hasRoleAgent, 'ai-expert-fab--open': isOpen }"
    @click="isOpen = !isOpen"
  >
    <span class="ai-expert-fab__avatar-wrap">
      <img src="/images/ich/ip-oumique.jpg" alt="瓯米雀 AI 专家" class="ai-expert-fab__avatar" />
      <span class="ai-expert-fab__badge" aria-hidden="true">AI</span>
    </span>
    <span class="ai-expert-fab__label">{{ isOpen ? '收起' : 'AI 问答' }}</span>
  </button>

  <!-- 问答面板 -->
  <transition name="ai-pop">
    <div
      v-if="isOpen"
      class="ai-expert-panel"
      :class="{ 'ai-expert-panel--raised': hasRoleAgent }"
      role="dialog"
      aria-label="食安护航 AI 专家"
      @keydown.esc.stop="closePanel"
    >
      <div class="ai-expert-header">
        <div class="ai-expert-header__info">
          <img src="/images/ich/ip-oumique.jpg" alt="瓯米雀" class="ai-expert-header__avatar" />
          <div>
            <div class="ai-expert-header__title">瓯米雀</div>
            <div class="ai-expert-header__sub">
              <span class="mode-dot" :class="cloudReady ? 'mode-dot--cloud' : 'mode-dot--local'"></span>
              {{ cloudReady ? '知识库与云端模型' : '离线问答' }}
            </div>
          </div>
        </div>
        <div class="ai-expert-header__actions">
          <button
            type="button"
            class="icon-btn"
            :class="{ 'is-active': showSettings }"
            :aria-label="showSettings ? '返回对话' : '云端接口设置'"
            :title="showSettings ? '返回对话' : '云端接口设置'"
            @click="toggleSettings"
          >
            <svg v-if="!showSettings" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10m4 0h2M4 17h4m4 0h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>
            <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>
          </button>
          <button type="button" class="icon-btn" aria-label="关闭" @click="closePanel">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9-9 9"/></svg>
          </button>
        </div>
      </div>

      <!-- 可选云端 API 配置页（密钥仅存当前页面内存，不持久化、不回显） -->
      <div v-if="showSettings" class="ai-expert-settings">
        <p class="settings-tip">
          默认离线运行。如需临时启用云端润色，可填入 OpenAI 兼容接口密钥。<strong>密钥只保存在当前页面内存，不写入浏览器存储，刷新即失效，也不回显</strong>；公式结论始终由本地规则锁定。
        </p>
        <label class="settings-label">
          <span>接口地址</span>
          <input
            v-model="settingsDraft.endpoint"
            type="text"
            placeholder="https://api.siliconflow.cn/v1/chat/completions"
          />
        </label>
        <label class="settings-label">
          <span>模型</span>
          <input v-model="settingsDraft.model" type="text" placeholder="Qwen/Qwen2.5-7B-Instruct" />
        </label>
        <label class="settings-label">
          <span>API Key</span>
          <input
            v-model="apiKeyDraft"
            type="password"
            autocomplete="off"
            placeholder="仅存于本页内存，不回显"
          />
        </label>
        <div class="settings-status">
          {{ runtimeApiKey && settingsDraft.endpoint.trim() !== cloudConfig.endpoint
            ? '更换接口后需重新填写密钥，留空则使用离线问答'
            : runtimeApiKey ? '已载入密钥，仅保存在本页内存' : '当前为纯本地离线模式' }}
        </div>
        <div class="settings-actions">
          <button type="button" class="btn-save" @click="saveCloudConfig">应用</button>
          <button type="button" class="btn-clear" @click="clearCloudConfig">清除密钥</button>
        </div>
      </div>

      <!-- 正常问答区 -->
      <template v-else>
        <div ref="msgBox" class="ai-expert-messages">
          <div
            v-for="(m, idx) in messages"
            :key="idx"
            class="ai-msg"
            :class="`ai-msg--${m.role}`"
          >
            <div class="ai-msg__bubble">
              <div class="ai-msg__text">{{ m.content }}</div>
              <div v-if="m.links && m.links.length" class="ai-msg__links">
                <a
                  v-for="(lk, li) in m.links"
                  :key="li"
                  :href="lk.href"
                  class="ai-msg__link"
                  @click="handleTraceLink($event, lk.href)"
                >
                  {{ lk.label }}
                </a>
              </div>
              <div v-if="m.source" class="ai-msg__source">{{ m.source }}</div>
            </div>
          </div>

          <!-- 首次打开时给出可直接点问的例题，提问后收起 -->
          <div v-if="isFresh" class="ai-quick-list">
            <button
              v-for="(q, i) in quickQuestions"
              :key="i"
              type="button"
              class="ai-quick-chip"
              @click="askQuestion(q)"
            >
              {{ q }}
            </button>
          </div>

          <div v-if="loading" class="ai-msg ai-msg--assistant">
            <div class="ai-msg__bubble ai-msg__bubble--loading">正在检索知识库…</div>
          </div>
        </div>

        <!-- 输入框 -->
        <form class="ai-input-bar" @submit.prevent="handleSubmit">
          <input
            v-model="draft"
            type="text"
            aria-label="输入问题"
            placeholder="问营养换算、非遗技艺或标签核对"
            :disabled="loading"
          />
          <button type="submit" :disabled="loading || !draft.trim()">发送</button>
        </form>
      </template>
    </div>
  </transition>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { AI_EXPERT_KB, AI_EXPERT_QUICK_QUESTIONS, ICH_FOODS_22 } from '@/data/ichPortalData'
import { createAiExpertSession } from '@/utils/aiExpertEngine'

const CLOUD_KEY = 'shian_ai_expert_cloud_v1'
const router = useRouter()
const userStore = useUserStore()

const isOpen = ref(false)
const showSettings = ref(false)
const loading = ref(false)
const draft = ref('')
const msgBox = ref(null)
const launcher = ref(null)
let cloudRequest
let replyTimer
onBeforeUnmount(() => {
  clearTimeout(replyTimer)
  cloudRequest?.abort()
})

const quickQuestions = AI_EXPERT_QUICK_QUESTIONS

const cloudConfig = ref({
  endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
  model: 'Qwen/Qwen2.5-7B-Instruct'
})
// 密钥仅存当前页面内存，绝不写入 localStorage/sessionStorage，也不回显旧值
const runtimeApiKey = ref('')
const apiKeyDraft = ref('')
const settingsDraft = ref({ ...cloudConfig.value })

const hasRoleAgent = computed(() => {
  const role = userStore.userInfo?.role
  return userStore.isLoggedIn() && (role === 'farmer' || role === 'buyer')
})

const cloudReady = computed(() => Boolean(runtimeApiKey.value && cloudConfig.value.endpoint))

const messages = ref([
  {
    role: 'assistant',
    content:
      '你好，我是瓯米雀。可以问我营养换算、非遗技艺和标签核对。计算结论由本地规则得出，不会编造营养数值。'
  }
])
// 还没提问时展示例题，提问后收起，让对话区保持简洁
const isFresh = computed(() => !messages.value.some((m) => m.role === 'user'))

onMounted(() => {
  try {
    const saved = localStorage.getItem(CLOUD_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (typeof parsed.endpoint === 'string' && parsed.endpoint.trim()) cloudConfig.value.endpoint = parsed.endpoint.trim()
      if (typeof parsed.model === 'string' && parsed.model.trim()) cloudConfig.value.model = parsed.model.trim()
      // 若存在旧版明文持久化的 apiKey，立即从本地存储中清除
      if ('apiKey' in parsed) {
        localStorage.setItem(
          CLOUD_KEY,
          JSON.stringify({ endpoint: cloudConfig.value.endpoint, model: cloudConfig.value.model })
        )
      }
    }
  } catch (e) {
    // ignore storage errors
  }
})

function toggleSettings() {
  settingsDraft.value = { ...cloudConfig.value }
  apiKeyDraft.value = ''
  showSettings.value = !showSettings.value
  if (!showSettings.value) scrollToBottom()
}

function closePanel() {
  isOpen.value = false
  launcher.value?.focus({ preventScroll: true })
}

function saveCloudConfig() {
  const endpoint = settingsDraft.value.endpoint.trim()
  // 未点“应用”的接口地址永不生效。已保存的密钥仅属于原接口。
  if (endpoint !== cloudConfig.value.endpoint || apiKeyDraft.value.trim()) {
    runtimeApiKey.value = apiKeyDraft.value.trim()
  }
  cloudConfig.value = { endpoint, model: settingsDraft.value.model.trim() }
  apiKeyDraft.value = ''
  try {
    // 仅保存非敏感的 endpoint 与 model，绝不持久化 apiKey
    localStorage.setItem(
      CLOUD_KEY,
      JSON.stringify({ endpoint: cloudConfig.value.endpoint, model: cloudConfig.value.model })
    )
  } catch (e) {
    // ignore
  }
  showSettings.value = false
}

function clearCloudConfig() {
  cloudRequest?.abort()
  runtimeApiKey.value = ''
  apiKeyDraft.value = ''
  try {
    localStorage.removeItem(CLOUD_KEY)
  } catch (e) {
    // ignore
  }
  showSettings.value = false
}

function scrollToBottom() {
  nextTick(() => {
    if (msgBox.value) {
      msgBox.value.scrollTop = msgBox.value.scrollHeight
    }
  })
}

function handleTraceLink(event, href) {
  if (!href) return
  if (
    href.startsWith('/ich-foods') ||
    href.startsWith('/hub') ||
    href.startsWith('/market') ||
    href.startsWith('/login') ||
    href.startsWith('/farmer') ||
    href.startsWith('/buyer') ||
    href.startsWith('/expert')
  ) {
    event.preventDefault()
    isOpen.value = false
    router.push(href)
  }
}

// 本地内存会话：仅暂存单轮“缺份重追问”必要数值，不落盘、不发云端；关闭面板或切换角色立即清空
const expertSession = createAiExpertSession(() => ({
  ichFoods: window.SHIAN_DATA?.ichFoods || ICH_FOODS_22 || [],
  samples: window.SHIAN_DATA?.samples || [],
  kb: AI_EXPERT_KB,
  userRole: userStore.isLoggedIn() ? (userStore.userInfo?.role || null) : null
}))

watch(isOpen, (open) => {
  if (open) {
    scrollToBottom()
    return
  }
  expertSession.clearPending()
  apiKeyDraft.value = ''
  showSettings.value = false
})

watch(
  () => [userStore.isLoggedIn(), userStore.userInfo?.role],
  () => {
    expertSession.clearPending()
  }
)

// 本地确定性检索 + 即时能量 NRV% 算账（优先检索 22 项真实图册与三款平级模拟样例）
function answerFromLocalKb(query) {
  return expertSession.ask(query)
}

async function askQuestion(qText) {
  const q = String(qText || '').trim()
  if (!q || loading.value) return
  messages.value.push({ role: 'user', content: q })
  draft.value = ''
  scrollToBottom()

  const localHit = answerFromLocalKb(q)

  // 公式计算与规则校验结论锁定由本地确定性引擎输出，绝不被可选云端模型替换
  if (!cloudReady.value || localHit.isFormulaLocked) {
    loading.value = true
    replyTimer = setTimeout(() => {
      messages.value.push({
        role: 'assistant',
        content: localHit.content,
        links: localHit.links || [],
        source: localHit.isFormulaLocked && cloudReady.value
          ? `${localHit.source}（公式结论已锁定，未交云端改写）`
          : localHit.source
      })
      loading.value = false
      scrollToBottom()
    }, 180)
    return
  }

  // 云端大模型模式（仅用于非公式类开放说明；受本地知识约束，失败自动降级）
  loading.value = true
  const { endpoint, model } = cloudConfig.value
  cloudRequest = new AbortController()
  const timeout = setTimeout(() => cloudRequest.abort(), 20000)
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      signal: cloudRequest.signal,
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${runtimeApiKey.value}`
      },
      body: JSON.stringify({
        model: model || 'Qwen/Qwen2.5-7B-Instruct',
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              '你是「食安护航」浙江非遗食品助农服务平台的 AI 食安与非遗专家（虚拟形象：瓯米雀）。请严格基于给定平台资料与食品安全国家标准（GB 7718-2011 / GB 28050-2011 及 2025 过渡期官方公告）简明准确作答，禁止编造数据、禁止从传统工艺推断商家配料或过敏安全，且不给出法定合规保证。\n【参考知识片段】\n' +
              localHit.content
          },
          { role: 'user', content: q }
        ]
      })
    })
    if (!resp.ok) throw new Error('HTTP ' + resp.status)
    const data = await resp.json()
    const reply = data?.choices?.[0]?.message?.content?.trim()
    if (!reply) throw new Error('Empty reply')
    messages.value.push({
      role: 'assistant',
      content: reply,
      links: localHit.links || [],
      source: `执行路径：本地检索 + 云端大模型润色（${model || 'Qwen/Qwen2.5-7B-Instruct'}）`
    })
  } catch (err) {
    messages.value.push({
      role: 'assistant',
      content: localHit.content,
      links: localHit.links || [],
      source: `云端未连通，已回退本地执行；${localHit.source}`
    })
  } finally {
    clearTimeout(timeout)
    cloudRequest = undefined
    loading.value = false
    scrollToBottom()
  }
}

function handleSubmit() {
  askQuestion(draft.value)
}
</script>

<style scoped>
.ai-expert-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1200;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 5px 16px 5px 5px;
  border: 0;
  border-radius: 999px;
  background: var(--pine, #104c40);
  color: #fbf7ee;
  box-shadow: 0 10px 26px rgba(10, 48, 37, .26);
  cursor: pointer;
  transition: transform .5s var(--ease-soft, ease), box-shadow .5s, background-color .3s;
}

.ai-expert-fab--raised {
  bottom: 92px;
}

.ai-expert-fab:hover {
  transform: translateY(-3px);
  box-shadow: 0 14px 30px rgba(10, 48, 37, .3);
}

.ai-expert-fab__avatar-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-expert-fab__avatar {
  display: block;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--paper, #f8f5ee);
}

.ai-expert-fab__badge {
  display: none;
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  padding: 0 6px;
  border-radius: 999px;
  background: var(--seal, #b03e2a);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: .04em;
  white-space: nowrap;
}

.ai-expert-fab__label {
  font-size: 13px;
  letter-spacing: .1em;
  white-space: nowrap;
}

.ai-expert-panel {
  position: fixed;
  right: 24px;
  bottom: 82px;
  z-index: 1201;
  width: 380px;
  max-width: calc(100vw - 24px);
  height: 540px;
  max-height: calc(100vh - 110px);
  max-height: calc(100dvh - 110px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--paper, #f8f5ee);
  border: 1px solid var(--rule, #ddd6c7);
  border-radius: 4px;
  box-shadow: 0 24px 60px rgba(14, 36, 29, .2);
  transform-origin: 92% 100%;
}

.ai-expert-panel--raised {
  bottom: 150px;
  max-height: calc(100vh - 166px);
  max-height: calc(100dvh - 166px);
}

.ai-expert-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 12px 14px 16px;
  border-bottom: 1px solid var(--rule, #ddd6c7);
  color: var(--ink, #16352d);
}

.ai-expert-header__info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ai-expert-header__avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  background: #fff;
}

.ai-expert-header__title {
  font: 600 17px/1.3 var(--font-serif, serif);
  letter-spacing: .16em;
}

.ai-expert-header__sub {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--muted, #69736d);
  letter-spacing: .06em;
}

.mode-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.mode-dot--local {
  background: #3f9a63;
}

.mode-dot--cloud {
  background: #d69a2d;
}

.ai-expert-header__actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink, #16352d);
  cursor: pointer;
  transition: background-color .3s;
}

.icon-btn:hover,
.icon-btn.is-active {
  background: #ebe5d8;
}

.ai-expert-messages {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.ai-msg {
  display: flex;
}

.ai-msg--user {
  justify-content: flex-end;
}

.ai-msg__bubble {
  max-width: 88%;
  overflow-wrap: anywhere;
  padding: 10px 13px;
  border-radius: 2px;
  font-size: 14px;
  line-height: 1.75;
  white-space: pre-line;
}

.ai-msg--assistant .ai-msg__bubble {
  background: #fdfbf6;
  color: var(--text, #2c3a34);
  border: 1px solid var(--rule, #ddd6c7);
}

.ai-msg--user .ai-msg__bubble {
  background: var(--pine, #104c40);
  color: #fbf7ee;
}

.ai-msg__links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  margin-top: 8px;
}

.ai-msg__link {
  font-size: 13px;
  color: var(--pine, #104c40);
  letter-spacing: .04em;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  transition: color .3s;
}

.ai-msg__link:hover {
  color: var(--seal, #b03e2a);
}

.ai-msg__source {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid #ece6da;
  font-size: 11.5px;
  color: #858d88;
}

.ai-msg__bubble--loading {
  color: var(--muted, #69736d);
}

.ai-quick-list {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--rule, #ddd6c7);
}

.ai-quick-chip {
  padding: 10px 2px;
  border: 0;
  border-bottom: 1px solid var(--rule, #ddd6c7);
  background: none;
  color: var(--ink, #16352d);
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: color .3s, padding .45s var(--ease-soft, ease);
}

.ai-quick-chip:hover {
  color: var(--seal, #b03e2a);
  padding-left: 8px;
}

.ai-input-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-top: 1px solid var(--rule, #ddd6c7);
}

.ai-input-bar input {
  flex: 1;
  min-width: 0;
  padding: 8px 2px;
  border: 0;
  border-bottom: 1px solid var(--rule-strong, #bfb6a2);
  background: transparent;
  font-size: 14px;
  outline: none;
  transition: border-color .3s;
}

.ai-input-bar input:focus {
  border-color: var(--ink, #16352d);
}

.ai-input-bar button {
  height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: 2px;
  background: var(--pine, #104c40);
  color: #fbf7ee;
  font-size: 14px;
  letter-spacing: .08em;
  cursor: pointer;
  transition: background-color .3s, opacity .3s;
}

.ai-input-bar button:disabled {
  opacity: .4;
  cursor: not-allowed;
}

.ai-expert-settings {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px 18px 20px;
}

.settings-tip {
  font-size: 13px;
  line-height: 1.8;
  color: #4f5b55;
}

.settings-tip strong {
  color: var(--ink, #16352d);
  font-weight: 600;
}

.settings-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12.5px;
  color: var(--muted, #69736d);
}

.settings-label input {
  padding: 8px 2px;
  border: 0;
  border-bottom: 1px solid var(--rule-strong, #bfb6a2);
  background: transparent;
  font-size: 13px;
  outline: none;
}

.settings-label input:focus {
  border-color: var(--ink, #16352d);
}

.settings-status {
  font-size: 12.5px;
  color: var(--pine, #104c40);
}

.settings-actions {
  display: flex;
  gap: 10px;
}

.btn-save,
.btn-clear {
  height: 38px;
  padding: 0 18px;
  border-radius: 2px;
  font-size: 13px;
  letter-spacing: .08em;
  cursor: pointer;
  transition: background-color .3s, color .3s;
}

.btn-save {
  flex: 1;
  border: 0;
  background: var(--pine, #104c40);
  color: #fbf7ee;
}

.btn-clear {
  border: 1px solid var(--ink, #16352d);
  background: transparent;
  color: var(--ink, #16352d);
}

.btn-clear:hover {
  background: var(--ink, #16352d);
  color: var(--paper, #f8f5ee);
}

.ai-pop-enter-active,
.ai-pop-leave-active {
  transition: opacity .3s var(--ease-out, ease), transform .5s var(--ease-soft, ease);
}

.ai-pop-enter-from,
.ai-pop-leave-to {
  opacity: 0;
  transform: translateY(14px) scale(.96);
}

@media (prefers-reduced-motion: reduce) {
  .ai-pop-enter-active,
  .ai-pop-leave-active,
  .ai-expert-fab {
    transition: none;
  }
}

/* 常规桌面保留「AI 问答」短标签；窄屏与手机端切换为头像加底部 AI 角标，避免遮挡内容或与订单助手重叠 */
@media (max-width: 1024px) {
  .ai-expert-fab {
    right: 14px;
    width: 50px;
    height: 50px;
    padding: 4px;
    justify-content: center;
    overflow: visible;
  }
  .ai-expert-fab__avatar {
    width: 40px;
    height: 40px;
  }
  .ai-expert-fab__label {
    display: none;
  }
  .ai-expert-fab__badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

@media (max-width: 600px) {
  .ai-expert-fab {
    right: 12px;
    bottom: 18px;
    width: 48px;
    height: 48px;
  }
  .ai-expert-fab__avatar {
    width: 38px;
    height: 38px;
  }
  .ai-expert-fab--raised {
    right: 18px;
    bottom: 90px;
  }
  .ai-expert-panel {
    right: 12px;
    bottom: 76px;
    width: calc(100vw - 24px);
    height: 72vh;
  }
  .ai-expert-panel--raised {
    bottom: 148px;
    max-height: calc(100dvh - 166px);
  }
}

/* 横屏保留问答空间，同时让出右侧两个悬浮入口。 */
@media (max-height: 480px) and (min-width: 601px) {
  .ai-expert-panel, .ai-expert-panel--raised {
    right: 88px;
    bottom: 12px;
    max-height: calc(100vh - 24px);
    max-height: calc(100dvh - 24px);
  }
}
@media (max-height: 480px) and (min-width: 1025px) {
  .ai-expert-panel, .ai-expert-panel--raised { right: 138px; }
}
</style>
