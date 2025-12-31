import request from './index'
import type {
  ApiResponse,
  Subject,
} from '@/types/api'

/**
 * 获取所有科目（管理员接口）
 */
export const getSubjects = () => {
  return request.get<ApiResponse<{ data: Subject[] }>>('/admin/subjects')
}

/**
 * 获取科目详情（管理员接口）
 */
export const getSubjectById = (id: string) => {
  return request.get<ApiResponse<Subject>>(`/admin/subjects/${id}`)
}
