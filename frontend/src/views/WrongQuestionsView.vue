<template>
  <div class="min-h-screen bg-bg-page">
    <!-- 顶部导航 -->
    <header class="bg-bg-card border-b border-border sticky top-0 z-10">
      <div class="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
        <button
          type="button"
          class="p-2 hover:bg-bg-hover rounded-lg transition-colors"
          @click="goBack"
        >
          <ArrowLeft class="w-5 h-5 text-text-secondary" />
        </button>
        <div>
          <h1 class="text-xl font-semibold text-text-primary">错题本</h1>
          <p class="text-sm text-text-secondary">
            共 {{ stats?.totalWrong || 0 }} 道错题，已掌握 {{ stats?.totalMastered || 0 }} 道
          </p>
        </div>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-6 py-8">
      <!-- 统计卡片 -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div class="bg-bg-card rounded-xl p-4 border border-border">
          <div class="text-2xl font-bold text-error">{{ stats?.totalWrong || 0 }}</div>
          <div class="text-sm text-text-secondary">待复习</div>
        </div>
        <div class="bg-bg-card rounded-xl p-4 border border-border">
          <div class="text-2xl font-bold text-success">{{ stats?.totalMastered || 0 }}</div>
          <div class="text-sm text-text-secondary">已掌握</div>
        </div>
        <div class="bg-bg-card rounded-xl p-4 border border-border col-span-2">
          <div class="text-sm text-text-secondary mb-2">按科目分布</div>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="item in stats?.bySubject"
              :key="item.subjectId"
              class="px-2 py-1 bg-primary/10 text-primary text-xs rounded"
            >
              {{ item.subjectName }}: {{ item.count }}
            </span>
            <span v-if="!stats?.bySubject?.length" class="text-text-secondary text-xs">
              暂无数据
            </span>
          </div>
        </div>
      </div>

      <!-- 筛选 -->
      <div class="bg-bg-card rounded-xl p-4 border border-border mb-6">
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center gap-2">
            <label class="text-sm text-text-secondary">科目：</label>
            <select
              v-model="filters.subjectId"
              class="px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              @change="loadWrongQuestions"
            >
              <option value="">全部科目</option>
              <option
                v-for="item in stats?.bySubject"
                :key="item.subjectId"
                :value="item.subjectId"
              >
                {{ item.subjectName }} ({{ item.count }})
              </option>
            </select>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-sm text-text-secondary">状态：</label>
            <select
              v-model="filters.isMastered"
              class="px-3 py-1.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              @change="loadWrongQuestions"
            >
              <option :value="undefined">全部</option>
              <option :value="false">待复习</option>
              <option :value="true">已掌握</option>
            </select>
          </div>
        </div>
      </div>

      <!-- 加载中 -->
      <div v-if="loading" class="flex items-center justify-center py-20">
        <Loader2 class="w-8 h-8 text-primary animate-spin" />
      </div>

      <!-- 空状态 -->
      <div v-else-if="wrongQuestions.length === 0" class="text-center py-20">
        <FileX class="w-16 h-16 text-text-secondary mx-auto mb-4 opacity-50" />
        <p class="text-text-secondary">暂无错题记录</p>
        <p class="text-sm text-text-secondary mt-2">开始答题后，错题会自动收录到这里</p>
        <button
          type="button"
          class="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          @click="goToExam"
        >
          去答题
        </button>
      </div>

      <!-- 错题列表 -->
      <div v-else class="space-y-4">
        <div
          v-for="item in wrongQuestions"
          :key="item.id"
          class="bg-bg-card rounded-xl border border-border overflow-hidden"
        >
          <!-- 题目头部 -->
          <div
            class="p-4 cursor-pointer hover:bg-bg-hover transition-colors"
            @click="toggleExpand(item.id)"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-2">
                  <span
                    class="px-2 py-0.5 text-xs rounded"
                    :class="item.isMastered ? 'bg-success/10 text-success' : 'bg-error/10 text-error'"
                  >
                    {{ item.isMastered ? '已掌握' : '待复习' }}
                  </span>
                  <span class="text-xs text-text-secondary">
                    错误 {{ item.wrongCount }} 次
                  </span>
                  <span class="text-xs text-text-secondary">
                    {{ item.question?.subject?.name }}
                  </span>
                </div>
                <div class="text-text-primary line-clamp-2">
                  {{ item.question?.content }}
                </div>
              </div>
              <ChevronDown
                class="w-5 h-5 text-text-secondary flex-shrink-0 transition-transform"
                :class="{ 'rotate-180': expandedIds.includes(item.id) }"
              />
            </div>
          </div>

          <!-- 展开内容 -->
          <div v-if="expandedIds.includes(item.id)" class="border-t border-border p-4 bg-bg-hover/50">
            <!-- 完整题目 -->
            <div class="mb-4">
              <div class="text-sm text-text-secondary mb-2">题目内容</div>
              <div class="text-text-primary whitespace-pre-wrap">
                {{ item.question?.content }}
              </div>
            </div>

            <!-- 选项 -->
            <div class="mb-4">
              <div class="text-sm text-text-secondary mb-2">选项</div>
              <div class="space-y-2">
                <div
                  v-for="(optionText, optionKey) in item.question?.options"
                  :key="optionKey"
                  class="flex items-start gap-2"
                >
                  <span
                    class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs"
                    :class="item.question?.answer?.includes(optionKey as string)
                      ? 'bg-success text-white'
                      : 'bg-bg-hover text-text-secondary'"
                  >
                    {{ optionKey }}
                  </span>
                  <span
                    class="pt-0.5"
                    :class="item.question?.answer?.includes(optionKey as string)
                      ? 'text-success font-medium'
                      : 'text-text-secondary'"
                  >
                    {{ optionText }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 正确答案 -->
            <div class="mb-4">
              <div class="text-sm text-text-secondary mb-1">正确答案</div>
              <div class="text-success font-medium">
                {{ item.question?.answer?.join(', ') }}
              </div>
            </div>

            <!-- 解析 -->
            <div v-if="item.question?.explanation" class="mb-4">
              <div class="text-sm text-text-secondary mb-1">答案解析</div>
              <div class="p-3 bg-bg-card rounded-lg text-text-primary whitespace-pre-wrap">
                {{ item.question.explanation }}
              </div>
            </div>

            <!-- 操作按钮 -->
            <div class="flex items-center gap-3 pt-2">
              <button
                v-if="!item.isMastered"
                type="button"
                class="px-3 py-1.5 bg-success text-white text-sm rounded-lg hover:bg-success/90 transition-colors flex items-center gap-1"
                :disabled="operatingId === item.id"
                @click.stop="handleMarkMastered(item.id)"
              >
                <Check class="w-4 h-4" />
                <span>标记已掌握</span>
              </button>
              <button
                type="button"
                class="px-3 py-1.5 border border-border text-text-secondary text-sm rounded-lg hover:bg-bg-hover transition-colors flex items-center gap-1"
                :disabled="operatingId === item.id"
                @click.stop="handleDelete(item.id)"
              >
                <Trash2 class="w-4 h-4" />
                <span>删除</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 分页 -->
        <div v-if="total > limit" class="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            class="px-3 py-1.5 border border-border rounded-lg text-sm disabled:opacity-50"
            :disabled="page === 1"
            @click="changePage(page - 1)"
          >
            上一页
          </button>
          <span class="text-sm text-text-secondary">
            {{ page }} / {{ Math.ceil(total / limit) }}
          </span>
          <button
            type="button"
            class="px-3 py-1.5 border border-border rounded-lg text-sm disabled:opacity-50"
            :disabled="page >= Math.ceil(total / limit)"
            @click="changePage(page + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  Loader2,
  FileX,
  ChevronDown,
  Check,
  Trash2,
} from 'lucide-vue-next'
import {
  getWrongQuestions,
  getWrongQuestionStats,
  markAsReviewed,
  deleteWrongQuestion,
  type WrongQuestionStats,
} from '@/api/wrong-question'
import type { WrongQuestion } from '@/types/api'

