import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getRandomQuestion, submitAnswer as apiSubmitAnswer } from '@/api/question'
import type { Question, SubmitAnswerDto, AnswerResult } from '@/types/api'

export const useQuestionStore = defineStore('question', () => {
  // 状态
  const currentQuestion = ref<Question | null>(null)
  const loading = ref(false)
  const submitting = ref(false)
  const answerResult = ref<AnswerResult | null>(null)

  // 获取随机题目
  const fetchRandomQuestion = async (subjectId: string) => {
    loading.value = true
    answerResult.value = null
    try {
      const response = await getRandomQuestion(subjectId)
      currentQuestion.value = response.data
      return { success: true }
    } catch (error) {
      currentQuestion.value = null
      return { success: false, error }
    } finally {
      loading.value = false
    }
  }

  // 提交答案
  const submitAnswer = async (data: SubmitAnswerDto) => {
    submitting.value = true
    try {
      const response = await apiSubmitAnswer(data)
      answerResult.value = response.data
      return { success: true, result: response.data }
    } catch (error) {
      return { success: false, error }
    } finally {
      submitting.value = false
    }
  }

  // 清除当前题目
  const clearQuestion = () => {
    currentQuestion.value = null
    answerResult.value = null
  }

  return {
    currentQuestion,
    loading,
    submitting,
    answerResult,
    fetchRandomQuestion,
    submitAnswer,
    clearQuestion,
  }
})
