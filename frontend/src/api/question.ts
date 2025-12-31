import request from './index'
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  Question,
  SubmitAnswerDto,
  AnswerResult,
} from '@/types/api'

/**
 * 获取随机题目（根据科目）
 */
export const getRandomQuestion = (subjectId: string) => {
  return request.get<ApiResponse<Question>>(`/questions/random/${subjectId}`)
}

/**
 * 获取题目列表
 */
export const getQuestions = (params: PaginationParams & { subjectId?: string }) => {
  return request.get<ApiResponse<PaginatedResponse<Question>>>('/questions', { params })
}

/**
 * 获取题目详情
 */
export const getQuestionById = (id: string) => {
  return request.get<ApiResponse<Question>>(`/questions/${id}`)
}

/**
 * 提交答案
 */
export const submitAnswer = (data: SubmitAnswerDto) => {
  return request.post<ApiResponse<AnswerResult>>('/questions/submit', data)
}
