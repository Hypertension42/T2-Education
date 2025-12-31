<template>
  <div class="min-h-screen bg-bg-page">
    <!-- 顶部导航 -->
    <header class="bg-bg-card border-b border-border sticky top-0 z-10">
      <div class="max-w-2xl mx-auto px-6 py-4 flex items-center gap-4">
        <button
          type="button"
          class="p-2 hover:bg-bg-page rounded-lg transition-colors"
          @click="goBack"
        >
          <ArrowLeft class="w-5 h-5 text-text-secondary" />
        </button>
        <div class="flex items-center gap-3">
          <Settings class="w-6 h-6 text-primary" />
          <h1 class="text-xl font-semibold text-text-primary">个人设置</h1>
        </div>
      </div>
    </header>

    <main class="max-w-2xl mx-auto px-6 py-8 space-y-6">
      <!-- 头像和基本信息 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <h2 class="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
          <User class="w-5 h-5 text-primary" />
          基本信息
        </h2>

        <!-- 头像 -->
        <div class="flex items-center gap-6 mb-6">
          <div class="relative">
            <div
              class="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-info flex items-center justify-center text-white text-2xl font-bold overflow-hidden"
            >
              <img
                v-if="form.avatar"
                :src="form.avatar"
                alt="头像"
                class="w-full h-full object-cover"
                @error="handleAvatarError"
              />
              <span v-else>{{ avatarText }}</span>
            </div>
            <button
              type="button"
              class="absolute -bottom-1 -right-1 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white shadow-lg hover:bg-primary/90 transition-colors"
              @click="showAvatarInput = true"
            >
              <Camera class="w-4 h-4" />
            </button>
          </div>
          <div>
            <p class="font-medium text-text-primary">{{ userStore.userInfo?.username }}</p>
            <p class="text-sm text-text-secondary">{{ userStore.userInfo?.email }}</p>
            <p class="text-xs text-text-tertiary mt-1">
              {{ userStore.isAdmin ? '管理员' : '学生' }}
            </p>
          </div>
        </div>

        <!-- 头像 URL 输入 -->
        <div v-if="showAvatarInput" class="mb-6 p-4 bg-bg-page rounded-lg">
          <label class="block text-sm font-medium text-text-secondary mb-2">头像链接</label>
          <div class="flex gap-2">
            <input
              v-model="form.avatar"
              type="url"
              placeholder="输入图片 URL"
              class="flex-1 px-4 py-2 border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button
              type="button"
              class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              @click="showAvatarInput = false"
            >
              确定
            </button>
          </div>
          <p class="text-xs text-text-tertiary mt-2">
            支持 jpg、png、gif 等格式的图片链接
          </p>
        </div>

        <!-- 昵称 -->
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">昵称</label>
            <input
              v-model="form.fullName"
              type="text"
              placeholder="设置您的昵称"
              maxlength="100"
              class="w-full px-4 py-3 border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <p class="text-xs text-text-tertiary mt-1">
              昵称将显示在您的个人资料中
            </p>
          </div>
        </div>

        <!-- 保存按钮 -->
        <div class="mt-6 flex justify-end">
          <button
            type="button"
            class="px-6 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
            :disabled="savingProfile"
            @click="saveProfile"
          >
            <Loader2 v-if="savingProfile" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ savingProfile ? '保存中...' : '保存修改' }}
          </button>
        </div>
      </div>

      <!-- 修改密码 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <h2 class="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
          <Lock class="w-5 h-5 text-warning" />
          修改密码
        </h2>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">当前密码</label>
            <div class="relative">
              <input
                v-model="passwordForm.currentPassword"
                :type="showCurrentPassword ? 'text' : 'password'"
                placeholder="请输入当前密码"
                class="w-full px-4 py-3 pr-12 border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                @click="showCurrentPassword = !showCurrentPassword"
              >
                <EyeOff v-if="showCurrentPassword" class="w-5 h-5" />
                <Eye v-else class="w-5 h-5" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">新密码</label>
            <div class="relative">
              <input
                v-model="passwordForm.newPassword"
                :type="showNewPassword ? 'text' : 'password'"
                placeholder="请输入新密码（至少6位）"
                minlength="6"
                maxlength="50"
                class="w-full px-4 py-3 pr-12 border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                @click="showNewPassword = !showNewPassword"
              >
                <EyeOff v-if="showNewPassword" class="w-5 h-5" />
                <Eye v-else class="w-5 h-5" />
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">确认新密码</label>
            <div class="relative">
              <input
                v-model="passwordForm.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="请再次输入新密码"
                class="w-full px-4 py-3 pr-12 border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <EyeOff v-if="showConfirmPassword" class="w-5 h-5" />
                <Eye v-else class="w-5 h-5" />
              </button>
            </div>
            <p
              v-if="passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword"
              class="text-xs text-error mt-1"
            >
              两次输入的密码不一致
            </p>
          </div>
        </div>

        <!-- 修改密码按钮 -->
        <div class="mt-6 flex justify-end">
          <button
            type="button"
            class="px-6 py-2.5 bg-warning text-white rounded-lg font-medium hover:bg-warning/90 transition-colors disabled:opacity-50 flex items-center gap-2"
            :disabled="!canChangePassword || changingPassword"
            @click="handleChangePassword"
          >
            <Loader2 v-if="changingPassword" class="w-4 h-4 animate-spin" />
            <Key v-else class="w-4 h-4" />
            {{ changingPassword ? '修改中...' : '修改密码' }}
          </button>
        </div>
      </div>

      <!-- 账号信息 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <h2 class="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
          <Info class="w-5 h-5 text-info" />
          账号信息
        </h2>

        <div class="space-y-4">
          <div class="flex items-center justify-between py-3 border-b border-border">
            <span class="text-text-secondary">用户名</span>
            <span class="text-text-primary font-medium">{{ userStore.userInfo?.username }}</span>
          </div>
          <div class="flex items-center justify-between py-3 border-b border-border">
            <span class="text-text-secondary">邮箱</span>
            <span class="text-text-primary">{{ userStore.userInfo?.email }}</span>
          </div>
          <div class="flex items-center justify-between py-3 border-b border-border">
            <span class="text-text-secondary">注册时间</span>
            <span class="text-text-primary">{{ formatDate(userStore.userInfo?.createdAt) }}</span>
          </div>
          <div class="flex items-center justify-between py-3">
            <span class="text-text-secondary">最后登录</span>
            <span class="text-text-primary">{{ formatDate(userStore.userInfo?.lastLoginAt) || '暂无记录' }}</span>
          </div>
        </div>
      </div>

      <!-- 退出登录 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <button
          type="button"
          class="w-full py-3 border border-error text-error rounded-lg font-medium hover:bg-error/10 transition-colors flex items-center justify-center gap-2"
          @click="handleLogout"
        >
          <LogOut class="w-5 h-5" />
          退出登录
        </button>
      </div>
    </main>

    <!-- Toast 提示 -->
    <div
      v-if="toast.show"
      class="fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2"
      :class="toast.type === 'success' ? 'bg-success text-white' : 'bg-error text-white'"
    >
      <CheckCircle v-if="toast.type === 'success'" class="w-5 h-5" />
      <AlertCircle v-else class="w-5 h-5" />
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  Settings,
  User,
  Camera,
  Save,
  Lock,
  Eye,
  EyeOff,
  Key,
  Info,
  LogOut,
  Loader2,
  CheckCircle,
  AlertCircle,
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/user'
import { updateProfile, changePassword } from '@/api/user'

