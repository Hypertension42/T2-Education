import request from './index'
import type {
  PaginatedResponse,
  PaginationParams,
  WrongQuestion,
} from '@/types/api'

// 响应格式
interface ApiDataResponse<T> {
  data: T
}

// 错题查询参数
export interface WrongQuestionParams extends PaginationParams {
  subjectId?: string
  isMastered?: boolean
}

// 错题统计
export interface WrongQuestionStats {
  totalWrong: number
  totalMastered: number
  bySubject: Array<{
    subjectId: string
    subjectName: string
    count: number
  }>
}

/**
 * 获取错题集（支持按科目筛选）
 */
export const getWrongQuestions = (params?: WrongQuestionParams) => {
  return request.get<ApiDataResponse<PaginatedResponse<WrongQuestion>>>('/questions/user/wrong-questions', { params })
}

/**
 * 获取错题统计
 */
export const getWrongQuestionStats = () => {
  return request.get<ApiDataResponse<WrongQuestionStats>>('/questions/user/wrong-questions/stats')
}

/**
 * 标记错题为已复习
 */
export const markAsReviewed = (id: string) => {
  return request.patch<ApiDataResponse<WrongQuestion>>(`/questions/user/wrong-questions/${id}/review`)
}

/**
 * 删除错题记录
 */
export const deleteWrongQuestion = (id: string) => {
  return request.delete<ApiDataResponse<{ success: boolean }>>(`/questions/user/wrong-questions/${id}`)
}
