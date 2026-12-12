<template>
  <div class="register-page">
    <aside class="brand-section">
      <div class="brand-intro">
        <router-link to="/" class="wordmark"><img src="/seal.svg" alt="" width="38" height="38">食安护航</router-link>
        <h1>在水乡相遇</h1>
        <p>一起发现浙江工坊与田间的好味道。</p>
      </div>
    </aside>
    <div class="form-section">
      <div class="form-card">
        <div class="form-header">
          <router-link to="/" class="return-link"><el-icon><Back/></el-icon> 返回首页</router-link>
          <h2 class="form-title">创建账号</h2>
          <p class="form-subtitle">填写以下信息，选择你的平台角色</p>
        </div>

        <el-form
          ref="registerFormRef"
          :model="registerForm"
          :rules="rules"
          class="register-form"
        >
          <el-form-item prop="userName">
            <label class="form-label">用户名</label>
            <el-input
              v-model="registerForm.userName"
              placeholder="请输入用户名"
              size="large"
              class="form-input"
            />
          </el-form-item>

          <el-form-item prop="password">
            <label class="form-label">密码</label>
            <el-input
              v-model="registerForm.password"
              type="password"
              placeholder="请输入密码（至少6位）"
              size="large"
              show-password
              class="form-input"
            />
          </el-form-item>

          <el-form-item prop="confirmPassword">
            <label class="form-label">确认密码</label>
            <el-input
              v-model="registerForm.confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              size="large"
              show-password
              class="form-input"
            />
          </el-form-item>

          <el-form-item v-if="registerForm.role !== 'bank'" prop="realName">
            <label class="form-label">真实姓名</label>
            <el-input
              v-model="registerForm.realName"
              placeholder="请输入真实姓名"
              size="large"
              class="form-input"
            />
          </el-form-item>

          <el-form-item prop="phone">
            <label class="form-label">手机号码</label>
            <el-input
              v-model="registerForm.phone"
              placeholder="请输入手机号码"
              size="large"
              class="form-input"
            />
          </el-form-item>

          <el-form-item prop="role">
            <label class="form-label">角色类型</label>
            <el-select
              v-model="registerForm.role"
              placeholder="请选择您的角色"
              size="large"
              class="form-input"
            >
              <el-option label="农户" value="farmer">
                <div class="role-option">
                  <span class="role-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="12" cy="8" r="3"/>
                      <path d="M8 21v-5a4 4 0 014-4M8 21h8M12 12v5M8 10l2-2M16 10l-2-2"/>
                    </svg>
                  </span>
                  <span>农户</span>
                  <span class="role-desc">发布商品，管理订单</span>
                </div>
              </el-option>
              <el-option label="买家" value="buyer">
                <div class="role-option">
                  <span class="role-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="9" cy="21" r="1"/>
                      <circle cx="20" cy="21" r="1"/>
                      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
                    </svg>
                  </span>
                  <span>买家</span>
                  <span class="role-desc">采购优质农产品</span>
                </div>
              </el-option>
              <el-option label="专家" value="expert">
                <div class="role-option">
                  <span class="role-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M12 14l9-5-9-5-9 5 9 5z"/>
                      <path d="M12 14v7"/>
                      <path d="M5 10v6c0 1 3 3 7 3s7-2 7-3v-6"/>
                    </svg>
                  </span>
                  <span>专家</span>
                  <span class="role-desc">在线答疑，知识分享</span>
                </div>
              </el-option>
              
            </el-select>
            <p class="role-tip">选择<span>专家</span>需上传资质材料，提交后由管理员审核，通过后方可登录。</p>
          </el-form-item>

          <!-- 专家/银行「注册即申请」附加资质信息（仅选中专家/银行时显示） -->
          <template v-if="registerForm.role === 'expert' || registerForm.role === 'bank'">
            <el-form-item v-if="registerForm.role === 'bank'" prop="belong">
              <label class="form-label">银行名称</label>
              <el-input v-model="registerForm.belong" placeholder="如：青岛银行" size="large" class="form-input" />
              <p class="field-tip">请填写银行的官方全称，该名称即为本行在平台的展示名。</p>
            </el-form-item>
            <template v-if="registerForm.role === 'expert'">
              <el-form-item prop="profession">
                <label class="form-label">专业方向</label>
                <el-input v-model="registerForm.profession" placeholder="如：农学、植保" size="large" class="form-input" />
              </el-form-item>
              <el-form-item prop="position">
                <label class="form-label">职位</label>
                <el-input v-model="registerForm.position" placeholder="如：教授、农艺师" size="large" class="form-input" />
              </el-form-item>
              <el-form-item prop="belong">
                <label class="form-label">所属单位</label>
                <el-input v-model="registerForm.belong" placeholder="如：山东省农科院" size="large" class="form-input" />
              </el-form-item>
            </template>
            <el-form-item prop="reason">
              <label class="form-label">申请理由</label>
              <el-input v-model="registerForm.reason" type="textarea" :rows="3" placeholder="简要说明您的资质情况与申请理由" class="form-input" />
            </el-form-item>
            <el-form-item>
              <label class="form-label">资质材料（可选）</label>
              <el-upload
                action="/api/upload"
                :on-success="onMaterialUploaded"
                :on-remove="onMaterialRemoved"
                :file-list="materialFileList"
                :limit="3"
                accept="image/*,.pdf"
              >
                <el-button type="primary" plain size="small">上传材料</el-button>
                <template #tip>
                  <div class="upload-tip">资质 / 执业证明等，最多 3 个文件（图片或 PDF）</div>
                </template>
              </el-upload>
            </el-form-item>
          </template>

          <el-form-item>
            <button
              type="button"
              class="btn-submit"
              :disabled="loading"
              @click="handleRegister"
            >
              <span v-if="!loading">创建账号</span>
              <span v-else class="loading-text">
                <svg class="loading-icon" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.3"/>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
                </svg>
                注册中...
              </span>
            </button>
          </el-form-item>
        </el-form>

        <div class="form-footer">
          <span class="footer-text">已有账号？</span>
          <router-link to="/login" class="footer-link">立即登录</router-link>
        </div>

        <div class="form-terms">
          <p>注册即表示您同意我们的
            <a href="#" class="terms-link">服务条款</a>
            和
            <a href="#" class="terms-link">隐私政策</a>
          </p>
        </div>
      </div>
    </div>

    <!-- 人机验证弹窗：点击「创建账号」且表单校验通过后出现，验证通过自动提交注册 -->
    <el-dialog
      v-model="turnstileDialogVisible"
      title="安全验证"
      width="380px"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div style="text-align:center; padding:8px 0 4px;">
        <p style="font-size:13px;color:#6B7280;margin:0 0 16px;line-height:1.6;">
          为确认是您本人操作，请完成下方人机验证后自动提交注册
        </p>
        <Turnstile
          ref="turnstileRef"
          @verified="onVerified"
          @expired="onExpired"
          @error="onError"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import Turnstile from '@/components/Turnstile.vue'

