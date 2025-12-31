import { ref, computed } from 'vue'
import { getPointsAccount } from '@/api/points'
import type { PointsAccount } from '@/types/api'

export function usePoints() {
  const account = ref<PointsAccount | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // 积分余额
  const balance = computed(() => account.value?.balance ?? 0)

  // 累计获得
  const totalEarned = computed(() => account.value?.totalEarned ?? 0)

  // 累计消费
  const totalSpent = computed(() => account.value?.totalSpent ?? 0)

  /**
   * 加载积分账户
   */
  const loadAccount = async () => {
    try {
      loading.value = true
      error.value = null
      const response = await getPointsAccount()
      account.value = response.data
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : '加载积分账户失败'
      error.value = errorMessage
      console.error('加载积分账户失败:', err)
    } finally {
      loading.value = false
    }
  }

  /**
   * 检查积分是否足够
   */
  const hasEnoughPoints = (requiredPoints: number): boolean => {
    return balance.value >= requiredPoints
  }

  /**
   * 刷新积分账户
   */
  const refreshAccount = async () => {
    await loadAccount()
  }

  return {
    account,
    loading,
    error,
    balance,
    totalEarned,
    totalSpent,
    loadAccount,
    hasEnoughPoints,
    refreshAccount,
  }
}
