<template>
  <AuthLayout>
    <div class="bg-bg-card rounded-2xl shadow-sm border border-border p-8">
      <!-- 注册成功提示 -->
      <div
        v-if="showRegisteredTip"
        class="flex items-center gap-2 p-3 bg-success/10 border border-success/20 rounded-lg mb-6"
      >
        <CheckCircle class="w-5 h-5 text-success shrink-0" />
        <span class="text-sm text-success">注册成功！请使用您的账号登录</span>
      </div>

      <div class="text-center mb-8">
        <h2 class="text-2xl font-bold text-text-primary">欢迎回来</h2>
        <p class="text-text-secondary mt-2">登录您的账户继续学习</p>
      </div>

      <!-- 登录方式切换标签 -->
      <div class="flex gap-2 mb-6 p-1 bg-bg-secondary rounded-lg">
        <button
          type="button"
          :class="[
            'flex-1 py-2 px-4 rounded-md font-medium transition-all',
            loginType === 'username'
              ? 'bg-white text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          ]"
          @click="loginType = 'username'"
        >
          用户名登录
        </button>
        <button
          type="button"
          :class="[
            'flex-1 py-2 px-4 rounded-md font-medium transition-all',
            loginType === 'phone'
              ? 'bg-white text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          ]"
          @click="loginType = 'phone'"
        >
          手机号登录
        </button>
      </div>

      <!-- 用户名登录表单 -->
      <form v-if="loginType === 'username'" class="space-y-5" @submit.prevent="handleUsernameLogin">
        <!-- 用户名 -->
        <div>
          <label for="username" class="block text-sm font-medium text-text-primary mb-2">
            用户名
          </label>
          <div class="relative">
            <User class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="username"
              v-model="usernameForm.username"
              type="text"
              placeholder="请输入用户名"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': usernameErrors.username }"
            />
          </div>
          <p v-if="usernameErrors.username" class="mt-1 text-sm text-error">{{ usernameErrors.username }}</p>
        </div>

        <!-- 密码 -->
        <div>
          <label for="password" class="block text-sm font-medium text-text-primary mb-2">
            密码
          </label>
          <div class="relative">
            <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="password"
              v-model="usernameForm.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入密码"
              class="w-full pl-10 pr-12 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': usernameErrors.password }"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="w-5 h-5" />
              <Eye v-else class="w-5 h-5" />
            </button>
          </div>
          <p v-if="usernameErrors.password" class="mt-1 text-sm text-error">{{ usernameErrors.password }}</p>
        </div>

        <!-- 错误提示 -->
        <div
          v-if="loginError"
          class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg"
        >
          <AlertCircle class="w-5 h-5 text-error shrink-0" />
          <span class="text-sm text-error">{{ loginError }}</span>
        </div>

        <!-- 登录按钮 -->
        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          <Loader2 v-if="loading" class="w-5 h-5 animate-spin" />
          <span>{{ loading ? '登录中...' : '登录' }}</span>
        </button>

        <!-- 忘记密码链接 -->
        <div class="text-center">
          <router-link
            to="/forgot-password"
            class="text-sm text-primary hover:text-primary-dark transition-colors"
          >
            忘记密码？
          </router-link>
        </div>
      </form>

      <!-- 手机号登录表单 -->
      <form v-else class="space-y-5" @submit.prevent="handlePhoneLogin">
        <!-- 手机号 -->
        <div>
          <label for="phone" class="block text-sm font-medium text-text-primary mb-2">
            手机号
          </label>
          <div class="relative">
            <Smartphone class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="phone"
              v-model="phoneForm.phone"
              type="tel"
              placeholder="请输入手机号"
              maxlength="11"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': phoneErrors.phone }"
            />
          </div>
          <p v-if="phoneErrors.phone" class="mt-1 text-sm text-error">{{ phoneErrors.phone }}</p>
        </div>

        <!-- 验证码 -->
        <div>
          <label for="code" class="block text-sm font-medium text-text-primary mb-2">
            验证码
          </label>
          <div class="flex gap-3">
            <div class="flex-1 relative">
              <Shield class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
              <input
                id="code"
                v-model="phoneForm.code"
                type="text"
                placeholder="请输入验证码"
                maxlength="6"
                class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                :class="{ 'border-error': phoneErrors.code }"
              />
            </div>
            <button
              type="button"
              :disabled="sendingCode || countdown > 0"
              class="px-6 py-3 border border-primary text-primary rounded-lg hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap font-medium"
              @click="handleSendCode"
            >
              <span v-if="sendingCode">发送中...</span>
              <span v-else-if="countdown > 0">{{ countdown }}秒后重试</span>
              <span v-else>获取验证码</span>
            </button>
          </div>
          <p v-if="phoneErrors.code" class="mt-1 text-sm text-error">{{ phoneErrors.code }}</p>
        </div>

        <!-- 错误提示 -->
        <div
          v-if="loginError"
          class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg"
        >
          <AlertCircle class="w-5 h-5 text-error shrink-0" />
          <span class="text-sm text-error">{{ loginError }}</span>
        </div>

        <!-- 登录按钮 -->
        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          <Loader2 v-if="loading" class="w-5 h-5 animate-spin" />
          <span>{{ loading ? '登录中...' : '登录' }}</span>
        </button>

        <!-- 忘记密码链接 -->
        <div class="text-center">
          <router-link
            to="/forgot-password"
            class="text-sm text-primary hover:text-primary-dark transition-colors"
          >
            忘记密码？
          </router-link>
        </div>
      </form>

      <!-- 注册链接 -->
      <p class="text-center text-text-secondary mt-6">
        还没有账户？
        <RouterLink to="/register" class="text-primary hover:underline font-medium">
          立即注册
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { User, Lock, Eye, EyeOff, AlertCircle, Loader2, CheckCircle, Smartphone, Shield } from 'lucide-vue-next'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { useUserStore } from '@/stores/modules/user'
import { extractErrorMessage } from '@/utils/error-handler'
import { sendLoginCode, loginWithPhone } from '@/api/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 是否显示注册成功提示
const showRegisteredTip = computed(() => route.query.registered === 'true')

