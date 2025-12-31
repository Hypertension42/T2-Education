<template>
  <AuthLayout>
    <div class="bg-bg-card rounded-2xl shadow-sm border border-border p-8">
      <div class="text-center mb-8">
        <h2 class="text-2xl font-bold text-text-primary">重置密码</h2>
        <p class="text-text-secondary mt-2">选择验证方式重置您的密码</p>
      </div>

      <!-- 选项卡切换 -->
      <div class="flex gap-2 mb-6 p-1 bg-bg-secondary rounded-lg">
        <button
          type="button"
          :class="[
            'flex-1 py-2 px-4 rounded-md font-medium transition-all',
            resetType === 'phone'
              ? 'bg-white text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary',
          ]"
          @click="resetType = 'phone'"
        >
          手机号找回
        </button>
        <button
          type="button"
          :class="[
            'flex-1 py-2 px-4 rounded-md font-medium transition-all',
            resetType === 'email'
              ? 'bg-white text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary',
          ]"
          @click="resetType = 'email'"
        >
          邮箱找回
        </button>
      </div>

      <form class="space-y-5" @submit.prevent="handleSubmit">
        <!-- 手机号输入 -->
        <div v-if="resetType === 'phone'">
          <label for="phone" class="block text-sm font-medium text-text-primary mb-2">
            手机号
          </label>
          <div class="relative">
            <Phone class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="phone"
              v-model="form.phone"
              type="tel"
              placeholder="请输入手机号"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.account }"
            />
          </div>
          <p v-if="errors.account" class="mt-1 text-sm text-error">{{ errors.account }}</p>
        </div>

        <!-- 邮箱输入 -->
        <div v-if="resetType === 'email'">
          <label for="email" class="block text-sm font-medium text-text-primary mb-2">
            邮箱地址
          </label>
          <div class="relative">
            <Mail class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="email"
              v-model="form.email"
              type="email"
              placeholder="请输入邮箱地址"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.account }"
            />
          </div>
          <p v-if="errors.account" class="mt-1 text-sm text-error">{{ errors.account }}</p>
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
                v-model="form.code"
                type="text"
                maxlength="6"
                placeholder="请输入6位验证码"
                class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                :class="{ 'border-error': errors.code }"
              />
            </div>
            <button
              type="button"
              :disabled="countdown > 0 || !isAccountValid"
              class="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:bg-bg-disabled disabled:text-text-disabled disabled:cursor-not-allowed whitespace-nowrap"
              @click="handleSendCode"
            >
              {{ countdown > 0 ? `${countdown}秒后重试` : '获取验证码' }}
            </button>
          </div>
          <p v-if="errors.code" class="mt-1 text-sm text-error">{{ errors.code }}</p>
        </div>

        <!-- 新密码 -->
        <div>
          <label for="newPassword" class="block text-sm font-medium text-text-primary mb-2">
            新密码
          </label>
          <div class="relative">
            <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="newPassword"
              v-model="form.newPassword"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入新密码（至少6位）"
              class="w-full pl-10 pr-12 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.newPassword }"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary transition-colors"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="w-5 h-5" />
              <Eye v-else class="w-5 h-5" />
            </button>
          </div>
          <p v-if="errors.newPassword" class="mt-1 text-sm text-error">{{ errors.newPassword }}</p>
        </div>

        <!-- 错误提示 -->
        <div
          v-if="resetError"
          class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg"
        >
          <AlertCircle class="w-5 h-5 text-error shrink-0" />
          <span class="text-sm text-error">{{ resetError }}</span>
        </div>

        <!-- 成功提示 -->
        <div
          v-if="resetSuccess"
          class="flex items-center gap-2 p-3 bg-success/10 border border-success/20 rounded-lg"
        >
          <CheckCircle class="w-5 h-5 text-success shrink-0" />
          <span class="text-sm text-success">{{ resetSuccess }}</span>
        </div>

        <!-- 提交按钮 -->
        <button
          type="submit"
          :disabled="isSubmitting"
          class="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:bg-bg-disabled disabled:text-text-disabled disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          <Loader v-if="isSubmitting" class="w-5 h-5 animate-spin" />
          <span>{{ isSubmitting ? '重置中...' : '重置密码' }}</span>
        </button>

        <!-- 返回登录 -->
        <div class="text-center">
          <router-link
            to="/login"
            class="text-sm text-primary hover:text-primary-dark transition-colors"
          >
            返回登录
          </router-link>
        </div>
      </form>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Phone,
  Mail,
  Shield,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  Loader,
} from 'lucide-vue-next'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { sendResetPasswordCode, resetPassword, type ResetPasswordDto } from '@/api/user'
import { sendMailCode } from '@/api/mail'

