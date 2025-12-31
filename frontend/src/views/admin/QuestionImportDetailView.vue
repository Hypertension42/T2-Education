<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import {
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Edit3,
  Trash2,
  SkipForward,
  Save,
  Upload,
  RefreshCw,
  ChevronUp,
  Tag,
  FileText,
} from 'lucide-vue-next'
import * as questionImportApi from '@/api/question-import'
import { getSubjects } from '@/api/subject'
import type {
  ImportBatchDetail,
  ImportItem,
  UpdateImportItemDto,
} from '@/types/question-import'
import {
  BATCH_STATUS_CONFIG,
  ITEM_STATUS_CONFIG,
  QUESTION_TYPE_CONFIG,
  DIFFICULTY_CONFIG,
  AI_ANALYSIS_STATUS_CONFIG,
} from '@/types/question-import'
import type { Subject } from '@/types/api'

// 错误响应类型
interface ApiErrorResponse {
  message?: string
  statusCode?: number
}

const route = useRoute()
const router = useRouter()

// ==================== 状态 ====================

const batchId = computed(() => route.params.id as string)
const batch = ref<ImportBatchDetail | null>(null)
const isLoading = ref(false)
const isProcessing = ref(false)
const error = ref('')

// 编辑相关
const editingItemId = ref<string | null>(null)
const editingItem = ref<UpdateImportItemDto | null>(null)
const isSaving = ref(false)

// 确认入库相关
const selectedSubjectId = ref('')
const subjects = ref<Subject[]>([])
const isConfirming = ref(false)
const classifyMode = ref<'auto' | 'manual'>('auto') // 默认使用智能分类
const confirmResult = ref<{
  successCount: number
  failedCount: number
  errors: Array<{ sequence: number; error: string }>
} | null>(null)

// 返回顶部按钮
const showBackToTop = ref(false)

// 当前选中的题目
const activeItemId = ref<string | null>(null)

// ==================== 计算属性 ====================

// 正常题目（内容、选项、答案健全）
const completeItems = computed(() => {
  return batch.value?.items.filter((item) => {
    if (item.status === 'skipped' || item.status === 'confirmed') return false
    return isItemComplete(item)
  }) || []
})

// 错误题目（有缺失或验证失败）
const incompleteItems = computed(() => {
  return batch.value?.items.filter((item) => {
    if (item.status === 'skipped' || item.status === 'confirmed') return false
    return !isItemComplete(item)
  }) || []
})

// 已跳过的题目
const skippedItems = computed(() => {
  return batch.value?.items.filter((item) => item.status === 'skipped') || []
})

const validItems = computed(() => {
  return batch.value?.items.filter((item) => item.isValid && item.status !== 'skipped') || []
})

const canConfirm = computed(() => {
  const status = batch.value?.status
  const canConfirmStatus = status === 'parsed' || status === 'ai_analyzing'
  // 智能分类模式不需要选择科目
  if (classifyMode.value === 'auto') {
    return canConfirmStatus && validItems.value.length > 0
  }
  // 手动模式需要选择科目
  return canConfirmStatus && validItems.value.length > 0 && selectedSubjectId.value
})

const isProcessingStatus = computed(() => {
  const status = batch.value?.status
  return status === 'pending' || status === 'uploading' || status === 'ocr_processing' || status === 'parsing' || status === 'ai_analyzing'
})

// AI分析进度
const aiAnalysisProgress = computed(() => {
  if (!batch.value) return { current: 0, total: 0, percent: 0 }
  const total = batch.value.totalQuestions
  const current = batch.value.aiAnalyzedCount || 0
  const percent = total > 0 ? Math.round((current / total) * 100) : 0
  return { current, total, percent }
})

// 是否正在进行AI分析
const isAiAnalyzing = computed(() => batch.value?.status === 'ai_analyzing')

// 检查题目是否完整
function isItemComplete(item: ImportItem): boolean {
  // 检查内容
  if (!item.content || item.content.trim().length === 0) return false
  // 检查选项（至少2个）
  if (!item.options || Object.keys(item.options).length < 2) return false
  // 检查选项内容不为空且不是待补充
  const optionValues = Object.values(item.options)
  if (optionValues.some(v => !v || v.includes('待补充'))) return false
  // 检查答案
  if (!item.answer || item.answer.length === 0) return false
  // 检查验证状态
  if (!item.isValid) return false
  return true
}

// ==================== 方法 ====================

