<template>
  <div class="login-page">
    <aside class="brand-section">
      <div class="brand-intro">
        <router-link to="/" class="wordmark"><img src="/seal.svg" alt="" width="38" height="38">食安护航</router-link>
        <h1>寻味浙江</h1>
        <p>从茶山到餐桌，读懂每一份风味。</p>
      </div>
    </aside>
    <div class="form-section">
      <div class="form-card">
        <div class="form-header">
          <router-link to="/" class="return-link"><el-icon><Back/></el-icon> 返回首页</router-link>
          <h2 class="form-title">账号登录</h2>
          <p class="form-subtitle">选择您的角色并登录</p><div class="demo-entry"><DemoRoles :after-login="continueLogin"/></div>
        </div>

        <!-- 角色选择 - 下拉框 -->
        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="rules"
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item prop="role">
            <label class="form-label">登录角色</label>
            <el-select
              v-model="loginForm.role"
              placeholder="请选择您的角色"
              size="large"
              class="form-input role-select"
            >
              <el-option label="农户" value="farmer">
                <div class="role-option">
                  <span class="role-option-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="12" cy="8" r="3"/>
                      <path d="M8 21v-5a4 4 0 014-4M8 21h8M12 12v5M8 10l2-2M16 10l-2-2"/>
                    </svg>
                  </span>
                  <span class="role-option-text">农户</span>
                  <span class="role-option-desc">发布商品，管理订单</span>
                </div>
              </el-option>
              <el-option label="买家" value="buyer">
                <div class="role-option">
                  <span class="role-option-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="9" cy="21" r="1"/>
                      <circle cx="20" cy="21" r="1"/>
                      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
                    </svg>
                  </span>
                  <span class="role-option-text">买家</span>
                  <span class="role-option-desc">采购优质农产品</span>
                </div>
              </el-option>
              <el-option label="专家" value="expert">
                <div class="role-option">
                  <span class="role-option-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M22 10v6M2 10l2-4h16l2 4M12 2v3M12 10a3 3 0 100 6 3 3 0 000-6z"/>
                      <path d="M12 16c-3 0-5 1.5-6 3v2h12v-2c-1-1.5-3-3-6-3z"/>
                    </svg>
                  </span>
                  <span class="role-option-text">专家</span>
                  <span class="role-option-desc">发布知识，解答问题</span>
                </div>
              </el-option>
              
              <el-option label="管理员" value="admin">
                <div class="role-option">
                  <span class="role-option-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M12 1v6m0 6v6"/>
                      <path d="m5 12 6-6m0 12 6-6"/>
                      <circle cx="12" cy="12" r="8"/>
                    </svg>
                  </span>
                  <span class="role-option-text">管理员</span>
                  <span class="role-option-desc">平台管理与维护</span>
                </div>
              </el-option>
            </el-select>
          </el-form-item>

          <el-form-item prop="userName">
            <label class="form-label">用户名</label>
            <el-input
              v-model="loginForm.userName"
              placeholder="请输入用户名"
              size="large"
              class="form-input"
              :prefix-icon="'User'"
            />
          </el-form-item>

          <el-form-item prop="password">
            <label class="form-label">密码</label>
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              class="form-input"
              :prefix-icon="'Lock'"
            />
          </el-form-item>

          <div class="form-options">
            <el-checkbox v-model="rememberMe" class="remember-checkbox">
              记住我
            </el-checkbox>
            
          </div>

          <el-form-item>
            <button
              type="submit"
              class="btn-submit"
              :disabled="loading"
            >
              <span v-if="!loading">登录</span>
              <span v-else class="loading-text">
                <svg class="loading-icon" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.3"/>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
                </svg>
                登录中...
              </span>
            </button>
          </el-form-item>
        </el-form>

        <div class="form-footer">
          <span class="footer-text">还没有账号？</span>
          <router-link to="/register" class="footer-link">立即注册</router-link>
        </div>


      </div>
    </div>
  </div>
</template>

<script setup>
import DemoRoles from '@/components/DemoRoles.vue'
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref(null)
const loading = ref(false)
const rememberMe = ref(false)

