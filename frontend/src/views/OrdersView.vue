<template>
  <div class="orders-view">
    <div class="container">
      <h1 class="title">我的订单</h1>

      <!-- 状态筛选 -->
      <div class="filter-section">
        <button
          v-for="status in statusOptions"
          :key="status.value"
          class="filter-btn"
          :class="{ active: statusFilter === status.value }"
          @click="statusFilter = status.value; loadOrders()"
        >
          {{ status.label }}
        </button>
      </div>

      <!-- 订单列表 -->
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <div v-else-if="orders.length === 0" class="empty">
        <ShoppingCart class="empty-icon" />
        <p>暂无订单记录</p>
      </div>

      <div v-else class="orders-list">
        <div v-for="order in orders" :key="order.id" class="order-card">
          <div class="order-header">
            <div class="order-info">
              <p class="order-no">订单号：{{ order.orderNo }}</p>
              <p class="order-time">{{ formatDate(order.createdAt) }}</p>
            </div>
            <span
              class="status-badge"
              :class="getStatusClass(order.status)"
            >
              {{ getStatusText(order.status) }}
            </span>
          </div>

          <div class="order-content">
            <div class="order-details">
              <p class="amount">¥ {{ typeof order.amount === 'string' ? parseFloat(order.amount).toFixed(2) : order.amount.toFixed(2) }}</p>
              <p class="points">{{ order.points }} 积分</p>
              <p v-if="order.paymentMethod" class="payment-method">
                支付方式：{{ order.paymentMethod === 'alipay' ? '支付宝' : '微信支付' }}
              </p>
            </div>

            <div class="order-actions">
              <button
                v-if="order.status === 'pending'"
                class="btn btn-primary"
                @click="goToPayment(order)"
              >
                继续支付
              </button>
              <button
                v-if="order.status === 'pending'"
                class="btn btn-secondary"
                @click="handleCancelOrder(order)"
              >
                取消订单
              </button>
              <button
                class="btn btn-outline"
                @click="viewOrderDetail(order)"
              >
                查看详情
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="pagination">
        <button
          class="page-btn"
          :disabled="currentPage === 1"
          @click="goToPage(currentPage - 1)"
        >
          上一页
        </button>
        <span class="page-info">第 {{ currentPage }} / {{ totalPages }} 页</span>
        <button
          class="page-btn"
          :disabled="currentPage === totalPages"
          @click="goToPage(currentPage + 1)"
        >
          下一页
        </button>
      </div>
    </div>

    <!-- 订单详情弹窗 -->
    <div
      v-if="showDetailModal"
      class="modal-overlay"
      @click="showDetailModal = false"
    >
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>订单详情</h3>
          <button class="close-btn" @click="showDetailModal = false">✕</button>
        </div>
        <div v-if="selectedOrder" class="modal-body">
          <div class="detail-item">
            <span class="label">订单号：</span>
            <span class="value">{{ selectedOrder.orderNo }}</span>
          </div>
          <div class="detail-item">
            <span class="label">订单状态：</span>
            <span
              class="status-badge"
              :class="getStatusClass(selectedOrder.status)"
            >
              {{ getStatusText(selectedOrder.status) }}
            </span>
          </div>
          <div class="detail-item">
            <span class="label">支付金额：</span>
            <span class="value">¥ {{ typeof selectedOrder.amount === 'string' ? parseFloat(selectedOrder.amount).toFixed(2) : selectedOrder.amount.toFixed(2) }}</span>
          </div>
          <div class="detail-item">
            <span class="label">获得积分：</span>
            <span class="value">{{ selectedOrder.points }} 积分</span>
          </div>
          <div v-if="selectedOrder.paymentMethod" class="detail-item">
            <span class="label">支付方式：</span>
            <span class="value">
              {{ selectedOrder.paymentMethod === 'alipay' ? '支付宝' : '微信支付' }}
            </span>
          </div>
          <div v-if="selectedOrder.transactionNo" class="detail-item">
            <span class="label">交易号：</span>
            <span class="value">{{ selectedOrder.transactionNo }}</span>
          </div>
          <div class="detail-item">
            <span class="label">创建时间：</span>
            <span class="value">{{ formatDate(selectedOrder.createdAt) }}</span>
          </div>
          <div v-if="selectedOrder.paidAt" class="detail-item">
            <span class="label">支付时间：</span>
            <span class="value">{{ formatDate(selectedOrder.paidAt) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingCart } from 'lucide-vue-next'
import { getOrders, cancelOrder, getOrderByOrderNo } from '@/api/order'
import type { Order, OrderStatus, PaginatedResponse } from '@/types/api'
import { logger } from '@/utils/logger'

const router = useRouter()

// 状态
const loading = ref(false)
const orders = ref<Order[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const statusFilter = ref<string>('')
const showDetailModal = ref(false)
const selectedOrder = ref<Order | null>(null)

// 状态选项
const statusOptions = [
  { label: '全部', value: '' },
  { label: '待支付', value: 'pending' },
  { label: '已支付', value: 'paid' },
  { label: '已取消', value: 'cancelled' },
]

// 计算属性
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

// 加载订单列表
const loadOrders = async () => {
  try {
    loading.value = true
    const params: { page: number; limit: number; status?: string } = {
      page: currentPage.value,
      limit: pageSize.value,
    }
    
    if (statusFilter.value) {
      params.status = statusFilter.value
    }

    console.log('加载订单列表，参数:', params)
    const response = await getOrders(params)
    console.log('订单列表响应:', response)
    console.log('响应类型:', typeof response)
    console.log('response.data:', response.data)
    console.log('response.data 类型:', typeof response.data)
    console.log('response keys:', Object.keys(response || {}))
    console.log('response.data keys:', response.data ? Object.keys(response.data) : 'response.data is null/undefined')
    console.log('response.data 内容:', JSON.stringify(response.data, null, 2))
    
    // 响应拦截器已经返回了 response.data，所以 response 就是 ApiResponse<PaginatedResponse<Order>>
    // 即 { data: PaginatedResponse<Order>, message: string, statusCode: number }
    let data: PaginatedResponse<Order> | undefined
    
    if (response && typeof response === 'object') {
      // 如果 response 有 data 属性，说明是 ApiResponse 格式
      if ('data' in response && response.data) {
        const responseData = response.data as PaginatedResponse<Order> | { data: Order[]; total?: number }
        console.log('response.data 详细内容:', responseData)
        console.log('response.data 是否有 data 属性:', 'data' in responseData)
        console.log('response.data 是否有 total 属性:', 'total' in responseData)
        console.log('response.data.data 类型:', responseData.data ? typeof responseData.data : 'undefined')
        console.log('response.data.data 是否为数组:', Array.isArray(responseData.data))
        
        // 检查是否是嵌套的 data 结构
        if (responseData && typeof responseData === 'object') {
          // 如果 responseData 有 data 和 total，说明是 PaginatedResponse
          if ('data' in responseData && 'total' in responseData) {
            data = responseData as PaginatedResponse<Order>
          }
          // 如果 responseData.data 是数组，但 responseData 没有 total，可能 total 在 responseData 的父级
          else if (Array.isArray(responseData.data) && 'total' in response) {
            data = {
              data: responseData.data as Order[],
              total: (response as unknown as { total: number }).total,
              page: (response as unknown as { page?: number }).page || 1,
              limit: (response as unknown as { limit?: number }).limit || 20,
            } as PaginatedResponse<Order>
          }
        }
      }
      // 如果 response 直接是 PaginatedResponse（有 data 数组和 total）
      else if ('data' in response && Array.isArray((response as unknown as { data: unknown[] }).data) && 'total' in response) {
        data = response as unknown as PaginatedResponse<Order>
      }
    }
    
    console.log('解析后的 data:', data)
    console.log('data.data:', data?.data)
    console.log('data.total:', data?.total)
    
    if (data && 'data' in data && 'total' in data) {
      orders.value = data.data
      total.value = data.total
      console.log('订单列表加载成功，共', total.value, '条，当前', orders.value.length, '条')
    } else {
      console.warn('订单列表数据格式异常')
      console.warn('data:', data)
      console.warn('完整响应:', JSON.stringify(response, null, 2))
      orders.value = []
      total.value = 0
    }
  } catch (error) {
    logger.error('加载订单列表失败', error)
    console.error('加载订单列表失败，错误详情:', error)
    orders.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 分页
const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadOrders()
  }
}

// 查看订单详情
const viewOrderDetail = (order: Order) => {
  selectedOrder.value = order
  showDetailModal.value = true
}

// 继续支付
const goToPayment = (order: Order) => {
  router.push({
    path: '/payment',
    query: { orderNo: order.orderNo },
  })
}

// 取消订单
const handleCancelOrder = async (order: Order) => {
  if (!confirm(`确定要取消订单 ${order.orderNo} 吗？`)) {
    return
  }

  try {
    await cancelOrder(order.id)
    await loadOrders()
    alert('订单已取消')
  } catch (error: unknown) {
    logger.error('取消订单失败', error)
    const err = error as { response?: { data?: { message?: string } } }
    alert(err.response?.data?.message || '取消订单失败')
  }
}

// 状态样式
const getStatusClass = (status: OrderStatus) => {
  const classes = {
    pending: 'status-pending',
    paid: 'status-paid',
    cancelled: 'status-cancelled',
    refunded: 'status-refunded',
  }
  return classes[status] || 'status-pending'
}

// 状态文本
const getStatusText = (status: OrderStatus) => {
  const texts = {
    pending: '待支付',
    paid: '已支付',
    cancelled: '已取消',
    refunded: '已退款',
  }
  return texts[status] || status
}

// 格式化日期
const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 检查URL参数，如果有orderNo，加载该订单
onMounted(async () => {
  const route = router.currentRoute.value
  const orderNo = route.query.orderNo as string
  
  // 先加载订单列表
  await loadOrders()
  
  if (orderNo) {
    // 如果有订单号，先尝试在已加载的订单列表中查找
    const foundOrder = orders.value.find(o => o.orderNo === orderNo)
    if (foundOrder) {
      // 清除URL参数
      router.replace({ path: '/orders', query: {} })
      // 显示订单详情
      viewOrderDetail(foundOrder)
      return
    }
    
    // 如果列表中没有，尝试通过接口查询（如果接口存在）
    try {
      const response = await getOrderByOrderNo(orderNo)
      if (response.data) {
        // 清除URL参数
        router.replace({ path: '/orders', query: {} })
        // 显示订单详情
        viewOrderDetail(response.data)
        // 刷新列表，确保订单在列表中
        await loadOrders()
      }
    } catch (error) {
      // 接口可能不存在（404），或者订单还未同步到订单表
      // 这种情况是正常的，因为支付订单创建后，业务订单可能需要一点时间同步
      logger.warn('根据订单号查询失败，可能订单还未同步:', error)
      // 刷新列表，可能订单已经同步了
      await loadOrders()
      // 如果列表中有订单，显示第一个待支付订单
      const pendingOrder = orders.value.find(o => o.status === 'pending')
      if (pendingOrder) {
        viewOrderDetail(pendingOrder)
      }
    }
  }
})
</script>

<style scoped>
.orders-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.title {
  text-align: center;
  color: white;
  font-size: 32px;
  margin-bottom: 30px;
}

.filter-section {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 8px 20px;
  border: 2px solid white;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
}

.filter-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.filter-btn.active {
  background: white;
  color: #667eea;
  font-weight: 600;
}

.loading {
  text-align: center;
  color: white;
  padding: 60px 0;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty {
  text-align: center;
  color: white;
  padding: 60px 0;
}

.empty-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 20px;
  opacity: 0.5;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.order-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e5e7eb;
}

.order-info {
  flex: 1;
}

.order-no {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 4px;
}

.order-time {
  font-size: 14px;
  color: #6b7280;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-pending {
  background: #fef3c7;
  color: #d97706;
}

.status-paid {
  background: #d1fae5;
  color: #059669;
}

.status-cancelled {
  background: #fee2e2;
  color: #dc2626;
}

.status-refunded {
  background: #e0e7ff;
  color: #4338ca;
}

.order-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.order-details {
  flex: 1;
}

.amount {
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 8px;
}

.points {
  font-size: 16px;
  color: #4b5563;
  margin-bottom: 4px;
}

.payment-method {
  font-size: 14px;
  color: #6b7280;
}

.order-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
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
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f3f4f6;
  color: #1f2937;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

.btn-outline {
  background: white;
  color: #667eea;
  border: 2px solid #667eea;
}

.btn-outline:hover {
  background: #667eea;
  color: white;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 32px;
  color: white;
}

.page-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 2px solid white;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.page-btn:hover:not(:disabled) {
  background: white;
  color: #667eea;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 14px;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 32px;
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.modal-header h3 {
  font-size: 20px;
  font-weight: bold;
  color: #1f2937;
}

.close-btn {
  background: #f3f4f6;
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #e5e7eb;
  color: #1f2937;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #e5e7eb;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-item .label {
  font-size: 14px;
  color: #6b7280;
}

.detail-item .value {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}
</style>

