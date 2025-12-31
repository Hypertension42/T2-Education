<template>
  <div class="exam-paper space-y-6">
    <!-- 题型标题 -->
    <div v-if="groupedQuestions.length > 0" class="space-y-8">
      <div
        v-for="group in groupedQuestions"
        :key="group.type"
        class="question-group"
      >
        <!-- 题型大标题 -->
        <div class="flex items-center gap-3 mb-4 pb-2 border-b-2 border-primary">
          <div class="flex items-center justify-center w-8 h-8 bg-primary text-white rounded-lg font-bold text-sm">
            {{ group.typeIndex }}
          </div>
          <div>
            <h3 class="font-bold text-text-primary text-lg">{{ group.label }}</h3>
            <p class="text-xs text-text-secondary">
              共 {{ group.questions.length }} 题，每题 {{ group.questions[0] ? getQuestionScore(group.questions[0].id) : 0 }} 分
            </p>
          </div>
        </div>

        <!-- 题目列表 -->
        <div class="space-y-4">
          <div
            v-for="(question, qIndex) in group.questions"
            :id="`question-${question.id}`"
            :key="question.id"
            class="question-item bg-bg-card rounded-xl border border-border p-5 transition-all duration-300"
            :class="{ 'ring-2 ring-primary/50': selectedIds.includes(question.id) }"
          >
            <!-- 题目头部 -->
            <div class="flex items-start justify-between mb-3">
              <div class="flex items-start gap-3">
                <!-- 选择框（用于换题） -->
                <label class="flex items-center cursor-pointer mt-0.5">
                  <input
                    type="checkbox"
                    :checked="selectedIds.includes(question.id)"
                    class="w-4 h-4 rounded border-border text-primary focus:ring-primary/50"
                    @change="$emit('toggle-select', question.id)"
                  />
                </label>
                
                <!-- 题号 -->
                <div class="flex items-center gap-2">
                  <span class="inline-flex items-center justify-center min-w-[28px] h-7 px-2 bg-primary/10 text-primary font-bold text-sm rounded-lg">
                    {{ group.startIndex + qIndex }}
                  </span>
                  <span
                    class="px-2 py-0.5 text-xs rounded"
                    :class="difficultyClass(question.difficulty)"
                  >
                    {{ difficultyLabel(question.difficulty) }}
                  </span>
                </div>
              </div>
              
              <!-- 分值 -->
              <span class="text-sm text-text-secondary">
                {{ getQuestionScore(question.id) }} 分
              </span>
            </div>

            <!-- 题目内容 -->
            <div class="question-content text-text-primary leading-relaxed mb-4 pl-7">
              <div class="whitespace-pre-wrap">{{ question.content }}</div>
            </div>

            <!-- 选项区域 -->
            <div class="options-area pl-7">
              <!-- 单选题选项 -->
              <div v-if="question.type === 'single_choice'" class="grid gap-2">
                <div
                  v-for="(optionText, optionKey) in question.options"
                  :key="optionKey"
                  class="option-item flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all select-none"
                  :class="getOptionClass(question.id, optionKey)"
                  @click.stop.prevent="handleSingleChoice(question.id, optionKey as string)"
                >
                  <div class="flex-shrink-0 mt-0.5">
                    <div
                      class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all"
                      :class="getRadioClass(question.id, optionKey as string)"
                    >
                      <div
                        v-if="isOptionSelected(question.id, optionKey as string)"
                        class="w-2.5 h-2.5 rounded-full bg-primary"
                      ></div>
                    </div>
                  </div>
                  <div class="flex-1 min-w-0">
                    <span class="font-medium text-text-primary mr-2">{{ optionKey }}.</span>
                    <span class="text-text-primary">{{ optionText }}</span>
                  </div>
                </div>
              </div>

              <!-- 多选题选项 -->
              <div v-else-if="question.type === 'multiple_choice'" class="grid gap-2">
                <div
                  v-for="(optionText, optionKey) in question.options"
                  :key="optionKey"
                  class="option-item flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all select-none"
                  :class="getOptionClass(question.id, optionKey as string)"
                  @click.stop.prevent="handleMultipleChoice(question.id, optionKey as string)"
                >
                  <div class="flex-shrink-0 mt-0.5">
                    <div
                      class="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
                      :class="getCheckboxClass(question.id, optionKey as string)"
                    >
                      <Check
                        v-if="isOptionSelected(question.id, optionKey as string)"
                        class="w-3 h-3 text-white"
                      />
                    </div>
                  </div>
                  <div class="flex-1 min-w-0">
                    <span class="font-medium text-text-primary mr-2">{{ optionKey }}.</span>
                    <span class="text-text-primary">{{ optionText }}</span>
                  </div>
                </div>
                
                <!-- 多选提示 -->
                <p class="text-xs text-text-secondary mt-1 pl-1">
                  提示：本题为多选题，请选择所有正确答案
                </p>
              </div>
            </div>

            <!-- 已选答案显示 -->
            <div v-if="getAnswer(question.id)?.userAnswer?.length" class="mt-3 pl-7">
              <span class="text-xs text-text-secondary">已选：</span>
              <span class="text-xs font-medium text-primary ml-1">
                {{ getAnswer(question.id)?.userAnswer?.join(', ') }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="text-center py-12 text-text-secondary">
      <FileQuestion class="w-12 h-12 mx-auto mb-3 opacity-50" />
      <p>暂无题目</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check, FileQuestion } from 'lucide-vue-next'
