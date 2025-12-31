<template>
  <div class="space-y-6">
    <!-- 统计卡片 -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-text-primary">{{ stats.total }}</p>
        <p class="text-sm text-text-secondary">总订单数</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-warning">{{ stats.pending }}</p>
        <p class="text-sm text-text-secondary">待支付</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-success">{{ stats.paid }}</p>
        <p class="text-sm text-text-secondary">已完成</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-info">¥ {{ stats.totalAmount.toFixed(2) }}</p>
        <p class="text-sm text-text-secondary">总收入</p>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="bg-bg-card rounded-xl p-4 border border-border">
      <div class="flex flex-wrap items-center gap-4">
        <!-- 搜索 -->
        <div class="flex-1 min-w-[200px]">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索订单号、用户..."
              class="w-full pl-10 pr-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              @input="debouncedSearch"
            />
          </div>
        </div>

        <!-- 状态筛选 -->
        <select
          v-model="statusFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadOrders"
        >
          <option value="">全部状态</option>
          <option value="pending">待支付</option>
          <option value="paid">已支付</option>
          <option value="cancelled">已取消</option>
          <option value="refunded">已退款</option>
        </select>

        <!-- 日期筛选 -->
        <input
          v-model="dateFilter"
          type="date"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadOrders"
        />

        <!-- 操作按钮 -->
        <button
          type="button"
          class="flex items-center gap-2 px-4 py-2 border border-border text-text-primary rounded-lg hover:bg-bg-page transition-colors"
          @click="refreshOrders"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          <span>刷新</span>
        </button>
      </div>
    </div>

    <!-- 订单列表 -->
    <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-bg-page">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">订单号</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">用户</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">金额</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">积分</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">状态</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">支付方式</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">创建时间</th>
              <th class="px-4 py-3 text-right text-sm font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="loading" class="text-center">
              <td colspan="8" class="px-4 py-8 text-text-secondary">
                <Loader2 class="w-6 h-6 animate-spin mx-auto" />
              </td>
            </tr>
            <tr v-else-if="orders.length === 0" class="text-center">
              <td colspan="8" class="px-4 py-8 text-text-secondary">
                <ShoppingCart class="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>暂无订单记录</p>
              </td>
            </tr>
            <tr v-for="order in orders" :key="order.id" class="hover:bg-bg-page/50">
              <td class="px-4 py-3">
                <p class="text-sm font-medium text-text-primary">{{ order.orderNo }}</p>
              </td>
              <td class="px-4 py-3">
                <p class="text-sm text-text-primary">{{ order.userId }}</p>
              </td>
              <td class="px-4 py-3">
                <p class="text-sm font-medium text-text-primary">¥ {{ typeof order.amount === 'string' ? parseFloat(order.amount).toFixed(2) : order.amount.toFixed(2) }}</p>
              </td>
              <td class="px-4 py-3">
                <p class="text-sm text-text-primary">{{ order.points }} 积分</p>
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="getStatusClass(order.status)"
                >
                  {{ getStatusText(order.status) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span v-if="order.paymentMethod" class="text-sm text-text-secondary">
                  {{ order.paymentMethod === 'alipay' ? '支付宝' : '微信支付' }}
                </span>
                <span v-else class="text-sm text-text-secondary">-</span>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ formatDate(order.createdAt) }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    title="查看详情"
                    @click="viewOrderDetail(order)"
                  >
                    <Eye class="w-4 h-4" />
                  </button>
                  <button
                    v-if="order.status === 'pending'"
                    type="button"
                    class="p-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
                    title="取消订单"
                    @click="handleCancelOrder(order)"
                  >
                    <X class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="flex items-center justify-between px-4 py-3 border-t border-border">
        <p class="text-sm text-text-secondary">
          共 {{ total }} 条记录，第 {{ currentPage }} / {{ totalPages }} 页
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-1 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="currentPage === 1"
            @click="goToPage(currentPage - 1)"
          >
            上一页
          </button>
          <button
            type="button"
            class="px-3 py-1 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="currentPage === totalPages"
            @click="goToPage(currentPage + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>

    <!-- 订单详情弹窗 -->
    <div
      v-if="showDetailModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showDetailModal = false"
    >
      <div
        class="bg-bg-card rounded-xl border border-border p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
        @click.stop
      >
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-bold text-text-primary">订单详情</h3>
          <button
            type="button"
            class="p-2 text-text-secondary hover:text-text-primary"
            @click="showDetailModal = false"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div v-if="selectedOrder" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-text-secondary mb-1">订单号</p>
              <p class="text-sm font-medium text-text-primary">{{ selectedOrder.orderNo }}</p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">订单状态</p>
              <span
                class="px-2 py-1 text-xs font-medium rounded-full inline-block"
                :class="getStatusClass(selectedOrder.status)"
              >
                {{ getStatusText(selectedOrder.status) }}
              </span>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">用户ID</p>
              <p class="text-sm font-medium text-text-primary">{{ selectedOrder.userId }}</p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">订单类型</p>
              <p class="text-sm font-medium text-text-primary">
                {{ selectedOrder.type === 'points_purchase' ? '积分购买' : selectedOrder.type }}
              </p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">支付金额</p>
              <p class="text-sm font-medium text-text-primary">¥ {{ typeof selectedOrder.amount === 'string' ? parseFloat(selectedOrder.amount).toFixed(2) : selectedOrder.amount.toFixed(2) }}</p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">获得积分</p>
              <p class="text-sm font-medium text-text-primary">{{ selectedOrder.points }} 积分</p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">支付方式</p>
              <p class="text-sm font-medium text-text-primary">
                {{ selectedOrder.paymentMethod ? (selectedOrder.paymentMethod === 'alipay' ? '支付宝' : '微信支付') : '-' }}
              </p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">交易号</p>
              <p class="text-sm font-medium text-text-primary">{{ selectedOrder.transactionNo || '-' }}</p>
            </div>
            <div>
              <p class="text-sm text-text-secondary mb-1">创建时间</p>
              <p class="text-sm font-medium text-text-primary">{{ formatDate(selectedOrder.createdAt) }}</p>
            </div>
            <div v-if="selectedOrder.paidAt">
              <p class="text-sm text-text-secondary mb-1">支付时间</p>
              <p class="text-sm font-medium text-text-primary">{{ formatDate(selectedOrder.paidAt) }}</p>
            </div>
            <div v-if="selectedOrder.cancelledAt">
              <p class="text-sm text-text-secondary mb-1">取消时间</p>
              <p class="text-sm font-medium text-text-primary">{{ formatDate(selectedOrder.cancelledAt) }}</p>
            </div>
            <div v-if="selectedOrder.refundedAt">
              <p class="text-sm text-text-secondary mb-1">退款时间</p>
              <p class="text-sm font-medium text-text-primary">{{ formatDate(selectedOrder.refundedAt) }}</p>
            </div>
          </div>
          <div v-if="selectedOrder.remark">
            <p class="text-sm text-text-secondary mb-1">备注</p>
            <p class="text-sm text-text-primary">{{ selectedOrder.remark }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Search, RefreshCw, ShoppingCart, Loader2, Eye, X } from 'lucide-vue-next'
import { getOrders, cancelOrder } from '@/api/order'
import type { Order, OrderStatus } from '@/types/api'
import { logger } from '@/utils/logger'

// 状态
const loading = ref(false)
const orders = ref<Order[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const searchQuery = ref('')
const statusFilter = ref('')
const dateFilter = ref('')
const showDetailModal = ref(false)
const selectedOrder = ref<Order | null>(null)

// 计算属性
const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

const stats = computed(() => {
  const total = orders.value.length
  const pending = orders.value.filter(o => o.status === 'pending').length
  const paid = orders.value.filter(o => o.status === 'paid').length
  const totalAmount = orders.value
    .filter(o => o.status === 'paid')
    .reduce((sum, o) => sum + (typeof o.amount === 'string' ? parseFloat(o.amount) : o.amount), 0)
  
  return { total, pending, paid, totalAmount }
})

// 加载订单列表
const loadOrders = async () => {
  try {
    loading.value = true
    const params: { page: number; limit: number; status?: string; orderNo?: string } = {
      page: currentPage.value,
      limit: pageSize.value,
    }
    
    if (statusFilter.value) {
      params.status = statusFilter.value
    }
    
    if (searchQuery.value) {
      params.orderNo = searchQuery.value
    }

    const response = await getOrders(params)
    const data = response.data
    
    if (data && 'data' in data && 'total' in data) {
      orders.value = data.data
      total.value = data.total
    } else {
      orders.value = []
      total.value = 0
    }
  } catch (error) {
    logger.error('加载订单列表失败', error)
    orders.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 刷新订单
const refreshOrders = () => {
  loadOrders()
}

// 搜索防抖
let searchTimer: ReturnType<typeof setTimeout> | null = null
const debouncedSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    loadOrders()
  }, 500)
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
    pending: 'bg-warning/10 text-warning',
    paid: 'bg-success/10 text-success',
    cancelled: 'bg-text-secondary/10 text-text-secondary',
    refunded: 'bg-error/10 text-error',
  }
  return classes[status] || 'bg-text-secondary/10 text-text-secondary'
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

onMounted(() => {
  loadOrders()
})
</script>
