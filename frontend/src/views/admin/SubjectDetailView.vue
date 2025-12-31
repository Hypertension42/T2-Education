<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AxiosError } from 'axios'
import {
  ArrowLeft,
  BookOpen,
  Search,
  Loader2,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Trash2,
  RefreshCw,
  Tag,
  FileText,
} from 'lucide-vue-next'
import api from '@/api'

// 错误响应类型
interface ApiErrorResponse {
  message?: string
  statusCode?: number
}

// 类型定义
interface Subject {
  id: string
  name: string
  description: string | null
  isActive: boolean
  questionCount: number
  createdAt: string
}

interface Question {
  id: string
  type: 'single_choice' | 'multiple_choice'
  content: string
  options: Record<string, string>
  answer: string[]
  explanation: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  subjectId: string
  subjectName: string
  knowledgePoints: Array<{ id: string; name: string }>
  createdAt: string
}

const route = useRoute()
const router = useRouter()

// 状态
const loading = ref(false)
const subject = ref<Subject | null>(null)
const questions = ref<Question[]>([])
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const total = ref(0)
const limit = 10
const difficultyFilter = ref<string>('')
const typeFilter = ref<string>('')

// 当前展开查看的题目
const expandedQuestionId = ref<string | null>(null)

// 计算属性
const subjectId = computed(() => route.params.id as string)