const loginForm = reactive({
  userName: '',
  password: '',
  role: 'farmer' // 默认农户角色
})

// 角色选项 - SVG 图标组件
const RoleIcons = {
  farmer: () => '🌾',
  buyer: () => '🛒',
  expert: () => '🎓',
  bank: () => '🏦'
}

const roles = [
  {
    label: '农户',
    value: 'farmer',
    icon: 'User'
  },
  {
    label: '买家',
    value: 'buyer',
    icon: 'ShoppingCart'
  },
  {
    label: '专家',
    value: 'expert',
    icon: 'User'
  },
  {
    label: '银行',
    value: 'bank',
    icon: 'Office'
  },
  {
    label: '管理员',
    value: 'admin',
    icon: 'Setting'
  }
]

const selectRole = (role) => {
  loginForm.role = role
}

// 手动登录与演示角色入口共用回跳逻辑，保留选中的专家及原操作页面。
const continueLogin = () => {
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('\\')) {
    const target = router.resolve(redirect)
    const consult = ['QuestionAsk', 'ReserveExpert'].includes(target.name)
    if (target.name && !['Login', 'Register', 'NotFound'].includes(target.name)
        && (!target.meta.roles || userStore.hasRole(target.meta.roles))
        && (!consult || userStore.hasRole(['farmer', 'buyer']))) {
      return router.replace(target.fullPath)
    }
  }
  return router.replace(userStore.getDashboardPath())
}

const rules = {
  userName: [
    { required: true, message: '请输入用户名', trigger: ['blur', 'change'] }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: ['blur', 'change'] },
    { min: 6, message: '密码长度不能少于6位', trigger: ['blur', 'change'] }
  ]
}

const handleLogin = async () => {
  if (loading.value) return
  const valid = await loginFormRef.value?.validate().catch(() => false)
  if (!valid) {
    ElMessage.warning('请填写完整且正确的登录信息')
    return
  }

  loading.value = true

  try {
    const result = await userStore.loginUser({
      userName: loginForm.userName,
      password: loginForm.password,
      role: loginForm.role
    })

    if (result.success) {
      ElMessage.success('登录成功')
      await continueLogin()
    } else {
      ElMessage.error(result.message || '登录失败')
    }
  } catch (error) {
    ElMessage.error(error.message || '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 组件挂载完成
onMounted(() => {
  // 可以在这里添加其他初始化逻辑
})
</script>

<style scoped>
/* ===== 全局变量 ===== */
.login-page {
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
.login-page {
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

/* 角色选择下拉框 */
.role-select :deep(.el-select__wrapper) {
  padding: 12px 16px;
  border-radius: 10px;
  border: 1.5px solid var(--color-border);
  box-shadow: none;
  transition: all 0.2s;
}

.role-select :deep(.el-select__wrapper:hover) {
  border-color: var(--color-primary-light);
}

.role-select :deep(.el-select__wrapper.is-focus) {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(45, 90, 61, 0.1);
}

/* 角色选项样式 */
.role-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.role-option-icon {
  font-size: 20px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
}

.role-option-icon svg {
  width: 20px;
  height: 20px;
}

.role-option-text {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text);
}

.role-option-desc {
  font-size: 12px;
  color: var(--color-text-light);
  margin-left: auto;
}

/* ===== 表单样式 ===== */
.login-form {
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

:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-form-item__error) {
  font-size: 13px;
  color: var(--color-accent);
}

/* 表单选项 */
.form-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.remember-checkbox {
  font-size: 14px;
  color: var(--color-text-light);
}

:deep(.remember-checkbox .el-checkbox__label) {
  color: var(--color-text-light);
}

.forgot-link {
  font-size: 14px;
  color: var(--color-primary);
  text-decoration: none;
  transition: color 0.2s;
}

.forgot-link:hover {
  color: var(--color-primary-dark);
  text-decoration: underline;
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

  .back-home-btn {
    padding: 8px 14px;
    font-size: 12px;
  }

  .role-option-text {
    font-size: 14px;
  }

  .role-option-desc {
    display: none;
  }
}
</style>
<style scoped src="../styles/account.css"></style>
