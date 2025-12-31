import request from './index'

// 后端响应格式（响应拦截器已解包 axios response）
interface ApiDataResponse<T> {
  data: T
}

// ==================== 类型定义 ====================

export type ExamSessionStatus = 'in_progress' | 'completed' | 'abandoned'
export type QuestionDifficulty = 'easy' | 'medium' | 'hard'
export type QuestionType = 'single_choice' | 'multiple_choice'

export interface Subject {
  id: string
  name: string
  description: string | null
  questionCount: number
  isActive: boolean
}

export interface SubjectStats {
  subject: Subject
  questionCount: number
  difficultyStats: {
    easy: number
    medium: number
    hard: number
  }
}

export interface DifficultyDistribution {
  easy?: number
  medium?: number
  hard?: number
}

export interface CreateExamDto {
  subjectId?: string
  subjectIds?: string[]
  name?: string
  knowledgePointIds?: string[]
  difficultyDistribution?: DifficultyDistribution
  totalQuestions?: number
  totalScore?: number
  timeLimit?: number // 分钟
  questionTypes?: string[]
}

export interface ExamSession {
  id: string
  userId: string
  subjectId: string
  name: string
  config: Record<string, unknown>
  questionIds: string[]
  scoreConfig: Record<string, number>
  totalScore: number
  status: ExamSessionStatus
  timeLimit: number | null
  timeSpent: number
  score: number | null
  correctCount: number
  wrongCount: number
  replacedCount: number // 已换题次数
  startedAt: string
  completedAt: string | null
  createdAt: string
  subject?: Subject
}

export interface Question {
  id: string
  subjectId: string
  type: QuestionType
  content: string
  options: Record<string, string>
  answer?: string[] // 考试进行中隐藏
  explanation?: string | null // 考试进行中隐藏
  difficulty: QuestionDifficulty
}

export interface ExamAnswer {
  id: string
  examSessionId: string
  questionId: string
  sequence: number
  userAnswer: string[] | null
  isCorrect: boolean | null
  score: number
  maxScore: number
  timeSpent: number
  isAnswered: boolean
  addedToWrongBook: boolean
  question?: Question
}

export interface ExamWithQuestions {
  examSession: ExamSession
  questions: Question[]
  answers: ExamAnswer[]
  scoreConfig: Record<string, number>
}

export interface SubmitExamAnswerDto {
  examSessionId: string
  questionId: string
  userAnswer: string[]
  timeSpent: number
}

export interface FinishExamDto {
  examSessionId: string
  totalTimeSpent: number
}

export interface ExamResult {
  examSession: ExamSession
  score: number
  correctCount: number
  wrongCount: number
  totalQuestions: number
  pointsCost: number
}

export interface ExamResultDetail {
  examSession: ExamSession
  answers: ExamAnswer[]
}

export interface AddToWrongBookDto {
  examAnswerIds: string[]
}

export interface ReplaceQuestionsDto {
  examSessionId: string
  questionIds: string[]
}

export interface ExamHistoryParams {
  page?: number
  limit?: number
  subjectId?: string
  status?: ExamSessionStatus
}

export interface PaginatedExamHistory {
  data: ExamSession[]
  total: number
  page: number
  limit: number
}

// ==================== API 函数 ====================

/**
 * 获取可用科目列表
 */
export const getAvailableSubjects = () => {
  return request.get<ApiDataResponse<Subject[]>>('/exam/subjects')
}

/**
 * 获取科目统计信息
 */
export const getSubjectStats = (subjectId: string) => {
  return request.get<ApiDataResponse<SubjectStats>>(`/exam/subjects/${subjectId}/stats`)
}

/**
 * 创建考试（开始答题）
 */
export const createExam = (data: CreateExamDto) => {
  return request.post<ApiDataResponse<ExamSession>>('/exam/start', data)
}

/**
 * 获取考试详情（答题页面用）
 */
export const getExamWithQuestions = (examSessionId: string) => {
  return request.get<ApiDataResponse<ExamWithQuestions>>(`/exam/${examSessionId}`)
}

/**
 * 提交单题答案
 */
export const submitExamAnswer = (data: SubmitExamAnswerDto) => {
  return request.post<ApiDataResponse<ExamAnswer>>('/exam/answer', data)
}

/**
 * 交卷
 */
export const finishExam = (data: FinishExamDto) => {
  return request.post<ApiDataResponse<ExamResult>>('/exam/finish', data)
}

