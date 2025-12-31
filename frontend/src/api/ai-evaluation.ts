import request from './index'

/**
 * 评估状态
 */
export type EvaluationStatus = 'pending' | 'processing' | 'completed' | 'failed'

/**
 * 掌握程度
 */
export type MasteryLevel = 'excellent' | 'good' | 'average' | 'weak' | 'critical'

/**
 * 学习概况
 */
export interface LearningOverview {
  totalExams: number
  totalQuestions: number
  correctQuestions: number
  accuracy: number
  totalTimeSpent: number
  avgTimePerQuestion: number
  studyDays: number
}

/**
 * 科目分析
 */
export interface SubjectAnalysis {
  subjectId: string
  subjectName: string
  totalQuestions: number
  correctCount: number
  accuracy: number
  avgTimePerQuestion: number
  wrongCount: number
  masteryLevel: MasteryLevel
}

/**
 * 难度分析
 */
export interface DifficultyAnalysis {
  difficulty: string
  totalQuestions: number
  correctCount: number
  accuracy: number
  avgTime: number
}

/**
 * 错题分析
 */
export interface WrongQuestionAnalysis {
  totalWrongCount: number
  frequentWrongSubjects: Array<{
    subjectId: string
    subjectName: string
    wrongCount: number
  }>
  frequentWrongDifficulty: Array<{
    difficulty: string
    wrongCount: number
  }>
}

/**
 * 时间分布
 */
export interface TimeDistributionAnalysis {
  preferredStudyHours: number[]
  avgTimeByDifficulty: Array<{
    difficulty: string
    avgTime: number
  }>
  weeklyPattern: Array<{
    dayOfWeek: number
    count: number
    totalTime: number
  }>
}

/**
 * 评估报告
 */
export interface EvaluationReport {
  learningOverview: LearningOverview
  subjectAnalysis: SubjectAnalysis[]
  difficultyAnalysis: DifficultyAnalysis[]
  wrongQuestionAnalysis: WrongQuestionAnalysis
  timeDistribution: TimeDistributionAnalysis
  overallAssessment: string
  strengthAreas: string[]
  weaknessAreas: string[]
  studyEfficiencyScore: number
  knowledgeMasteryScore: number
  improvementSuggestions: string[]
  studyPlan: string
  encouragement: string
}

/**
 * AI 评估记录
 */
export interface AiEvaluation {
  id: string
  userId: string
  status: EvaluationStatus
  pointsCost: number
  weakPoints: Record<string, unknown> | null
  suggestions: string | null
  reportData: EvaluationReport | null
  snapshotData: {
    totalExams: number
    totalQuestions: number
    accuracy: number
  } | null
  errorMessage: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * 评估检查结果
 */
export interface EvaluationCheckResult {
  canRequest: boolean
  reason?: string
  currentBalance?: number
  requiredPoints: number
  hasEnoughData: boolean
  examCount: number
  cost: number
}

/**
 * 请求评估响应
 */
export interface RequestEvaluationResponse {
  evaluationId: string
  status: EvaluationStatus
  pointsCost: number
  message: string
}

/**
 * 检查是否可以进行 AI 评估
 */
export const checkAiEvaluation = () => {
  return request.get<{ data: EvaluationCheckResult }>('/ai/evaluate/check')
}

/**
 * 请求 AI 评估
 */
export const requestAiEvaluation = (notes?: string) => {
  return request.post<{ data: RequestEvaluationResponse }>('/ai/evaluate', { notes })
}

/**
 * 获取 AI 评估历史
 */
export const getAiEvaluations = (params: { page?: number; limit?: number }) => {
  return request.get<{ data: { list: AiEvaluation[]; total: number; page: number; limit: number } }>(
    '/ai/evaluations',
    { params }
  )
}

/**
 * 获取 AI 评估详情
 */
export const getAiEvaluationById = (id: string) => {
  return request.get<{ data: AiEvaluation }>(`/ai/evaluations/${id}`)
}

/**
 * 获取最近一次评估
 */
export const getLatestAiEvaluation = () => {
  return request.get<{ data: AiEvaluation | null }>('/ai/evaluate/latest')
}
