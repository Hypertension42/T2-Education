import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getPointsAccount, getPointsTransactions } from '@/api/points'
import type { PointsAccount, PointsTransaction } from '@/types/api'

export const usePointsStore = defineStore('points', () => {
  // 状态
  const account = ref<PointsAccount | null>(null)
  const transactions = ref<PointsTransaction[]>([])
  const loading = ref(false)

  // 获取积分账户
  const fetchAccount = async () => {
    loading.value = true
    try {
      const response = await getPointsAccount()
      account.value = response.data
      return { success: true }
    } catch (error) {
      return { success: false, error }
    } finally {
      loading.value = false
    }
  }

  // 获取交易记录
  const fetchTransactions = async (page = 1, limit = 20) => {
    loading.value = true
    try {
      const response = await getPointsTransactions({ page, limit })
      transactions.value = response.data.data
      return { success: true, data: response.data }
    } catch (error) {
      return { success: false, error }
    } finally {
      loading.value = false
    }
  }

  // 更新余额（本地更新，通常在消费后调用）
  const updateBalance = (amount: number) => {
    if (account.value) {
      account.value.balance += amount
      if (amount > 0) {
        account.value.totalEarned += amount
      } else {
        account.value.totalSpent += Math.abs(amount)
      }
    }
  }

  return {
    account,
    transactions,
    loading,
    fetchAccount,
    fetchTransactions,
    updateBalance,
  }
})