/**
 * 获取考试结果
 */
export const getExamResult = (examSessionId: string) => {
  return request.get<ApiDataResponse<ExamResultDetail>>(`/exam/${examSessionId}/result`)
}

/**
 * 添加错题到错题本
 */
export const addToWrongBook = (data: AddToWrongBookDto) => {
  return request.post<ApiDataResponse<{ added: number }>>('/exam/wrong-book', data)
}

/**
 * 获取考试历史
 */
export const getExamHistory = (params?: ExamHistoryParams) => {
  return request.get<ApiDataResponse<PaginatedExamHistory>>('/exam/history/list', { params })
}

/**
 * 换题
 */
export const replaceQuestions = (data: ReplaceQuestionsDto) => {
  return request.post<ApiDataResponse<ExamWithQuestions>>('/exam/replace', data)
}

/**
 * 放弃考试
 */
export const abandonExam = (examSessionId: string) => {
  return request.post<ApiDataResponse<{ success: boolean }>>(`/exam/${examSessionId}/abandon`)
}

/**
 * 获取用户进行中的考试（用于恢复未完成的考试）
 */
export const getActiveExam = () => {
  return request.get<ApiDataResponse<ExamSession | null>>('/exam/active')
}

/**
 * 错题统计响应类型
 */
export interface WrongQuestionStats {
  totalWrongCount: number
  subjects: {
    subjectId: string
    subjectName: string
    totalCount: number
    difficultyStats: { easy: number; medium: number; hard: number }
  }[]
}

/**
 * 获取错题统计
 */
export const getWrongQuestionStats = () => {
  return request.get<ApiDataResponse<WrongQuestionStats>>('/exam/wrong-questions/stats')
}

/**
 * 从错题本创建考试
 */
export const createExamFromWrongQuestions = (data: CreateExamDto) => {
  return request.post<ApiDataResponse<ExamSession>>('/exam/wrong-questions/exam', data)
}

/**
 * 获取题目解析响应类型
 */
export interface QuestionExplanationResponse {
  explanation: string | null
  isGenerated: boolean
}

/**
 * 获取题目解析（如果没有则由 AI 生成）
 */
export const getQuestionExplanation = (questionId: string) => {
  return request.get<ApiDataResponse<QuestionExplanationResponse>>(`/exam/question/${questionId}/explanation`)
}

// ==================== 学习统计 ====================

/**
 * 学习统计概览
 */
export interface LearningStatsOverview {
  totalExams: number
  totalQuestions: number
  correctQuestions: number
  accuracy: number
  totalTimeSpent: number
}

/**
 * 科目统计
 */
export interface SubjectStat {
  subjectId: string
  subjectName: string
  totalQuestions: number
  correctCount: number
  accuracy: number
  totalTime: number
}

/**
 * 难度统计
 */
export interface DifficultyStat {
  difficulty: string
  totalQuestions: number
  correctCount: number
  accuracy: number
}

/**
 * 每日统计
 */
export interface DailyStat {
  date: string
  examCount: number
  correctCount: number
  wrongCount: number
  totalQuestions: number
  timeSpent: number
}

/**
 * 最近考试记录
 */
export interface RecentExam {
  id: string
  name: string
  subjectName: string | null
  score: number
  totalScore: number
  correctCount: number
  wrongCount: number
  accuracy: number
  timeSpent: number
  completedAt: string
}

/**
 * 学习统计响应
 */
export interface LearningStatsResponse {
  overview: LearningStatsOverview
  subjectStats: SubjectStat[]
  difficultyStats: DifficultyStat[]
  dailyStats: DailyStat[]
  recentExams: RecentExam[]
}

/**
 * 时间分布统计
 */
export interface TimeDistributionResponse {
  hourlyDistribution: { hour: number; count: number }[]
  weeklyDistribution: { dayOfWeek: number; count: number; totalTime: number }[]
  avgTimeByDifficulty: { difficulty: string; avgTime: number }[]
}

/**
 * 获取学习统计
 */
export const getLearningStats = () => {
  return request.get<ApiDataResponse<LearningStatsResponse>>('/exam/stats/learning')
}

/**
 * 获取时间分布统计
 */
export const getTimeDistributionStats = () => {
  return request.get<ApiDataResponse<TimeDistributionResponse>>('/exam/stats/time-distribution')
}