const router = useRouter()

// 重置方式：phone 或 email
const resetType = ref<'phone' | 'email'>('phone')

// 表单数据
const form = ref({
  phone: '',
  email: '',
  code: '',
  newPassword: '',
})

// 表单错误
const errors = ref({
  account: '',
  code: '',
  newPassword: '',
})

// 状态
const showPassword = ref(false)
const isSubmitting = ref(false)
const resetError = ref('')
const resetSuccess = ref('')
const countdown = ref(0)

// 监听重置方式切换，清空表单和错误
watch(resetType, () => {
  form.value.phone = ''
  form.value.email = ''
  form.value.code = ''
  errors.value.account = ''
  errors.value.code = ''
  resetError.value = ''
})

// 验证账号格式
const isAccountValid = computed(() => {
  if (resetType.value === 'phone') {
    return /^1[3-9]\d{9}$/.test(form.value.phone)
  } else {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)
  }
})

// 发送验证码
const handleSendCode = async () => {
  // 清除错误
  errors.value.account = ''
  resetError.value = ''

  // 验证账号
  const account = resetType.value === 'phone' ? form.value.phone : form.value.email
  const accountLabel = resetType.value === 'phone' ? '手机号' : '邮箱'

  if (!account) {
    errors.value.account = `请输入${accountLabel}`
    return
  }

  if (!isAccountValid.value) {
    errors.value.account = `${accountLabel}格式不正确`
    return
  }

  try {
    let response
    if (resetType.value === 'phone') {
      response = await sendResetPasswordCode(form.value.phone)
    } else {
      response = await sendMailCode(form.value.email, 'reset_password')
    }

    // 开始倒计时
    countdown.value = 60
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)

    // 显示成功消息（可选）
    console.log('验证码发送成功:', response.message)
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } } }
    resetError.value = err.response?.data?.message || '验证码发送失败，请稍后重试'
  }
}

// 验证表单
const validateForm = () => {
  let isValid = true
  errors.value = {
    account: '',
    code: '',
    newPassword: '',
  }

  // 验证账号
  const account = resetType.value === 'phone' ? form.value.phone : form.value.email
  const accountLabel = resetType.value === 'phone' ? '手机号' : '邮箱'

  if (!account) {
    errors.value.account = `请输入${accountLabel}`
    isValid = false
  } else if (!isAccountValid.value) {
    errors.value.account = `${accountLabel}格式不正确`
    isValid = false
  }

  // 验证验证码
  if (!form.value.code) {
    errors.value.code = '请输入验证码'
    isValid = false
  } else if (!/^\d{6}$/.test(form.value.code)) {
    errors.value.code = '验证码必须是6位数字'
    isValid = false
  }

  // 验证新密码
  if (!form.value.newPassword) {
    errors.value.newPassword = '请输入新密码'
    isValid = false
  } else if (form.value.newPassword.length < 6) {
    errors.value.newPassword = '密码长度至少为6位'
    isValid = false
  }

  return isValid
}

// 提交表单
const handleSubmit = async () => {
  // 清除之前的错误和成功消息
  resetError.value = ''
  resetSuccess.value = ''

  // 验证表单
  if (!validateForm()) {
    return
  }

  isSubmitting.value = true

  try {
    const payload: ResetPasswordDto = {
      code: form.value.code,
      newPassword: form.value.newPassword,
    }

    // 根据重置方式添加对应字段
    if (resetType.value === 'phone') {
      payload.phone = form.value.phone
    } else {
      payload.email = form.value.email
    }

    const response = await resetPassword(payload)

    // 显示成功消息
    resetSuccess.value = response.message || '密码重置成功！'

    // 2秒后跳转到登录页
    setTimeout(() => {
      router.push('/login')
    }, 2000)
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } } }
    resetError.value = err.response?.data?.message || '密码重置失败，请检查验证码是否正确'
  } finally {
    isSubmitting.value = false
  }
}
</script>