const router = useRouter()
const userStore = useUserStore()

const registerFormRef = ref(null)
const loading = ref(false)

const registerForm = reactive({
  userName: '',
  password: '',
  confirmPassword: '',
  realName: '',
  phone: '',
  role: '',
  // 专家/银行「注册即申请」附加字段
  profession: '',
  position: '',
  belong: '',
  reason: '',
  materials: ''
})
const materialFileList = ref([])

// Cloudflare Turnstile 人机验证（点击「创建账号」且表单校验通过后弹窗）
const turnstileDialogVisible = ref(false)
const turnstileToken = ref('')
const turnstileRef = ref(null)
// 弹窗内验证通过 → 拿到 token → 关闭弹窗 → 自动提交注册
const onVerified = (token) => {
  turnstileToken.value = token
  turnstileDialogVisible.value = false
  submitRegister()
}
// 验证过期：重置组件让用户重试（token 一次性）
const onExpired = () => {
  turnstileToken.value = ''
  turnstileRef.value?.reset()
  ElMessage.warning('人机验证已过期，请重新完成验证')
}
// 验证失败：重置组件让用户重试
const onError = () => {
  turnstileToken.value = ''
  turnstileRef.value?.reset()
  ElMessage.error('人机验证失败，请重试')
}

// 页面跳转

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== registerForm.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

// 真实姓名：银行角色以「银行名称」作为名称（提交时同步写入 realName），故此处不再单独校验；
// 其余角色（农户/买家/专家）仍要求填写真实姓名。
const validateRealName = (rule, value, callback) => {
  if (registerForm.role === 'bank') {
    callback()
  } else if (!value || !value.trim()) {
    callback(new Error('请输入真实姓名'))
  } else {
    callback()
  }
}

