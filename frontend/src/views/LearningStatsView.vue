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
            <h1 class="text-xl font-semibold text-text-primary">学习统计</h1>
            <p class="text-sm text-text-secondary">查看你的学习数据和进度</p>
          </div>
        </div>
      </div>
    </header>

    <!-- 加载中 -->
    <div v-if="loading" class="flex items-center justify-center py-20">
      <Loader2 class="w-8 h-8 text-primary animate-spin" />
    </div>

    <!-- 主内容区 -->
    <main v-else class="max-w-7xl mx-auto px-6 py-6 space-y-6">
      <!-- 概览卡片 -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div class="bg-bg-card rounded-xl p-5 border border-border">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText class="w-5 h-5 text-primary" />
            </div>
          </div>
          <div class="text-2xl font-bold text-text-primary">{{ stats?.overview.totalExams || 0 }}</div>
          <div class="text-sm text-text-secondary">完成考试</div>
        </div>

        <div class="bg-bg-card rounded-xl p-5 border border-border">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center">
              <HelpCircle class="w-5 h-5 text-info" />
            </div>
          </div>
          <div class="text-2xl font-bold text-text-primary">{{ stats?.overview.totalQuestions || 0 }}</div>
          <div class="text-sm text-text-secondary">答题总数</div>
        </div>

        <div class="bg-bg-card rounded-xl p-5 border border-border">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle class="w-5 h-5 text-success" />
            </div>
          </div>
          <div class="text-2xl font-bold text-success">{{ stats?.overview.correctQuestions || 0 }}</div>
          <div class="text-sm text-text-secondary">答对题数</div>
        </div>

        <div class="bg-bg-card rounded-xl p-5 border border-border">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
              <Target class="w-5 h-5 text-warning" />
            </div>
          </div>
          <div class="text-2xl font-bold" :class="getAccuracyColor(stats?.overview.accuracy || 0)">
            {{ stats?.overview.accuracy || 0 }}%
          </div>
          <div class="text-sm text-text-secondary">正确率</div>
        </div>

        <div class="bg-bg-card rounded-xl p-5 border border-border">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
              <Clock class="w-5 h-5 text-purple-500" />
            </div>
          </div>
          <div class="text-2xl font-bold text-text-primary">{{ formatDuration(stats?.overview.totalTimeSpent || 0) }}</div>
          <div class="text-sm text-text-secondary">学习时长</div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 最近7天统计 -->
        <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
          <div class="p-4 border-b border-border">
            <h2 class="font-semibold text-text-primary flex items-center gap-2">
              <TrendingUp class="w-4 h-4 text-primary" />
              最近7天学习趋势
            </h2>
          </div>
          <div class="p-4">
            <div v-if="stats?.dailyStats.length === 0" class="text-center py-8 text-text-secondary">
              暂无数据
            </div>
            <div v-else class="space-y-3">
              <div
                v-for="day in stats?.dailyStats"
                :key="day.date"
                class="flex items-center gap-4"
              >
                <div class="w-20 text-sm text-text-secondary">{{ formatDate(day.date) }}</div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-1">
                    <div
                      class="h-4 bg-success/20 rounded"
                      :style="{ width: `${(day.correctCount / Math.max(day.totalQuestions, 1)) * 100}%` }"
                    ></div>
                    <div
                      class="h-4 bg-error/20 rounded"
                      :style="{ width: `${(day.wrongCount / Math.max(day.totalQuestions, 1)) * 100}%` }"
                    ></div>
                  </div>
                </div>
                <div class="text-sm">
                  <span class="text-success">{{ day.correctCount }}</span>
                  <span class="text-text-secondary">/</span>
                  <span class="text-text-primary">{{ day.totalQuestions }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 按难度统计 -->
        <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
          <div class="p-4 border-b border-border">
            <h2 class="font-semibold text-text-primary flex items-center gap-2">
              <BarChart3 class="w-4 h-4 text-primary" />
              难度分布
            </h2>
          </div>
          <div class="p-4">
            <div v-if="stats?.difficultyStats.length === 0" class="text-center py-8 text-text-secondary">
              暂无数据
            </div>
            <div v-else class="space-y-4">
              <div
                v-for="diff in stats?.difficultyStats"
                :key="diff.difficulty"
                class="space-y-2"
              >
                <div class="flex items-center justify-between text-sm">
                  <span class="flex items-center gap-2">
                    <span
                      class="w-3 h-3 rounded-full"
                      :class="getDifficultyBgClass(diff.difficulty)"
                    ></span>
                    {{ getDifficultyLabel(diff.difficulty) }}
                  </span>
                  <span class="text-text-secondary">
                    {{ diff.correctCount }}/{{ diff.totalQuestions }} ({{ diff.accuracy }}%)
                  </span>
                </div>
                <div class="h-2 bg-bg-hover rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="getDifficultyBarClass(diff.difficulty)"
                    :style="{ width: `${diff.accuracy}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 科目统计 -->
      <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
        <div class="p-4 border-b border-border">
          <h2 class="font-semibold text-text-primary flex items-center gap-2">
            <BookOpen class="w-4 h-4 text-primary" />
            科目统计
          </h2>
        </div>
        <div class="p-4">
          <div v-if="stats?.subjectStats.length === 0" class="text-center py-8 text-text-secondary">
            暂无数据
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="text-left text-sm text-text-secondary border-b border-border">
                  <th class="pb-3 font-medium">科目</th>
                  <th class="pb-3 font-medium text-center">答题数</th>
                  <th class="pb-3 font-medium text-center">正确数</th>
                  <th class="pb-3 font-medium text-center">正确率</th>
                  <th class="pb-3 font-medium text-center">用时</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="subject in stats?.subjectStats"
                  :key="subject.subjectId"
                  class="border-b border-border last:border-0"
                >
                  <td class="py-3 font-medium text-text-primary">{{ subject.subjectName }}</td>
                  <td class="py-3 text-center text-text-secondary">{{ subject.totalQuestions }}</td>
                  <td class="py-3 text-center text-success">{{ subject.correctCount }}</td>
                  <td class="py-3 text-center">
                    <span
                      class="px-2 py-0.5 rounded text-xs font-medium"
                      :class="getAccuracyBadgeClass(subject.accuracy)"
                    >
                      {{ subject.accuracy }}%
                    </span>
                  </td>
                  <td class="py-3 text-center text-text-secondary">{{ formatDuration(subject.totalTime) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 最近考试记录 -->
      <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
        <div class="p-4 border-b border-border flex items-center justify-between">
          <h2 class="font-semibold text-text-primary flex items-center gap-2">
            <History class="w-4 h-4 text-primary" />
            最近考试记录
          </h2>
          <router-link
            to="/exam"
            class="text-sm text-primary hover:underline flex items-center gap-1"
          >
            开始新考试
            <ChevronRight class="w-4 h-4" />
          </router-link>
        </div>
        <div class="p-4">
          <div v-if="stats?.recentExams.length === 0" class="text-center py-8 text-text-secondary">
            暂无考试记录
          </div>
          <div v-else class="space-y-3">
            <router-link
              v-for="exam in stats?.recentExams"
              :key="exam.id"
              :to="`/exam/result/${exam.id}`"
              class="block p-4 bg-bg-hover rounded-lg hover:bg-bg-page transition-colors"
            >
              <div class="flex items-center justify-between mb-2">
                <div class="font-medium text-text-primary">{{ exam.name }}</div>
                <div class="text-sm text-text-secondary">{{ formatDateTime(exam.completedAt) }}</div>
              </div>
              <div class="flex items-center gap-4 text-sm">
                <span class="text-primary font-medium">{{ exam.score }}/{{ exam.totalScore }}分</span>
                <span class="text-success">✓ {{ exam.correctCount }}</span>
                <span class="text-error">✗ {{ exam.wrongCount }}</span>
                <span
                  class="px-2 py-0.5 rounded text-xs font-medium"
                  :class="getAccuracyBadgeClass(exam.accuracy)"
                >
                  {{ exam.accuracy }}%
                </span>
                <span class="text-text-secondary">{{ formatDuration(exam.timeSpent) }}</span>
              </div>
            </router-link>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Home,
  Loader2,
  FileText,
  HelpCircle,
  CheckCircle,
  Target,
  Clock,
  TrendingUp,
  BarChart3,
  BookOpen,
  History,
  ChevronRight,
} from 'lucide-vue-next'
import { getLearningStats, type LearningStatsResponse } from '@/api/exam'

const router = useRouter()

// 状态
const loading = ref(true)
const stats = ref<LearningStatsResponse | null>(null)

// 方法
function goHome() {
  router.push('/')
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0) {
    return `${hours}时${minutes}分`
  }
  return `${minutes}分钟`
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

function getAccuracyColor(accuracy: number): string {
  if (accuracy >= 80) return 'text-success'
  if (accuracy >= 60) return 'text-warning'
  return 'text-error'
}

function getAccuracyBadgeClass(accuracy: number): string {
  if (accuracy >= 80) return 'bg-success/20 text-success'
  if (accuracy >= 60) return 'bg-warning/20 text-warning'
  return 'bg-error/20 text-error'
}

function getDifficultyLabel(difficulty: string): string {
  const labels: Record<string, string> = {
    easy: '简单',
    medium: '中等',
    hard: '困难',
  }
  return labels[difficulty] || difficulty
}

function getDifficultyBgClass(difficulty: string): string {
  const classes: Record<string, string> = {
    easy: 'bg-success',
    medium: 'bg-warning',
    hard: 'bg-error',
  }
  return classes[difficulty] || 'bg-gray-400'
}

function getDifficultyBarClass(difficulty: string): string {
  const classes: Record<string, string> = {
    easy: 'bg-success',
    medium: 'bg-warning',
    hard: 'bg-error',
  }
  return classes[difficulty] || 'bg-gray-400'
}

// 加载数据
onMounted(async () => {
  try {
    const response = await getLearningStats()
    stats.value = response.data
  } catch (error) {
    console.error('加载学习统计失败:', error)
  } finally {
    loading.value = false
  }
})
</script>
