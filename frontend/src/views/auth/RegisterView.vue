<template>
  <AuthLayout>
    <div class="bg-bg-card rounded-2xl shadow-sm border border-border p-8">
      <div class="text-center mb-8">
        <h2 class="text-2xl font-bold text-text-primary">创建账户</h2>
        <p class="text-text-secondary mt-2">开启您的医学考研学习之旅</p>
      </div>

      <form class="space-y-5" @submit.prevent="handleSubmit">
        <!-- 用户名 -->
        <div>
          <label for="username" class="block text-sm font-medium text-text-primary mb-2">
            用户名
          </label>
          <div class="relative">
            <User class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="username"
              v-model="form.username"
              type="text"
              placeholder="3-50个字符"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.username }"
            />
          </div>
          <p v-if="errors.username" class="mt-1 text-sm text-error">{{ errors.username }}</p>
        </div>

        <!-- 邮箱 -->
        <div>
          <label for="email" class="block text-sm font-medium text-text-primary mb-2">
            邮箱
          </label>
          <div class="relative">
            <Mail class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="email"
              v-model="form.email"
              type="email"
              placeholder="example@email.com"
              class="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.email }"
            />
          </div>
          <p v-if="errors.email" class="mt-1 text-sm text-error">{{ errors.email }}</p>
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
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="至少6个字符"
              class="w-full pl-10 pr-12 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.password }"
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
          <p v-if="errors.password" class="mt-1 text-sm text-error">{{ errors.password }}</p>
        </div>

        <!-- 确认密码 -->
        <div>
          <label for="confirmPassword" class="block text-sm font-medium text-text-primary mb-2">
            确认密码
          </label>
          <div class="relative">
            <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-disabled" />
            <input
              id="confirmPassword"
              v-model="form.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              placeholder="再次输入密码"
              class="w-full pl-10 pr-12 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              :class="{ 'border-error': errors.confirmPassword }"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary"
              @click="showConfirmPassword = !showConfirmPassword"
            >
              <EyeOff v-if="showConfirmPassword" class="w-5 h-5" />
              <Eye v-else class="w-5 h-5" />
            </button>
          </div>
          <p v-if="errors.confirmPassword" class="mt-1 text-sm text-error">{{ errors.confirmPassword }}</p>
        </div>

        <!-- 协议勾选 -->
        <div class="space-y-2">
          <div v-if="agreementsLoading" class="flex items-center gap-2 text-text-secondary text-sm">
            <Loader2 class="w-4 h-4 animate-spin" />
            <span>加载协议中...</span>
          </div>
          <div v-else-if="agreementsError" class="text-sm text-error">
            {{ agreementsError }}
            <button type="button" class="text-primary hover:underline ml-2" @click="loadAgreements">
              重试
            </button>
          </div>
          <AgreementCheckbox
            v-else
            :agreements="agreements"
            :checked-ids="checkedAgreementIds"
            @toggle="handleToggleAgreement"
            @view="handleViewAgreement"
          />
          <p v-if="errors.agreements" class="text-sm text-error">{{ errors.agreements }}</p>
        </div>

        <!-- 错误提示 -->
        <div
          v-if="submitError"
          class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg"
        >
          <AlertCircle class="w-5 h-5 text-error flex-shrink-0" />
          <span class="text-sm text-error">{{ submitError }}</span>
        </div>

        <!-- 注册按钮 -->
        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          <Loader2 v-if="loading" class="w-5 h-5 animate-spin" />
          <span>{{ loading ? '注册中...' : '注册' }}</span>
        </button>
      </form>

      <!-- 登录链接 -->
      <p class="text-center text-text-secondary mt-6">
        已有账户？
        <RouterLink to="/login" class="text-primary hover:underline font-medium">
          立即登录
        </RouterLink>
      </p>
    </div>

    <!-- 协议详情弹窗 -->
    <AgreementModal
      :visible="showAgreementModal"
      :agreement="selectedAgreement"
      @close="showAgreementModal = false"
    />
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { User, Mail, Lock, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-vue-next'
import AuthLayout from '@/layouts/AuthLayout.vue'
import AgreementCheckbox from '@/components/AgreementCheckbox.vue'
import AgreementModal from '@/components/AgreementModal.vue'
import { getActiveAgreements } from '@/api/agreement'
import { register } from '@/api/user'
import { extractErrorMessage } from '@/utils/error-handler'
import { logger } from '@/utils/logger'
import type { Agreement, AgreementCode } from '@/types/api'

const router = useRouter()

// 表单数据
const form = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
})