// 难度配置
const DIFFICULTY_CONFIG = {
  easy: { label: '简单', color: 'text-green-600', bgColor: 'bg-green-100' },
  medium: { label: '中等', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  hard: { label: '困难', color: 'text-red-600', bgColor: 'bg-red-100' },
}

// 题型配置
const TYPE_CONFIG = {
  single_choice: { label: '单选题', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  multiple_choice: { label: '多选题', color: 'text-purple-600', bgColor: 'bg-purple-100' },
}

// 加载科目详情
async function loadSubject() {
  try {
    const res = await api.get<{ data: Subject }>(`/admin/subjects/${subjectId.value}`)
    subject.value = res.data
  } catch (error) {
    console.error('加载科目详情失败:', error)
  }
}

// 加载题目列表
async function loadQuestions() {
  loading.value = true
  try {
    const params: Record<string, string | number> = {
      page: currentPage.value,
      limit,
      subjectId: subjectId.value,
    }
    if (searchQuery.value) params.search = searchQuery.value
    if (difficultyFilter.value) params.difficulty = difficultyFilter.value
    if (typeFilter.value) params.type = typeFilter.value

    const res = await api.get<{
      data: Question[]
      total: number
      page: number
      totalPages: number
    }>('/admin/questions', { params })
    
    questions.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
  } catch (error) {
    console.error('加载题目列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 搜索
let searchTimeout: ReturnType<typeof setTimeout>
function handleSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadQuestions()
  }, 300)
}

// 翻页
function goToPage(page: number) {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  loadQuestions()
}

// 切换展开题目
function toggleQuestion(questionId: string) {
  expandedQuestionId.value = expandedQuestionId.value === questionId ? null : questionId
}

// 返回科目列表
function goBack() {
  router.push('/admin/subjects')
}

// 刷新
function refresh() {
  loadSubject()
  loadQuestions()
}

// 删除题目
async function deleteQuestion(question: Question) {
  if (!confirm(`确定要删除这道题目吗？\n\n${question.content.substring(0, 50)}...`)) return
  try {
    await api.delete(`/admin/questions/${question.id}`)
    loadQuestions()
    loadSubject() // 刷新科目的题目数量
  } catch (error) {
    const err = error as AxiosError<ApiErrorResponse>
    alert(err.response?.data?.message || '删除失败')
  }
}

// 监听筛选变化
watch([difficultyFilter, typeFilter], () => {
  currentPage.value = 1
  loadQuestions()
})

onMounted(() => {
  loadSubject()
  loadQuestions()
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- 头部 -->
    <div class="bg-white border-b shadow-sm sticky top-0 z-10">
      <div class="px-6 py-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <button
              class="mr-4 p-2 rounded-lg hover:bg-gray-100 text-gray-600"
              @click="goBack"
            >
              <ArrowLeft class="w-5 h-5" />
            </button>
            <div v-if="subject">
              <div class="flex items-center">
                <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                  <BookOpen class="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h1 class="text-xl font-bold text-gray-900">{{ subject.name }}</h1>
                  <p class="text-sm text-gray-500">
                    共 {{ subject.questionCount }} 道题目
                    <span v-if="subject.description" class="ml-2">· {{ subject.description }}</span>
                  </p>
                </div>
              </div>
            </div>
            <div v-else class="flex items-center">
              <Loader2 class="w-5 h-5 animate-spin text-gray-400" />
              <span class="ml-2 text-gray-500">加载中...</span>
            </div>
          </div>
          <button
            class="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            title="刷新"
            @click="refresh"
          >
            <RefreshCw :class="['w-5 h-5', loading && 'animate-spin']" />
          </button>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="p-4">
      <div class="bg-white rounded-lg shadow-sm border p-4">
        <div class="flex flex-wrap items-center gap-4">
          <!-- 搜索 -->
          <div class="flex-1 min-w-[200px]">
            <div class="relative">
              <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="搜索题目内容..."
                class="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                @input="handleSearch"
              />
            </div>
          </div>

          <!-- 难度筛选 -->
          <select
            v-model="difficultyFilter"
            class="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">全部难度</option>
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
          </select>

          <!-- 题型筛选 -->
          <select
            v-model="typeFilter"
            class="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">全部题型</option>
            <option value="single_choice">单选题</option>
            <option value="multiple_choice">多选题</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 题目列表 -->
    <div class="px-4 pb-6">
      <div class="bg-white rounded-lg shadow-sm border overflow-hidden">
        <!-- 列表头部 -->
        <div class="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
          <div class="text-sm text-gray-600">
            共 <span class="font-medium text-gray-900">{{ total }}</span> 道题目
          </div>
        </div>

        <!-- 加载中 -->
        <div v-if="loading" class="p-8 text-center">
          <Loader2 class="w-8 h-8 animate-spin text-blue-500 mx-auto" />
          <p class="mt-2 text-gray-500">加载中...</p>
        </div>

        <!-- 空状态 -->
        <div v-else-if="questions.length === 0" class="p-8 text-center text-gray-500">
          <FileText class="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p>暂无题目</p>
        </div>

        <!-- 题目列表 -->
        <div v-else class="divide-y">
          <div
            v-for="(question, index) in questions"
            :key="question.id"
            class="p-4 hover:bg-gray-50 transition-colors"
          >
            <!-- 题目头部 -->
            <div class="flex items-start justify-between mb-2">
              <div class="flex items-center flex-wrap gap-2">
                <span class="font-medium text-gray-900">
                  #{{ (currentPage - 1) * limit + index + 1 }}
                </span>
                <span
                  :class="[
                    'px-2 py-0.5 text-xs rounded-full',
                    TYPE_CONFIG[question.type].bgColor,
                    TYPE_CONFIG[question.type].color,
                  ]"
                >
                  {{ TYPE_CONFIG[question.type].label }}
                </span>
                <span
                  :class="[
                    'px-2 py-0.5 text-xs rounded-full',
                    DIFFICULTY_CONFIG[question.difficulty].bgColor,
                    DIFFICULTY_CONFIG[question.difficulty].color,
                  ]"
                >
                  {{ DIFFICULTY_CONFIG[question.difficulty].label }}
                </span>
              </div>
              <div class="flex items-center space-x-1">
                <button
                  class="p-1.5 text-gray-400 hover:text-blue-500 rounded hover:bg-blue-50"
                  title="查看详情"
                  @click="toggleQuestion(question.id)"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  class="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50"
                  title="删除"
                  @click="deleteQuestion(question)"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- 题目内容预览 -->
            <p class="text-gray-800 text-sm mb-2 line-clamp-2">{{ question.content }}</p>

            <!-- 知识点标签 -->
            <div v-if="question.knowledgePoints?.length" class="flex items-center flex-wrap gap-1">
              <Tag class="w-3 h-3 text-gray-400" />
              <span
                v-for="kp in question.knowledgePoints.slice(0, 3)"
                :key="kp.id"
                class="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-xs rounded"
              >
                {{ kp.name }}
              </span>
              <span v-if="question.knowledgePoints.length > 3" class="text-xs text-gray-400">
                +{{ question.knowledgePoints.length - 3 }}
              </span>
            </div>

            <!-- 展开详情 -->
            <div
              v-if="expandedQuestionId === question.id"
              class="mt-4 pt-4 border-t"
            >
              <!-- 选项 -->
              <div class="space-y-2 mb-4">
                <div
                  v-for="(value, key) in question.options"
                  :key="key"
                  :class="[
                    'flex items-center px-3 py-2 rounded-lg text-sm',
                    question.answer?.includes(String(key))
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-50',
                  ]"
                >
                  <span class="font-medium mr-2">{{ key }}.</span>
                  <span class="flex-1">{{ value }}</span>
                  <CheckCircle
                    v-if="question.answer?.includes(String(key))"
                    class="w-4 h-4 text-green-600"
                  />
                </div>
              </div>

              <!-- 答案 -->
              <div class="text-sm">
                <span class="font-medium text-gray-700">正确答案：</span>
                <span class="text-green-600 font-medium">{{ question.answer?.join(', ') }}</span>
              </div>

              <!-- 解析 -->
              <div v-if="question.explanation" class="mt-3 p-3 bg-blue-50 rounded-lg text-sm">
                <span class="font-medium text-blue-700">💡 解析：</span>
                <span class="text-gray-700">{{ question.explanation }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="totalPages > 1" class="px-4 py-3 border-t bg-gray-50 flex items-center justify-between">
          <p class="text-sm text-gray-600">
            第 {{ currentPage }} / {{ totalPages }} 页，共 {{ total }} 条
          </p>
          <div class="flex items-center gap-2">
            <button
              class="p-2 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="currentPage <= 1"
              @click="goToPage(currentPage - 1)"
            >
              <ChevronLeft class="w-5 h-5" />
            </button>
            <button
              class="p-2 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              :disabled="currentPage >= totalPages"
              @click="goToPage(currentPage + 1)"
            >
              <ChevronRight class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