// 加载批次详情
async function loadBatch(autoStartPoll = false) {
  isLoading.value = true
  error.value = ''
  try {
    const res = await questionImportApi.getBatchDetail(batchId.value)
    batch.value = res.data
    if (batch.value.subjectId) {
      selectedSubjectId.value = batch.value.subjectId
    }
    // 如果状态是处理中，自动启动轮询
    if (autoStartPoll && isProcessingStatus.value) {
      pollStatus()
    }
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    error.value = error_typed.response?.data?.message || '加载失败'
  } finally {
    isLoading.value = false
  }
}

// 加载科目列表
async function loadSubjects() {
  try {
    const res = await getSubjects()
    // 管理员接口返回分页格式 { data: [...], total, ... }
    const data = res.data?.data || res.data || []
    subjects.value = Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Failed to load subjects:', err)
    subjects.value = []
  }
}

// 刷新（用于轮询状态或手动刷新按钮）
async function refresh() {
  await loadBatch(false)
}

// 触发处理
async function triggerProcess() {
  if (!batch.value) return
  isProcessing.value = true
  try {
    await questionImportApi.triggerProcess(batchId.value)
    // 开始轮询状态
    pollStatus()
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    error.value = error_typed.response?.data?.message || '处理失败'
  } finally {
    isProcessing.value = false
  }
}

// 轮询状态
let pollTimer: ReturnType<typeof setTimeout> | null = null
function pollStatus() {
  if (pollTimer) clearTimeout(pollTimer)
  
  pollTimer = setTimeout(async () => {
    await loadBatch()
    if (isProcessingStatus.value) {
      pollStatus()
    }
  }, 2000)
}

// 开始编辑
function startEdit(item: ImportItem) {
  editingItemId.value = item.id
  editingItem.value = {
    type: item.type || undefined,
    content: item.content,
    options: item.options ? { ...item.options } : undefined,
    answer: item.answer ? [...item.answer] : undefined,
    explanation: item.explanation || undefined,
    difficulty: item.difficulty || undefined,
  }
}

// 取消编辑
function cancelEdit() {
  editingItemId.value = null
  editingItem.value = null
}

// 保存编辑
async function saveEdit() {
  if (!editingItemId.value || !editingItem.value) return
  isSaving.value = true
  try {
    await questionImportApi.updateItem(editingItemId.value, editingItem.value)
    await loadBatch()
    cancelEdit()
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    alert(error_typed.response?.data?.message || '保存失败')
  } finally {
    isSaving.value = false
  }
}

// 跳过项目
async function skipItem(item: ImportItem) {
  try {
    await questionImportApi.skipItem(item.id)
    await loadBatch()
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    alert(error_typed.response?.data?.message || '操作失败')
  }
}

// 批量跳过题目
const isBatchSkipping = ref(false)
async function batchSkipItems(items: ImportItem[]) {
  if (items.length === 0) return
  if (!confirm(`确定要跳过这 ${items.length} 道题目吗？`)) return
  
  isBatchSkipping.value = true
  try {
    for (const item of items) {
      if (item.status !== 'skipped') {
        await questionImportApi.skipItem(item.id)
      }
    }
    await loadBatch()
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    alert(error_typed.response?.data?.message || '批量跳过失败')
  } finally {
    isBatchSkipping.value = false
  }
}

// 滚动到指定题目
function scrollToItem(itemId: string) {
  activeItemId.value = itemId
  const element = document.getElementById(`item-${itemId}`)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // 添加高亮效果
    element.classList.add('ring-2', 'ring-blue-500')
    setTimeout(() => {
      element.classList.remove('ring-2', 'ring-blue-500')
    }, 2000)
  }
}

// 滚动到顶部
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 监听滚动显示返回顶部按钮
function handleScroll() {
  showBackToTop.value = window.scrollY > 300
}

// 获取批次汇总的知识点
const batchKnowledgePoints = computed(() => {
  const points = new Set<string>()
  batch.value?.items.forEach(item => {
    item.knowledgePointNames?.forEach(name => points.add(name))
  })
  return Array.from(points)
})

// 获取题目状态颜色
function getItemStatusColor(item: ImportItem): string {
  if (item.status === 'skipped') return 'bg-gray-300'
  if (item.status === 'confirmed') return 'bg-blue-500'
  if (isItemComplete(item)) return 'bg-green-500'
  return 'bg-red-500'
}

