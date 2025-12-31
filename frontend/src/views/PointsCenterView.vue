<template>
  <div class="points-center">
    <div class="points-header">
      <div class="header-top">
        <h1>积分中心</h1>
        <button class="recharge-btn" @click="goToPayment">
          💳 充值积分
        </button>
      </div>
      <div v-if="account" class="points-balance">
        <div class="balance-card">
          <div class="balance-label">当前余额</div>
          <div class="balance-value">{{ account.balance }}</div>
          <div class="balance-unit">积分</div>
        </div>
        <div class="stats">
          <div class="stat-item">
            <span class="stat-label">累计获得</span>
            <span class="stat-value">{{ account.totalEarned }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">累计消费</span>
            <span class="stat-value">{{ account.totalSpent }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="points-content">
      <div class="content-header">
        <h2>交易记录</h2>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <div v-else-if="transactions.length === 0" class="empty">
        <p>暂无交易记录</p>
      </div>

      <div v-else class="transactions-list">
        <div
          v-for="transaction in transactions"
          :key="transaction.id"
          class="transaction-item"
        >
          <div class="transaction-info">
            <div class="transaction-type">
              <span class="type-icon" :class="getTypeClass(transaction.type)">
                {{ getTypeIcon(transaction.type) }}
              </span>
              <div class="type-details">
                <div class="type-name">{{ getTypeName(transaction.type) }}</div>
                <div class="type-description">{{ transaction.description }}</div>
              </div>
            </div>
            <div class="transaction-time">
              {{ formatDate(transaction.createdAt) }}
            </div>
          </div>
          <div class="transaction-amount" :class="transaction.amount > 0 ? 'income' : 'expense'">
            {{ transaction.amount > 0 ? '+' : '' }}{{ transaction.amount }}
          </div>
        </div>
      </div>

      <div v-if="totalPages > 1" class="pagination">
        <button
          :disabled="currentPage === 1"
          class="page-btn"
          @click="changePage(currentPage - 1)"
        >
          上一页
        </button>
        <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
        <button
          :disabled="currentPage === totalPages"
          class="page-btn"
          @click="changePage(currentPage + 1)"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getPointsAccount, getPointsTransactions } from '@/api/points'
import type { PointsAccount, PointsTransaction } from '@/types/api'

const router = useRouter()

const account = ref<PointsAccount | null>(null)
const transactions = ref<PointsTransaction[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const loadAccount = async () => {
  try {
    const response = await getPointsAccount()
    account.value = response.data
  } catch (error) {
    console.error('加载积分账户失败:', error)
  }
}

const loadTransactions = async () => {
  try {
    loading.value = true
    const response = await getPointsTransactions({
      page: currentPage.value,
      limit: pageSize.value,
    })
    transactions.value = response.data.data
    total.value = response.data.total
  } catch (error) {
    console.error('加载交易记录失败:', error)
  } finally {
    loading.value = false
  }
}

const changePage = (page: number) => {
  currentPage.value = page
  loadTransactions()
}

const goToPayment = () => {
  router.push('/payment')
}

const getTypeName = (type: string): string => {
  const typeMap: Record<string, string> = {
    purchase: '购买积分',
    answer: '答题消费',
    ai_evaluation: 'AI评估',
    refund: '退款',
    admin_adjust: '管理员调整',
  }
  return typeMap[type] || type
}

const getTypeIcon = (type: string): string => {
  const iconMap: Record<string, string> = {
    purchase: '💰',
    answer: '✏️',
    ai_evaluation: '🤖',
    refund: '↩️',
    admin_adjust: '⚙️',
  }
  return iconMap[type] || '📝'
}

const getTypeClass = (type: string): string => {
  return type.replace('_', '-')
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return minutes === 0 ? '刚刚' : `${minutes}分钟前`
    }
    return `${hours}小时前`
  } else if (days === 1) {
    return '昨天'
  } else if (days < 7) {
    return `${days}天前`
  } else {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }
}

onMounted(() => {
  loadAccount()
  loadTransactions()
})
</script>

<style scoped>
.points-center {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

.points-header {
  margin-bottom: 32px;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.points-header h1 {
  font-size: 28px;
  font-weight: 600;
  margin: 0;
  color: #1a1a1a;
}

.recharge-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.recharge-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}

.points-balance {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.balance-card {
  flex: 1;
  min-width: 280px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 32px;
  color: white;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
}

.balance-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.balance-value {
  font-size: 48px;
  font-weight: 700;
  margin-bottom: 4px;
}

.balance-unit {
  font-size: 16px;
  opacity: 0.9;
}

.stats {
  flex: 1;
  min-width: 280px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stat-item {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  font-size: 14px;
  color: #6b7280;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #1a1a1a;
}

.points-content {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.content-header h2 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 24px;
  color: #1a1a1a;
}

.loading {
  text-align: center;
  padding: 60px 20px;
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 16px;
  border: 4px solid #f3f4f6;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty {
  text-align: center;
  padding: 60px 20px;
  color: #9ca3af;
}

.transactions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.transaction-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  transition: all 0.2s;
}

.transaction-item:hover {
  border-color: #d1d5db;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.transaction-info {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
}

.transaction-type {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.type-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: #f3f4f6;
}

.type-icon.purchase {
  background: #fef3c7;
}

.type-icon.answer {
  background: #dbeafe;
}

.type-icon.ai-evaluation {
  background: #e0e7ff;
}

.type-details {
  flex: 1;
}

.type-name {
  font-weight: 500;
  color: #1a1a1a;
  margin-bottom: 4px;
}

.type-description {
  font-size: 14px;
  color: #6b7280;
}

.transaction-time {
  font-size: 14px;
  color: #9ca3af;
  min-width: 100px;
  text-align: right;
}

.transaction-amount {
  font-size: 18px;
  font-weight: 600;
  min-width: 80px;
  text-align: right;
}

.transaction-amount.income {
  color: #10b981;
}

.transaction-amount.expense {
  color: #ef4444;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e5e7eb;
}

.page-btn {
  padding: 8px 16px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: white;
  color: #374151;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  border-color: #667eea;
  color: #667eea;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
  color: #6b7280;
}

@media (max-width: 768px) {
  .points-center {
    padding: 16px;
  }

  .balance-card {
    min-width: 100%;
  }

  .stats {
    min-width: 100%;
  }

  .transaction-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .transaction-time {
    text-align: left;
  }

  .transaction-amount {
    text-align: left;
  }
}
</style>
