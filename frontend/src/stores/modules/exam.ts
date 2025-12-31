import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  getAvailableSubjects,
  getSubjectStats,
  createExam,
  getExamWithQuestions,
  submitExamAnswer,
  finishExam,
  getExamResult,
  addToWrongBook,
  replaceQuestions as replaceQuestionsApi,
  abandonExam as abandonExamApi,
  getActiveExam as getActiveExamApi,
  type Subject,
  type SubjectStats,
  type ExamSession,
  type ExamAnswer,
  type Question,
  type CreateExamDto,
  type ExamResultDetail,
} from '@/api/exam'

export const useExamStore = defineStore('exam', () => {
  // ==================== 状态 ====================
  
  // 科目相关
  const subjects = ref<Subject[]>([])
  const currentSubjectStats = ref<SubjectStats | null>(null)
  
  // 考试相关
  const currentExam = ref<ExamSession | null>(null)
  const examQuestions = ref<Question[]>([])
  const examAnswers = ref<ExamAnswer[]>([])
  const scoreConfig = ref<Record<string, number>>({})
  
  // 当前题目
  const currentQuestionIndex = ref(0)
  
  // 计时
  const startTime = ref<number>(0)
  const questionStartTime = ref<number>(0)
  const questionTimes = ref<Record<string, number>>({}) // questionId -> 用时(秒)
  
  // 考试结果
  const examResult = ref<ExamResultDetail | null>(null)
  
  // 加载状态
  const loading = ref(false)
  const submitting = ref(false)

  // ==================== 计算属性 ====================
  
  const currentQuestion = computed(() => {
    return examQuestions.value[currentQuestionIndex.value] || null
  })
  
  const totalQuestions = computed(() => examQuestions.value.length)
  
  const answeredCount = computed(() => {
    return examAnswers.value.filter(a => a.isAnswered).length
  })
  
  const progress = computed(() => {
    if (totalQuestions.value === 0) return 0
    return Math.round((answeredCount.value / totalQuestions.value) * 100)
  })
  
  const isExamInProgress = computed(() => {
    return currentExam.value?.status === 'in_progress'
  })
  
  const currentAnswer = computed(() => {
    if (!currentQuestion.value) return null
    return examAnswers.value.find(a => a.questionId === currentQuestion.value!.id) || null
  })

  // ==================== 方法 ====================
  
  /**
   * 加载可用科目
   */
  async function loadSubjects() {
    loading.value = true
    try {
      const response = await getAvailableSubjects()
      subjects.value = response.data
    } finally {
      loading.value = false
    }
  }
  
  /**
   * 加载科目统计
   */
  async function loadSubjectStats(subjectId: string) {
    loading.value = true
    try {
      const response = await getSubjectStats(subjectId)
      currentSubjectStats.value = response.data
    } finally {
      loading.value = false
    }
  }
  
  /**
   * 开始考试
   */
  async function startExam(config: CreateExamDto) {
    loading.value = true
    try {
      const response = await createExam(config)
      currentExam.value = response.data
      
      // 加载考试详情
      await loadExamDetail(currentExam.value!.id)
      
      // 初始化计时
      startTime.value = Date.now()
      questionStartTime.value = Date.now()
      questionTimes.value = {}
      currentQuestionIndex.value = 0
      
      return currentExam.value
    } finally {
      loading.value = false
    }
  }
  
  /**
   * 加载考试详情
   */
  async function loadExamDetail(examSessionId: string) {
    loading.value = true
    try {
      const response = await getExamWithQuestions(examSessionId)
      const data = response.data
      
      currentExam.value = data.examSession
      examQuestions.value = data.questions
      examAnswers.value = data.answers
      scoreConfig.value = data.scoreConfig
    } finally {
      loading.value = false
    }
  }
  
  /**
   * 切换到指定题目
   */
  function goToQuestion(index: number) {
    if (index >= 0 && index < totalQuestions.value) {
      // 记录当前题目用时
      if (currentQuestion.value) {
        const elapsed = Math.round((Date.now() - questionStartTime.value) / 1000)
        const qId = currentQuestion.value.id
        questionTimes.value[qId] = (questionTimes.value[qId] || 0) + elapsed
      }
      
      currentQuestionIndex.value = index
      questionStartTime.value = Date.now()
    }
  }
  
  /**
   * 下一题
   */
  function nextQuestion() {
    if (currentQuestionIndex.value < totalQuestions.value - 1) {
      goToQuestion(currentQuestionIndex.value + 1)
    }
  }
  
  /**
   * 上一题
   */
  function prevQuestion() {
    if (currentQuestionIndex.value > 0) {
      goToQuestion(currentQuestionIndex.value - 1)
    }
  }
  
  /**
   * 提交单题答案
   */
  async function submitAnswer(userAnswer: string[]) {
    if (!currentExam.value || !currentQuestion.value) return
    
    submitting.value = true
    try {
      // 计算当前题目用时
      const elapsed = Math.round((Date.now() - questionStartTime.value) / 1000)
      const qId = currentQuestion.value.id
      const totalTime = (questionTimes.value[qId] || 0) + elapsed
      
      const response = await submitExamAnswer({
        examSessionId: currentExam.value.id,
        questionId: currentQuestion.value.id,
        userAnswer,
        timeSpent: totalTime,
      })
      
      // 更新本地答题记录
      const updatedAnswer = response.data
      const index = examAnswers.value.findIndex(a => a.id === updatedAnswer.id)
      if (index !== -1) {
        examAnswers.value[index] = updatedAnswer
      }
      
      // 重置题目计时
      questionTimes.value[qId] = 0
      questionStartTime.value = Date.now()
      
      return updatedAnswer
    } finally {
      submitting.value = false
    }
  }
  
  /**
   * 交卷
   */
  async function submitExam() {
    if (!currentExam.value) return
    
    submitting.value = true
    try {
      // 计算总用时
      const totalTimeSpent = Math.round((Date.now() - startTime.value) / 1000)
      
      const response = await finishExam({
        examSessionId: currentExam.value.id,
        totalTimeSpent,
      })
      
      // 更新考试状态
      currentExam.value = response.data.examSession
      
      return response.data
    } finally {
      submitting.value = false
    }
  }
  
  /**
   * 加载考试结果
   */
  async function loadExamResult(examSessionId: string) {
    loading.value = true
    try {
      const response = await getExamResult(examSessionId)
      examResult.value = response.data
      return examResult.value
    } finally {
      loading.value = false
    }
  }
  
  /**
   * 添加错题到错题本
   */
  async function addWrongQuestions(examAnswerIds: string[]) {
    const response = await addToWrongBook({ examAnswerIds })
    
    // 更新本地状态
    examAnswerIds.forEach(id => {
      const answer = examAnswers.value.find(a => a.id === id)
      if (answer) {
        answer.addedToWrongBook = true
      }
      // 也更新结果中的答案
      if (examResult.value) {
        const resultAnswer = examResult.value.answers.find(a => a.id === id)
        if (resultAnswer) {
          resultAnswer.addedToWrongBook = true
        }
      }
    })
    
    return response.data
  }
  
  /**
   * 重置考试状态
   */
  function resetExam() {
    currentExam.value = null
    examQuestions.value = []
    examAnswers.value = []
    scoreConfig.value = {}
    currentQuestionIndex.value = 0
    startTime.value = 0
    questionStartTime.value = 0
    questionTimes.value = {}
    examResult.value = null
  }
  
  /**
   * 获取总用时（秒）
   */
  function getTotalTimeSpent() {
    if (startTime.value === 0) return 0
    return Math.round((Date.now() - startTime.value) / 1000)
  }

  /**
   * 初始化计时器（用于错题重做等非 startExam 方式开始的考试）
   */
  function initTiming() {
    startTime.value = Date.now()
    questionStartTime.value = Date.now()
    questionTimes.value = {}
    currentQuestionIndex.value = 0
  }

  /**
   * 本地更新答案（不立即提交到服务器）
   */
  function updateLocalAnswer(questionId: string, userAnswer: string[]) {
    const answerIndex = examAnswers.value.findIndex(a => a.questionId === questionId)
    if (answerIndex !== -1 && examAnswers.value[answerIndex]) {
      const existing = examAnswers.value[answerIndex]!
      examAnswers.value[answerIndex] = {
        ...existing,
        userAnswer,
        isAnswered: userAnswer.length > 0,
      }
    }
  }

  /**
   * 提交指定题目的答案
   * @param userAnswer 用户答案
   * @param questionId 题目ID
   * @param timeSpent 该题累计用时（秒）
   */
  async function submitAnswerForQuestion(userAnswer: string[], questionId: string, timeSpent: number = 0) {
    if (!currentExam.value) return
    
    submitting.value = true
    try {
      const response = await submitExamAnswer({
        examSessionId: currentExam.value.id,
        questionId,
        userAnswer,
        timeSpent,
      })
      
      // 更新本地答题记录
      const updatedAnswer = response.data
      const index = examAnswers.value.findIndex(a => a.id === updatedAnswer.id)
      if (index !== -1) {
        examAnswers.value[index] = updatedAnswer
      }
      
      return updatedAnswer
    } finally {
      submitting.value = false
    }
  }

  /**
   * 换题
   */
  async function replaceQuestions(questionIds: string[]) {
    if (!currentExam.value) return
    
    loading.value = true
    try {
      const response = await replaceQuestionsApi({
        examSessionId: currentExam.value.id,
        questionIds,
      })
      
      const data = response.data
      currentExam.value = data.examSession
      examQuestions.value = data.questions
      examAnswers.value = data.answers
      scoreConfig.value = data.scoreConfig
      
      return data
    } finally {
      loading.value = false
    }
  }

  /**
   * 放弃考试
   */
  async function abandonExam(examSessionId: string) {
    await abandonExamApi(examSessionId)
  }

  /**
   * 检查并恢复进行中的考试
   * 返回进行中的考试信息，如果没有则返回 null
   */
  async function checkActiveExam(): Promise<ExamSession | null> {
    try {
      const response = await getActiveExamApi()
      return response.data || null
    } catch (error) {
      console.error('检查进行中考试失败:', error)
      return null
    }
  }

  /**
   * 恢复进行中的考试
   */
  async function restoreActiveExam(examSessionId: string) {
    loading.value = true
    try {
      await loadExamDetail(examSessionId)
      // 重新初始化计时
      startTime.value = Date.now()
      return true
    } catch (error) {
      console.error('恢复考试失败:', error)
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    // 状态
    subjects,
    currentSubjectStats,
    currentExam,
    examQuestions,
    examAnswers,
    scoreConfig,
    currentQuestionIndex,
    examResult,
    loading,
    submitting,
    
    // 计算属性
    currentQuestion,
    totalQuestions,
    answeredCount,
    progress,
    isExamInProgress,
    currentAnswer,
    
    // 方法
    loadSubjects,
    loadSubjectStats,
    startExam,
    loadExamDetail,
    goToQuestion,
    nextQuestion,
    prevQuestion,
    submitAnswer,
    submitExam,
    loadExamResult,
    addWrongQuestions,
    resetExam,
    getTotalTimeSpent,
    initTiming,
    updateLocalAnswer,
    submitAnswerForQuestion,
    replaceQuestions,
    abandonExam,
    checkActiveExam,
    restoreActiveExam,
  }
})