// 表单错误
const errors = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  agreements: '',
})

// UI 状态
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const loading = ref(false)
const submitError = ref('')

// 协议相关
const agreements = ref<Agreement[]>([])
const agreementsLoading = ref(false)
const agreementsError = ref('')
const checkedAgreementIds = ref(new Set<string>())
const showAgreementModal = ref(false)
const selectedAgreement = ref<Agreement | null>(null)

// 加载注册必签协议
const loadAgreements = async () => {
  agreementsLoading.value = true
  agreementsError.value = ''
  
  try {
    const codes: AgreementCode[] = ['user_service', 'privacy_policy']
    const response = await getActiveAgreements(codes)
    agreements.value = response.data
  } catch (error) {
    agreementsError.value = '加载协议失败，请刷新重试'
    logger.error('Failed to load agreements', error)
  } finally {
    agreementsLoading.value = false
  }
}

// 切换协议勾选
const handleToggleAgreement = (agreementId: string) => {
  const newSet = new Set(checkedAgreementIds.value)
  if (newSet.has(agreementId)) {
    newSet.delete(agreementId)
  } else {
    newSet.add(agreementId)
  }
  checkedAgreementIds.value = newSet
  errors.agreements = ''
}

// 查看协议详情
const handleViewAgreement = (agreement: Agreement) => {
  selectedAgreement.value = agreement
  showAgreementModal.value = true
}

// 表单验证
const validate = (): boolean => {
  let valid = true
  
  // 重置错误
  errors.username = ''
  errors.email = ''
  errors.password = ''
  errors.confirmPassword = ''
  errors.agreements = ''

  // 用户名
  if (!form.username.trim()) {
    errors.username = '请输入用户名'
    valid = false
  } else if (form.username.length < 3) {
    errors.username = '用户名至少3个字符'
    valid = false
  } else if (form.username.length > 50) {
    errors.username = '用户名最多50个字符'
    valid = false
  }

  // 邮箱
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!form.email.trim()) {
    errors.email = '请输入邮箱'
    valid = false
  } else if (!emailRegex.test(form.email)) {
    errors.email = '请输入有效的邮箱地址'
    valid = false
  }

  // 密码
  if (!form.password) {
    errors.password = '请输入密码'
    valid = false
  } else if (form.password.length < 6) {
    errors.password = '密码至少6个字符'
    valid = false
  } else if (form.password.length > 100) {
    errors.password = '密码最多100个字符'
    valid = false
  }

  // 确认密码
  if (!form.confirmPassword) {
    errors.confirmPassword = '请再次输入密码'
    valid = false
  } else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = '两次输入的密码不一致'
    valid = false
  }

  // 协议
  const requiredAgreements = agreements.value.filter(a => a.isRequired)
  const missingRequired = requiredAgreements.some(a => !checkedAgreementIds.value.has(a.id))
  if (missingRequired) {
    errors.agreements = '请阅读并同意所有必选协议'
    valid = false
  }

  return valid
}

// 提交注册
const handleSubmit = async () => {
  submitError.value = ''
  
  if (!validate()) return

  loading.value = true
  try {
    await register({
      username: form.username,
      email: form.email,
      password: form.password,
      agreementIds: Array.from(checkedAgreementIds.value),
    })

    // 注册成功，跳转到登录页
    router.push({
      path: '/login',
      query: { registered: 'true' },
    })
  } catch (error) {
    submitError.value = extractErrorMessage(error, '注册失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadAgreements()
})
</script>