// 银行注册必填银行名称（农户/买家/专家不触发该校验）
const validateBelong = (rule, value, callback) => {
  if (registerForm.role === 'bank' && (!value || !value.trim())) {
    callback(new Error('请填写银行名称'))
  } else {
    callback()
  }
}

// 资质材料上传：/upload 返回 { data: { url } }，多个用逗号拼接
const onMaterialUploaded = (res) => {
  const url = res?.data?.url
  if (url) {
    registerForm.materials = registerForm.materials ? registerForm.materials + ',' + url : url
  }
}
const onMaterialRemoved = (_file, fileList) => {
  registerForm.materials = fileList
    .map(f => f?.response?.data?.url || f?.url)
    .filter(Boolean)
    .join(',')
}

const rules = {
  userName: [
    { required: true, message: '请输入用户名', trigger: ['blur', 'change'] },
    { min: 3, max: 20, message: '用户名长度在3-20个字符', trigger: ['blur', 'change'] }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: ['blur', 'change'] },
    { min: 6, message: '密码长度不能少于6位', trigger: ['blur', 'change'] }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: ['blur', 'change'] },
    { validator: validateConfirmPassword, trigger: ['blur', 'change'] }
  ],
  realName: [
    { validator: validateRealName, trigger: ['blur', 'change'] }
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: ['blur', 'change'] },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: ['blur', 'change'] }
  ],
  role: [
    { required: true, message: '请选择角色类型', trigger: 'change' }
  ],
  belong: [
    { validator: validateBelong, trigger: 'blur' }
  ]
}

// 点击「创建账号」：先做表单校验，通过后弹人机验证窗口（不在此处提交）
const handleRegister = async () => {
  const valid = await registerFormRef.value?.validate().catch(() => false)
  if (!valid) {
    ElMessage.warning('请填写完整且正确的注册信息')
    return
  }
  turnstileToken.value = ''
  if (import.meta.env.MODE === 'demo') return submitRegister()
  turnstileDialogVisible.value = true
}

// 人机验证通过后真正提交注册（token 一次性，由弹窗验证通过触发）
const submitRegister = async () => {
  loading.value = true
  try {
    const payload = {
      userName: registerForm.userName,
      password: registerForm.password,
      // 银行：以「银行名称」作为 realName（即展示名），杜绝真实姓名与银行名两字段并存且不一致
      realName: registerForm.role === 'bank' ? registerForm.belong : registerForm.realName,
      phone: registerForm.phone,
      role: registerForm.role,
      cfTurnstileToken: turnstileToken.value
    }
    // 专家/银行「注册即申请」：附带资质材料等信息
    if (registerForm.role === 'expert' || registerForm.role === 'bank') {
      payload.profession = registerForm.profession
      payload.position = registerForm.position
      payload.belong = registerForm.belong
      payload.reason = registerForm.reason
      payload.materials = registerForm.materials
    }

    const result = await userStore.registerUser(payload)

    if (result.success) {
      // 专家/银行：注册即申请，账号需管理员审核通过方可登录，明确提示「等待审核」
      const needsReview = registerForm.role === 'expert' || registerForm.role === 'bank'
      if (needsReview) {
        await ElMessageBox.alert(
          '您的账号已创建，请等待管理员审核通过后即可登录。',
          '申请已提交',
          { confirmButtonText: '我知道了', type: 'success' }
        )
      } else {
        ElMessage.success(result.message || '注册成功')
      }
      router.push('/login')
    } else {
      ElMessage.error(result.message || '注册失败')
      turnstileToken.value = '' // token 已消耗；用户改完信息重新点「创建账号」会再次弹验证
    }
  } catch (error) {
    ElMessage.error(error.message || '注册失败，请稍后重试')
    turnstileToken.value = ''
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* ===== 全局变量 ===== */
.register-page {
  --color-primary: #2D5A3D;
  --color-primary-light: #4A7C59;
  --color-primary-dark: #1F4229;
  --color-secondary: #C9A661;
  --color-accent: #B85C38;
  --color-bg: #F7F5F0;
  --color-text: #1F2923;
  --color-text-light: #6B7280;
  --color-border: #E5E0D8;
  --color-white: #FFFFFF;
  --font-display: 'Noto Serif SC', serif;
  --font-body: 'Noto Sans SC', sans-serif;
}

/* ===== 页面布局 ===== */
.register-page {
  display: flex;
  min-height: 100vh;
  background: var(--color-bg);
}

/* ===== 表单区域 ===== */
.form-section {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px;
  background: var(--color-bg);
  overflow-y: auto;
}

.form-card {
  width: 100%;
  max-width: 440px;
  padding: 40px;
  background: var(--color-white);
  border-radius: 24px;
  box-shadow: 0 4px 24px rgba(31, 41, 35, 0.08);
}

.form-header {
  text-align: center;
  margin-bottom: 32px;
}

.form-title {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 12px;
}

.form-subtitle {
  font-size: 15px;
  color: var(--color-text-light);
  margin: 0;
}

/* ===== 表单样式 ===== */
.register-form {
  margin-bottom: 24px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text);
  margin-bottom: 8px;
}

:deep(.form-input .el-input__wrapper) {
  padding: 0 14px;
  min-height: 48px;
  border-radius: 10px;
  border: 1.5px solid var(--color-border);
  box-shadow: none;
  transition: all 0.2s;
}

:deep(.form-input .el-input__wrapper:hover) {
  border-color: var(--color-primary-light);
}

:deep(.form-input .el-input__wrapper.is-focus) {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(45, 90, 61, 0.1);
}

:deep(.form-input .el-input__inner) {
  font-size: 15px;
  color: var(--color-text);
}

:deep(.el-select .el-select__wrapper) {
  padding: 12px 16px;
  border-radius: 10px;
  border: 1.5px solid var(--color-border);
  box-shadow: none;
}

:deep(.el-select .el-select__wrapper:hover) {
  border-color: var(--color-primary-light);
}

:deep(.el-select .el-select__wrapper.is-focus) {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(45, 90, 61, 0.1);
}

:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-form-item__error) {
  font-size: 13px;
  color: var(--color-accent);
}