// 获取题目状态文字颜色
function getItemStatusTextColor(item: ImportItem): string {
  if (item.status === 'skipped') return 'text-gray-500'
  if (item.status === 'confirmed') return 'text-blue-600'
  if (isItemComplete(item)) return 'text-green-600'
  return 'text-red-600'
}

// 确认入库
async function confirmImport() {
  if (!canConfirm.value) return
  
  const modeText = classifyMode.value === 'auto' 
    ? '（系统将自动分类到对应科目和知识点）' 
    : ''
  if (!confirm(`确定要将 ${validItems.value.length} 道题目入库吗？${modeText}`)) return
  
  isConfirming.value = true
  confirmResult.value = null
  try {
    const res = await questionImportApi.confirmImport(batchId.value, {
      subjectId: classifyMode.value === 'manual' ? selectedSubjectId.value : undefined,
      autoClassify: classifyMode.value === 'auto',
    })
    confirmResult.value = res.data
    await loadBatch()
  } catch (err) {
    const error_typed = err as AxiosError<ApiErrorResponse>
    alert(error_typed.response?.data?.message || '入库失败')
  } finally {
    isConfirming.value = false
  }
}

// 更新选项
function updateOption(key: string, value: string) {
  if (!editingItem.value?.options) return
  editingItem.value.options[key] = value
}

// 添加选项
function addOption() {
  if (!editingItem.value) return
  if (!editingItem.value.options) {
    editingItem.value.options = {}
  }
  const keys = Object.keys(editingItem.value.options)
  const nextKey = String.fromCharCode(65 + keys.length) // A, B, C, D...
  if (nextKey <= 'Z') {
    editingItem.value.options[nextKey] = ''
  }
}

// 删除选项
function removeOption(key: string) {
  if (!editingItem.value?.options) return
  delete editingItem.value.options[key]
  // 同时从答案中移除
  if (editingItem.value.answer) {
    editingItem.value.answer = editingItem.value.answer.filter((a) => a !== key)
  }
}

// 切换答案选中状态
function toggleAnswer(key: string) {
  if (!editingItem.value) return
  if (!editingItem.value.answer) {
    editingItem.value.answer = []
  }
  const index = editingItem.value.answer.indexOf(key)
  if (index >= 0) {
    editingItem.value.answer.splice(index, 1)
  } else {
    if (editingItem.value.type === 'single_choice') {
      editingItem.value.answer = [key]
    } else {
      editingItem.value.answer.push(key)
    }
  }
}

// 返回列表
function goBack() {
  router.push('/admin/question-import')
}

// ==================== 生命周期 ====================

onMounted(() => {
  loadSubjects()
  loadBatch(true) // 首次加载时检查状态并自动启动轮询
  window.addEventListener('scroll', handleScroll)
})

// 组件卸载时清理轮询和滚动监听
onUnmounted(() => {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
  window.removeEventListener('scroll', handleScroll)
})

// 清理轮询（路由参数变化时）
watch(
  () => route.params.id,
  () => {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }
)
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <!-- 加载状态 -->
    <div v-if="isLoading && !batch" class="p-12 text-center">
      <Loader2 class="w-8 h-8 text-blue-500 mx-auto animate-spin" />
      <p class="mt-4 text-gray-500">加载中...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="p-12 text-center">
      <XCircle class="w-12 h-12 text-red-500 mx-auto" />
      <p class="mt-4 text-gray-700">{{ error }}</p>
      <button
        class="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        @click="loadBatch(true)"
      >
        重试
      </button>
    </div>

    <!-- 主内容 - 左右分栏布局 -->
    <template v-else-if="batch">
      <div class="flex h-screen overflow-hidden">
        <!-- 左侧固定面板（独立滚动） -->
        <div class="w-72 flex-shrink-0 bg-white border-r h-full overflow-y-auto">
          <!-- 头部信息 -->
          <div class="p-4 border-b bg-gradient-to-r from-blue-50 to-white">
            <div class="flex items-center mb-2">
              <button
                class="mr-3 p-1.5 rounded-lg hover:bg-blue-100 text-gray-600"
                title="返回"
                @click="goBack"
              >
                <ArrowLeft class="w-4 h-4" />
              </button>
              <h1 class="text-base font-bold text-gray-900 truncate flex-1" :title="batch.name">
                {{ batch.name }}
              </h1>
              <button
                class="p-1.5 rounded-lg hover:bg-blue-100 text-gray-600"
                title="刷新"
                @click="refresh"
              >
                <RefreshCw :class="['w-4 h-4', isLoading && 'animate-spin']" />
              </button>
            </div>
            <div class="flex items-center flex-wrap gap-1.5 text-xs text-gray-500">
              <span
                :class="[
                  'px-2 py-0.5 rounded-full',
                  BATCH_STATUS_CONFIG[batch.status].bgColor,
                  BATCH_STATUS_CONFIG[batch.status].color,
                ]"
              >
                {{ BATCH_STATUS_CONFIG[batch.status].label }}
              </span>
              <span class="flex items-center"><FileText class="w-3 h-3 mr-0.5" />{{ batch.totalQuestions }}题</span>
            </div>
          </div>

          <!-- 确认入库区域 -->
          <div v-if="batch.status === 'parsed'" class="p-4 border-b bg-blue-50">
            <h3 class="font-medium text-gray-900 mb-3 text-sm">确认入库</h3>
            
            <!-- 分类模式 -->
            <div class="space-y-2 mb-3">
              <label
