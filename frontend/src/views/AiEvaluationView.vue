<template>
  <div class="min-h-screen bg-bg-page">
    <!-- 顶部导航 -->
    <header class="bg-bg-card border-b border-border sticky top-0 z-10">
      <div class="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
        <button
          type="button"
          class="p-2 hover:bg-bg-page rounded-lg transition-colors"
          @click="goBack"
        >
          <ArrowLeft class="w-5 h-5 text-text-secondary" />
        </button>
        <div class="flex items-center gap-3">
          <Brain class="w-6 h-6 text-info" />
          <h1 class="text-xl font-semibold text-text-primary">AI 智能评估</h1>
        </div>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-6 py-8">
      <!-- 加载状态 -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-20">
        <Loader2 class="w-12 h-12 text-info animate-spin mb-4" />
        <p class="text-text-secondary">加载中...</p>
      </div>

      <!-- 评估入口（无评估或查看新评估） -->
      <template v-else-if="!currentEvaluation || showNewEvaluation">
        <!-- 功能介绍 -->
        <div class="bg-gradient-to-br from-info to-primary rounded-2xl p-8 text-white mb-8">
          <div class="flex items-start gap-4">
            <div class="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Sparkles class="w-7 h-7" />
            </div>
            <div>
              <h2 class="text-2xl font-bold mb-2">AI 智能学习评估</h2>
              <p class="text-white/80 leading-relaxed">
                基于您的答题记录、错题情况和学习时间，AI 将为您生成个性化的学习评估报告，
                帮助您发现薄弱环节，提供针对性的学习建议。
              </p>
            </div>
          </div>
        </div>

        <!-- 评估费用和状态 -->
        <div class="bg-bg-card rounded-xl p-6 border border-border mb-6">
          <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <Coins class="w-5 h-5 text-warning" />
            评估费用
          </h3>
          
          <div v-if="checkResult" class="space-y-4">
            <div class="flex items-center justify-between p-4 bg-bg-page rounded-lg">
              <span class="text-text-secondary">本次评估消耗</span>
              <span class="text-2xl font-bold text-warning">{{ checkResult.cost }} 积分</span>
            </div>
            
            <div class="flex items-center justify-between p-4 bg-bg-page rounded-lg">
              <span class="text-text-secondary">当前积分余额</span>
              <span class="text-xl font-semibold text-text-primary">
                {{ checkResult.currentBalance ?? '-' }} 积分
              </span>
            </div>

            <div class="flex items-center justify-between p-4 bg-bg-page rounded-lg">
              <span class="text-text-secondary">已完成考试数</span>
              <span class="text-xl font-semibold text-text-primary">
                {{ checkResult.examCount }} 次
              </span>
            </div>

            <!-- 不可评估提示 -->
            <div
              v-if="!checkResult.canRequest && checkResult.reason"
              class="p-4 bg-error/10 border border-error/20 rounded-lg"
            >
              <div class="flex items-start gap-3">
                <AlertCircle class="w-5 h-5 text-error flex-shrink-0 mt-0.5" />
                <div>
                  <p class="text-error font-medium">无法进行评估</p>
                  <p class="text-text-secondary text-sm mt-1">{{ checkResult.reason }}</p>
                </div>
              </div>
            </div>

            <!-- 开始评估按钮 -->
            <button
              type="button"
              class="w-full py-4 bg-gradient-to-r from-info to-primary text-white rounded-xl font-semibold text-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              :disabled="!checkResult.canRequest || requesting"
              @click="startEvaluation"
            >
              <Loader2 v-if="requesting" class="w-5 h-5 animate-spin" />
              <Brain v-else class="w-5 h-5" />
              {{ requesting ? '正在提交...' : '开始 AI 评估' }}
            </button>
          </div>
        </div>

        <!-- 评估包含内容 -->
        <div class="bg-bg-card rounded-xl p-6 border border-border">
          <h3 class="text-lg font-semibold text-text-primary mb-4">评估报告包含</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex items-start gap-3 p-4 bg-bg-page rounded-lg">
              <div class="w-10 h-10 bg-success/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <TrendingUp class="w-5 h-5 text-success" />
              </div>
              <div>
                <p class="font-medium text-text-primary">学习概况分析</p>
                <p class="text-sm text-text-secondary">答题量、正确率、学习时长统计</p>
              </div>
            </div>
            <div class="flex items-start gap-3 p-4 bg-bg-page rounded-lg">
              <div class="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Target class="w-5 h-5 text-warning" />
              </div>
              <div>
                <p class="font-medium text-text-primary">薄弱点识别</p>
                <p class="text-sm text-text-secondary">科目和难度维度的问题诊断</p>
              </div>
            </div>
            <div class="flex items-start gap-3 p-4 bg-bg-page rounded-lg">
              <div class="w-10 h-10 bg-info/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock class="w-5 h-5 text-info" />
              </div>
              <div>
                <p class="font-medium text-text-primary">时间效率分析</p>
                <p class="text-sm text-text-secondary">答题速度和学习习惯分析</p>
              </div>
            </div>
            <div class="flex items-start gap-3 p-4 bg-bg-page rounded-lg">
              <div class="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Lightbulb class="w-5 h-5 text-primary" />
              </div>
              <div>
                <p class="font-medium text-text-primary">个性化建议</p>
                <p class="text-sm text-text-secondary">针对性学习计划和改进建议</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 历史评估 -->
        <div v-if="evaluationHistory.length > 0" class="mt-8">
          <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <History class="w-5 h-5 text-text-secondary" />
            历史评估
          </h3>
          <div class="space-y-3">
            <div
              v-for="item in evaluationHistory"
              :key="item.id"
              class="bg-bg-card rounded-xl p-4 border border-border hover:border-info/30 transition-colors cursor-pointer"
              @click="viewEvaluation(item)"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <div
                    class="w-10 h-10 rounded-lg flex items-center justify-center"
                    :class="getStatusBgClass(item.status)"
                  >
                    <component :is="getStatusIcon(item.status)" class="w-5 h-5" :class="getStatusIconClass(item.status)" />
                  </div>
                  <div>
                    <p class="font-medium text-text-primary">
                      {{ formatDate(item.createdAt) }}
                    </p>
                    <p class="text-sm text-text-secondary">
                      {{ getStatusText(item.status) }}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-4">
                  <div v-if="item.reportData" class="text-right">
                    <p class="text-lg font-semibold text-text-primary">
                      {{ item.reportData.knowledgeMasteryScore }}分
                    </p>
                    <p class="text-xs text-text-secondary">掌握度</p>
                  </div>
                  <ChevronRight class="w-5 h-5 text-text-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 处理中状态 -->
      <template v-else-if="currentEvaluation && (currentEvaluation.status === 'pending' || currentEvaluation.status === 'processing')">
        <div class="flex flex-col items-center justify-center py-20">
          <div class="w-24 h-24 bg-info/10 rounded-full flex items-center justify-center mb-6">
            <Loader2 class="w-12 h-12 text-info animate-spin" />
          </div>
          <h2 class="text-2xl font-bold text-text-primary mb-2">AI 正在分析中</h2>
          <p class="text-text-secondary text-center max-w-md mb-8">
            正在分析您的学习数据，生成个性化评估报告，请稍候...
          </p>
          <div class="flex items-center gap-2 text-sm text-text-secondary">
            <Clock class="w-4 h-4" />
            预计需要 10-30 秒
          </div>
        </div>
      </template>

      <!-- 评估失败 -->
      <template v-else-if="currentEvaluation && currentEvaluation.status === 'failed'">
        <div class="flex flex-col items-center justify-center py-20">
          <div class="w-24 h-24 bg-error/10 rounded-full flex items-center justify-center mb-6">
            <AlertCircle class="w-12 h-12 text-error" />
          </div>
          <h2 class="text-2xl font-bold text-text-primary mb-2">评估失败</h2>
          <p class="text-text-secondary text-center max-w-md mb-8">
            {{ currentEvaluation.errorMessage || '评估过程中发生错误，请稍后重试' }}
          </p>
          <button
            type="button"
            class="px-6 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
            @click="showNewEvaluation = true"
          >
            重新评估
          </button>
        </div>
      </template>

      <!-- 评估报告 -->
      <template v-else-if="currentEvaluation && currentEvaluation.status === 'completed' && currentEvaluation.reportData">
        <EvaluationReport
          :report="currentEvaluation.reportData"
          :created-at="currentEvaluation.createdAt"
          @new-evaluation="showNewEvaluation = true"
        />
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  Brain,
  Sparkles,
  Coins,
  AlertCircle,
  TrendingUp,
  Target,
  Clock,
  Lightbulb,
  History,
  ChevronRight,
  Loader2,
  CheckCircle,
  XCircle,
} from 'lucide-vue-next'
import {
  checkAiEvaluation,
  requestAiEvaluation,
  getAiEvaluations,
  getAiEvaluationById,
  type AiEvaluation,
  type EvaluationCheckResult,
  type EvaluationStatus,
} from '@/api/ai-evaluation'
import EvaluationReport from '@/components/ai/EvaluationReport.vue'

