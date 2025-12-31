<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  Trash2,
  Play,
  RefreshCw,
} from 'lucide-vue-next'
import * as questionImportApi from '@/api/question-import'
import { getSubjects } from '@/api/subject'
import type {
  ImportBatch,
  ImportBatchStatus,
  CreateTextImportDto,
} from '@/types/question-import'
import { BATCH_STATUS_CONFIG } from '@/types/question-import'
import type { Subject } from '@/types/api'

// 错误响应类型
interface ApiErrorResponse {
  message?: string
  statusCode?: number
}

const router = useRouter()

// ==================== 状态 ====================

// 上传相关
const uploadMode = ref<'file' | 'text'>('file')
const selectedFile = ref<File | null>(null)
const textContent = ref('')
const batchName = ref('')
const selectedSubjectId = ref('')
const isUploading = ref(false)
const uploadError = ref('')

// 批次列表
const batches = ref<ImportBatch[]>([])
const isLoadingBatches = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)

// 科目列表
const subjects = ref<Subject[]>([])

// 拖拽上传
const isDragging = ref(false)

// ==================== 计算属性 ====================

const canSubmit = computed(() => {
  if (uploadMode.value === 'file') {
    return selectedFile.value !== null
  }
  return textContent.value.trim().length > 0 && batchName.value.trim().length > 0
})

const statusIcon = (status: ImportBatchStatus) => {
  switch (status) {
    case 'pending':
    case 'uploading':
    case 'ocr_processing':
    case 'parsing':
      return Loader2
    case 'parsed':
      return AlertCircle
    case 'confirmed':
      return CheckCircle
    case 'failed':
      return XCircle
    default:
      return AlertCircle
  }
}

// ==================== 方法 ====================

// 加载科目列表
async function loadSubjects() {
  try {
    const res = await getSubjects()
    // 管理员接口返回分页格式 { data: [...], total, ... }
    subjects.value = res.data?.data || res.data || []
  } catch (error) {
    console.error('Failed to load subjects:', error)
  }
}

// 加载批次列表
async function loadBatches() {
  isLoadingBatches.value = true
  try {
    const res = await questionImportApi.getBatches({
      page: currentPage.value,
      limit: 10,
    })
    batches.value = res.data.data
    totalPages.value = res.data.totalPages
  } catch (error) {
    console.error('Failed to load batches:', error)
  } finally {
    isLoadingBatches.value = false
  }
}

// 文件选择
function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    selectFile(file)
  }
}

// 选择文件
function selectFile(file: File) {
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    uploadError.value = '不支持的文件类型，请上传 PDF 或图片文件'
    return
  }
  if (file.size > 50 * 1024 * 1024) {
    uploadError.value = '文件大小超过 50MB 限制'
    return
  }
  selectedFile.value = file
  uploadError.value = ''
  // 自动使用文件名作为批次名
  if (!batchName.value) {
    batchName.value = file.name.replace(/\.[^/.]+$/, '')
  }
}

// 拖拽处理
function handleDragOver(event: DragEvent) {
  event.preventDefault()
  isDragging.value = true
}

function handleDragLeave() {
  isDragging.value = false
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    selectFile(file)
  }
}

// 提交上传
async function handleSubmit() {
  if (!canSubmit.value) return

  isUploading.value = true
  uploadError.value = ''

  try {
    let batch: ImportBatch

    if (uploadMode.value === 'file' && selectedFile.value) {
      const res = await questionImportApi.uploadFile(
        selectedFile.value,
        batchName.value || undefined,
        selectedSubjectId.value || undefined
      )
      batch = res.data
    } else {
      const dto: CreateTextImportDto = {
        name: batchName.value,
        rawContent: textContent.value,
        subjectId: selectedSubjectId.value || undefined,
      }
      const res = await questionImportApi.createTextBatch(dto)
      batch = res.data
    }

    // 重置表单
    selectedFile.value = null
    textContent.value = ''
    batchName.value = ''

    // 自动触发处理
    if (uploadMode.value === 'file') {
      await questionImportApi.triggerProcess(batch.id)
    } else {
      await questionImportApi.triggerParse(batch.id)
    }

    // 刷新列表
    await loadBatches()

    // 跳转到详情页
    router.push(`/admin/question-import/${batch.id}`)
  } catch (error) {
    const err = error as AxiosError<ApiErrorResponse>
    uploadError.value = err.response?.data?.message || '上传失败'
  } finally {
    isUploading.value = false
  }
}

