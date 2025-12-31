<template>
  <div class="payment-view">
    <div class="container">
      <h1 class="title">充值积分</h1>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading">
        <p>加载中...</p>
      </div>

      <!-- 套餐列表 -->
      <div v-else class="packages-grid">
        <div
          v-for="pkg in packages"
          :key="pkg.id"
          class="package-card"
          :class="{
            selected: selectedPackage?.id === pkg.id,
            recommended: pkg.isRecommended,
            hot: pkg.isHot
          }"
          @click="selectPackage(pkg)"
        >
          <!-- 标签 -->
          <div v-if="pkg.isRecommended" class="badge recommended-badge">推荐</div>
          <div v-if="pkg.isHot" class="badge hot-badge">热门</div>
          <div v-if="pkg.firstChargeDouble" class="badge double-badge">首充双倍</div>

          <!-- 套餐信息 -->
          <div class="package-name">{{ pkg.name }}</div>
          <div class="package-price">¥{{ pkg.price }}</div>
          <div class="package-points">
            <span class="base-points">{{ pkg.basePoints }}积分</span>
            <span v-if="pkg.bonusPoints > 0" class="bonus-points">
              + {{ pkg.bonusPoints }}赠送
            </span>
          </div>
          <div class="package-total">
            共 {{ pkg.totalPoints }} 积分
          </div>
        </div>
      </div>

      <!-- 支付方式选择 -->
      <div v-if="selectedPackage" class="payment-method-section">
        <h2 class="section-title">选择支付方式</h2>
        <div class="payment-methods">
          <div
            class="payment-method"
            :class="{ selected: paymentMethod === 'alipay' }"
            @click="paymentMethod = 'alipay'"
          >
            <span class="method-icon">💳</span>
            <span class="method-name">支付宝</span>
          </div>
          <div
            class="payment-method"
            :class="{ selected: paymentMethod === 'wechat' }"
            @click="paymentMethod = 'wechat'"
          >
            <span class="method-icon">💚</span>
            <span class="method-name">微信支付</span>
          </div>
        </div>
      </div>

      <!-- 支付按钮 -->
      <div v-if="selectedPackage" class="payment-action">
        <button
          class="pay-button"
          :disabled="!paymentMethod || paying"
          @click="handlePay"
        >
          {{ paying ? '处理中...' : `支付 ¥${selectedPackage.price}` }}
        </button>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="error-message">
        {{ error }}
      </div>
    </div>

    <!-- 二维码弹窗 -->
    <div v-if="showQrcode" class="qrcode-modal" @click="closeQrcodeModal">
      <div class="qrcode-content" @click.stop>
        <button class="close-btn" @click="closeQrcodeModal">✕</button>
        <h2 class="qrcode-title">请扫描二维码支付</h2>
        <div class="qrcode-image">
          <img :src="qrcodeDataUrl" alt="支付二维码" />
        </div>
        <p class="qrcode-tip">请使用{{ paymentMethod === 'alipay' ? '支付宝' : '微信' }}扫描二维码完成支付</p>
        <p class="qrcode-amount">支付金额：¥{{ selectedPackage?.price }}</p>
        <p class="qrcode-hint">关闭后可在"我的订单"中继续支付</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getPackages, createPaymentOrder } from '@/api/payment'
import type { PointsPackage, PaymentMethod, PaymentOrder } from '@/types/api'
import QRCode from 'qrcode'

const router = useRouter()

const loading = ref(true)
const paying = ref(false)
const error = ref('')
const packages = ref<PointsPackage[]>([])
const selectedPackage = ref<PointsPackage | null>(null)
const paymentMethod = ref<PaymentMethod | null>(null)
const showQrcode = ref(false)
const qrcodeDataUrl = ref('')
const qrcodeText = ref('')
const currentOrderNo = ref<string | null>(null) // 当前订单号

