<template>
  <div class="payment-result-view">
    <div class="container">
      <!-- 加载中 -->
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>正在确认支付结果...</p>
      </div>

      <!-- 支付成功 -->
      <div v-else-if="status === 'success'" class="result-card success">
        <div class="icon">✅</div>
        <h1 class="title">支付成功！</h1>
        <p class="message">恭喜您，积分已到账</p>
        <div class="details">
          <div class="detail-item">
            <span class="label">订单号：</span>
            <span class="value">{{ orderNo }}</span>
          </div>
          <div class="detail-item">
            <span class="label">支付金额：</span>
            <span class="value">¥{{ amount }}</span>
          </div>
          <div class="detail-item">
            <span class="label">获得积分：</span>
            <span class="value highlight">{{ points }} 积分</span>
          </div>
        </div>
        <div class="actions">
          <button class="btn btn-primary" @click="goToHome">返回首页</button>
          <button class="btn btn-secondary" @click="goToPointsCenter">查看积分</button>
        </div>
      </div>

      <!-- 支付失败 -->
      <div v-else-if="status === 'failed'" class="result-card failed">
        <div class="icon">❌</div>
        <h1 class="title">支付失败</h1>
        <p class="message">{{ errorMessage || '支付过程中出现问题，请重试' }}</p>
        <div class="actions">
          <button class="btn btn-primary" @click="goToPayment">重新支付</button>
          <button class="btn btn-secondary" @click="goToHome">返回首页</button>
        </div>
      </div>

      <!-- 支付取消 -->
      <div v-else-if="status === 'cancelled'" class="result-card cancelled">
        <div class="icon">⚠️</div>
        <h1 class="title">支付已取消</h1>
        <p class="message">您已取消本次支付</p>
        <div class="actions">
          <button class="btn btn-primary" @click="goToPayment">重新支付</button>
          <button class="btn btn-secondary" @click="goToHome">返回首页</button>
        </div>
      </div>

      <!-- 未知状态 -->
      <div v-else class="result-card unknown">
        <div class="icon">❓</div>
        <h1 class="title">支付状态未知</h1>
        <p class="message">无法确认支付状态，请稍后查看订单</p>
        <div class="actions">
          <button class="btn btn-primary" @click="goToHome">返回首页</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getOrderStatus } from '@/api/payment'

const router = useRouter()
const route = useRoute()

const loading = ref(true)
const status = ref<'success' | 'failed' | 'cancelled' | 'unknown'>('unknown')
const orderNo = ref('')
const amount = ref('')
const points = ref(0)
const errorMessage = ref('')

// 检查支付结果
const checkPaymentResult = async () => {
  try {
    loading.value = true

    // 从 URL 参数获取订单号
    const orderNoParam = route.query.out_trade_no as string || route.query.orderNo as string

    if (!orderNoParam) {
      status.value = 'unknown'
      return
    }

    orderNo.value = orderNoParam

    // 查询订单状态
    const order = await getOrderStatus(orderNoParam)

    if (order.status === 'PAID') {
      status.value = 'success'
      amount.value = order.amount
      // 这里需要从订单中获取积分信息，暂时使用占位符
      points.value = 0 // TODO: 从订单详情中获取
    } else if (order.status === 'CANCELLED') {
      status.value = 'cancelled'
    } else if (order.status === 'EXPIRED') {
      status.value = 'failed'
      errorMessage.value = '订单已过期'
    } else {
      status.value = 'unknown'
    }
  } catch (err) {
    console.error('查询订单状态失败:', err)
    status.value = 'failed'
    errorMessage.value = (err as { response?: { data?: { message?: string } } }).response?.data?.message || '查询订单状态失败'
  } finally {
    loading.value = false
  }
}

// 导航方法
const goToHome = () => {
  router.push('/')
}

const goToPayment = () => {
  router.push('/payment')
}

const goToPointsCenter = () => {
  router.push('/points')
}

onMounted(() => {
  checkPaymentResult()
})
</script>

<style scoped>
.payment-result-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.container {
  max-width: 600px;
  width: 100%;
}

.loading {
  text-align: center;
  color: white;
}

.spinner {
  width: 60px;
  height: 60px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.result-card {
  background: white;
  border-radius: 16px;
  padding: 48px 32px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.icon {
  font-size: 80px;
  margin-bottom: 24px;
}

.title {
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 16px;
  color: #1f2937;
}

.message {
  font-size: 18px;
  color: #6b7280;
  margin-bottom: 32px;
}

.details {
  background: #f9fafb;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 32px;
  text-align: left;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #e5e7eb;
}

.detail-item:last-child {
  border-bottom: none;
}

.label {
  font-size: 16px;
  color: #6b7280;
}

.value {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.value.highlight {
  color: #667eea;
  font-size: 20px;
}

.actions {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.btn {
  padding: 12px 32px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f3f4f6;
  color: #1f2937;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

.result-card.success .icon {
  color: #10b981;
}

.result-card.failed .icon {
  color: #ef4444;
}

.result-card.cancelled .icon {
  color: #f59e0b;
}

.result-card.unknown .icon {
  color: #6b7280;
}
</style>
