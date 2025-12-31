<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex items-center justify-center"
    >
      <!-- 遮罩层 -->
      <div
        class="absolute inset-0 bg-black/50"
        @click="handleClose"
      />
      
      <!-- 弹窗内容 -->
      <div class="relative bg-bg-card rounded-2xl shadow-lg w-full max-w-lg mx-4 overflow-hidden">
        <!-- 头部 -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-border">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center">
              <ShieldCheck class="w-5 h-5 text-success" />
            </div>
            <div>
              <h3 class="font-semibold text-text-primary">付费服务协议</h3>
              <p class="text-sm text-text-secondary">请阅读并同意以下协议</p>
            </div>
          </div>
          <button
            type="button"
            class="text-text-secondary hover:text-text-primary transition-colors"
            @click="handleClose"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        
        <!-- 内容区域 -->
        <div class="px-6 py-5">
          <!-- 加载中 -->
          <div v-if="loading" class="flex items-center justify-center py-8">
            <Loader2 class="w-8 h-8 text-primary animate-spin" />
          </div>
          
          <!-- 错误 -->
          <div v-else-if="error" class="text-center py-8">
            <AlertCircle class="w-12 h-12 text-error mx-auto mb-3" />
            <p class="text-text-secondary">{{ error }}</p>
            <button
              type="button"
              class="mt-4 text-primary hover:underline"
              @click="loadAgreement"
            >
              重新加载
            </button>
          </div>
          
          <!-- 协议内容 -->
          <template v-else-if="agreement">
            <div class="border border-border rounded-lg p-4 mb-4 max-h-60 overflow-y-auto">
              <!-- 已通过 DOMPurify 进行 XSS 防护 -->
              <!-- eslint-disable vue/no-v-html -->
              <div
                class="prose prose-sm max-w-none text-text-secondary"
                v-html="sanitizedContent"
              />
              <!-- eslint-enable vue/no-v-html -->
            </div>
            
            <div class="flex items-center justify-between text-sm text-text-secondary mb-4">
              <span>{{ agreement.title }}</span>
              <span>版本 {{ agreement.version }}</span>
            </div>
            
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                v-model="agreed"
                type="checkbox"
                class="w-4 h-4 text-primary border-border rounded focus:ring-primary"
              />
              <span class="text-sm text-text-secondary">
                我已阅读并同意
                <span class="text-primary">《{{ agreement.title }}》</span>
              </span>
            </label>
            
            <!-- 提交错误 -->
            <div
              v-if="submitError"
              class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg mt-4"
            >
              <AlertCircle class="w-5 h-5 text-error flex-shrink-0" />
              <span class="text-sm text-error">{{ submitError }}</span>
            </div>
          </template>
        </div>
        
        <!-- 底部按钮 -->
        <div class="px-6 py-4 border-t border-border bg-bg-page/50 flex justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
            @click="handleClose"
          >
            取消
          </button>
          <button
            type="button"
            :disabled="!agreed || submitting"
            class="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            @click="handleConfirm"
          >
            <Loader2 v-if="submitting" class="w-4 h-4 animate-spin" />
            <span>{{ submitting ? '提交中...' : '同意并继续' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import DOMPurify from 'dompurify'
import { ShieldCheck, X, Loader2, AlertCircle } from 'lucide-vue-next'
import { getActiveAgreements, signAgreements } from '@/api/agreement'
import { logger } from '@/utils/logger'
import type { Agreement, AgreementCode } from '@/types/api'

const props = defineProps<{
  visible: boolean
  orderId?: string
}>()

const emit = defineEmits<{
  close: []
  signed: []
}>()

// 状态
const loading = ref(false)
const error = ref('')
const agreement = ref<Agreement | null>(null)
const agreed = ref(false)
const submitting = ref(false)
const submitError = ref('')

// HTML 内容过滤 - 使用 DOMPurify
const sanitizedContent = computed(() => {
  if (!agreement.value?.content) return ''
  return DOMPurify.sanitize(agreement.value.content, {
    ALLOWED_TAGS: [
      'p', 'h3', 'h4', 'h5', 'br',
      'ul', 'ol', 'li',
      'table', 'thead', 'tbody', 'tr', 'td', 'th',
      'strong', 'em', 'span'
    ],
    ALLOWED_ATTR: ['class', 'style'],
    ALLOW_DATA_ATTR: false,
  })
})

// 加载付费协议
const loadAgreement = async () => {
  loading.value = true
  error.value = ''
  
  try {
    const codes: AgreementCode[] = ['payment_service']
    const response = await getActiveAgreements(codes)
    const firstAgreement = response.data[0]
    if (firstAgreement) {
      agreement.value = firstAgreement
    } else {
      error.value = '未找到付费服务协议'
    }
  } catch (e) {
    error.value = '加载协议失败，请重试'
    logger.error('Failed to load payment agreement', e)
  } finally {
    loading.value = false
  }
}

// 确认签署
const handleConfirm = async () => {
  if (!agreed.value || !agreement.value) return
  
  submitting.value = true
  submitError.value = ''
  
  try {
    await signAgreements({
      agreementIds: [agreement.value.id],
      signatureType: 'payment',
      relatedOrderId: props.orderId,
    })
    
    emit('signed')
    emit('close')
  } catch (e) {
    submitError.value = '签署失败，请重试'
    logger.error('Failed to sign payment agreement', e)
  } finally {
    submitting.value = false
  }
}

// 关闭弹窗
const handleClose = () => {
  emit('close')
}

// 监听显示状态
watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      agreed.value = false
      submitError.value = ''
      loadAgreement()
    }
  },
  { immediate: true }
)
</script>