const router = useRouter()

// 状态
const loading = ref(true)
const stats = ref<WrongQuestionStats | null>(null)
const wrongQuestions = ref<WrongQuestion[]>([])
const expandedIds = ref<string[]>([])
const operatingId = ref<string | null>(null)

// 分页
const page = ref(1)
const limit = ref(10)
const total = ref(0)

// 筛选
const filters = reactive({
  subjectId: '',
  isMastered: undefined as boolean | undefined,
})

// 方法
function goBack() {
  router.push('/')
}

function goToExam() {
  router.push('/exam')
}

function toggleExpand(id: string) {
  const index = expandedIds.value.indexOf(id)
  if (index > -1) {
    expandedIds.value.splice(index, 1)
  } else {
    expandedIds.value.push(id)
  }
}

async function loadStats() {
  try {
    const response = await getWrongQuestionStats()
    stats.value = response.data
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

async function loadWrongQuestions() {
  loading.value = true
  try {
    const response = await getWrongQuestions({
      page: page.value,
      limit: limit.value,
      subjectId: filters.subjectId || undefined,
      isMastered: filters.isMastered,
    })
    wrongQuestions.value = response.data.data
    total.value = response.data.total
  } catch (error) {
    console.error('加载错题失败:', error)
  } finally {
    loading.value = false
  }
}

function changePage(newPage: number) {
  page.value = newPage
  loadWrongQuestions()
}

async function handleMarkMastered(id: string) {
  if (operatingId.value) return
  
  operatingId.value = id
  try {
    await markAsReviewed(id)
    // 更新本地状态
    const item = wrongQuestions.value.find(q => q.id === id)
    if (item) {
      item.isMastered = true
    }
    // 重新加载统计
    loadStats()
  } catch (error) {
    console.error('标记失败:', error)
    alert('操作失败，请重试')
  } finally {
    operatingId.value = null
  }
}

async function handleDelete(id: string) {
  if (operatingId.value) return
  
  if (!confirm('确定要删除这条错题记录吗？')) return
  
  operatingId.value = id
  try {
    await deleteWrongQuestion(id)
    // 从列表中移除
    wrongQuestions.value = wrongQuestions.value.filter(q => q.id !== id)
    total.value--
    // 重新加载统计
    loadStats()
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败，请重试')
  } finally {
    operatingId.value = null
  }
}

onMounted(async () => {
  await Promise.all([loadStats(), loadWrongQuestions()])
})
</script>