// 加载套餐列表
const loadPackages = async () => {
  try {
    loading.value = true
    error.value = ''
    const response = await getPackages()
    packages.value = response.data
  } catch (err) {
    error.value = '加载套餐失败，请刷新重试'
    console.error('加载套餐失败:', err)
  } finally {
    loading.value = false
  }
}

// 选择套餐
const selectPackage = (pkg: PointsPackage) => {
  selectedPackage.value = pkg
}

// 处理支付
const handlePay = async () => {
  if (!selectedPackage.value || !paymentMethod.value) {
    return
  }

  try {
    paying.value = true
    error.value = ''

    // 创建支付订单（后端会自动创建业务订单）
    const response = await createPaymentOrder({
      packageId: selectedPackage.value.id,
      paymentMethod: paymentMethod.value,
    })

    console.log('完整响应:', response)
    console.log('响应类型:', typeof response)
    console.log('response.data:', response.data)
    console.log('response keys:', Object.keys(response || {}))
    console.log('response 完整内容:', JSON.stringify(response, null, 2))
    
    // 响应拦截器已经返回了 response.data，所以 response 就是 ApiResponse<PaymentOrder>
    // 但根据日志，response.data 是 undefined，说明响应拦截器可能返回的是整个 response
    // 或者后端直接返回 PaymentOrder 而不是包装在 data 中
    let paymentOrder: PaymentOrder | undefined
    
    if (response && typeof response === 'object') {
      console.log('检查 response 结构...')
      console.log('response 是否有 data 属性:', 'data' in response)
      console.log('response 是否有 orderNo 属性:', 'orderNo' in response)
      
      // 如果 response 有 data 属性，说明是 ApiResponse 格式
      if ('data' in response && response.data) {
        console.log('使用 response.data')
        paymentOrder = response.data as PaymentOrder
      } 
      // 如果 response 直接是 PaymentOrder（有 orderNo 属性）
      else if ('orderNo' in response) {
        console.log('使用 response 直接作为 PaymentOrder')
        paymentOrder = response as unknown as PaymentOrder
      }
      // 如果 response.data 存在且是对象，检查是否有嵌套
      else if (response.data && typeof response.data === 'object') {
        console.log('检查 response.data 的嵌套结构')
        const responseData = response.data as unknown as Record<string, unknown>
        console.log('response.data keys:', Object.keys(responseData))
        if ('orderNo' in responseData) {
          console.log('使用 response.data 作为 PaymentOrder')
          paymentOrder = responseData as unknown as PaymentOrder
        } else if ('data' in responseData && responseData.data) {
          console.log('使用 response.data.data 作为 PaymentOrder')
          paymentOrder = responseData.data as PaymentOrder
        }
      }
    }

    console.log('解析后的支付订单:', paymentOrder)
    console.log('支付订单 orderNo:', paymentOrder?.orderNo)
    console.log('支付订单 keys:', paymentOrder ? Object.keys(paymentOrder) : 'paymentOrder is undefined')

    // 保存订单号，用于关闭二维码时跳转
    // 注意：支付订单的 orderNo 就是业务订单的订单号
    if (paymentOrder && paymentOrder.orderNo) {
      currentOrderNo.value = paymentOrder.orderNo
      console.log('保存订单号:', currentOrderNo.value)
    } else {
      console.error('支付订单数据异常，无法获取订单号')
      console.error('response:', JSON.stringify(response, null, 2))
      error.value = '订单创建失败，请重试'
      return
    }

    // 跳转到支付页面或显示二维码
    if (paymentOrder.paymentUrl) {
      window.location.href = paymentOrder.paymentUrl
    } else if (paymentOrder.qrcodeUrl) {
      // 显示二维码
      await showQrcodeModal(paymentOrder.qrcodeUrl)
    } else {
      error.value = '支付链接获取失败'
    }
  } catch (err) {
    error.value = (err as { response?: { data?: { message?: string } } }).response?.data?.message || '创建订单失败，请重试'
    console.error('创建订单失败:', err)
  } finally {
    paying.value = false
  }
}