const router = useRouter()
const userStore = useUserStore()

// 表单状态
const form = ref({
  fullName: '',
  avatar: '',
})

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

// UI 状态
const showAvatarInput = ref(false)
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
const savingProfile = ref(false)
const changingPassword = ref(false)

// Toast 提示
const toast = ref({
  show: false,
  type: 'success' as 'success' | 'error',
  message: '',
})

// 计算属性
const avatarText = computed(() => {
  const name = form.value.fullName || userStore.userInfo?.username || ''
  return name.charAt(0).toUpperCase()
})

const canChangePassword = computed(() => {
  return (
    passwordForm.value.currentPassword &&
    passwordForm.value.newPassword &&
    passwordForm.value.newPassword.length >= 6 &&
    passwordForm.value.newPassword === passwordForm.value.confirmPassword
  )
})

// 方法
const goBack = () => {
  router.push('/')
}

const showToast = (type: 'success' | 'error', message: string) => {
  toast.value = { show: true, type, message }
  setTimeout(() => {
    toast.value.show = false
  }, 3000)
}

const handleAvatarError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.style.display = 'none'
}

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return null
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const saveProfile = async () => {
  savingProfile.value = true
  try {
    const res = await updateProfile({
      fullName: form.value.fullName || undefined,
      avatar: form.value.avatar || undefined,
    })
    
    // 更新本地用户信息
    if (userStore.userInfo) {
      userStore.userInfo.fullName = res.data.fullName
      userStore.userInfo.avatar = res.data.avatar
    }
    
    showToast('success', '资料更新成功')
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } }; message?: string }
    showToast('error', err?.response?.data?.message || '保存失败')
  } finally {
    savingProfile.value = false
  }
}

const handleChangePassword = async () => {
  if (!canChangePassword.value) return

  changingPassword.value = true
  try {
    await changePassword({
      currentPassword: passwordForm.value.currentPassword,
      newPassword: passwordForm.value.newPassword,
    })
    
    // 清空表单
    passwordForm.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }
    
    showToast('success', '密码修改成功')
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } }; message?: string }
    showToast('error', err?.response?.data?.message || '密码修改失败')
  } finally {
    changingPassword.value = false
  }
}

const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    userStore.logout()
    router.push('/login')
  }
}

// 初始化
onMounted(() => {
  if (userStore.userInfo) {
    form.value.fullName = userStore.userInfo.fullName || ''
    form.value.avatar = userStore.userInfo.avatar || ''
  }
})
</script>
