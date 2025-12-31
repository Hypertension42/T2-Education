<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex items-center justify-center"
    >
      <!-- 遮罩层（不可点击关闭） -->
      <div class="absolute inset-0 bg-black/50" />
      
      <!-- 弹窗内容 -->
      <div class="relative bg-bg-card rounded-2xl shadow-lg w-full max-w-lg mx-4 overflow-hidden">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-primary to-info px-6 py-5">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <FileText class="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 class="text-lg font-semibold text-white">协议更新通知</h3>
              <p class="text-white/80 text-sm">我们更新了部分协议条款，请重新阅读并同意</p>
            </div>
          </div>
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
              @click="loadRequiredAgreements"
            >
              重新加载
            </button>
          </div>
          
          <!-- 协议列表 -->
          <template v-else>
            <div class="space-y-4 mb-6">
              <div
                v-for="agreement in requiredAgreements"
                :key="agreement.id"
                class="border border-border rounded-lg p-4"
              >
                <div class="flex items-start justify-between gap-4">
                  <div class="flex-1">
                    <h4 class="font-medium text-text-primary">{{ agreement.title }}</h4>
                    <p class="text-sm text-text-secondary mt-1">
                      版本 {{ agreement.version }}
                      <span v-if="agreement.isRequired" class="text-error ml-2">(必签)</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    class="text-primary text-sm hover:underline flex-shrink-0"
                    @click="viewAgreement(agreement)"
                  >
                    查看详情
                  </button>
                </div>
                
                <label class="flex items-center gap-2 mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    :checked="checkedIds.has(agreement.id)"
                    class="w-4 h-4 text-primary border-border rounded focus:ring-primary"
                    @change="toggleCheck(agreement.id)"
                  />
                  <span class="text-sm text-text-secondary">我已阅读并同意此协议</span>
                </label>
              </div>
            </div>
            
            <!-- 提交错误 -->
            <div
              v-if="submitError"
              class="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg mb-4"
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
            @click="handleLogout"
          >
            退出登录
          </button>
          <button
            type="button"
            :disabled="!allRequiredChecked || submitting"
            class="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            @click="handleConfirm"
          >
            <Loader2 v-if="submitting" class="w-4 h-4 animate-spin" />
            <span>{{ submitting ? '提交中...' : '确认同意' }}</span>
          </button>
        </div>
      </div>
    </div>
    
    <!-- 协议详情弹窗 -->
    <AgreementModal
      :visible="showDetailModal"
      :agreement="selectedAgreement"
      @close="showDetailModal = false"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { FileText, Loader2, AlertCircle } from 'lucide-vue-next'
import AgreementModal from './AgreementModal.vue'
import { getActiveAgreements, signAgreements } from '@/api/agreement'
import { useUserStore } from '@/stores/modules/user'
import { logger } from '@/utils/logger'
import type { Agreement, AgreementCode } from '@/types/api'

const props = defineProps<{
  visible: boolean
  codes: AgreementCode[]
}>()

const emit = defineEmits<{
  close: []
  signed: []
}>()

const userStore = useUserStore()

// 状态
const loading = ref(false)
const error = ref('')
const requiredAgreements = ref<Agreement[]>([])
const checkedIds = ref(new Set<string>())
const submitting = ref(false)
const submitError = ref('')

// 协议详情弹窗
const showDetailModal = ref(false)
const selectedAgreement = ref<Agreement | null>(null)

// 是否所有必签协议都已勾选
const allRequiredChecked = computed(() => {
  const required = requiredAgreements.value.filter(a => a.isRequired)
  return required.every(a => checkedIds.value.has(a.id))
})

// 加载需要重签的协议
const loadRequiredAgreements = async () => {
  if (props.codes.length === 0) return
  
  loading.value = true
  error.value = ''
  
  try {
    const response = await getActiveAgreements(props.codes)
    requiredAgreements.value = response.data
    checkedIds.value = new Set()
  } catch (e) {
    error.value = '加载协议失败，请重试'
    logger.error('Failed to load agreements', e)
  } finally {
    loading.value = false
  }
}

// 切换勾选
const toggleCheck = (id: string) => {
  const newSet = new Set(checkedIds.value)
  if (newSet.has(id)) {
    newSet.delete(id)
  } else {
    newSet.add(id)
  }
  checkedIds.value = newSet
  submitError.value = ''
}

// 查看协议详情
const viewAgreement = (agreement: Agreement) => {
  selectedAgreement.value = agreement
  showDetailModal.value = true
}

// 确认签署
const handleConfirm = async () => {
  if (!allRequiredChecked.value) return
  
  submitting.value = true
  submitError.value = ''
  
  try {
    await signAgreements({
      agreementIds: Array.from(checkedIds.value),
      signatureType: 'registration',
    })
    
    // 清除需要重签的状态
    userStore.clearRequireAgreements()
    emit('signed')
    emit('close')
  } catch (e) {
    submitError.value = '签署失败，请重试'
    logger.error('Failed to sign agreements', e)
  } finally {
    submitting.value = false
  }
}

// 退出登录
const handleLogout = async () => {
  await userStore.logout()
  emit('close')
}

// 监听显示状态，加载协议
watch(
  () => props.visible,
  (visible) => {
    if (visible && props.codes.length > 0) {
      loadRequiredAgreements()
    }
  },
  { immediate: true }
)
</script>
