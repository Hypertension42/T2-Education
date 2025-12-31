<template>
  <div class="min-h-screen bg-bg-page">
    <!-- 顶部导航 -->
    <header class="bg-bg-card border-b border-border sticky top-0 z-20">
      <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <button
            type="button"
            class="p-2 hover:bg-bg-hover rounded-lg transition-colors"
            @click="goHome"
          >
            <Home class="w-5 h-5 text-text-secondary" />
          </button>
          <div>
            <h1 class="text-xl font-semibold text-text-primary">考试结果</h1>
            <p class="text-sm text-text-secondary">{{ examResult?.examSession?.name }}</p>
          </div>
        </div>
        
        <!-- 成绩概览 -->
        <div v-if="examResult" class="flex items-center gap-6">
          <div class="flex items-center gap-2">
            <Trophy class="w-5 h-5 text-warning" />
            <span class="text-2xl font-bold text-primary">{{ examResult.examSession.score }}</span>
            <span class="text-sm text-text-secondary">/ {{ examResult.examSession.totalScore }}</span>
          </div>
          <div class="hidden md:flex items-center gap-4 text-sm">
            <span class="text-success">✓ {{ examResult.examSession.correctCount }}</span>
            <span class="text-error">✗ {{ examResult.examSession.wrongCount }}</span>
            <span class="text-text-secondary">{{ formatTime(examResult.examSession.timeSpent) }}</span>
          </div>
        </div>
      </div>
    </header>

    <!-- 加载中 -->
    <div v-if="loading" class="flex items-center justify-center py-20">
      <Loader2 class="w-8 h-8 text-primary animate-spin" />
    </div>

    <!-- 主内容区：左右两栏 -->
    <main v-else-if="examResult" class="max-w-7xl mx-auto px-6 py-6">
      <div class="flex gap-6">
        <!-- 左侧：错题收录（固定） -->
        <aside class="w-80 flex-shrink-0">
          <div class="sticky top-24 space-y-4">
            <!-- 成绩卡片 -->
            <div class="bg-gradient-to-br from-primary to-info rounded-xl p-5 text-white">
              <div class="text-center">
                <div class="text-4xl font-bold mb-1">{{ examResult.examSession.score }}</div>
                <div class="text-white/70 text-sm mb-4">总分 {{ examResult.examSession.totalScore }} 分</div>
                
                <div class="flex justify-center gap-6 text-sm">
                  <div class="text-center">
                    <div class="text-lg font-bold text-green-300">{{ examResult.examSession.correctCount }}</div>
                    <div class="text-white/60 text-xs">答对</div>
                  </div>
                  <div class="text-center">
                    <div class="text-lg font-bold text-red-300">{{ examResult.examSession.wrongCount }}</div>
                    <div class="text-white/60 text-xs">答错</div>
                  </div>
                  <div class="text-center">
                    <div class="text-lg font-bold">{{ formatTime(examResult.examSession.timeSpent) }}</div>
                    <div class="text-white/60 text-xs">用时</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 错题收录 -->
            <div v-if="wrongAnswers.length > 0" class="bg-bg-card rounded-xl shadow-sm border border-border overflow-hidden">
              <div class="p-4 border-b border-border bg-error/5">
                <div class="flex items-center justify-between">
                  <h2 class="font-semibold text-text-primary flex items-center gap-2">
                    <AlertCircle class="w-4 h-4 text-error" />
                    错题收录（{{ wrongAnswers.length }}）
                  </h2>
                  <div class="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      class="text-primary hover:underline"
                      @click="selectAllWrong"
                    >
                      全选
                    </button>
                    <span class="text-text-secondary">|</span>
                    <button
                      type="button"
                      class="text-text-secondary hover:text-text-primary"
                      @click="selectedWrongIds = []"
                    >
                      取消
                    </button>
                  </div>
                </div>
              </div>

              <div class="max-h-[calc(100vh-400px)] overflow-y-auto">
                <div class="p-3 space-y-2">
                  <label
                    v-for="answer in wrongAnswers"
                    :key="answer.id"
                    class="flex items-start gap-2 p-2 rounded-lg border border-transparent hover:bg-bg-hover cursor-pointer transition-colors"
                    :class="{ 'bg-primary/5 border-primary/30': selectedWrongIds.includes(answer.id) }"
                    @click="scrollToAnswer(answer.id)"
                  >
                    <input
                      type="checkbox"
                      :checked="selectedWrongIds.includes(answer.id)"
                      :disabled="answer.addedToWrongBook"
                      class="mt-0.5 flex-shrink-0"
                      @click.stop
                      @change="toggleWrongSelection(answer.id)"
                    />
                    <div class="flex-1 min-w-0">
                      <div class="text-xs text-text-primary line-clamp-2">
                        <span class="font-medium">第{{ answer.sequence }}题</span>
                        <span class="text-text-secondary ml-1">{{ answer.question?.content?.slice(0, 40) }}...</span>
                      </div>
                      <div class="flex items-center gap-2 mt-1 text-xs">
                        <span class="text-error">{{ answer.userAnswer?.join('') || '未答' }}</span>
                        <span class="text-text-secondary">→</span>
                        <span class="text-success">{{ answer.question?.answer?.join('') }}</span>
                        <span v-if="answer.addedToWrongBook" class="text-info ml-auto">已收录</span>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div class="p-3 border-t border-border">
                <button
                  type="button"
                  class="w-full py-2 bg-warning text-white rounded-lg hover:bg-warning/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                  :disabled="selectedWrongIds.length === 0 || addingToWrongBook"
                  @click="handleAddToWrongBook"
                >
                  <Loader2 v-if="addingToWrongBook" class="w-4 h-4 animate-spin" />
                  <BookmarkPlus v-else class="w-4 h-4" />
                  <span>
                    {{ addingToWrongBook ? '添加中...' : `收录 ${selectedWrongIds.length} 题` }}
                  </span>
                </button>
              </div>
            </div>

            <!-- 无错题提示 -->
            <div v-else class="bg-bg-card rounded-xl p-6 shadow-sm border border-border text-center">
              <CheckCircle class="w-12 h-12 text-success mx-auto mb-3" />
              <h3 class="font-semibold text-text-primary mb-1">全部答对！</h3>
              <p class="text-sm text-text-secondary">太棒了，继续保持</p>
            </div>

            <!-- 操作按钮 -->
            <div class="flex gap-2">
              <button
                type="button"
                class="flex-1 py-2.5 border border-border rounded-lg text-text-secondary hover:bg-bg-hover transition-colors text-sm"
                @click="goHome"
              >
                返回首页
              </button>
              <button
                type="button"
                class="flex-1 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors text-sm"
                @click="goToExamSetup"
              >
                再来一次
              </button>
            </div>
          </div>
        </aside>

        <!-- 右侧：答题详情 -->
        <div class="flex-1 min-w-0">
          <div class="bg-bg-card rounded-xl shadow-sm border border-border">
            <div class="p-4 border-b border-border">
              <h2 class="font-semibold text-text-primary flex items-center gap-2">
                <FileText class="w-4 h-4 text-primary" />
                答题详情
              </h2>
            </div>

            <div class="p-4 space-y-4">
              <div
                v-for="answer in examResult.answers"
                :id="`answer-${answer.id}`"
                :key="answer.id"
                class="p-4 rounded-xl border transition-all"
                :class="answer.isCorrect ? 'border-success/30 bg-success/5' : 'border-error/30 bg-error/5'"
              >
                <!-- 题目头部 -->
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center gap-2">
                    <span
