<template>
  <!-- 全站免登录可用 · AI 食安专家浮动入口（位置自动避让已登录时的 AgentWidget） -->
  <button type="button" :aria-expanded="isOpen" aria-label="咨询 AI 食安专家"
    class="ai-expert-fab"
    :class="{ 'ai-expert-fab--raised': hasRoleAgent, 'ai-expert-fab--open': isOpen }"
    @click="isOpen = !isOpen"
    title="点击咨询 AI 食安与非遗专家"
  >
    <span class="ai-expert-fab__avatar-wrap">
      <img src="/images/ich/ip-oumique.jpg" alt="瓯米雀 AI 专家" class="ai-expert-fab__avatar" />
      <span class="ai-expert-fab__badge" aria-hidden="true">AI</span>
    </span>
    <span class="ai-expert-fab__label">{{ isOpen ? '收起' : 'AI 问答' }}</span>
  </button>

  <!-- AI 专家对话抽屉 -->
  <transition name="ai-pop">
    <div
      v-if="isOpen"
      class="ai-expert-panel"
      :class="{ 'ai-expert-panel--raised': hasRoleAgent }"
      role="dialog"
      aria-label="食安护航 AI 专家"
    >
      <div class="ai-expert-header">
        <div class="ai-expert-header__info">
          <img src="/images/ich/ip-oumique.jpg" alt="瓯米雀" class="ai-expert-header__avatar" />
          <div>
            <div class="ai-expert-header__title">食安护航 · AI 专家（瓯米雀）</div>
            <div class="ai-expert-header__sub">
              <span class="mode-dot" :class="cloudReady ? 'mode-dot--cloud' : 'mode-dot--local'"></span>
              {{ cloudReady ? '双模增强：知识库 + 云端大模型' : '本地知识库 · 离线可用' }}
            </div>
          </div>
        </div>
        <div class="ai-expert-header__actions">
          <button
            type="button"
            class="icon-btn"
            :title="showSettings ? '返回对话' : '配置可选云端 API'"
            @click="showSettings = !showSettings"
          >
            {{ showSettings ? '返回' : '设置' }}
          </button>
          <button type="button" class="icon-btn" aria-label="关闭" @click="isOpen = false">×</button>
        </div>
      </div>

      <!-- 可选云端 API 配置页（密钥仅存当前页面内存，不持久化、不回显） -->
      <div v-if="showSettings" class="ai-expert-settings">
        <p class="settings-tip">
          <strong>双模与安全说明：</strong>默认完全离线运行（确定性规则 + 22 项图册 + 本地字符 n-gram 意图分类）。如现场需临时启用云端润色，可在此填入 OpenAI 兼容接口密钥；<strong>密钥仅保留在当前页面内存，不写入浏览器存储、刷新即失效且不回显旧值</strong>，公式结论始终由本地规则锁定。
        </p>
        <label class="settings-label">
          <span>API Endpoint（OpenAI 兼容地址）</span>
          <input
            v-model="cloudConfig.endpoint"
            type="text"
            placeholder="https://api.siliconflow.cn/v1/chat/completions"
          />
        </label>
        <label class="settings-label">
          <span>模型名称（Model）</span>
          <input v-model="cloudConfig.model" type="text" placeholder="Qwen/Qwen2.5-7B-Instruct" />
        </label>
        <label class="settings-label">
          <span>API Key（仅本次会话内存暂存，提交后清空输入框、不回显）</span>
          <input
            v-model="apiKeyDraft"
            type="password"
            autocomplete="off"
            placeholder="输入新密钥以临时启用（不会持久化或回显）"
          />
        </label>
        <div class="settings-status">
          {{ runtimeApiKey ? '状态：当前会话已临时载入密钥（未落盘、不回显，刷新即清除）' : '状态：纯本地离线模式（未载入任何云端密钥）' }}
        </div>
        <div class="settings-actions">
          <button type="button" class="btn-save" @click="saveCloudConfig">应用到本次会话</button>
          <button type="button" class="btn-clear" @click="clearCloudConfig">清除密钥并恢复本地</button>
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
                  {{ lk.label }} →
                </a>
              </div>
              <div v-if="m.source" class="ai-msg__source">{{ m.source }}</div>
            </div>
          </div>

          <div v-if="loading" class="ai-msg ai-msg--assistant">
            <div class="ai-msg__bubble ai-msg__bubble--loading">AI 专家正在检索知识库并整理回答…</div>
          </div>
        </div>

        <!-- 快捷提问 -->
        <div class="ai-quick-bar">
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

        <!-- 输入框 -->
        <form class="ai-input-bar" @submit.prevent="handleSubmit">
          <input
            v-model="draft"
            type="text"
            placeholder="问网站功能、NRV% 复算、22 项非遗或国标过渡期…"
            :disabled="loading"
          />
          <button type="submit" :disabled="loading || !draft.trim()">发送</button>
        </form>
      </template>
    </div>
  </transition>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, watch } from 'vue'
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

const quickQuestions = AI_EXPERT_QUICK_QUESTIONS