/* 角色选项样式 */
.role-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.role-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
}

.role-icon svg {
  width: 20px;
  height: 20px;
}

.role-desc {
  font-size: 12px;
  color: var(--color-text-light);
  margin-left: auto;
}

.role-tip {
  margin: 10px 2px 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-light);
  background: var(--color-bg);
  padding: 10px 12px;
  border-radius: 8px;
  border-left: 3px solid var(--color-secondary);
}

.role-tip span {
  color: var(--color-primary);
  font-weight: 600;
}

.upload-tip {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-light);
  line-height: 1.5;
}

.field-tip {
  margin: 6px 2px 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-light);
  background: var(--color-bg);
  padding: 8px 12px;
  border-radius: 8px;
  border-left: 3px solid var(--color-secondary);
}

/* 提交按钮 */
.btn-submit {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  font-size: 16px;
  font-weight: 500;
  color: var(--color-white);
  background: var(--color-primary);
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
}

.btn-submit:hover:not(:disabled) {
  background: var(--color-primary-dark);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(45, 90, 61, 0.3);
}

.btn-submit:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.loading-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.loading-icon {
  width: 18px;
  height: 18px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ===== 表单底部 ===== */
.form-footer {
  text-align: center;
  margin-bottom: 24px;
}

.footer-text {
  font-size: 14px;
  color: var(--color-text-light);
}

.footer-link {
  margin-left: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-primary);
  text-decoration: none;
  transition: color 0.2s;
}

.footer-link:hover {
  color: var(--color-primary-dark);
}

.form-terms {
  text-align: center;
  padding: 8px 12px;
  background: var(--color-bg);
  border-radius: 8px;
  margin-bottom: 16px;
}

.form-terms p {
  font-size: 11px;
  color: var(--color-text-light);
  margin: 0;
}

.form-terms p {
  font-size: 12px;
  color: var(--color-text-light);
  margin: 0;
}

.terms-link {
  color: var(--color-primary);
  text-decoration: none;
}

.terms-link:hover {
  text-decoration: underline;
}

/* ===== 响应式 ===== */
@media (max-width: 1024px) {
  .brand-section {
    display: none;
  }

  .form-section {
    padding: 24px;
  }

  .form-card {
    padding: 28px;
  }
}

@media (max-width: 480px) {
  .form-card {
    padding: 20px;
  }

  .form-title {
    font-size: 26px;
  }

  .brand-title {
    font-size: 36px;
  }
}
</style>
<style scoped src="../styles/account.css"></style>