class="inline-flex items-center justify-center w-7 h-7 rounded-lg text-sm font-bold"
                      :class="answer.isCorrect ? 'bg-success/20 text-success' : 'bg-error/20 text-error'"
                    >
                      {{ answer.sequence }}
                    </span>
                    <span
                      class="px-2 py-0.5 text-xs rounded"
                      :class="answer.isCorrect ? 'bg-success/20 text-success' : 'bg-error/20 text-error'"
                    >
                      {{ answer.isCorrect ? '正确' : '错误' }}
                    </span>
                    <span class="text-xs text-text-secondary">
                      用时 {{ answer.timeSpent }}s
                    </span>
                  </div>
                  <span class="font-medium text-sm" :class="answer.isCorrect ? 'text-success' : 'text-error'">
                    {{ answer.score }}/{{ answer.maxScore }} 分
                  </span>
                </div>

                <!-- 题目内容 -->
                <div class="text-text-primary mb-4 whitespace-pre-wrap leading-relaxed">
                  {{ answer.question?.content }}
                </div>

                <!-- 选项 -->
                <div class="space-y-2 mb-4">
                  <div
                    v-for="(optionText, optionKey) in answer.question?.options"
                    :key="optionKey"
                    class="flex items-start gap-3 p-2 rounded-lg"
                    :class="getOptionBgClass(answer, optionKey)"
                  >
                    <span
                      class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-medium"
                      :class="getOptionClass(answer, optionKey)"
                    >
                      {{ optionKey }}
                    </span>
                    <span class="pt-0.5 text-sm" :class="getOptionTextClass(answer, optionKey)">
                      {{ optionText }}
                    </span>
                  </div>
                </div>

                <!-- 答案对比 -->
                <div v-if="!answer.isCorrect" class="flex items-center gap-4 text-sm mb-3 p-2 bg-bg-hover rounded-lg">
                  <span class="text-text-secondary">你的答案：</span>
                  <span class="text-error font-medium">{{ answer.userAnswer?.join(', ') || '未作答' }}</span>
                  <span class="text-text-secondary ml-4">正确答案：</span>
                  <span class="text-success font-medium">{{ answer.question?.answer?.join(', ') }}</span>
                </div>

                <!-- 答案解析 -->
                <div class="p-3 bg-info/5 border border-info/20 rounded-lg">
                  <div class="text-xs text-info font-medium mb-1 flex items-center gap-1">
                    <Lightbulb class="w-3 h-3" />
                    解析
                    <span v-if="isLoadingExplanation(answer.question?.id || '')" class="ml-2 text-text-secondary">
                      <Loader2 class="w-3 h-3 animate-spin inline" /> AI 生成中...
                    </span>
                  </div>
                  <div 
                    class="text-sm whitespace-pre-wrap" 
                    :class="getExplanation(answer) ? 'text-text-primary' : 'text-text-secondary italic'"
                  >
                    <template v-if="isLoadingExplanation(answer.question?.id || '')">
                      正在生成解析，请稍候...
                    </template>
                    <template v-else>
                      {{ getExplanation(answer) || '暂无解析' }}
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Home,
  Loader2,
  BookmarkPlus,
  Trophy,
  AlertCircle,
  CheckCircle,
  FileText,
  Lightbulb,
} from 'lucide-vue-next'
import { useExamStore } from '@/stores/modules/exam'
import type { ExamAnswer } from '@/api/exam'
import { getQuestionExplanation } from '@/api/exam'

