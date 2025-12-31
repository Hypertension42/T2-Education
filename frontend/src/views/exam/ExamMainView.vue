<template>
  <div class="h-screen flex bg-bg-page overflow-hidden fixed inset-0">
    <!-- 左侧配置栏 - 加宽 -->
    <aside class="w-96 bg-bg-card border-r border-border flex flex-col flex-shrink-0">
      <!-- 标题和统计 -->
      <div class="p-4 border-b border-border flex items-center justify-between">
        <h1 class="text-lg font-semibold text-text-primary flex items-center gap-2">
          <FileText class="w-5 h-5 text-primary" />
          在线答题
        </h1>
        <!-- 实时题目统计 -->
        <div class="text-right">
          <div class="text-xl font-bold text-primary">{{ totalSelectedQuestions }}</div>
          <div class="text-xs text-text-secondary">已选题目</div>
        </div>
      </div>

      <!-- 模式切换：做新题 / 做错题 -->
      <div class="p-3 border-b border-border">
        <div class="flex rounded-lg bg-bg-hover p-1">
          <button
            type="button"
            class="flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2"
            :class="examMode === 'new' ? 'bg-bg-card text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'"
            :disabled="isExamStarted"
            @click="switchExamMode('new')"
          >
            <BookOpen class="w-4 h-4" />
            做新题
          </button>
          <button
            type="button"
            class="flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2"
            :class="examMode === 'wrong' ? 'bg-bg-card text-error shadow-sm' : 'text-text-secondary hover:text-text-primary'"
            :disabled="isExamStarted"
            @click="switchExamMode('wrong')"
          >
            <AlertCircle class="w-4 h-4" />
            做错题
            <span v-if="wrongQuestionStats?.totalWrongCount" class="px-1.5 py-0.5 text-xs rounded-full bg-error/10 text-error">
              {{ wrongQuestionStats.totalWrongCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- 科目配置列表 -->
      <div class="flex-1 overflow-auto">
        <!-- 做新题模式 - 显示题库科目 -->
        <div v-if="examMode === 'new'" class="p-3 space-y-2">
          <div
            v-for="subject in subjects"
            :key="subject.id"
            class="rounded-lg border transition-all"
            :class="[
              subjectConfigs[subject.id]?.enabled
                ? 'border-primary bg-primary/5'
                : 'border-border bg-bg-card',
              isExamStarted ? 'opacity-60' : ''
            ]"
          >
            <!-- 科目头部 -->
            <div 
              class="flex items-center gap-3 p-3 cursor-pointer"
              :class="isExamStarted ? 'cursor-not-allowed' : ''"
              @click="!isExamStarted && toggleSubjectConfig(subject.id)"
            >
              <input
                type="checkbox"
                :checked="subjectConfigs[subject.id]?.enabled"
                :disabled="isExamStarted"
                class="w-4 h-4 rounded border-border text-primary focus:ring-primary/50"
                @click.stop
                @change="toggleSubjectConfig(subject.id)"
              />
              <div class="flex-1 min-w-0">
                <div class="text-sm font-medium text-text-primary">{{ subject.name }}</div>
                <div class="text-xs text-text-secondary">
                  共 {{ subject.questionCount }} 题
                  <span v-if="subjectStatsMap[subject.id]" class="ml-2">
                    (简{{ subjectStatsMap[subject.id]?.difficultyStats.easy || 0 }} / 
                    中{{ subjectStatsMap[subject.id]?.difficultyStats.medium || 0 }} / 
                    难{{ subjectStatsMap[subject.id]?.difficultyStats.hard || 0 }})
                  </span>
                </div>
              </div>
              <!-- 该科目已选题数 -->
              <div v-if="subjectConfigs[subject.id]?.enabled" class="text-sm font-medium text-primary">
                {{ getSubjectSelectedCount(subject.id) }} 题
              </div>
            </div>

            <!-- 科目配置面板 -->
            <div 
              v-if="subjectConfigs[subject.id]?.enabled"
              class="px-3 pb-3 space-y-3 border-t border-border/50"
            >
              <!-- 难度选择 -->
              <div class="grid grid-cols-3 gap-2 pt-3">
                <div class="text-center">
                  <label class="block text-xs text-success mb-1">简单</label>
                  <input
                    :value="subjectConfigs[subject.id]?.easy || 0"
                    type="number"
                    min="0"
                    :max="subjectStatsMap[subject.id]?.difficultyStats?.easy || 0"
                    class="w-full px-2 py-1 text-center text-sm border border-success/30 rounded bg-success/5 focus:outline-none focus:ring-1 focus:ring-success"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = subjectConfigs[subject.id]; if(config) { config.easy = Number((e.target as HTMLInputElement).value); validateSubjectConfig(subject.id); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ subjectStatsMap[subject.id]?.difficultyStats?.easy || 0 }}</div>
                </div>
                <div class="text-center">
                  <label class="block text-xs text-warning mb-1">中等</label>
                  <input
                    :value="subjectConfigs[subject.id]?.medium || 0"
                    type="number"
                    min="0"
                    :max="subjectStatsMap[subject.id]?.difficultyStats?.medium || 0"
                    class="w-full px-2 py-1 text-center text-sm border border-warning/30 rounded bg-warning/5 focus:outline-none focus:ring-1 focus:ring-warning"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = subjectConfigs[subject.id]; if(config) { config.medium = Number((e.target as HTMLInputElement).value); validateSubjectConfig(subject.id); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ subjectStatsMap[subject.id]?.difficultyStats?.medium || 0 }}</div>
                </div>
                <div class="text-center">
                  <label class="block text-xs text-error mb-1">困难</label>
                  <input
                    :value="subjectConfigs[subject.id]?.hard || 0"
                    type="number"
                    min="0"
                    :max="subjectStatsMap[subject.id]?.difficultyStats?.hard || 0"
                    class="w-full px-2 py-1 text-center text-sm border border-error/30 rounded bg-error/5 focus:outline-none focus:ring-1 focus:ring-error"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = subjectConfigs[subject.id]; if(config) { config.hard = Number((e.target as HTMLInputElement).value); validateSubjectConfig(subject.id); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ subjectStatsMap[subject.id]?.difficultyStats?.hard || 0 }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 做错题模式 - 显示错题科目 -->
        <div v-else-if="examMode === 'wrong'" class="p-3 space-y-2">
          <!-- 无错题提示 -->
          <div v-if="!wrongQuestionStats?.subjects?.length" class="text-center py-8">
            <AlertCircle class="w-12 h-12 text-text-tertiary mx-auto mb-3" />
            <p class="text-text-secondary text-sm">暂无错题</p>
            <p class="text-text-tertiary text-xs mt-1">在考试中做错的题目会自动收录到错题本</p>
          </div>

          <!-- 错题科目列表 -->
          <div
            v-for="wrongSubject in wrongQuestionStats?.subjects"
            :key="wrongSubject.subjectId"
            class="rounded-lg border transition-all"
            :class="[
              wrongSubjectConfigs[wrongSubject.subjectId]?.enabled
                ? 'border-error bg-error/5'
                : 'border-border bg-bg-card',
              isExamStarted ? 'opacity-60' : ''
            ]"
          >
            <!-- 科目头部 -->
            <div 
              class="flex items-center gap-3 p-3 cursor-pointer"
              :class="isExamStarted ? 'cursor-not-allowed' : ''"
              @click="!isExamStarted && toggleWrongSubjectConfig(wrongSubject.subjectId, wrongSubject)"
            >
              <input
                type="checkbox"
                :checked="wrongSubjectConfigs[wrongSubject.subjectId]?.enabled"
                :disabled="isExamStarted"
                class="w-4 h-4 rounded border-border text-error focus:ring-error/50"
                @click.stop
                @change="toggleWrongSubjectConfig(wrongSubject.subjectId, wrongSubject)"
              />
              <div class="flex-1 min-w-0">
                <div class="text-sm font-medium text-text-primary">{{ wrongSubject.subjectName }}</div>
                <div class="text-xs text-text-secondary">
                  共 {{ wrongSubject.totalCount }} 道错题
                  <span class="ml-2">
                    (简{{ wrongSubject.difficultyStats.easy }} / 
                    中{{ wrongSubject.difficultyStats.medium }} / 
                    难{{ wrongSubject.difficultyStats.hard }})
                  </span>
                </div>
              </div>
              <!-- 该科目已选题数 -->
              <div v-if="wrongSubjectConfigs[wrongSubject.subjectId]?.enabled" class="text-sm font-medium text-error">
                {{ getWrongSubjectSelectedCount(wrongSubject.subjectId) }} 题
              </div>
            </div>

            <!-- 科目配置面板 -->
            <div 
              v-if="wrongSubjectConfigs[wrongSubject.subjectId]?.enabled"
              class="px-3 pb-3 space-y-3 border-t border-border/50"
            >
              <!-- 难度选择 -->
              <div class="grid grid-cols-3 gap-2 pt-3">
                <div class="text-center">
                  <label class="block text-xs text-success mb-1">简单</label>
                  <input
                    :value="wrongSubjectConfigs[wrongSubject.subjectId]?.easy || 0"
                    type="number"
                    min="0"
                    :max="wrongSubject.difficultyStats.easy"
                    class="w-full px-2 py-1 text-center text-sm border border-success/30 rounded bg-success/5 focus:outline-none focus:ring-1 focus:ring-success"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = wrongSubjectConfigs[wrongSubject.subjectId]; if(config) { config.easy = Number((e.target as HTMLInputElement).value); validateWrongSubjectConfig(wrongSubject.subjectId, wrongSubject); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ wrongSubject.difficultyStats.easy }}</div>
                </div>
                <div class="text-center">
                  <label class="block text-xs text-warning mb-1">中等</label>
                  <input
                    :value="wrongSubjectConfigs[wrongSubject.subjectId]?.medium || 0"
                    type="number"
                    min="0"
                    :max="wrongSubject.difficultyStats.medium"
                    class="w-full px-2 py-1 text-center text-sm border border-warning/30 rounded bg-warning/5 focus:outline-none focus:ring-1 focus:ring-warning"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = wrongSubjectConfigs[wrongSubject.subjectId]; if(config) { config.medium = Number((e.target as HTMLInputElement).value); validateWrongSubjectConfig(wrongSubject.subjectId, wrongSubject); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ wrongSubject.difficultyStats.medium }}</div>
                </div>
                <div class="text-center">
                  <label class="block text-xs text-error mb-1">困难</label>
                  <input
                    :value="wrongSubjectConfigs[wrongSubject.subjectId]?.hard || 0"
                    type="number"
                    min="0"
                    :max="wrongSubject.difficultyStats.hard"
                    class="w-full px-2 py-1 text-center text-sm border border-error/30 rounded bg-error/5 focus:outline-none focus:ring-1 focus:ring-error"
                    :disabled="isExamStarted"
                    @input="(e) => { const config = wrongSubjectConfigs[wrongSubject.subjectId]; if(config) { config.hard = Number((e.target as HTMLInputElement).value); validateWrongSubjectConfig(wrongSubject.subjectId, wrongSubject); } }"
                  />
                  <div class="text-xs text-text-tertiary mt-0.5">/ {{ wrongSubject.difficultyStats.hard }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部配置和操作 -->
      <div class="border-t border-border p-4 space-y-3">
        <!-- 时间限制 -->
        <div class="flex items-center gap-3">
          <label class="text-sm text-text-secondary whitespace-nowrap">时间限制</label>
          <input
            v-model.number="config.timeLimit"
            type="number"
            min="0"
            max="180"
            placeholder="0=不限时"
            class="flex-1 px-3 py-1.5 text-sm border border-border rounded-lg bg-bg-card text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            :disabled="isExamStarted"
          />
          <span class="text-sm text-text-secondary">分钟</span>
        </div>

        <!-- 积分提示 -->
        <div class="p-2 bg-info/10 rounded-lg">
          <div class="flex items-center justify-between text-sm">
            <span class="text-info flex items-center gap-1">
              <Info class="w-4 h-4" />
              答题消耗积分
            </span>
            <span class="font-bold text-info">{{ totalSelectedQuestions }} 积分</span>
          </div>
        </div>

        <!-- 操作按钮 -->
        <button
          v-if="!isExamStarted"
          type="button"
          class="w-full py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          :disabled="!canStartExam || starting"
          @click="handleStartExam"
        >
          <Loader2 v-if="starting" class="w-4 h-4 animate-spin" />
          <PlayCircle v-else class="w-4 h-4" />
          <span>{{ starting ? '生成试卷...' : '开始答题' }}</span>
        </button>
        
        <template v-else>
          <button
            type="button"
            class="w-full py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
            :disabled="submitting"
            @click="showSubmitConfirm = true"
          >
            <Send class="w-4 h-4" />
            <span>交卷</span>
          </button>
          <button
            type="button"
            class="w-full py-2 border border-border text-text-secondary rounded-lg hover:bg-bg-hover transition-colors text-sm"
            @click="handleAbandonExam"
          >
            放弃本次答题
          </button>
        </template>
      </div>
    </aside>

    <!-- 中间试卷区 -->
    <main class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <!-- 顶部工具栏 -->
      <header class="bg-bg-card border-b border-border px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div class="flex items-center gap-4">
          <h2 class="font-semibold text-text-primary">
            {{ isExamStarted ? currentExam?.name : '试卷预览' }}
          </h2>
          <span v-if="isExamStarted" class="px-2 py-1 bg-success/10 text-success text-sm rounded-lg">
            答题中
          </span>
        </div>
        
        <div class="flex items-center gap-4">
          <!-- 多选题提示 -->
          <div v-if="isExamStarted && hasMultipleChoice" class="px-2 py-1 bg-warning/10 text-warning text-xs rounded-lg flex items-center gap-1">
            <span>⚠️ 本卷含多选题，请仔细审题</span>
          </div>
          
          <!-- 计时器 -->
          <div v-if="isExamStarted" class="flex items-center gap-2" :class="isCountdown ? (remainingTime <= 60 ? 'text-error' : remainingTime <= 300 ? 'text-warning' : 'text-text-secondary') : 'text-text-secondary'">
            <Clock class="w-4 h-4" :class="{ 'animate-pulse': isCountdown && remainingTime <= 60 }" />
            <span class="font-mono text-sm font-medium">
              {{ isCountdown ? formatTime(remainingTime) : formatTime(elapsedTime) }}
            </span>
            <span v-if="isCountdown" class="text-xs">(倒计时)</span>
          </div>
          
          <!-- 换题按钮和剩余次数 -->
          <div v-if="isExamStarted" class="flex items-center gap-2">
            <span class="text-xs" :class="freeReplaceRemaining > 0 ? 'text-success' : 'text-warning'">
              免费换题: {{ freeReplaceRemaining }}/3
            </span>
            <button
              v-if="selectedQuestionIds.length > 0"
              type="button"
              class="px-3 py-1.5 bg-warning/10 text-warning rounded-lg text-sm font-medium hover:bg-warning/20 transition-colors flex items-center gap-1"
              @click="handleReplaceQuestions"
            >
              <RefreshCw class="w-3.5 h-3.5" />
              换题 ({{ selectedQuestionIds.length }})
              <span v-if="replacePointsCost > 0" class="text-error">-{{ replacePointsCost }}积分</span>
            </button>
          </div>
          
          <!-- 自动保存状态 -->
          <div v-if="isExamStarted" class="flex items-center gap-1.5 text-xs text-text-secondary">
            <div v-if="isSaving" class="flex items-center gap-1">
              <Loader2 class="w-3 h-3 animate-spin" />
              <span>保存中...</span>
            </div>
            <div v-else class="flex items-center gap-1 text-success">
              <CheckCircle class="w-3 h-3" />
              <span>已自动保存</span>
            </div>
          </div>
        </div>
      </header>

      <!-- 题型Tab -->
      <div class="bg-bg-card border-b border-border px-6 flex-shrink-0">
        <div class="flex gap-1">
          <button
            v-for="tab in questionTypeTabs"
            :key="tab.type"
            type="button"
            class="px-4 py-3 text-sm font-medium border-b-2 transition-colors"
            :class="activeTab === tab.type 
              ? 'text-primary border-primary' 
              : 'text-text-secondary border-transparent hover:text-text-primary'"
            @click="activeTab = tab.type"
          >
            {{ tab.label }} ({{ tab.count }})
          </button>
        </div>
      </div>

      <!-- 试卷内容 -->
      <div class="flex-1 overflow-auto p-6">
        <div v-if="!isExamStarted && selectedSubjectIds.length === 0" class="flex flex-col items-center justify-center h-full text-text-secondary">
          <FileQuestion class="w-16 h-16 mb-4 opacity-50" />
          <p>请先在左侧选择科目（可多选）</p>
        </div>
        
        <div v-else-if="!isExamStarted && selectedSubjectIds.length > 0" class="flex flex-col items-center justify-center h-full text-text-secondary">
          <ClipboardList class="w-16 h-16 mb-4 opacity-50" />
          <p>已选择 {{ selectedSubjectIds.length }} 个科目，点击"开始答题"生成试卷</p>
        </div>

        <div v-else-if="loading" class="flex items-center justify-center h-full">
          <Loader2 class="w-8 h-8 text-primary animate-spin" />
        </div>

        <!-- 试卷题目列表 -->
        <div v-else class="max-w-4xl mx-auto">
          <ExamQuestionList
            :questions="filteredQuestions"
            :answers="examAnswers"
            :selected-ids="selectedQuestionIds"
            :score-config="scoreConfig"
            @toggle-select="toggleQuestionSelect"
            @update-answer="handleUpdateAnswer"
          />
        </div>
      </div>
    </main>

    <!-- 右侧答题卡 -->
    <aside v-if="isExamStarted" class="w-64 bg-bg-card border-l border-border flex flex-col flex-shrink-0">
      <div class="p-4 border-b border-border">
        <h3 class="font-medium text-text-primary">答题卡</h3>
        <p class="text-xs text-text-secondary mt-1">
          已答 {{ answeredCount }}/{{ totalQuestions }} 题
        </p>
      </div>

      <div class="flex-1 overflow-auto p-4">
        <!-- 按题型分组显示答题卡 -->
        <div v-for="group in questionGroups" :key="group.type" class="mb-4">
          <div class="text-xs font-medium text-text-secondary mb-2">{{ group.label }}</div>
          <div class="grid grid-cols-5 gap-1.5">
            <button
              v-for="item in group.items"
              :key="item.questionId"
              type="button"
              class="w-8 h-8 rounded text-xs font-medium transition-all"
              :class="getAnswerCardClass(item)"
              @click="scrollToQuestion(item.questionId)"
            >
              {{ item.displayIndex }}
            </button>
          </div>
        </div>
      </div>

      <!-- 图例 -->
      <div class="p-4 border-t border-border space-y-1.5 text-xs">
        <div class="flex items-center gap-2">
          <span class="w-4 h-4 bg-success/20 border border-success rounded"></span>
          <span class="text-text-secondary">已答</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-4 h-4 bg-bg-hover border border-border rounded"></span>
          <span class="text-text-secondary">未答</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-4 h-4 bg-primary/20 border border-primary rounded"></span>
          <span class="text-text-secondary">已选中(换题)</span>
        </div>
      </div>
    </aside>

    <!-- 交卷确认弹窗 -->
    <div
      v-if="showSubmitConfirm"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showSubmitConfirm = false"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-2">确认交卷</h3>
        <p class="text-text-secondary mb-4">
          已完成 {{ answeredCount }}/{{ totalQuestions }} 题。
          <span v-if="unansweredCount > 0" class="text-warning">
            还有 {{ unansweredCount }} 题未作答！
          </span>
        </p>
        
        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 border border-border rounded-lg text-text-secondary hover:bg-bg-hover transition-colors"
            @click="showSubmitConfirm = false"
          >
            继续答题
          </button>
          <button
            type="button"
            class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            :disabled="submitting"
            @click="handleSubmitExam"
          >
            <Loader2 v-if="submitting" class="w-4 h-4 animate-spin" />
            <span>{{ submitting ? '提交中...' : '确认交卷' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  FileText,
  Info,
  PlayCircle,
  Loader2,
  Send,
  Clock,
  RefreshCw,
  CheckCircle,
  FileQuestion,
  ClipboardList,
  BookOpen,
  AlertCircle,
} from 'lucide-vue-next'
import { useExamStore } from '@/stores/modules/exam'
import { getWrongQuestionStats, createExamFromWrongQuestions, type WrongQuestionStats } from '@/api/exam'
import ExamQuestionList from '@/components/exam/ExamQuestionList.vue'

const router = useRouter()
const examStore = useExamStore()

// ==================== 状态 ====================
const loading = ref(false)
const starting = ref(false)
const submitting = ref(false)
const isSaving = ref(false)
const showSubmitConfirm = ref(false)
const selectedSubjectIds = ref<string[]>([])
const selectedQuestionIds = ref<string[]>([])
const activeTab = ref<string>('all')
const elapsedTime = ref(0)

// 答题模式：new=做新题，wrong=做错题
const examMode = ref<'new' | 'wrong'>('new')

// 错题统计
const wrongQuestionStats = ref<WrongQuestionStats | null>(null)

// 多科目统计信息
const subjectStatsMap = ref<Record<string, { questionCount: number; difficultyStats: { easy: number; medium: number; hard: number } }>>({})

// 每个科目的配置（题目数量和难度分布）
interface SubjectConfig {
  enabled: boolean
  easy: number
  medium: number
  hard: number
}
const subjectConfigs = ref<Record<string, SubjectConfig>>({})

// 错题科目配置
const wrongSubjectConfigs = ref<Record<string, SubjectConfig>>({})

// 考试配置
const config = ref({
  totalQuestions: 20,
  difficultyDistribution: {
    easy: 6,
    medium: 10,
    hard: 4,
  },
  timeLimit: 0,
})

// 计时器
let timer: ReturnType<typeof setInterval> | null = null

// 单题计时：记录每道题最后一次操作的时间戳
const questionLastInteractTime = ref<Record<string, number>>({})
// 单题计时：每道题的累计用时（秒）
const questionTimeSpent = ref<Record<string, number>>({})

// ==================== 计算属性 ====================
const subjects = computed(() => examStore.subjects)
const currentExam = computed(() => examStore.currentExam)
const examQuestions = computed(() => examStore.examQuestions)
const examAnswers = computed(() => examStore.examAnswers)
const scoreConfig = computed(() => examStore.scoreConfig)

const isExamStarted = computed(() => examStore.isExamInProgress)
const totalQuestions = computed(() => examStore.totalQuestions)
const answeredCount = computed(() => examStore.answeredCount)
const unansweredCount = computed(() => totalQuestions.value - answeredCount.value)

// 是否为倒计时模式（有时间限制）
const isCountdown = computed(() => {
  return currentExam.value?.timeLimit && currentExam.value.timeLimit > 0
})

// 剩余时间（秒）
const remainingTime = computed(() => {
  if (!isCountdown.value || !currentExam.value?.timeLimit) return 0
  // 后端返回的 timeLimit 已经是秒，无需转换
  return Math.max(0, currentExam.value.timeLimit - elapsedTime.value)
})

// 免费换题常量
const FREE_REPLACE_LIMIT = 3

// 剩余免费换题次数
const freeReplaceRemaining = computed(() => {
  const usedCount = currentExam.value?.replacedCount || 0
  return Math.max(0, FREE_REPLACE_LIMIT - usedCount)
})

// 本次换题需要扣除的积分
const replacePointsCost = computed(() => {
  const selectCount = selectedQuestionIds.value.length
  if (selectCount === 0) return 0
  return Math.max(0, selectCount - freeReplaceRemaining.value)
})

// 计算所有已选科目的总题目数（根据各科目配置和当前模式）
const totalSelectedQuestions = computed(() => {
  let total = 0
  const configs = examMode.value === 'new' ? subjectConfigs.value : wrongSubjectConfigs.value
  Object.values(configs).forEach((cfg) => {
    if (cfg.enabled) {
      total += (cfg.easy || 0) + (cfg.medium || 0) + (cfg.hard || 0)
    }
  })
  return total
})

const canStartExam = computed(() => {
  return totalSelectedQuestions.value > 0
})

// 检查是否包含多选题
const hasMultipleChoice = computed(() => {
  return examQuestions.value.some(q => q.type === 'multiple_choice')
})

// 按题型分组的Tab
const questionTypeTabs = computed(() => {
  const tabs = [{ type: 'all', label: '全部', count: examQuestions.value.length }]
  
  const singleCount = examQuestions.value.filter(q => q.type === 'single_choice').length
  const multiCount = examQuestions.value.filter(q => q.type === 'multiple_choice').length
  
  if (singleCount > 0) {
    tabs.push({ type: 'single_choice', label: '单选题', count: singleCount })
  }
  if (multiCount > 0) {
    tabs.push({ type: 'multiple_choice', label: '多选题', count: multiCount })
  }
  
  return tabs
})

// 过滤后的题目列表
const filteredQuestions = computed(() => {
  if (activeTab.value === 'all') {
    return examQuestions.value
  }
  return examQuestions.value.filter(q => q.type === activeTab.value)
})

// 按题型分组的答题卡
const questionGroups = computed(() => {
  const groups: { type: string; label: string; items: { questionId: string; displayIndex: number; isAnswered: boolean }[] }[] = []
  
  const singleQuestions = examQuestions.value.filter(q => q.type === 'single_choice')
  const multiQuestions = examQuestions.value.filter(q => q.type === 'multiple_choice')
  
  if (singleQuestions.length > 0) {
    groups.push({
      type: 'single_choice',
      label: '单选题',
      items: singleQuestions.map((q, idx) => ({
        questionId: q.id,
        displayIndex: idx + 1,
        isAnswered: examAnswers.value.find(a => a.questionId === q.id)?.isAnswered || false,
      })),
    })
  }
  
  if (multiQuestions.length > 0) {
    const offset = singleQuestions.length
    groups.push({
      type: 'multiple_choice',
      label: '多选题',
      items: multiQuestions.map((q, idx) => ({
        questionId: q.id,
        displayIndex: offset + idx + 1,
        isAnswered: examAnswers.value.find(a => a.questionId === q.id)?.isAnswered || false,
      })),
    })
  }
  
  return groups
})

// ==================== 方法 ====================
function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// 启动计时器
function startTimer() {
  if (timer) {
    clearInterval(timer)
  }
  
  // 重置单题计时（新考试时清空，恢复考试时保留已有记录）
  // 不在这里预初始化，让时间在用户实际答题时才开始计算
  
  timer = setInterval(() => {
    elapsedTime.value = examStore.getTotalTimeSpent()
    
    // 检查是否需要自动交卷（倒计时模式且时间到）
    if (isCountdown.value && remainingTime.value <= 0) {
      handleAutoSubmit()
    }
  }, 1000)
}

// 自动交卷（时间到）
async function handleAutoSubmit() {
  if (submitting.value) return
  
  // 停止计时器
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  
  // 显示提示
  alert('考试时间已到，系统将自动交卷！')
  
  submitting.value = true
  try {
    const result = await examStore.submitExam()
    if (result) {
      router.push(`/exam/result/${currentExam.value?.id}`)
    }
  } catch (error: unknown) {
    console.error('自动交卷失败:', error)
    const err = error as { response?: { data?: { message?: string } }; message?: string }
    const msg = err?.response?.data?.message || err?.message || '未知错误'
    alert(`自动交卷失败: ${msg}，请手动点击交卷按钮`)
  } finally {
    submitting.value = false
  }
}

// 切换答题模式
async function switchExamMode(mode: 'new' | 'wrong') {
  if (isExamStarted.value) return
  examMode.value = mode
  
  // 重置配置
  selectedSubjectIds.value = []
  subjectConfigs.value = {}
  wrongSubjectConfigs.value = {}
  
  if (mode === 'wrong') {
    // 加载错题统计
    try {
      const response = await getWrongQuestionStats()
      wrongQuestionStats.value = response.data
    } catch (error) {
      console.error('加载错题统计失败:', error)
    }
  }
}

// 切换错题科目配置
function toggleWrongSubjectConfig(subjectId: string, wrongSubject: { difficultyStats: { easy: number; medium: number; hard: number } }) {
  const cfg = wrongSubjectConfigs.value[subjectId]
  if (cfg?.enabled) {
    // 禁用科目
    if (cfg) cfg.enabled = false
  } else {
    // 启用科目，默认选择一些题目
    const stats = wrongSubject.difficultyStats
    wrongSubjectConfigs.value[subjectId] = {
      enabled: true,
      easy: Math.min(2, stats.easy),
      medium: Math.min(3, stats.medium),
      hard: Math.min(1, stats.hard),
    }
  }
}

// 验证错题科目配置
function validateWrongSubjectConfig(subjectId: string, wrongSubject: { difficultyStats: { easy: number; medium: number; hard: number } }) {
  const cfg = wrongSubjectConfigs.value[subjectId]
  const stats = wrongSubject.difficultyStats
  if (!cfg) return
  
  cfg.easy = Math.max(0, Math.min(cfg.easy || 0, stats.easy))
  cfg.medium = Math.max(0, Math.min(cfg.medium || 0, stats.medium))
  cfg.hard = Math.max(0, Math.min(cfg.hard || 0, stats.hard))
}

// 获取错题科目已选题数
function getWrongSubjectSelectedCount(subjectId: string): number {
  const cfg = wrongSubjectConfigs.value[subjectId]
  if (!cfg?.enabled) return 0
  return (cfg.easy || 0) + (cfg.medium || 0) + (cfg.hard || 0)
}

// 切换科目配置
async function toggleSubjectConfig(subjectId: string) {
  const cfg = subjectConfigs.value[subjectId]
  if (cfg?.enabled) {
    // 禁用科目
    if (cfg) cfg.enabled = false
    const index = selectedSubjectIds.value.indexOf(subjectId)
    if (index > -1) {
      selectedSubjectIds.value.splice(index, 1)
    }
  } else {
    // 启用科目
    if (!subjectStatsMap.value[subjectId]) {
      await loadSubjectStats(subjectId)
    }
    const stats = subjectStatsMap.value[subjectId]?.difficultyStats || { easy: 0, medium: 0, hard: 0 }
    
    // 初始化配置，默认各难度选5题（不超过可用数量）
    subjectConfigs.value[subjectId] = {
      enabled: true,
      easy: Math.min(2, stats.easy),
      medium: Math.min(3, stats.medium),
      hard: Math.min(1, stats.hard),
    }
    
    if (!selectedSubjectIds.value.includes(subjectId)) {
      selectedSubjectIds.value.push(subjectId)
    }
  }
}

// 获取单个科目已选题数
function getSubjectSelectedCount(subjectId: string): number {
  const cfg = subjectConfigs.value[subjectId]
  if (!cfg?.enabled) return 0
  return (cfg.easy || 0) + (cfg.medium || 0) + (cfg.hard || 0)
}

// 验证科目配置（确保不超过可用题数）
function validateSubjectConfig(subjectId: string) {
  const cfg = subjectConfigs.value[subjectId]
  const stats = subjectStatsMap.value[subjectId]?.difficultyStats
  if (!cfg || !stats) return
  
  cfg.easy = Math.max(0, Math.min(cfg.easy || 0, stats.easy))
  cfg.medium = Math.max(0, Math.min(cfg.medium || 0, stats.medium))
  cfg.hard = Math.max(0, Math.min(cfg.hard || 0, stats.hard))
}

// 加载单个科目的统计信息
async function loadSubjectStats(subjectId: string) {
  try {
    await examStore.loadSubjectStats(subjectId)
    const stats = examStore.currentSubjectStats
    if (stats) {
      subjectStatsMap.value[subjectId] = {
        questionCount: stats.questionCount,
        difficultyStats: stats.difficultyStats,
      }
    }
  } catch (error) {
    console.error('加载科目统计失败:', error)
  }
}

async function handleStartExam() {
  if (totalSelectedQuestions.value === 0 || starting.value) return
  
  starting.value = true
  try {
    let examSession
    
    if (examMode.value === 'new') {
      // 做新题模式
      const enabledSubjectIds: string[] = []
      let totalEasy = 0, totalMedium = 0, totalHard = 0
      
      Object.entries(subjectConfigs.value).forEach(([id, cfg]) => {
        if (cfg.enabled && getSubjectSelectedCount(id) > 0) {
          enabledSubjectIds.push(id)
          totalEasy += cfg.easy || 0
          totalMedium += cfg.medium || 0
          totalHard += cfg.hard || 0
        }
      })
      
      if (enabledSubjectIds.length === 0) {
        starting.value = false
        return
      }
      
      examSession = await examStore.startExam({
        subjectIds: enabledSubjectIds,
        totalQuestions: totalSelectedQuestions.value,
        difficultyDistribution: {
          easy: totalEasy,
          medium: totalMedium,
          hard: totalHard,
        },
        timeLimit: config.value.timeLimit || undefined,
      })
    } else {
      // 做错题模式
      const enabledSubjectIds: string[] = []
      let totalEasy = 0, totalMedium = 0, totalHard = 0
      
      Object.entries(wrongSubjectConfigs.value).forEach(([id, cfg]) => {
        if (cfg.enabled && getWrongSubjectSelectedCount(id) > 0) {
          enabledSubjectIds.push(id)
          totalEasy += cfg.easy || 0
          totalMedium += cfg.medium || 0
          totalHard += cfg.hard || 0
        }
      })
      
      if (enabledSubjectIds.length === 0) {
        starting.value = false
        return
      }
      
      const response = await createExamFromWrongQuestions({
        subjectIds: enabledSubjectIds,
        totalQuestions: totalSelectedQuestions.value,
        difficultyDistribution: {
          easy: totalEasy,
          medium: totalMedium,
          hard: totalHard,
        },
        timeLimit: config.value.timeLimit || undefined,
      })
      
      // 加载考试详情
      if (response.data) {
        await examStore.loadExamDetail(response.data.id)
        // 初始化 store 的计时器（错题重做时必须手动初始化）
        examStore.initTiming()
        examSession = examStore.currentExam
      }
    }
    
    if (examSession) {
      // 重置单题计时（新考试）
      questionLastInteractTime.value = {}
      questionTimeSpent.value = {}
      // 启动计时器
      startTimer()
    }
  } catch (error) {
    console.error('创建考试失败:', error)
    alert('创建考试失败，请重试')
  } finally {
    starting.value = false
  }
}

function toggleQuestionSelect(questionId: string) {
  const index = selectedQuestionIds.value.indexOf(questionId)
  if (index > -1) {
    selectedQuestionIds.value.splice(index, 1)
  } else {
    selectedQuestionIds.value.push(questionId)
  }
}

async function handleReplaceQuestions() {
  if (selectedQuestionIds.value.length === 0) return
  
  const selectCount = selectedQuestionIds.value.length
  const cost = replacePointsCost.value
  
  // 需要扣积分时弹出确认
  if (cost > 0) {
    const confirmed = confirm(
      `您已用完免费换题次数（${FREE_REPLACE_LIMIT}次）。\n` +
      `本次换题（${selectCount}题）将扣除 ${cost} 积分。\n\n` +
      `确定要换题吗？`
    )
    if (!confirmed) return
  }
  
  try {
    await examStore.replaceQuestions(selectedQuestionIds.value)
    selectedQuestionIds.value = []
    
    // 换题成功提示
    if (cost > 0) {
      alert(`换题成功！已扣除 ${cost} 积分`)
    }
  } catch (error: unknown) {
    console.error('换题失败:', error)
    const axiosError = error as { response?: { data?: { message?: string } } }
    const message = axiosError?.response?.data?.message || '换题失败，请重试'
    alert(message)
  }
}

// 自动保存答案
let saveTimeout: ReturnType<typeof setTimeout> | null = null

async function handleUpdateAnswer(questionId: string, userAnswer: string[]) {
  // 立即更新本地状态
  examStore.updateLocalAnswer(questionId, userAnswer)
  
  // 计算单题用时
  const now = Date.now()
  
  // 如果是该题首次操作，设置初始时间并给予最小时间（表示用户思考过）
  if (!questionLastInteractTime.value[questionId]) {
    questionLastInteractTime.value[questionId] = now
    // 首次答题至少记录1秒
    questionTimeSpent.value[questionId] = 1
  } else {
    // 计算从上次操作到现在的时间
    const lastTime = questionLastInteractTime.value[questionId]
    const elapsed = Math.round((now - lastTime) / 1000)
    
    // 累加到该题的用时（限制单次增量不超过60秒，避免用户离开后时间异常）
    const increment = Math.min(elapsed, 60)
    // 至少增加1秒（表示用户有操作）
    questionTimeSpent.value[questionId] = (questionTimeSpent.value[questionId] || 0) + Math.max(increment, 1)
    
    // 更新最后操作时间
    questionLastInteractTime.value[questionId] = now
  }
  
  // 获取该题的累计用时
  const timeSpent = questionTimeSpent.value[questionId]
  
  // 防抖保存到服务器
  if (saveTimeout) {
    clearTimeout(saveTimeout)
  }
  
  saveTimeout = setTimeout(async () => {
    isSaving.value = true
    try {
      await examStore.submitAnswerForQuestion(userAnswer, questionId, timeSpent)
    } catch (error: unknown) {
      // 检查是否是认证错误，如果是则不中断答题
      const axiosError = error as { response?: { status?: number } }
      if (axiosError?.response?.status === 401) {
        console.warn('保存答案时认证失败，将在交卷时重试')
        // 不跳转，让用户继续答题
      } else {
        console.error('保存答案失败:', error)
      }
    } finally {
      isSaving.value = false
    }
  }, 500)
}

function scrollToQuestion(questionId: string) {
  // 先切换到对应的Tab
  const question = examQuestions.value.find(q => q.id === questionId)
  if (question) {
    if (activeTab.value !== 'all' && activeTab.value !== question.type) {
      activeTab.value = question.type
    }
  }
  
  // 滚动到题目
  setTimeout(() => {
    const element = document.getElementById(`question-${questionId}`)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      element.classList.add('ring-2', 'ring-primary')
      setTimeout(() => {
        element.classList.remove('ring-2', 'ring-primary')
      }, 2000)
    }
  }, 100)
}

function getAnswerCardClass(item: { questionId: string; isAnswered: boolean }) {
  if (selectedQuestionIds.value.includes(item.questionId)) {
    return 'bg-primary/20 text-primary border border-primary'
  }
  if (item.isAnswered) {
    return 'bg-success/20 text-success border border-success'
  }
  return 'bg-bg-hover text-text-secondary border border-border hover:border-primary/30'
}

async function handleSubmitExam() {
  if (submitting.value) return
  
  submitting.value = true
  try {
    const result = await examStore.submitExam()
    if (result) {
      router.push(`/exam/result/${currentExam.value?.id}`)
    }
  } catch (error: unknown) {
    console.error('交卷失败:', error)
    const err = error as { response?: { data?: { message?: string } }; message?: string }
    const msg = err?.response?.data?.message || err?.message || '未知错误'
    alert(`交卷失败: ${msg}`)
  } finally {
    submitting.value = false
    showSubmitConfirm.value = false
  }
}

async function handleAbandonExam() {
  if (!confirm('确定要放弃本次答题吗？已答的内容将不会保存。')) return
  
  try {
    if (currentExam.value) {
      await examStore.abandonExam(currentExam.value.id)
    }
    examStore.resetExam()
    selectedSubjectIds.value = []
    subjectStatsMap.value = {}
    subjectConfigs.value = {}
    wrongSubjectConfigs.value = {}
  } catch (error) {
    console.error('放弃考试失败:', error)
  }
}

// ==================== 生命周期 ====================
onMounted(async () => {
  loading.value = true
  try {
    await examStore.loadSubjects()
    
    // 预加载错题统计（用于显示错题数量徽章）
    try {
      const response = await getWrongQuestionStats()
      wrongQuestionStats.value = response.data
    } catch (e) {
      console.warn('加载错题统计失败:', e)
    }
    
    // 检查是否有未完成的考试
    const activeExam = await examStore.checkActiveExam()
    if (activeExam) {
      const confirmRestore = confirm(
        `您有一个未完成的考试「${activeExam.name}」\n` +
        `开始时间: ${new Date(activeExam.startedAt).toLocaleString()}\n\n` +
        `是否继续该考试？\n` +
        `点击"确定"继续答题，点击"取消"开始新考试（将放弃之前的进度）`
      )
      
      if (confirmRestore) {
        // 恢复考试
        const restored = await examStore.restoreActiveExam(activeExam.id)
        if (restored) {
          // 启动计时器（包含倒计时自动交卷检测）
          startTimer()
        }
      } else {
        // 放弃之前的考试
        await examStore.abandonExam(activeExam.id)
      }
    }
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
  if (saveTimeout) {
    clearTimeout(saveTimeout)
  }
})

</script>

<style scoped>
/* 自定义滑块样式 */
input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
}

input[type="range"]::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 3px;
  background: var(--color-border);
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--color-primary);
  cursor: pointer;
  margin-top: -5px;
}

input[type="range"]::-moz-range-track {
  height: 6px;
  border-radius: 3px;
  background: var(--color-border);
}

input[type="range"]::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--color-primary);
  cursor: pointer;
  border: none;
}
</style>
