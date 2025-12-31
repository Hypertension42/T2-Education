<template>
  <div class="space-y-6">
    <!-- 统计卡片 -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-text-primary">{{ stats.total }}</p>
        <p class="text-sm text-text-secondary">总题目</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-primary">{{ stats.singleChoice }}</p>
        <p class="text-sm text-text-secondary">单选题</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-info">{{ stats.multipleChoice }}</p>
        <p class="text-sm text-text-secondary">多选题</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-success">{{ stats.easy }}</p>
        <p class="text-sm text-text-secondary">简单</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-warning">{{ stats.medium }}</p>
        <p class="text-sm text-text-secondary">中等</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-error">{{ stats.hard }}</p>
        <p class="text-sm text-text-secondary">困难</p>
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
              placeholder="搜索题目内容..."
              class="w-full pl-10 pr-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              @input="debouncedSearch"
            />
          </div>
        </div>

        <!-- 科目筛选 -->
        <select
          v-model="subjectFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadQuestions"
        >
          <option value="">全部科目</option>
          <option v-for="subject in allSubjects" :key="subject.id" :value="subject.id">
            {{ subject.name }}
          </option>
        </select>

        <!-- 类型筛选 -->
        <select
          v-model="typeFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadQuestions"
        >
          <option value="">全部类型</option>
          <option value="single_choice">单选题</option>
          <option value="multiple_choice">多选题</option>
        </select>

        <!-- 难度筛选 -->
        <select
          v-model="difficultyFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadQuestions"
        >
          <option value="">全部难度</option>
          <option value="easy">简单</option>
          <option value="medium">中等</option>
          <option value="hard">困难</option>
        </select>

        <!-- 添加题目按钮 -->
        <button
          type="button"
          class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          @click="openCreateModal"
        >
          <Plus class="w-4 h-4" />
          <span>添加题目</span>
        </button>
      </div>
    </div>

    <!-- 题目列表 -->
    <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-bg-page">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">题目内容</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">科目</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">类型</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">难度</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">答题/正确</th>
              <th class="px-4 py-3 text-right text-sm font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="loading" class="text-center">
              <td colspan="6" class="px-4 py-8 text-text-secondary">
                <Loader2 class="w-6 h-6 animate-spin mx-auto" />
              </td>
            </tr>
            <tr v-else-if="questions.length === 0" class="text-center">
              <td colspan="6" class="px-4 py-8 text-text-secondary">暂无数据</td>
            </tr>
            <tr v-for="question in questions" :key="question.id" class="hover:bg-bg-page/50">
              <td class="px-4 py-3">
                <p class="text-sm text-text-primary line-clamp-2 max-w-md">{{ question.content }}</p>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ question.subject?.name || '-' }}
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="question.type === 'single_choice' ? 'bg-primary/10 text-primary' : 'bg-info/10 text-info'"
                >
                  {{ question.type === 'single_choice' ? '单选' : '多选' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="getDifficultyClass(question.difficulty)"
                >
                  {{ getDifficultyText(question.difficulty) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ question.answerCount }} / {{ question.correctCount }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    title="编辑"
                    @click="openEditModal(question)"
                  >
                    <Pencil class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
                    title="删除"
                    @click="confirmDelete(question)"
                  >
                    <Trash2 class="w-4 h-4" />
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
            :disabled="currentPage <= 1"
            @click="goToPage(currentPage - 1)"
          >
            上一页
          </button>
          <button
            type="button"
            class="px-3 py-1 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="currentPage >= totalPages"
            @click="goToPage(currentPage + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>

    <!-- 创建/编辑题目弹窗 -->
    <div
      v-if="showModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-8"
      @click.self="closeModal"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-2xl mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-4">
          {{ editingQuestion ? '编辑题目' : '添加题目' }}
        </h3>
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">科目</label>
              <select
                v-model="formData.subjectId"
                required
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="">请选择科目</option>
                <option v-for="subject in allSubjects" :key="subject.id" :value="subject.id">
                  {{ subject.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">题目类型</label>
              <select
                v-model="formData.type"
                required
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="single_choice">单选题</option>
                <option value="multiple_choice">多选题</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1">难度</label>
            <select
              v-model="formData.difficulty"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            >
              <option value="easy">简单</option>
              <option value="medium">中等</option>
              <option value="hard">困难</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1">题目内容</label>
            <textarea
              v-model="formData.content"
              rows="3"
              required
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary resize-none"
            ></textarea>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1">选项</label>
            <div class="space-y-2">
              <div v-for="(_, key) in formData.options" :key="key" class="flex items-center gap-2">
                <span class="w-8 text-center font-medium text-text-primary">{{ key }}</span>
                <input
                  v-model="formData.options[key]"
                  type="text"
                  required
                  class="flex-1 px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
                />
                <button
                  v-if="Object.keys(formData.options).length > 2"
                  type="button"
                  class="p-2 text-error hover:bg-error/5 rounded-lg"
                  @click="removeOption(key)"
                >
                  <X class="w-4 h-4" />
                </button>
              </div>
              <button
                v-if="Object.keys(formData.options).length < 6"
                type="button"
                class="text-sm text-primary hover:underline"
                @click="addOption"
              >
                + 添加选项
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1">正确答案</label>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="(_, key) in formData.options"
                :key="key"
                class="flex items-center gap-2 px-3 py-2 bg-bg-page border border-border rounded-lg cursor-pointer hover:border-primary"
                :class="{ 'border-primary bg-primary/5': formData.answer.includes(key) }"
              >
                <input
                  type="checkbox"
                  :checked="formData.answer.includes(key)"
                  class="w-4 h-4"
                  @change="toggleAnswer(key)"
                />
                <span class="text-text-primary">{{ key }}</span>
              </label>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-text-secondary mb-1">解析（可选）</label>
            <textarea
              v-model="formData.explanation"
              rows="2"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary resize-none"
            ></textarea>
          </div>

          <div class="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
              @click="closeModal"
            >
              取消
            </button>
            <button
              type="submit"
              class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              :disabled="submitting"
            >
              {{ submitting ? '提交中...' : '确定' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div
      v-if="showDeleteModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showDeleteModal = false"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-sm mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-2">确认删除</h3>
        <p class="text-text-secondary mb-6">确定要删除这道题目吗？此操作不可撤销。</p>
        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
            @click="showDeleteModal = false"
          >
            取消
          </button>
          <button
            type="button"
            class="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors disabled:opacity-50"
            :disabled="submitting"
            @click="handleDelete"
          >
            {{ submitting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search, Plus, Pencil, Trash2, Loader2, X } from 'lucide-vue-next'
import {
  getQuestions,
  getQuestionStats,
  getSubjects,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  type AdminQuestion,
  type QuestionStats,
  type QuestionType,
  type QuestionDifficulty,
} from '@/api/admin'
import type { Subject } from '@/types/api'

// 状态
const loading = ref(false)
const submitting = ref(false)
const questions = ref<AdminQuestion[]>([])
const allSubjects = ref<Subject[]>([])
const stats = ref<QuestionStats>({
  total: 0,
  singleChoice: 0,
  multipleChoice: 0,
  easy: 0,
  medium: 0,
  hard: 0,
})

// 分页
const currentPage = ref(1)
const total = ref(0)
const totalPages = ref(0)
const limit = 20

// 筛选
const searchQuery = ref('')
const subjectFilter = ref('')
const typeFilter = ref<QuestionType | ''>('')
const difficultyFilter = ref<QuestionDifficulty | ''>('')

// 弹窗状态
const showModal = ref(false)
const showDeleteModal = ref(false)
const editingQuestion = ref<AdminQuestion | null>(null)
const deletingQuestion = ref<AdminQuestion | null>(null)

// 表单数据
const formData = reactive({
  subjectId: '',
  type: 'single_choice' as QuestionType,
  content: '',
  options: { A: '', B: '', C: '', D: '' } as Record<string, string>,
  answer: [] as string[],
  explanation: '',
  difficulty: 'medium' as QuestionDifficulty,
})

// 防抖搜索
let searchTimeout: ReturnType<typeof setTimeout>
const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadQuestions()
  }, 300)
}

// 加载题目列表
const loadQuestions = async () => {
  loading.value = true
  try {
    const res = await getQuestions({
      page: currentPage.value,
      limit,
      search: searchQuery.value || undefined,
      subjectId: subjectFilter.value || undefined,
      type: typeFilter.value || undefined,
      difficulty: difficultyFilter.value || undefined,
    })
    questions.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
  } catch (error) {
    console.error('Failed to load questions:', error)
  } finally {
    loading.value = false
  }
}

// 加载统计
const loadStats = async () => {
  try {
    stats.value = await getQuestionStats()
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
}

// 加载科目列表
const loadSubjects = async () => {
  try {
    const res = await getSubjects({ limit: 100 })
    allSubjects.value = res.data
  } catch (error) {
    console.error('Failed to load subjects:', error)
  }
}

// 分页
const goToPage = (page: number) => {
  currentPage.value = page
  loadQuestions()
}

// 难度样式
const getDifficultyClass = (difficulty: QuestionDifficulty) => {
  switch (difficulty) {
    case 'easy':
      return 'bg-success/10 text-success'
    case 'medium':
      return 'bg-warning/10 text-warning'
    case 'hard':
      return 'bg-error/10 text-error'
    default:
      return 'bg-text-secondary/10 text-text-secondary'
  }
}

const getDifficultyText = (difficulty: QuestionDifficulty) => {
  switch (difficulty) {
    case 'easy':
      return '简单'
    case 'medium':
      return '中等'
    case 'hard':
      return '困难'
    default:
      return difficulty
  }
}

// 打开创建弹窗
const openCreateModal = () => {
  editingQuestion.value = null
  Object.assign(formData, {
    subjectId: '',
    type: 'single_choice',
    content: '',
    options: { A: '', B: '', C: '', D: '' },
    answer: [],
    explanation: '',
    difficulty: 'medium',
  })
  showModal.value = true
}

// 打开编辑弹窗
const openEditModal = (question: AdminQuestion) => {
  editingQuestion.value = question
  Object.assign(formData, {
    subjectId: question.subjectId,
    type: question.type,
    content: question.content,
    options: { ...question.options },
    answer: [...question.answer],
    explanation: question.explanation || '',
    difficulty: question.difficulty,
  })
  showModal.value = true
}

// 关闭弹窗
const closeModal = () => {
  showModal.value = false
  editingQuestion.value = null
}

// 添加选项
const addOption = () => {
  const keys = Object.keys(formData.options)
  const nextKey = String.fromCharCode(65 + keys.length) // A, B, C, D, E, F
  formData.options[nextKey] = ''
}

// 删除选项
const removeOption = (key: string) => {
  delete formData.options[key]
  formData.answer = formData.answer.filter((a) => a !== key)
}

// 切换答案
const toggleAnswer = (key: string) => {
  const idx = formData.answer.indexOf(key)
  if (idx > -1) {
    formData.answer.splice(idx, 1)
  } else {
    if (formData.type === 'single_choice') {
      formData.answer = [key]
    } else {
      formData.answer.push(key)
    }
  }
}

// 提交表单
const handleSubmit = async () => {
  if (formData.answer.length === 0) {
    alert('请选择正确答案')
    return
  }

  submitting.value = true
  try {
    const data = {
      subjectId: formData.subjectId,
      type: formData.type,
      content: formData.content,
      options: formData.options,
      answer: formData.answer,
      explanation: formData.explanation || undefined,
      difficulty: formData.difficulty,
    }

    if (editingQuestion.value) {
      await updateQuestion(editingQuestion.value.id, data)
    } else {
      await createQuestion(data)
    }
    closeModal()
    loadQuestions()
    loadStats()
  } catch (error) {
    console.error('Failed to save question:', error)
    alert('保存失败，请重试')
  } finally {
    submitting.value = false
  }
}

// 确认删除
const confirmDelete = (question: AdminQuestion) => {
  deletingQuestion.value = question
  showDeleteModal.value = true
}

// 执行删除
const handleDelete = async () => {
  if (!deletingQuestion.value) return
  submitting.value = true
  try {
    await deleteQuestion(deletingQuestion.value.id)
    showDeleteModal.value = false
    deletingQuestion.value = null
    loadQuestions()
    loadStats()
  } catch (error) {
    console.error('Failed to delete question:', error)
    alert('删除失败，请重试')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadQuestions()
  loadStats()
  loadSubjects()
})
</script>
