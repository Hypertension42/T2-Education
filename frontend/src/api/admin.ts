import api from './index'
import type {
  User,
  Subject,
  QuestionType,
  QuestionDifficulty,
} from '@/types/api'

// 重新导出类型供外部使用
export type { QuestionType, QuestionDifficulty } from '@/types/api'

// ==================== 通用分页响应 ====================

export interface AdminPaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ==================== 用户管理 ====================

export interface QueryUsersParams {
  page?: number
  limit?: number
  search?: string
  role?: 'student' | 'admin'
  status?: 'active' | 'inactive' | 'banned'
}

export interface CreateUserDto {
  username: string
  email: string
  password: string
  role?: 'student' | 'admin'
  fullName?: string
}

export interface UpdateUserDto {
  username?: string
  email?: string
  password?: string
  role?: 'student' | 'admin'
  status?: 'active' | 'inactive' | 'banned'
  fullName?: string
}

export interface UserStats {
  total: number
  active: number
  inactive: number
  banned: number
  admins: number
  students: number
}

// 获取用户列表
export const getUsers = (params?: QueryUsersParams) =>
  api.get<AdminPaginatedResponse<User>>('/admin/users', { params })

// 获取用户统计
export const getUserStats = () =>
  api.get<UserStats>('/admin/users/stats')

// 获取单个用户
export const getUser = (id: string) =>
  api.get<User>(`/admin/users/${id}`)

// 创建用户
export const createUser = (data: CreateUserDto) =>
  api.post<User>('/admin/users', data)

// 更新用户
export const updateUser = (id: string, data: UpdateUserDto) =>
  api.put<User>(`/admin/users/${id}`, data)

// 删除用户
export const deleteUser = (id: string) =>
  api.delete<void>(`/admin/users/${id}`)

// ==================== 科目管理 ====================

export interface QuerySubjectsParams {
  page?: number
  limit?: number
  search?: string
  isActive?: boolean
}

export interface CreateSubjectDto {
  name: string
  description?: string
  isActive?: boolean
}

export interface UpdateSubjectDto {
  name?: string
  description?: string
  isActive?: boolean
}

export interface SubjectStats {
  total: number
  active: number
  inactive: number
  totalQuestions: number
}

// 获取科目列表
export const getSubjects = (params?: QuerySubjectsParams) =>
  api.get<AdminPaginatedResponse<Subject>>('/admin/subjects', { params })

// 获取科目统计
export const getSubjectStats = () =>
  api.get<SubjectStats>('/admin/subjects/stats')

// 获取单个科目
export const getSubject = (id: string) =>
  api.get<Subject>(`/admin/subjects/${id}`)

// 创建科目
export const createSubject = (data: CreateSubjectDto) =>
  api.post<Subject>('/admin/subjects', data)

// 更新科目
export const updateSubject = (id: string, data: UpdateSubjectDto) =>
  api.put<Subject>(`/admin/subjects/${id}`, data)

// 删除科目
export const deleteSubject = (id: string) =>
  api.delete<void>(`/admin/subjects/${id}`)

// ==================== 题目管理 ====================

export interface AdminQuestion {
  id: string
  subjectId: string
  type: QuestionType
  content: string
  options: Record<string, string>
  answer: string[]
  explanation: string | null
  difficulty: QuestionDifficulty
  answerCount: number
  correctCount: number
  sourceFile: string | null
  createdAt: string
  updatedAt: string
  subject?: Subject
}

export interface QueryQuestionsParams {
  page?: number
  limit?: number
  search?: string
  subjectId?: string
  type?: QuestionType
  difficulty?: QuestionDifficulty
}

export interface CreateQuestionDto {
  subjectId: string
  type: QuestionType
  content: string
  options: Record<string, string>
  answer: string[]
  explanation?: string
  difficulty?: QuestionDifficulty
}

export interface UpdateQuestionDto {
  subjectId?: string
  type?: QuestionType
  content?: string
  options?: Record<string, string>
  answer?: string[]
  explanation?: string
  difficulty?: QuestionDifficulty
}

export interface QuestionStats {
  total: number
  singleChoice: number
  multipleChoice: number
  easy: number
  medium: number
  hard: number
}

// 获取题目列表
export const getQuestions = (params?: QueryQuestionsParams) =>
  api.get<AdminPaginatedResponse<AdminQuestion>>('/admin/questions', { params })

// 获取题目统计
export const getQuestionStats = () =>
  api.get<QuestionStats>('/admin/questions/stats')

// 获取单个题目
export const getQuestion = (id: string) =>
  api.get<AdminQuestion>(`/admin/questions/${id}`)

// 创建题目
export const createQuestion = (data: CreateQuestionDto) =>
  api.post<AdminQuestion>('/admin/questions', data)

// 更新题目
export const updateQuestion = (id: string, data: UpdateQuestionDto) =>
  api.put<AdminQuestion>(`/admin/questions/${id}`, data)

// 删除题目
export const deleteQuestion = (id: string) =>
  api.delete<void>(`/admin/questions/${id}`)

// ==================== 积分管理 ====================

export interface GiftPointsDto {
  userId: string
  amount: number
  reason?: string
}

export interface DeductPointsDto {
  userId: string
  amount: number
  reason?: string
}

export interface UserPointsInfo {
  userId: string
  username: string
  balance: number
  totalEarned: number
  totalSpent: number
}

export interface GiftPointsResponse {
  message: string
  data: UserPointsInfo
}

// 赠送积分
export const giftPoints = (data: GiftPointsDto) =>
  api.post<GiftPointsResponse>('/admin/points/gift', data)

// 扣除积分
export const deductPoints = (data: DeductPointsDto) =>
  api.post<GiftPointsResponse>('/admin/points/deduct', data)

// 查询用户积分
export const getUserPoints = (userId: string) =>
  api.get<{ data: UserPointsInfo }>(`/admin/points/user/${userId}`)

// ==================== 仪表盘 ====================

export interface DashboardStats {
  totalUsers: number
  totalQuestions: number
  totalSubjects: number
  todayNewUsers: number
  activeSubjects: number
}

export interface RecentActivity {
  recentUsers: Array<{
    id: string
    username: string
    email: string
    createdAt: string
  }>
}

// 获取仪表盘统计数据
export const getDashboardStats = () =>
  api.get<{ data: DashboardStats }>('/admin/dashboard/stats')

// 获取最近活动
export const getRecentActivity = () =>
  api.get<{ data: RecentActivity }>('/admin/dashboard/activity')