// 登录方式：username 或 phone
const loginType = ref<'username' | 'phone'>('username')

// 用户名登录表单
const usernameForm = reactive({
  username: '',
  password: '',
})

const usernameErrors = reactive({
  username: '',
  password: '',
})

// 手机号登录表单
const phoneForm = reactive({
  phone: '',
  code: '',
})

const phoneErrors = reactive({
  phone: '',
  code: '',
})

const showPassword = ref(false)
const loading = ref(false)
const loginError = ref('')

// 验证码相关
const sendingCode = ref(false)
const countdown = ref(0)
let countdownTimer: number | null = null

// 验证用户名登录表单
const validateUsernameForm = (): boolean => {
  let valid = true
  usernameErrors.username = ''
  usernameErrors.password = ''

  if (!usernameForm.username.trim()) {
    usernameErrors.username = '请输入用户名'
    valid = false
  } else if (usernameForm.username.length < 3) {
    usernameErrors.username = '用户名至少3个字符'
    valid = false
  }

  if (!usernameForm.password) {
    usernameErrors.password = '请输入密码'
    valid = false
  } else if (usernameForm.password.length < 6) {
    usernameErrors.password = '密码至少6个字符'
    valid = false
  }

  return valid
}

// 验证手机号登录表单
const validatePhoneForm = (): boolean => {
  let valid = true
  phoneErrors.phone = ''
  phoneErrors.code = ''

  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneForm.phone.trim()) {
    phoneErrors.phone = '请输入手机号'
    valid = false
  } else if (!phoneRegex.test(phoneForm.phone)) {
    phoneErrors.phone = '手机号格式不正确'
    valid = false
  }

  if (!phoneForm.code.trim()) {
    phoneErrors.code = '请输入验证码'
    valid = false
  } else if (phoneForm.code.length !== 6 || !/^\d{6}$/.test(phoneForm.code)) {
    phoneErrors.code = '验证码必须是6位数字'
    valid = false
  }

  return valid
}

// 发送验证码
const handleSendCode = async () => {
  phoneErrors.phone = ''
  loginError.value = ''

  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneForm.phone.trim()) {
    phoneErrors.phone = '请输入手机号'
    return
  } else if (!phoneRegex.test(phoneForm.phone)) {
    phoneErrors.phone = '手机号格式不正确'
    return
  }

  sendingCode.value = true
  try {
    // 响应拦截器已返回 response.data，所以 response 就是 { success: boolean; message: string }
    const response = await sendLoginCode(phoneForm.phone)
    if (response.success) {
      // 开始倒计时
      countdown.value = 60
      countdownTimer = window.setInterval(() => {
        countdown.value--
        if (countdown.value <= 0 && countdownTimer) {
          clearInterval(countdownTimer)
          countdownTimer = null
        }
      }, 1000)
    }
  } catch (error) {
    loginError.value = extractErrorMessage(error, '验证码发送失败，请稍后重试')
  } finally {
    sendingCode.value = false
  }
}

// 用户名登录
const handleUsernameLogin = async () => {
  loginError.value = ''

  if (!validateUsernameForm()) return

  loading.value = true
  try {
    const result = await userStore.login({
      username: usernameForm.username.trim(),
      password: usernameForm.password.trim(),
    })

    if (result.success) {
      if (result.needsAgreementResign) {
        router.push({ path: '/', query: { resignAgreement: 'true' } })
      } else {
        router.push('/')
      }
    } else {
      loginError.value = extractErrorMessage(result.error, '登录失败，请稍后重试')
    }
  } catch (error) {
    loginError.value = extractErrorMessage(error, '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 手机号登录
const handlePhoneLogin = async () => {
  loginError.value = ''

  if (!validatePhoneForm()) return

  loading.value = true
  try {
    // 响应拦截器已返回 response.data，所以 response 就是 ApiResponse<LoginResponse>
    const response = await loginWithPhone({
      phone: phoneForm.phone.trim(),
      code: phoneForm.code.trim(),
    })

    const { accessToken, user, requireAgreements: agreements } = response.data

    // 保存登录信息到 store
    userStore.token = accessToken
    userStore.userInfo = user
    localStorage.setItem('token', accessToken)

    // 检查是否需要签署协议
    if (agreements && agreements.length > 0) {
      userStore.requireAgreements = agreements
      router.push({ path: '/', query: { resignAgreement: 'true' } })
    } else {
      router.push('/')
    }
  } catch (error) {
    loginError.value = extractErrorMessage(error, '登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 组件卸载时清理定时器
import { onUnmounted } from 'vue'
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
})
</script>