class="flex items-center cursor-pointer p-2 rounded-lg hover:bg-blue-100 transition-colors"
                :class="classifyMode === 'auto' ? 'bg-blue-100 ring-1 ring-blue-300' : ''">
                <input v-model="classifyMode" type="radio" value="auto" class="w-3.5 h-3.5 text-blue-600" />
                <span class="ml-2 text-xs font-medium text-gray-700">🤖 智能分类</span>
              </label>
              <label
class="flex items-center cursor-pointer p-2 rounded-lg hover:bg-blue-100 transition-colors"
                :class="classifyMode === 'manual' ? 'bg-blue-100 ring-1 ring-blue-300' : ''">
                <input v-model="classifyMode" type="radio" value="manual" class="w-3.5 h-3.5 text-blue-600" />
                <span class="ml-2 text-xs font-medium text-gray-700">📁 手动选择</span>
              </label>
            </div>

            <!-- 手动选择科目 -->
            <div v-if="classifyMode === 'manual'" class="mb-3">
              <select
                v-model="selectedSubjectId"
                class="w-full px-2 py-1.5 text-xs border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">请选择科目</option>
                <option v-for="subject in subjects" :key="subject.id" :value="subject.id">
                  {{ subject.name }}
                </option>
              </select>
              <p v-if="subjects.length === 0" class="mt-1 text-xs text-orange-600">
                ⚠️ 暂无可选科目
              </p>
            </div>

            <!-- 确认按钮 -->
            <button
              :disabled="!canConfirm || isConfirming"
              :class="[
                'w-full px-4 py-2 rounded-lg font-medium text-sm flex items-center justify-center',
                canConfirm && !isConfirming
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed',
              ]"
              @click="confirmImport"
            >
              <Loader2 v-if="isConfirming" class="w-4 h-4 mr-2 animate-spin" />
              <Upload v-else class="w-4 h-4 mr-2" />
              确认入库 ({{ validItems.length }} 题)
            </button>

            <!-- 入库结果 -->
            <div
              v-if="confirmResult"
              class="mt-3 p-2 rounded-lg text-xs"
              :class="confirmResult.failedCount > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'"
            >
              成功 {{ confirmResult.successCount }}，失败 {{ confirmResult.failedCount }}
            </div>
          </div>

          <!-- 已入库状态 -->
          <div v-if="batch.status === 'confirmed'" class="p-4 border-b bg-green-50">
            <div class="flex items-center text-green-700">
              <CheckCircle class="w-5 h-5 mr-2" />
              <div>
                <p class="font-medium text-sm">已入库</p>
                <p class="text-xs">成功 {{ batch.successCount }}，失败 {{ batch.failedCount }}</p>
              </div>
            </div>
          </div>

          <!-- 题目导航 -->
          <div class="p-4">
            <h3 class="font-medium text-gray-900 mb-3 text-sm">题目导航</h3>
            
            <!-- 统计 -->
            <div class="flex items-center justify-between text-xs mb-3 px-1">
              <span class="flex items-center">
                <span class="w-2 h-2 rounded-full bg-green-500 mr-1"></span>
                正常 {{ completeItems.length }}
              </span>
              <span class="flex items-center">
                <span class="w-2 h-2 rounded-full bg-red-500 mr-1"></span>
                待修复 {{ incompleteItems.length }}
              </span>
              <span class="flex items-center">
                <span class="w-2 h-2 rounded-full bg-gray-300 mr-1"></span>
                跳过 {{ skippedItems.length }}
              </span>
            </div>

            <!-- 题目网格 -->
            <div class="grid grid-cols-6 gap-1">
              <button
                v-for="item in batch.items"
                :key="item.id"
                :class="[
                  'w-8 h-8 rounded text-xs font-medium transition-all hover:scale-110',
                  getItemStatusColor(item),
                  item.status === 'skipped' ? 'text-gray-600' : 'text-white',
                  activeItemId === item.id ? 'ring-2 ring-blue-400 ring-offset-1' : '',
                ]"
                :title="`第 ${item.sequence} 题`"
                @click="scrollToItem(item.id)"
              >
                {{ item.sequence }}
              </button>
            </div>

            <!-- 知识点汇总 -->
            <div v-if="batchKnowledgePoints.length > 0" class="mt-4 pt-4 border-t">
              <h4 class="text-xs font-medium text-gray-700 mb-2 flex items-center">
                <Tag class="w-3.5 h-3.5 mr-1" />
                涵盖知识点
              </h4>
              <div class="flex flex-wrap gap-1">
                <span
                  v-for="point in batchKnowledgePoints.slice(0, 8)"
                  :key="point"
                  class="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-xs rounded"
                >
                  {{ point }}
                </span>
                <span v-if="batchKnowledgePoints.length > 8" class="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                  +{{ batchKnowledgePoints.length - 8 }}
                </span>
              </div>
            </div>

            <!-- 批量操作 -->
            <div v-if="batch.status === 'parsed' && incompleteItems.length > 0" class="mt-4 pt-4 border-t">
              <button
                :disabled="isBatchSkipping"
                class="w-full px-3 py-2 text-xs bg-red-50 text-red-600 rounded-lg hover:bg-red-100 border border-red-200 flex items-center justify-center"
                @click="batchSkipItems(incompleteItems)"
              >
                <Loader2 v-if="isBatchSkipping" class="w-3.5 h-3.5 mr-1.5 animate-spin" />
                <Trash2 v-else class="w-3.5 h-3.5 mr-1.5" />
                跳过错误题 ({{ incompleteItems.length }})
              </button>
            </div>
          </div>
        </div>

        <!-- 右侧主内容区 - 响应式多列布局（独立滚动） -->
        <div class="flex-1 min-w-0 p-4 h-full overflow-y-auto">
          <!-- 处理中状态 -->
          <div
            v-if="isProcessingStatus"
            class="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-4"
          >
            <div class="text-center">
              <Loader2 class="w-8 h-8 text-blue-500 mx-auto animate-spin" />
              <p class="mt-4 text-blue-700 font-medium">{{ BATCH_STATUS_CONFIG[batch.status].label }}...</p>
              <p class="mt-2 text-blue-600 text-sm">
                {{ isAiAnalyzing ? '正在智能分析每道题目，已完成 ' + aiAnalysisProgress.current + '/' + aiAnalysisProgress.total : '请稍候，系统正在处理您的试题' }}
              </p>
            </div>
            <!-- AI分析进度条 -->
            <div v-if="isAiAnalyzing && aiAnalysisProgress.total > 0" class="mt-4">
              <div class="flex justify-between text-xs text-blue-600 mb-1">
                <span>AI智能分析进度</span>
                <span>{{ aiAnalysisProgress.percent }}%</span>
              </div>
              <div class="w-full bg-blue-200 rounded-full h-2">
                <div
                  class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  :style="{ width: aiAnalysisProgress.percent + '%' }"
                ></div>
              </div>
              <p class="text-xs text-blue-500 mt-2 text-center">
                题目已显示，AI正在后台分析知识点和生成解析...
              </p>
            </div>
          </div>

          <!-- 失败状态 -->
          <div
            v-else-if="batch.status === 'failed'"
            class="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"
          >
            <div class="flex items-start">
              <XCircle class="w-5 h-5 text-red-500 mr-2 flex-shrink-0" />
              <div class="flex-1">
                <p class="text-red-700 font-medium text-sm">处理失败</p>
                <p class="mt-1 text-red-600 text-xs">{{ batch.errorMessage }}</p>
                <button
                  class="mt-2 px-3 py-1.5 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                  :disabled="isProcessing"
                  @click="triggerProcess"
                >
                  <Loader2 v-if="isProcessing" class="w-3 h-3 mr-1 inline animate-spin" />
                  重新处理
                </button>
              </div>
            </div>
          </div>

          <!-- 题目标题 -->
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-gray-900">
              解析结果 ({{ batch.items.length }} 题)
            </h2>
          </div>

          <!-- 题目列表 - 响应式网格 -->
          <div v-if="batch.items.length === 0" class="p-8 text-center text-gray-500 bg-white rounded-lg">
            暂无解析结果
          </div>

          <div v-else class="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
            <div
              v-for="item in batch.items"
              :id="`item-${item.id}`"
              :key="item.id"
              class="bg-white rounded-lg shadow-sm border transition-all duration-300 overflow-hidden"
              :class="[
                item.status === 'skipped' ? 'opacity-60' : '',
                !isItemComplete(item) && item.status !== 'skipped' ? 'border-l-4 border-l-red-400' : '',
                isItemComplete(item) && item.status !== 'skipped' && item.status !== 'confirmed' ? 'border-l-4 border-l-green-400' : '',
              ]"
            >
              <!-- 题目头部 -->
              <div class="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
                <div class="flex items-center flex-wrap gap-1.5">
                  <span :class="['font-bold text-base', getItemStatusTextColor(item)]">#{{ item.sequence }}</span>
                  <span
                    v-if="item.type"
                    class="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded"
                  >
                    {{ QUESTION_TYPE_CONFIG[item.type]?.label || item.type }}
                  </span>
                  <span
                    v-if="item.difficulty"
                    :class="['px-1.5 py-0.5 text-xs rounded', 
                      item.difficulty === 'easy' ? 'bg-green-100 text-green-700' : '',
                      item.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' : '',
                      item.difficulty === 'hard' ? 'bg-red-100 text-red-700' : '',
                    ]"
                  >
                    {{ DIFFICULTY_CONFIG[item.difficulty]?.label }}
                  </span>
                  <span
                    :class="[
                      'px-1.5 py-0.5 text-xs rounded',
                      ITEM_STATUS_CONFIG[item.status].bgColor,
                      ITEM_STATUS_CONFIG[item.status].color,
                    ]"
                  >
                    {{ ITEM_STATUS_CONFIG[item.status].label }}
                  </span>
                  <!-- AI分析状态 -->
                  <span
                    v-if="item.aiAnalysisStatus"
                    :class="[
                      'px-1.5 py-0.5 text-xs rounded flex items-center gap-0.5',
                      AI_ANALYSIS_STATUS_CONFIG[item.aiAnalysisStatus].bgColor,
                      AI_ANALYSIS_STATUS_CONFIG[item.aiAnalysisStatus].color,
                    ]"
                  >
                    <Loader2 v-if="item.aiAnalysisStatus === 'analyzing'" class="w-2.5 h-2.5 animate-spin" />
                    <CheckCircle v-else-if="item.aiAnalysisStatus === 'completed'" class="w-2.5 h-2.5" />
                    <XCircle v-else-if="item.aiAnalysisStatus === 'failed'" class="w-2.5 h-2.5" />
                    {{ AI_ANALYSIS_STATUS_CONFIG[item.aiAnalysisStatus].label }}
                  </span>
                </div>
                <div v-if="(batch.status === 'parsed' || batch.status === 'ai_analyzing') && item.status !== 'confirmed'" class="flex space-x-1">
                  <button
                    v-if="editingItemId !== item.id"
                    class="p-1 text-gray-400 hover:text-blue-500 rounded hover:bg-blue-50"
                    title="编辑"
                    @click="startEdit(item)"
                  >
                    <Edit3 class="w-3.5 h-3.5" />
                  </button>
                  <button
                    v-if="item.status !== 'skipped'"
                    class="p-1 text-gray-400 hover:text-orange-500 rounded hover:bg-orange-50"
                    title="跳过"
                    @click="skipItem(item)"
                  >
                    <SkipForward class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <!-- 题目内容区 -->
              <div class="p-4">
                <!-- 知识点标签 -->
                <div v-if="item.knowledgePointNames?.length" class="mb-2 flex items-center flex-wrap gap-1">
                  <Tag class="w-3 h-3 text-gray-400" />
                  <span
                    v-for="kp in item.knowledgePointNames"
                    :key="kp"
                    class="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-xs rounded"
                  >
                    {{ kp }}
                  </span>
                </div>

                <!-- 编辑模式 -->
                <div v-if="editingItemId === item.id && editingItem" class="space-y-3">
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-xs font-medium text-gray-700 mb-1">题型</label>
                      <select v-model="editingItem.type" class="w-full px-2 py-1.5 text-xs border rounded-lg bg-white">
                        <option value="single_choice">单选题</option>
                        <option value="multiple_choice">多选题</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700 mb-1">难度</label>
                      <select v-model="editingItem.difficulty" class="w-full px-2 py-1.5 text-xs border rounded-lg bg-white">
                        <option value="easy">简单</option>
                        <option value="medium">中等</option>
                        <option value="hard">困难</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700 mb-1">题目</label>
                    <textarea v-model="editingItem.content" rows="2" class="w-full px-2 py-1.5 text-xs border rounded-lg"></textarea>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700 mb-1">选项</label>
                    <div class="space-y-1.5">
                      <div v-for="(value, key) in editingItem.options" :key="key" class="flex items-center space-x-1.5">
                        <button
                          :class="[
                            'w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-medium',
                            editingItem.answer?.includes(String(key))
                              ? 'border-green-500 bg-green-500 text-white'
                              : 'border-gray-300 text-gray-600 hover:border-green-400',
                          ]"
                          @click="toggleAnswer(String(key))"
                        >{{ key }}</button>
                        <input
                          :value="value"
                          class="flex-1 px-2 py-1 text-xs border rounded"
                          @input="updateOption(String(key), ($event.target as HTMLInputElement).value)"
                        />
                        <button class="p-1 text-gray-400 hover:text-red-500" @click="removeOption(String(key))">
                          <Trash2 class="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <button class="mt-1 text-xs text-blue-600 hover:text-blue-700" @click="addOption">+ 添加选项</button>
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-gray-700 mb-1">解析</label>
                    <textarea v-model="editingItem.explanation" rows="2" class="w-full px-2 py-1.5 text-xs border rounded-lg" placeholder="解析..."></textarea>
                  </div>
                  <div class="flex justify-end space-x-2 pt-2">
                    <button class="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 rounded hover:bg-gray-100" @click="cancelEdit">取消</button>
                    <button
                      :disabled="isSaving"
                      class="px-3 py-1.5 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center"
                      @click="saveEdit"
                    >
                      <Loader2 v-if="isSaving" class="w-3 h-3 mr-1 animate-spin" />
                      <Save v-else class="w-3 h-3 mr-1" />
                      保存
                    </button>
                  </div>
                </div>

                <!-- 显示模式 -->
                <div v-else>
                  <p class="text-gray-800 text-sm leading-relaxed mb-3">{{ item.content }}</p>
                  <div v-if="item.options" class="space-y-1.5 mb-3">
                    <div
                      v-for="(value, key) in item.options"
                      :key="key"
                      :class="[
                        'flex items-center px-3 py-2 rounded text-sm',
                        item.answer?.includes(String(key)) ? 'bg-green-100 text-green-800' : 'bg-gray-50',
                      ]"
                    >
                      <span class="font-medium mr-2">{{ key }}.</span>
                      <span class="flex-1 text-sm">{{ value }}</span>
                      <CheckCircle v-if="item.answer?.includes(String(key))" class="w-4 h-4 ml-1 text-green-600" />
                    </div>
                  </div>
                  <div v-if="item.explanation" class="text-xs text-gray-600 bg-blue-50 p-2.5 rounded border border-blue-100">
                    <span class="font-medium text-blue-700">💡 解析：</span>{{ item.explanation }}
                  </div>
                  <div v-if="item.validationErrors?.length" class="mt-2 p-2 bg-red-50 rounded">
                    <p v-for="(err, i) in item.validationErrors" :key="i" class="text-xs text-red-600">• {{ err }}</p>
                  </div>
                  <div v-if="!item.isValid && !item.validationErrors?.length" class="mt-2 flex items-center text-xs text-red-500">
                    <AlertCircle class="w-3 h-3 mr-1" />
                    验证失败
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 返回顶部按钮 -->
    <Transition
      enter-active-class="transition-all duration-300"
      enter-from-class="opacity-0 translate-y-4"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-300"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-4"
    >
      <button
        v-if="showBackToTop"
        class="fixed bottom-8 right-8 w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 flex items-center justify-center transition-all hover:scale-110 z-50"
        title="返回顶部"
        @click="scrollToTop"
      >
        <ChevronUp class="w-6 h-6" />
      </button>
    </Transition>
  </div>
</template>
