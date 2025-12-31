<template>
  <div class="space-y-6">
    <!-- 报告头部 -->
    <div class="bg-gradient-to-br from-info to-primary rounded-2xl p-8 text-white">
      <div class="flex items-start justify-between mb-6">
        <div>
          <h2 class="text-2xl font-bold mb-2">AI 学习评估报告</h2>
          <p class="text-white/70 text-sm">生成时间：{{ formatDate(createdAt) }}</p>
        </div>
        <button
          type="button"
          class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
          @click="$emit('newEvaluation')"
        >
          重新评估
        </button>
      </div>
      
      <!-- 总体评价 -->
      <div class="bg-white/10 rounded-xl p-6">
        <p class="text-lg leading-relaxed">{{ report.overallAssessment }}</p>
      </div>
    </div>

    <!-- 核心指标 -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-bg-card rounded-xl p-5 border border-border text-center">
        <div class="text-3xl font-bold text-primary mb-1">
          {{ report.knowledgeMasteryScore }}
        </div>
        <div class="text-sm text-text-secondary">知识掌握度</div>
      </div>
      <div class="bg-bg-card rounded-xl p-5 border border-border text-center">
        <div class="text-3xl font-bold text-info mb-1">
          {{ report.studyEfficiencyScore }}
        </div>
        <div class="text-sm text-text-secondary">学习效率</div>
      </div>
      <div class="bg-bg-card rounded-xl p-5 border border-border text-center">
        <div class="text-3xl font-bold text-success mb-1">
          {{ report.learningOverview.accuracy }}%
        </div>
        <div class="text-sm text-text-secondary">正确率</div>
      </div>
      <div class="bg-bg-card rounded-xl p-5 border border-border text-center">
        <div class="text-3xl font-bold text-warning mb-1">
          {{ report.learningOverview.totalQuestions }}
        </div>
        <div class="text-sm text-text-secondary">答题总数</div>
      </div>
    </div>

    <!-- 学习概况 -->
    <div class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <BarChart3 class="w-5 h-5 text-info" />
        学习概况
      </h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="p-4 bg-bg-page rounded-lg">
          <div class="text-2xl font-bold text-text-primary">
            {{ report.learningOverview.totalExams }}
          </div>
          <div class="text-sm text-text-secondary">完成考试</div>
        </div>
        <div class="p-4 bg-bg-page rounded-lg">
          <div class="text-2xl font-bold text-text-primary">
            {{ report.learningOverview.correctQuestions }}
          </div>
          <div class="text-sm text-text-secondary">答对题目</div>
        </div>
        <div class="p-4 bg-bg-page rounded-lg">
          <div class="text-2xl font-bold text-text-primary">
            {{ formatTime(report.learningOverview.totalTimeSpent) }}
          </div>
          <div class="text-sm text-text-secondary">累计学习</div>
        </div>
        <div class="p-4 bg-bg-page rounded-lg">
          <div class="text-2xl font-bold text-text-primary">
            {{ report.learningOverview.studyDays }}
          </div>
          <div class="text-sm text-text-secondary">学习天数</div>
        </div>
      </div>
    </div>

    <!-- 优势与薄弱领域 -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- 优势领域 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
          <TrendingUp class="w-5 h-5 text-success" />
          优势领域
        </h3>
        <div class="space-y-2">
          <div
            v-for="(area, index) in report.strengthAreas"
            :key="index"
            class="flex items-center gap-3 p-3 bg-success/5 border border-success/20 rounded-lg"
          >
            <CheckCircle class="w-5 h-5 text-success flex-shrink-0" />
            <span class="text-text-primary">{{ area }}</span>
          </div>
          <div v-if="report.strengthAreas.length === 0" class="text-text-secondary text-center py-4">
            暂无数据
          </div>
        </div>
      </div>

      <!-- 薄弱领域 -->
      <div class="bg-bg-card rounded-xl p-6 border border-border">
        <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
          <TrendingDown class="w-5 h-5 text-error" />
          薄弱领域
        </h3>
        <div class="space-y-2">
          <div
            v-for="(area, index) in report.weaknessAreas"
            :key="index"
            class="flex items-center gap-3 p-3 bg-error/5 border border-error/20 rounded-lg"
          >
            <AlertCircle class="w-5 h-5 text-error flex-shrink-0" />
            <span class="text-text-primary">{{ area }}</span>
          </div>
          <div v-if="report.weaknessAreas.length === 0" class="text-text-secondary text-center py-4">
            暂无明显薄弱点
          </div>
        </div>
      </div>
    </div>

    <!-- 各科目表现 -->
    <div v-if="report.subjectAnalysis.length > 0" class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <BookOpen class="w-5 h-5 text-primary" />
        各科目表现
      </h3>
      <div class="space-y-4">
        <div
          v-for="subject in report.subjectAnalysis"
          :key="subject.subjectId"
          class="p-4 bg-bg-page rounded-lg"
        >
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-3">
              <span class="font-medium text-text-primary">{{ subject.subjectName }}</span>
              <span
                class="px-2 py-0.5 text-xs rounded-full"
                :class="getMasteryLevelClass(subject.masteryLevel)"
              >
                {{ getMasteryLevelText(subject.masteryLevel) }}
              </span>
            </div>
            <span class="text-lg font-semibold" :class="getAccuracyColor(subject.accuracy)">
              {{ subject.accuracy }}%
            </span>
          </div>
          <div class="w-full bg-border rounded-full h-2 mb-2">
            <div
              class="h-2 rounded-full transition-all"
              :class="getAccuracyBarColor(subject.accuracy)"
              :style="{ width: `${subject.accuracy}%` }"
            ></div>
          </div>
          <div class="flex items-center justify-between text-sm text-text-secondary">
            <span>答题 {{ subject.totalQuestions }} 道，正确 {{ subject.correctCount }} 道</span>
            <span>平均用时 {{ subject.avgTimePerQuestion }}秒/题</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 难度分析 -->
    <div v-if="report.difficultyAnalysis.length > 0" class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <Target class="w-5 h-5 text-warning" />
        难度分析
      </h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          v-for="diff in sortedDifficultyAnalysis"
          :key="diff.difficulty"
          class="p-4 bg-bg-page rounded-lg"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="font-medium text-text-primary">
              {{ getDifficultyText(diff.difficulty) }}
            </span>
            <span
              class="text-lg font-semibold"
              :class="getAccuracyColor(diff.accuracy)"
            >
              {{ diff.accuracy }}%
            </span>
          </div>
          <div class="w-full bg-border rounded-full h-2 mb-2">
            <div
              class="h-2 rounded-full transition-all"
              :class="getAccuracyBarColor(diff.accuracy)"
              :style="{ width: `${diff.accuracy}%` }"
            ></div>
          </div>
          <div class="text-sm text-text-secondary">
            答题 {{ diff.totalQuestions }} 道 · 平均 {{ diff.avgTime }}秒
          </div>
        </div>
      </div>
    </div>

    <!-- 错题分析 -->
    <div v-if="report.wrongQuestionAnalysis.totalWrongCount > 0" class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <FileX class="w-5 h-5 text-error" />
        错题分析
      </h3>
      <div class="p-4 bg-error/5 border border-error/20 rounded-lg mb-4">
        <div class="flex items-center gap-3">
          <AlertCircle class="w-6 h-6 text-error" />
          <div>
            <p class="font-medium text-text-primary">
              您有 {{ report.wrongQuestionAnalysis.totalWrongCount }} 道错题待复习
            </p>
            <p class="text-sm text-text-secondary">建议定期回顾错题本，巩固薄弱知识点</p>
          </div>
        </div>
      </div>
      <div v-if="report.wrongQuestionAnalysis.frequentWrongSubjects.length > 0" class="space-y-2">
        <p class="text-sm text-text-secondary mb-2">错题科目分布：</p>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="subject in report.wrongQuestionAnalysis.frequentWrongSubjects"
            :key="subject.subjectId"
            class="px-3 py-1 bg-bg-page rounded-full text-sm"
          >
            {{ subject.subjectName }}
            <span class="text-error font-medium">({{ subject.wrongCount }})</span>
          </span>
        </div>
      </div>
    </div>

    <!-- 改进建议 -->
    <div class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <Lightbulb class="w-5 h-5 text-warning" />
        改进建议
      </h3>
      <div class="space-y-3">
        <div
          v-for="(suggestion, index) in report.improvementSuggestions"
          :key="index"
          class="flex items-start gap-3 p-4 bg-warning/5 border border-warning/20 rounded-lg"
        >
          <span class="w-6 h-6 bg-warning text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
            {{ index + 1 }}
          </span>
          <p class="text-text-primary">{{ suggestion }}</p>
        </div>
      </div>
    </div>

    <!-- 学习计划 -->
    <div class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
        <Calendar class="w-5 h-5 text-info" />
        学习计划建议
      </h3>
      <div class="p-4 bg-info/5 border border-info/20 rounded-lg">
        <p class="text-text-primary leading-relaxed">{{ report.studyPlan }}</p>
      </div>
    </div>

    <!-- 鼓励话语 -->
    <div class="bg-gradient-to-r from-primary/10 to-info/10 rounded-xl p-6 border border-primary/20">
      <div class="flex items-start gap-4">
        <div class="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0">
          <Sparkles class="w-6 h-6 text-primary" />
        </div>
        <div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">加油！</h3>
          <p class="text-text-secondary leading-relaxed">{{ report.encouragement }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Target,
  FileX,
  Lightbulb,
  Calendar,
  Sparkles,
} from 'lucide-vue-next'
import type { EvaluationReport, MasteryLevel } from '@/api/ai-evaluation'

