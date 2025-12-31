import request from './index'
import type {
  ApiResponse,
  LoginDto,
  RegisterDto,
  LoginResponse,
  User,
} from '@/types/api'

/**
 * 更新资料 DTO
 */
export interface UpdateProfileDto {
  fullName?: string
  avatar?: string
}

/**
 * 修改密码 DTO
 */
export interface ChangePasswordDto {
  currentPassword: string
  newPassword: string
}

/**
 * 用户统计
 */
export interface UserStats {
  createdAt: string
  lastLoginAt: string | null
}

/**
 * 用户登录
 */
export const login = (data: LoginDto) => {
  return request.post<ApiResponse<LoginResponse>>('/auth/login', data)
}

/**
 * 用户注册
 */
export const register = (data: RegisterDto) => {
  return request.post<ApiResponse<User>>('/auth/register', data)
}

/**
 * 获取当前用户信息
 */
export const getCurrentUser = () => {
  return request.get<ApiResponse<User>>('/auth/profile')
}

/**
 * 用户登出
 */
export const logout = () => {
  return request.post<ApiResponse<void>>('/auth/logout')
}

/**
 * 获取用户资料
 */
export const getProfile = () => {
  return request.get<{ data: User }>('/users/profile')
}

/**
 * 更新用户资料
 */
export const updateProfile = (data: UpdateProfileDto) => {
  return request.patch<{ data: User; message: string }>('/users/profile', data)
}

/**
 * 修改密码
 */
export const changePassword = (data: ChangePasswordDto) => {
  return request.post<{ message: string }>('/users/change-password', data)
}

/**
 * 获取用户统计
 */
export const getUserStats = () => {
  return request.get<{ data: UserStats }>('/users/stats')
}

/**
 * 发送短信验证码 DTO
 */
export interface SendCodeDto {
  phone: string
  purpose: 'login' | 'register' | 'reset_password'
}

/**
 * 手机号登录 DTO
 */
export interface PhoneLoginDto {
  phone: string
  code: string
}

/**
 * 发送登录验证码
 */
export const sendLoginCode = (phone: string) => {
  return request.post<{ success: boolean; message: string }>('/sms/send-code', {
    phone,
    purpose: 'login',
  })
}

/**
 * 手机号验证码登录
 */
export const loginWithPhone = (data: PhoneLoginDto) => {
  return request.post<ApiResponse<LoginResponse>>('/auth/phone/login', data)
}

/**
 * 重置密码 DTO
 * 支持手机号或邮箱重置密码
 */
export interface ResetPasswordDto {
  phone?: string
  email?: string
  code: string
  newPassword: string
}

/**
 * 发送重置密码验证码
 */
export const sendResetPasswordCode = (phone: string) => {
  return request.post<{ success: boolean; message: string }>('/sms/send-code', {
    phone,
    purpose: 'reset_password',
  })
}

/**
 * 重置密码
 */
export const resetPassword = (data: ResetPasswordDto) => {
  return request.post<{ success: boolean; message: string }>('/auth/reset-password', data)
}