// 删除批次
async function handleDeleteBatch(batch: ImportBatch) {
  if (!confirm(`确定要删除批次 "${batch.name}" 吗？`)) return
  try {
    await questionImportApi.deleteBatch(batch.id)
    await loadBatches()
  } catch (error) {
    const err = error as AxiosError<ApiErrorResponse>
    alert(err.response?.data?.message || '删除失败')
  }
}

// 查看详情
function viewBatchDetail(batch: ImportBatch) {
  router.push(`/admin/question-import/${batch.id}`)
}

// 格式化时间
function formatTime(dateStr: string) {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ==================== 生命周期 ====================

onMounted(() => {
  loadSubjects()
  loadBatches()
})
</script>

<template>
  <div class="p-6 max-w-6xl mx-auto">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900">试题录入</h1>
      <p class="text-gray-500 mt-1">上传试题文件或直接输入试题内容，系统将自动解析并入库</p>
    </div>

    <!-- 上传区域 -->
    <div class="bg-white rounded-lg shadow-sm border p-6 mb-6">
      <!-- 模式切换 -->
      <div class="flex space-x-4 mb-6">
        <button
          :class="[
            'flex items-center px-4 py-2 rounded-lg font-medium transition-colors',
            uploadMode === 'file'
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
          ]"
          @click="uploadMode = 'file'"
        >
          <Upload class="w-5 h-5 mr-2" />
          文件上传
        </button>
        <button
          :class="[
            'flex items-center px-4 py-2 rounded-lg font-medium transition-colors',
            uploadMode === 'text'
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
          ]"
          @click="uploadMode = 'text'"
        >
          <FileText class="w-5 h-5 mr-2" />
          文本输入
        </button>
      </div>

      <!-- 文件上传区域 -->
      <div v-if="uploadMode === 'file'">
        <div
          :class="[
            'border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer',
            isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400',
            selectedFile ? 'bg-green-50 border-green-300' : '',
          ]"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
          @click="($refs.fileInput as HTMLInputElement).click()"
        >
          <input
            ref="fileInput"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
            class="hidden"
            @change="handleFileSelect"
          />

          <template v-if="selectedFile">
            <CheckCircle class="w-12 h-12 text-green-500 mx-auto mb-3" />
            <p class="text-lg font-medium text-green-700">{{ selectedFile.name }}</p>
            <p class="text-sm text-green-600 mt-1">
              {{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB
            </p>
            <button
              class="mt-3 text-sm text-gray-500 hover:text-gray-700"
              @click.stop="selectedFile = null"
            >
              重新选择
            </button>
          </template>
          <template v-else>
            <Upload class="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p class="text-lg font-medium text-gray-700">拖拽文件到此处，或点击上传</p>
            <p class="text-sm text-gray-500 mt-1">支持 PDF、JPG、PNG 格式，最大 50MB</p>
          </template>
        </div>
      </div>

      <!-- 文本输入区域 -->
      <div v-else>
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">批次名称 *</label>
          <input
            v-model="batchName"
            type="text"
            placeholder="例如：计算机网络期末试题"
            class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">试题内容 *</label>
          <textarea
            v-model="textContent"
            rows="10"
            placeholder="请输入试题内容（支持 Markdown 格式）&#10;&#10;示例格式：&#10;1. 题目内容&#10;A. 选项A&#10;B. 选项B&#10;C. 选项C&#10;D. 选项D&#10;答案：A&#10;解析：..."
            class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
          ></textarea>
        </div>
      </div>

      <!-- 科目选择（可选） -->
      <div class="mt-4 flex items-center space-x-4">
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">目标科目（可选）</label>
          <select
            v-model="selectedSubjectId"
            class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">稍后选择</option>
            <option v-for="subject in subjects" :key="subject.id" :value="subject.id">
              {{ subject.name }}
            </option>
          </select>
        </div>
        <div v-if="uploadMode === 'file'" class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">批次名称（可选）</label>
          <input
            v-model="batchName"
            type="text"
            placeholder="默认使用文件名"
            class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="uploadError" class="mt-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center">
        <XCircle class="w-5 h-5 mr-2 flex-shrink-0" />
        {{ uploadError }}
      </div>

      <!-- 提交按钮 -->
      <div class="mt-6">
        <button
          :disabled="!canSubmit || isUploading"
          :class="[
            'w-full py-3 rounded-lg font-medium transition-colors flex items-center justify-center',
            canSubmit && !isUploading
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed',
          ]"
          @click="handleSubmit"
        >
          <Loader2 v-if="isUploading" class="w-5 h-5 mr-2 animate-spin" />
          <Play v-else class="w-5 h-5 mr-2" />
          {{ isUploading ? '处理中...' : '开始解析' }}
        </button>
      </div>
    </div>

    <!-- 历史批次列表 -->
    <div class="bg-white rounded-lg shadow-sm border">
      <div class="px-6 py-4 border-b flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-900">导入历史</h2>
        <button
          class="text-gray-500 hover:text-gray-700 p-2 rounded-lg hover:bg-gray-100"
          @click="loadBatches"
        >
          <RefreshCw :class="['w-5 h-5', isLoadingBatches && 'animate-spin']" />
        </button>
      </div>

      <div v-if="batches.length === 0" class="p-8 text-center text-gray-500">
        暂无导入记录
      </div>

      <div v-else class="divide-y">
        <div
          v-for="batch in batches"
          :key="batch.id"
          class="px-6 py-4 hover:bg-gray-50 cursor-pointer flex items-center"
          @click="viewBatchDetail(batch)"
        >
          <!-- 状态图标 -->
          <div class="mr-4">
            <component
              :is="statusIcon(batch.status)"
              :class="[
                'w-6 h-6',
                BATCH_STATUS_CONFIG[batch.status].color,
                ['pending', 'uploading', 'ocr_processing', 'parsing'].includes(batch.status) &&
                  'animate-spin',
              ]"
            />
          </div>

          <!-- 批次信息 -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center">
              <span class="font-medium text-gray-900 truncate">{{ batch.name }}</span>
              <span
                :class="[
                  'ml-2 px-2 py-0.5 text-xs rounded-full',
                  BATCH_STATUS_CONFIG[batch.status].bgColor,
                  BATCH_STATUS_CONFIG[batch.status].color,
                ]"
              >
                {{ BATCH_STATUS_CONFIG[batch.status].label }}
              </span>
            </div>
            <div class="mt-1 text-sm text-gray-500 flex items-center flex-wrap gap-x-2">
              <!-- 时间 -->
              <span>{{ formatTime(batch.createdAt) }}</span>
              <!-- 科目 -->
              <span v-if="batch.subjectName">· {{ batch.subjectName }}</span>
              <!-- 题目统计 -->
              <span v-if="batch.status === 'confirmed'" class="text-green-600">
                · 成功 {{ batch.successCount }} 题
                <template v-if="batch.failedCount > 0">, 失败 {{ batch.failedCount }} 题</template>
              </span>
              <span v-else-if="batch.status === 'parsed'" class="text-yellow-600">
                · 共 {{ batch.totalQuestions }} 题待确认
              </span>
              <span v-else-if="batch.status === 'failed'" class="text-red-500">
                · 处理失败
              </span>
              <span v-else class="text-blue-500">
                · 共 {{ batch.totalQuestions }} 题
              </span>
            </div>
          </div>

          <!-- 统计数据（简化） -->
          <div class="text-right mr-4">
            <div class="text-lg font-semibold text-gray-700">
              {{ batch.totalQuestions }}
              <span class="text-sm font-normal text-gray-400">题</span>
            </div>
            <div v-if="batch.status === 'confirmed' && batch.successCount > 0" class="text-xs text-green-600">
              ✓ 已入库
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="flex items-center space-x-2">
            <button
              v-if="batch.status !== 'confirmed'"
              class="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
              @click.stop="handleDeleteBatch(batch)"
            >
              <Trash2 class="w-5 h-5" />
            </button>
            <ChevronRight class="w-5 h-5 text-gray-400" />
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="px-6 py-4 border-t flex justify-center space-x-2">
        <button
          v-for="page in totalPages"
          :key="page"
          :class="[
            'px-3 py-1 rounded',
            currentPage === page
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
          ]"
          @click="currentPage = page; loadBatches()"
        >
          {{ page }}
        </button>
      </div>
    </div>
  </div>
</template>