const route = useRoute()
const router = useRouter()
const examStore = useExamStore()

// 状态
const loading = ref(true)
const addingToWrongBook = ref(false)
const selectedWrongIds = ref<string[]>([])

// 解析加载状态：questionId -> 'loading' | 'loaded' | 'error'
const explanationStatus = ref<Record<string, 'loading' | 'loaded' | 'error'>>({})
// 动态加载的解析内容
const loadedExplanations = ref<Record<string, string>>({})

// 计算属性
const examResult = computed(() => examStore.examResult)
const wrongAnswers = computed(() => {
  if (!examResult.value) return []
  return examResult.value.answers.filter(a => a.isCorrect === false)
})

// 方法
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}分${s}秒`
}

function goHome() {
  examStore.resetExam()
  router.push('/')
}

function goToExamSetup() {
  examStore.resetExam()
  router.push('/exam')
}

function selectAllWrong() {
  selectedWrongIds.value = wrongAnswers.value
    .filter(a => !a.addedToWrongBook)
    .map(a => a.id)
}

function toggleWrongSelection(id: string) {
  const index = selectedWrongIds.value.indexOf(id)
  if (index > -1) {
    selectedWrongIds.value.splice(index, 1)
  } else {
    selectedWrongIds.value.push(id)
  }
}

function getOptionClass(answer: ExamAnswer, optionKey: string): string {
  const isUserAnswer = answer.userAnswer?.includes(optionKey)
  const isCorrectAnswer = answer.question?.answer?.includes(optionKey)
  
  if (isCorrectAnswer) {
    return 'bg-success text-white'
  }
  if (isUserAnswer && !isCorrectAnswer) {
    return 'bg-error text-white'
  }
  return 'bg-bg-hover text-text-secondary'
}

function getOptionTextClass(answer: ExamAnswer, optionKey: string): string {
  const isUserAnswer = answer.userAnswer?.includes(optionKey)
  const isCorrectAnswer = answer.question?.answer?.includes(optionKey)
  
  if (isCorrectAnswer) {
    return 'text-success font-medium'
  }
  if (isUserAnswer && !isCorrectAnswer) {
    return 'text-error line-through'
  }
  return 'text-text-secondary'
}

function getOptionBgClass(answer: ExamAnswer, optionKey: string): string {
  const isUserAnswer = answer.userAnswer?.includes(optionKey)
  const isCorrectAnswer = answer.question?.answer?.includes(optionKey)
  
  if (isCorrectAnswer) {
    return 'bg-success/10'
  }
  if (isUserAnswer && !isCorrectAnswer) {
    return 'bg-error/10'
  }
  return ''
}

function scrollToAnswer(answerId: string) {
  const element = document.getElementById(`answer-${answerId}`)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    // 添加高亮效果
    element.classList.add('ring-2', 'ring-primary')
    setTimeout(() => {
      element.classList.remove('ring-2', 'ring-primary')
    }, 2000)
  }
}

async function handleAddToWrongBook() {
  if (selectedWrongIds.value.length === 0 || addingToWrongBook.value) return
  
  addingToWrongBook.value = true
  try {
    await examStore.addWrongQuestions(selectedWrongIds.value)
    selectedWrongIds.value = []
    alert('已成功添加到错题本')
  } catch (error) {
    console.error('添加到错题本失败:', error)
    alert('添加失败，请重试')
  } finally {
    addingToWrongBook.value = false
  }
}

// 获取题目解析（优先使用已有解析，否则加载）
function getExplanation(answer: ExamAnswer): string | null {
  const questionId = answer.question?.id
  if (!questionId) return null
  
  // 优先返回已加载的解析
  if (loadedExplanations.value[questionId]) {
    return loadedExplanations.value[questionId]
  }
  
  // 返回原有解析
  return answer.question?.explanation || null
}

// 检查是否正在加载解析
function isLoadingExplanation(questionId: string): boolean {
  return explanationStatus.value[questionId] === 'loading'
}

// 加载单个题目的解析
async function loadExplanation(questionId: string) {
  if (explanationStatus.value[questionId]) return // 已经在加载或已加载
  
  explanationStatus.value[questionId] = 'loading'
  try {
    const response = await getQuestionExplanation(questionId)
    if (response.data.explanation) {
      loadedExplanations.value[questionId] = response.data.explanation
      explanationStatus.value[questionId] = 'loaded'
    } else {
      explanationStatus.value[questionId] = 'error'
    }
  } catch (error) {
    console.error(`加载题目 ${questionId} 解析失败:`, error)
    explanationStatus.value[questionId] = 'error'
  }
}

// 逐个加载所有题目的解析
async function loadAllExplanations() {
  if (!examResult.value) return
  
  // 找出没有解析的题目
  const questionsNeedingExplanation = examResult.value.answers
    .filter(a => a.question && !a.question.explanation)
    .map(a => a.question!.id)
  
  if (questionsNeedingExplanation.length === 0) return
  
  // 逐个加载解析（串行执行，避免并发过高）
  for (const questionId of questionsNeedingExplanation) {
    await loadExplanation(questionId)
    // 添加小延迟，避免请求过于频繁
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

onMounted(async () => {
  const examId = route.params.id as string
  
  if (!examId) {
    router.replace('/')
    return
  }
  
  try {
    // 先加载考试结果（立即显示）
    await examStore.loadExamResult(examId)
    loading.value = false
    
    // 然后异步加载解析（不阻塞页面显示）
    loadAllExplanations()
  } catch (error) {
    console.error('加载考试结果失败:', error)
    router.replace('/')
    loading.value = false
  }
})
</script>