import type { Question, ExamAnswer } from '@/api/exam'

const props = defineProps<{
  questions: Question[]
  answers: ExamAnswer[]
  selectedIds: string[]
  scoreConfig: Record<string, number>
}>()

const emit = defineEmits<{
  (e: 'toggle-select', questionId: string): void
  (e: 'update-answer', questionId: string, userAnswer: string[]): void
}>()

// 按题型分组
const groupedQuestions = computed(() => {
  const groups: { type: string; typeIndex: number; label: string; startIndex: number; questions: Question[] }[] = []
  
  const singleQuestions = props.questions.filter(q => q.type === 'single_choice')
  const multiQuestions = props.questions.filter(q => q.type === 'multiple_choice')
  
  let typeIndex = 0
  let questionIndex = 1
  
  if (singleQuestions.length > 0) {
    typeIndex++
    groups.push({
      type: 'single_choice',
      typeIndex,
      label: '单项选择题',
      startIndex: questionIndex,
      questions: singleQuestions,
    })
    questionIndex += singleQuestions.length
  }
  
  if (multiQuestions.length > 0) {
    typeIndex++
    groups.push({
      type: 'multiple_choice',
      typeIndex,
      label: '多项选择题',
      startIndex: questionIndex,
      questions: multiQuestions,
    })
  }
  
  return groups
})

// 工具函数
function getAnswer(questionId: string): ExamAnswer | undefined {
  return props.answers.find(a => a.questionId === questionId)
}

function getQuestionScore(questionId: string): number {
  return props.scoreConfig[questionId] || 0
}

function isOptionSelected(questionId: string, optionKey: string): boolean {
  const answer = getAnswer(questionId)
  return answer?.userAnswer?.includes(optionKey) || false
}

function difficultyLabel(difficulty: string): string {
  const labels: Record<string, string> = {
    easy: '简单',
    medium: '中等',
    hard: '困难',
  }
  return labels[difficulty] || difficulty
}

function difficultyClass(difficulty: string): string {
  const classes: Record<string, string> = {
    easy: 'bg-success/10 text-success',
    medium: 'bg-warning/10 text-warning',
    hard: 'bg-error/10 text-error',
  }
  return classes[difficulty] || 'bg-bg-hover text-text-secondary'
}

function getOptionClass(questionId: string, optionKey: string): string {
  const isSelected = isOptionSelected(questionId, optionKey)
  if (isSelected) {
    return 'border-primary bg-primary/5'
  }
  return 'border-border hover:border-primary/30 hover:bg-bg-hover'
}

function getRadioClass(questionId: string, optionKey: string): string {
  const isSelected = isOptionSelected(questionId, optionKey)
  if (isSelected) {
    return 'border-primary'
  }
  return 'border-border'
}

function getCheckboxClass(questionId: string, optionKey: string): string {
  const isSelected = isOptionSelected(questionId, optionKey)
  if (isSelected) {
    return 'border-primary bg-primary'
  }
  return 'border-border'
}

// 事件处理
function handleSingleChoice(questionId: string, optionKey: string) {
  emit('update-answer', questionId, [optionKey])
}

function handleMultipleChoice(questionId: string, optionKey: string) {
  const answer = getAnswer(questionId)
  const currentAnswers = answer?.userAnswer || []
  
  let newAnswers: string[]
  if (currentAnswers.includes(optionKey)) {
    newAnswers = currentAnswers.filter(k => k !== optionKey)
  } else {
    newAnswers = [...currentAnswers, optionKey].sort()
  }
  
  emit('update-answer', questionId, newAnswers)
}
</script>

<style scoped>
.exam-paper {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.question-item {
  page-break-inside: avoid;
}

.question-content {
  font-size: 15px;
  line-height: 1.8;
}

.option-item {
  font-size: 14px;
}

/* 打印样式 */
@media print {
  .question-item {
    break-inside: avoid;
    border: 1px solid #e5e7eb !important;
    margin-bottom: 16px;
  }
  
  .option-item {
    border: 1px solid #e5e7eb !important;
  }
}
</style>
