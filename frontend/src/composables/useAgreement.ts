import { ref, computed } from 'vue'
import type { Agreement, AgreementCode } from '@/types/api'
import { getActiveAgreements, checkSignatureStatus } from '@/api/agreement'

/**
 * 协议签署 composable
 * 用于注册和付费场景的协议签署逻辑
 */
export function useAgreement() {
  const agreements = ref<Agreement[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const checkedAgreementIds = ref<Set<string>>(new Set())

  /**
   * 是否全部勾选
   */
  const allChecked = computed(() => {
    const requiredIds = agreements.value
      .filter((a) => a.isRequired)
      .map((a) => a.id)
    return requiredIds.every((id) => checkedAgreementIds.value.has(id))
  })

  /**
   * 获取已勾选的协议ID数组
   */
  const selectedAgreementIds = computed(() => {
    return Array.from(checkedAgreementIds.value)
  })

  /**
   * 加载生效协议
   */
  async function loadAgreements(codes: AgreementCode[]) {
    loading.value = true
    error.value = null
    try {
      const res = await getActiveAgreements(codes)
      agreements.value = res.data
      // 重置勾选状态
      checkedAgreementIds.value = new Set()
    } catch (e) {
      error.value = '加载协议失败'
      console.error('Failed to load agreements:', e)
    } finally {
      loading.value = false
    }
  }

  /**
   * 切换协议勾选状态
   */
  function toggleAgreement(agreementId: string) {
    if (checkedAgreementIds.value.has(agreementId)) {
      checkedAgreementIds.value.delete(agreementId)
    } else {
      checkedAgreementIds.value.add(agreementId)
    }
    // 触发响应式更新
    checkedAgreementIds.value = new Set(checkedAgreementIds.value)
  }

  /**
   * 全选/取消全选
   */
  function toggleAll() {
    if (allChecked.value) {
      checkedAgreementIds.value = new Set()
    } else {
      checkedAgreementIds.value = new Set(agreements.value.map((a) => a.id))
    }
  }

  /**
   * 检查用户签署状态
   */
  async function checkStatus(codes: AgreementCode[]) {
    try {
      const result = await checkSignatureStatus(codes)
      return result
    } catch (e) {
      console.error('Failed to check signature status:', e)
      return null
    }
  }

  return {
    agreements,
    loading,
    error,
    allChecked,
    selectedAgreementIds,
    checkedAgreementIds,
    loadAgreements,
    toggleAgreement,
    toggleAll,
    checkStatus,
  }
}
