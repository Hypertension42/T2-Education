import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as apiLogin, logout as apiLogout, getCurrentUser } from '@/api/user'
import { logger } from '@/utils/logger'
import type { User, LoginDto, AgreementCode } from '@/types/api'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref<string | null>(localStorage.getItem('token'))
  const userInfo = ref<User | null>(null)
  const loading = ref(false)
  const requireAgreements = ref<AgreementCode[]>([]) // 需要重签的协议

  // 计算属性
  const isLoggedIn = computed(() => !!token.value && !!userInfo.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')
  const needsAgreementResign = computed(() => requireAgreements.value.length > 0)

  // 登录
  const login = async (data: LoginDto): Promise<{
    success: boolean
    needsAgreementResign?: boolean
    agreements?: AgreementCode[]
    error?: unknown
  }> => {
    loading.value = true
    try {
      // 响应拦截器已经返回了 response.data，所以 response 就是 ApiResponse<LoginResponse>
      const response = await apiLogin(data)
      // response.data 是 LoginResponse，包含 accessToken 和 user
      const { accessToken, user, requireAgreements: agreements } = response.data

      token.value = accessToken
      userInfo.value = user
      localStorage.setItem('token', accessToken)

      // 检查是否需要重新签署协议
      if (agreements && agreements.length > 0) {
        requireAgreements.value = agreements
        return { success: true, needsAgreementResign: true, agreements }
      }

      return { success: true }
    } catch (error) {
      logger.error('Login failed', error)
      return { success: false, error }
    } finally {
      loading.value = false
    }
  }

  // 清除需要重签的协议状态
  const clearRequireAgreements = () => {
    requireAgreements.value = []
  }

  // 登出
  const logout = async () => {
    try {
      await apiLogout()
    } catch (error) {
      logger.error('Logout failed', error)
    } finally {
      token.value = null
      userInfo.value = null
      requireAgreements.value = []
      localStorage.removeItem('token')
    }
  }

  // 获取用户信息
  const fetchUserInfo = async () => {
    if (!token.value) return

    loading.value = true
    try {
      const response = await getCurrentUser()
      userInfo.value = response.data
    } catch (error) {
      logger.error('Failed to fetch user info', error)
      // Token可能已失效，清除登录状态
      await logout()
    } finally {
      loading.value = false
    }
  }

  // 更新用户信息
  const updateUserInfo = (user: User) => {
    userInfo.value = user
  }

  return {
    token,
    userInfo,
    loading,
    requireAgreements,
    isLoggedIn,
    isAdmin,
    needsAgreementResign,
    login,
    logout,
    fetchUserInfo,
    updateUserInfo,
    clearRequireAgreements,
  }
})