const cloudConfig = ref({
  endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
  model: 'Qwen/Qwen2.5-7B-Instruct'
})
// 密钥仅存当前页面内存，绝不写入 localStorage/sessionStorage，也不回显旧值
const runtimeApiKey = ref('')
const apiKeyDraft = ref('')

const hasRoleAgent = computed(() => {
  const role = userStore.userInfo?.role
  return userStore.isLoggedIn() && (role === 'farmer' || role === 'buyer')
})

const cloudReady = computed(() => Boolean(runtimeApiKey.value && cloudConfig.value.endpoint))

const messages = ref([
  {
    role: 'assistant',
    content:
      '你好！我是「食安护航」AI 专家（瓯米雀）。离线模式下已内置确定性规则复算、22 项非遗档案检索与轻量字符 n-gram 口语意图分类模型；公式结论由本地规则锁定，不编造营养数值。',
    source: '执行路径：本地规则 + 档案检索 + 字符 n-gram 意图模型（未调用云端模型）'
  }
])

onMounted(() => {
  try {
    const saved = localStorage.getItem(CLOUD_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed.endpoint) cloudConfig.value.endpoint = parsed.endpoint
      if (parsed.model) cloudConfig.value.model = parsed.model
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

function saveCloudConfig() {
  if (apiKeyDraft.value.trim()) {
    runtimeApiKey.value = apiKeyDraft.value.trim()
  }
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
  if (!open) expertSession.clearPending()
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
    setTimeout(() => {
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
  try {
    const resp = await fetch(cloudConfig.value.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${runtimeApiKey.value}`
      },
      body: JSON.stringify({
        model: cloudConfig.value.model || 'Qwen/Qwen2.5-7B-Instruct',
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              '你是「食安护航 · 浙江非遗食品助农服务平台」的 AI 食安与非遗专家（虚拟形象：瓯米雀）。请严格基于给定平台资料与食品安全国家标准（GB 7718-2011 / GB 28050-2011 及 2025 过渡期官方公告）简明准确作答，禁止编造数据、禁止从传统工艺推断商家配料或过敏安全，且不给出法定合规保证。\n【参考知识片段】\n' +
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
      source: `执行路径：本地检索 + 云端大模型润色（${cloudConfig.value.model}）`
    })
  } catch (err) {
    messages.value.push({
      role: 'assistant',
      content: localHit.content,
      links: localHit.links || [],
      source: `云端未连通，已回退本地执行 · ${localHit.source}`
    })
  } finally {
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
  gap: 8px;
  padding: 6px 14px 6px 6px;
  border-radius: 999px;
  background: #1f4b3e;
  color: #f7f5f0;
  box-shadow: 0 8px 24px rgba(24, 52, 42, 0.24);
  cursor: pointer;
  border: 2px solid #e6dfd2;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.ai-expert-fab--raised {
  bottom: 92px;
}

.ai-expert-fab:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(24, 52, 42, 0.3);
}

.ai-expert-fab__avatar-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-expert-fab__avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
  background: #fff;
  border: 1.5px solid #c9a661;
  display: block;
}

.ai-expert-fab__badge {
  display: none;
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  padding: 1px 6px;
  border-radius: 999px;
  background: #173b2f;
  color: #fff7dc;
  border: 1px solid #f0d48a;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.4px;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(13, 57, 37, 0.28);
}

.ai-expert-fab__label {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

.ai-expert-panel {
  position: fixed;
  right: 24px;
  bottom: 80px;
  z-index: 1201;
  width: 370px;
  max-width: calc(100vw - 24px);
  height: 520px;
  max-height: calc(100vh - 110px);
  background: #ffffff;
  border: 1px solid #dfd7c9;
  border-radius: 16px;
  box-shadow: 0 18px 42px rgba(24, 42, 35, 0.22);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ai-expert-panel--raised {
  bottom: 148px;
}

.ai-expert-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: linear-gradient(135deg, #1f4b3e 0%, #2d5a3d 100%);
  color: #f7f5f0;
}

.ai-expert-header__info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ai-expert-header__avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.5px solid #c9a661;
  background: #fff;
}

.ai-expert-header__title {
  font-size: 14.5px;
  font-weight: 600;
}

.ai-expert-header__sub {
  font-size: 11.5px;
  color: #d7e5de;
  display: flex;
  align-items: center;
  gap: 5px;
}

.mode-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
}

.mode-dot--local {
  background: #7be0a5;
}

.mode-dot--cloud {
  background: #f5c96a;
}

.ai-expert-header__actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 12px;
  cursor: pointer;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.24);
}

.ai-expert-messages {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  background: #f8f6f1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ai-msg {
  display: flex;
}

.ai-msg--user {
  justify-content: flex-end;
}

.ai-msg__bubble {
  max-width: 86%;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 13.5px;
  line-height: 1.6;
  white-space: pre-line;
}

.ai-msg--assistant .ai-msg__bubble {
  background: #ffffff;
  color: #1f2923;
  border: 1px solid #e4ddd0;
  border-top-left-radius: 4px;
}

.ai-msg--user .ai-msg__bubble {
  background: #1f4b3e;
  color: #ffffff;
  border-top-right-radius: 4px;
}

.ai-msg__links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.ai-msg__link {
  display: inline-block;
  font-size: 11.5px;
  font-weight: 600;
  color: #1f4b3e;
  background: #eaf2ee;
  border: 1px solid #c9ded1;
  padding: 2px 8px;
  border-radius: 999px;
  text-decoration: none;
}

.ai-msg__link:hover {
  background: #dcebe3;
}

.ai-msg__source {
  margin-top: 6px;
  padding-top: 5px;
  border-top: 1px dashed #e6dfd2;
  font-size: 11px;
  color: #7c8781;
}

.ai-msg__bubble--loading {
  color: #6b7280;
  font-style: italic;
}

.ai-quick-bar {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding: 8px 12px;
  background: #ffffff;
  border-top: 1px solid #ebe5da;
}

.ai-quick-chip {
  flex-shrink: 0;
  border: 1px solid #d5ccbc;
  background: #f7f4ed;
  color: #2d5a3d;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  cursor: pointer;
}

.ai-quick-chip:hover {
  background: #eaf2ee;
  border-color: #2d5a3d;
}

.ai-input-bar {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  background: #ffffff;
  border-top: 1px solid #ebe5da;
}

.ai-input-bar input {
  flex: 1;
  border: 1px solid #d5ccbc;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13.5px;
  outline: none;
}

.ai-input-bar input:focus {
  border-color: #2d5a3d;
}

.ai-input-bar button {
  border: none;
  background: #1f4b3e;
  color: #fff;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}

.ai-input-bar button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ai-expert-settings {
  flex: 1;
  padding: 16px;
  background: #faf8f3;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.settings-tip {
  font-size: 12.5px;
  line-height: 1.6;
  color: #55615b;
  background: #eef5f1;
  padding: 10px 12px;
  border-radius: 8px;
  border-left: 3px solid #2d5a3d;
}

.settings-label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.5px;
  color: #374151;
}

.settings-label input {
  border: 1px solid #d5ccbc;
  border-radius: 7px;
  padding: 8px 10px;
  font-size: 13px;
  background: #fff;
}

.settings-status {
  font-size: 12px;
  color: #2d5a3d;
  background: #f3f7f4;
  border: 1px solid #d7e5dc;
  border-radius: 6px;
  padding: 7px 10px;
}

.settings-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.btn-save {
  flex: 1;
  border: none;
  background: #1f4b3e;
  color: #fff;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.btn-clear {
  border: 1px solid #cfc4b2;
  background: #fff;
  color: #4b5563;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
}

.ai-pop-enter-active,
.ai-pop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.ai-pop-enter-from,
.ai-pop-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 600px) {
  .ai-expert-fab {
    right: 14px;
    bottom: 16px;
  }
  .ai-expert-panel {
    right: 12px;
    bottom: 72px;
    width: calc(100vw - 24px);
    height: 70vh;
  }
}

@media(max-width:600px){
  .ai-expert-fab--raised{bottom:90px;right:19px}
  .ai-expert-panel--raised{bottom:148px;max-height:calc(100dvh - 166px)}
  .ai-expert-panel{max-width:calc(100vw - 24px)}
}

.ai-expert-fab{background:var(--pine);border:1px solid #fff7dc;box-shadow:0 6px 22px #0d392534}
.ai-expert-fab__avatar{background:var(--paper);border:1px solid #f9eda9}
.ai-expert-header{background:var(--pine)}
.ai-expert-panel{transform-origin:92% 100%;border-radius:20px}
.ai-pop-enter-active,.ai-pop-leave-active{transition:opacity .24s,transform .42s var(--ease-out)}
.ai-pop-enter-from,.ai-pop-leave-to{transform:translateY(12px) scale(.95);opacity:0}
/* 1440px 等常规桌面保留轻巧清晰的「AI 问答」短标签；窄屏与手机端切换为头像 + 底部清晰 AI 角标，避免遮挡内容或与订单助手重叠 */
@media(max-width:1460px){
  .ai-expert-fab{right:14px;padding:5px 12px 5px 5px;gap:6px;width:auto;height:auto}
  .ai-expert-fab__avatar{width:32px;height:32px}
  .ai-expert-fab__label{display:inline;font-size:12.5px}
  .ai-expert-fab__badge{display:none}
}
@media(max-width:1024px){
  .ai-expert-fab{width:50px;height:50px;padding:4px;justify-content:center;right:14px;overflow:visible}
  .ai-expert-fab__avatar{width:38px;height:38px}
  .ai-expert-fab__label{display:none}
  .ai-expert-fab__badge{display:inline-flex;align-items:center;justify-content:center}
}
@media(max-width:600px){
  .ai-expert-fab{right:12px;bottom:18px;width:48px;height:48px}
  .ai-expert-fab__avatar{width:36px;height:36px}
  .ai-expert-fab--raised{right:18px;bottom:90px}
}
</style>