const router = useRouter()

const loading = ref(true)
const requesting = ref(false)
const showNewEvaluation = ref(false)
const checkResult = ref<EvaluationCheckResult | null>(null)
const currentEvaluation = ref<AiEvaluation | null>(null)
const evaluationHistory = ref<AiEvaluation[]>([])

let pollingTimer: ReturnType<typeof setInterval> | null = null

const goBack = () => {
  router.push('/')
}

const loadCheckResult = async () => {
  try {
    const res = await checkAiEvaluation()
    checkResult.value = res.data
  } catch (error) {
    console.error('Failed to check evaluation:', error)
  }
}

const loadEvaluationHistory = async () => {
  try {
    const res = await getAiEvaluations({ page: 1, limit: 10 })
    evaluationHistory.value = res.data.list
    
    // 检查是否有进行中的评估
    const pendingEvaluation = res.data.list.find(
      (e) => e.status === 'pending' || e.status === 'processing'
    )
    if (pendingEvaluation) {
      currentEvaluation.value = pendingEvaluation
      startPolling(pendingEvaluation.id)
    } else if (res.data.list.length > 0 && res.data.list[0]?.status === 'completed') {
      // 显示最近完成的评估
      currentEvaluation.value = res.data.list[0] ?? null
    }
  } catch (error) {
    console.error('Failed to load evaluation history:', error)
  }
}