const props = defineProps<{
  report: EvaluationReport
  createdAt: string
}>()

defineEmits<{
  newEvaluation: []
}>()

const sortedDifficultyAnalysis = computed(() => {
  const order = { easy: 1, medium: 2, hard: 3 }
  return [...props.report.difficultyAnalysis].sort(
    (a, b) => (order[a.difficulty as keyof typeof order] || 0) - (order[b.difficulty as keyof typeof order] || 0)
  )
})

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

const formatTime = (seconds: number) => {
  if (seconds < 60) return `${seconds}秒`
  if (seconds < 3600) return `${Math.round(seconds / 60)}分钟`
  return `${Math.round(seconds / 3600)}小时`
}

const getMasteryLevelText = (level: MasteryLevel) => {
  const map: Record<MasteryLevel, string> = {
    excellent: '优秀',
    good: '良好',
    average: '一般',
    weak: '薄弱',
    critical: '待加强',
  }
  return map[level]
}

const getMasteryLevelClass = (level: MasteryLevel) => {
  const map: Record<MasteryLevel, string> = {
    excellent: 'bg-success/10 text-success',
    good: 'bg-info/10 text-info',
    average: 'bg-warning/10 text-warning',
    weak: 'bg-orange-500/10 text-orange-500',
    critical: 'bg-error/10 text-error',
  }
  return map[level]
}

const getDifficultyText = (difficulty: string) => {
  const map: Record<string, string> = {
    easy: '简单题',
    medium: '中等题',
    hard: '困难题',
  }
  return map[difficulty] || difficulty
}

const getAccuracyColor = (accuracy: number) => {
  if (accuracy >= 80) return 'text-success'
  if (accuracy >= 60) return 'text-warning'
  return 'text-error'
}

const getAccuracyBarColor = (accuracy: number) => {
  if (accuracy >= 80) return 'bg-success'
  if (accuracy >= 60) return 'bg-warning'
  return 'bg-error'
}
</script>