// 显示二维码弹窗
const showQrcodeModal = async (url: string) => {
  try {
    qrcodeText.value = url
    // 生成二维码图片
    qrcodeDataUrl.value = await QRCode.toDataURL(url, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
    showQrcode.value = true
  } catch (err) {
    console.error('生成二维码失败:', err)
    error.value = '生成二维码失败'
  }
}

// 关闭二维码弹窗
const closeQrcodeModal = () => {
  showQrcode.value = false
  qrcodeDataUrl.value = ''
  qrcodeText.value = ''
  
  // 如果有订单号，跳转到订单页面
  if (currentOrderNo.value) {
    console.log('跳转到订单页面，订单号:', currentOrderNo.value)
    router.push({
      path: '/orders',
      query: { orderNo: currentOrderNo.value },
    })
  } else {
    // 否则跳转到订单列表
    console.warn('没有订单号，跳转到订单列表')
    router.push('/orders')
  }
}

onMounted(() => {
  loadPackages()
})
</script>

<style scoped>
.payment-view {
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
  margin-bottom: 40px;
}

.loading {
  text-align: center;
  color: white;
  font-size: 18px;
  padding: 60px 0;
}

.packages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.package-card {
  position: relative;
  background: white;
  border-radius: 12px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.package-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
}

.package-card.selected {
  border: 3px solid #667eea;
  box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
}

.package-card.recommended {
  border: 2px solid #fbbf24;
}

.badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
  color: white;
}

.recommended-badge {
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
}

.hot-badge {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  top: 12px;
  right: auto;
  left: 12px;
}

.double-badge {
  background: linear-gradient(135deg, #10b981, #059669);
  top: 40px;
}

.package-name {
  font-size: 20px;
  font-weight: bold;
  color: #1f2937;
  margin-bottom: 12px;
}

.package-price {
  font-size: 32px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 8px;
}

.package-points {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.base-points {
  font-size: 16px;
  color: #4b5563;
}

.bonus-points {
  font-size: 14px;
  color: #10b981;
  font-weight: 600;
}

.package-total {
  font-size: 18px;
  font-weight: 600;
  color: #667eea;
}

.payment-method-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
}

.section-title {
  font-size: 20px;
  font-weight: bold;
  color: #1f2937;
  margin-bottom: 16px;
}

.payment-methods {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.payment-method {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.payment-method:hover {
  border-color: #667eea;
  background: #f3f4f6;
}

.payment-method.selected {
  border-color: #667eea;
  background: #eef2ff;
}

.method-icon {
  font-size: 32px;
}

.method-name {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.payment-action {
  text-align: center;
}

.pay-button {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
  border-radius: 8px;
  padding: 16px 48px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pay-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
}

.pay-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  background: #fee2e2;
  color: #dc2626;
  padding: 16px;
  border-radius: 8px;
  margin-top: 24px;
  text-align: center;
}

/* 二维码弹窗样式 */
.qrcode-modal {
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
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.qrcode-content {
  position: relative;
  background: white;
  border-radius: 16px;
  padding: 40px;
  max-width: 400px;
  width: 90%;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(50px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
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
  transition: all 0.2s ease;
  color: #6b7280;
}

.close-btn:hover {
  background: #e5e7eb;
  color: #1f2937;
}

.qrcode-title {
  font-size: 24px;
  font-weight: bold;
  color: #1f2937;
  margin-bottom: 24px;
}

.qrcode-image {
  background: white;
  padding: 20px;
  border-radius: 12px;
  display: inline-block;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.qrcode-image img {
  display: block;
  width: 300px;
  height: 300px;
}

.qrcode-tip {
  font-size: 16px;
  color: #6b7280;
  margin-bottom: 12px;
}

.qrcode-amount {
  font-size: 20px;
  font-weight: bold;
  color: #667eea;
}

.qrcode-hint {
  font-size: 14px;
  color: #6b7280;
  margin-top: 8px;
}
</style>