const startEvaluation = async () => {
  if (!checkResult.value?.canRequest || requesting.value) return

  requesting.value = true
  try {
    const res = await requestAiEvaluation()
    currentEvaluation.value = {
      id: res.data.evaluationId,
      status: res.data.status,
      pointsCost: res.data.pointsCost,
    } as AiEvaluation
    showNewEvaluation.value = false
    startPolling(res.data.evaluationId)
  } catch (error) {
    console.error('Failed to request evaluation:', error)
    alert('评估请求失败，请稍后重试')
  } finally {
    requesting.value = false
  }
}

const startPolling = (evaluationId: string) => {
  stopPolling()
  pollingTimer = setInterval(async () => {
    try {
      const res = await getAiEvaluationById(evaluationId)
      currentEvaluation.value = res.data
      
      if (res.data.status === 'completed' || res.data.status === 'failed') {
        stopPolling()
        // 刷新检查结果和历史
        await loadCheckResult()
        await loadEvaluationHistory()
      }
    } catch (error) {
      console.error('Failed to poll evaluation:', error)
    }
  }, 2000)
}

const stopPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
}

const viewEvaluation = (evaluation: AiEvaluation) => {
  currentEvaluation.value = evaluation
  showNewEvaluation.value = false
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getStatusText = (status: EvaluationStatus) => {
  const map: Record<EvaluationStatus, string> = {
    pending: '等待处理',
    processing: '分析中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status]
}

const getStatusIcon = (status: EvaluationStatus) => {
  const map: Record<EvaluationStatus, typeof CheckCircle> = {
    pending: Loader2,
    processing: Loader2,
    completed: CheckCircle,
    failed: XCircle,
  }
  return map[status]
}

const getStatusBgClass = (status: EvaluationStatus) => {
  const map: Record<EvaluationStatus, string> = {
    pending: 'bg-warning/10',
    processing: 'bg-info/10',
    completed: 'bg-success/10',
    failed: 'bg-error/10',
  }
  return map[status]
}

const getStatusIconClass = (status: EvaluationStatus) => {
  const map: Record<EvaluationStatus, string> = {
    pending: 'text-warning animate-spin',
    processing: 'text-info animate-spin',
    completed: 'text-success',
    failed: 'text-error',
  }
  return map[status]
}

onMounted(async () => {
  loading.value = true
  await Promise.all([loadCheckResult(), loadEvaluationHistory()])
  loading.value = false
})

onUnmounted(() => {
  stopPolling()
})
</script>
