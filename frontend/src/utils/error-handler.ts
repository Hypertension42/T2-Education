import type { AxiosError } from 'axios'

/**
 * API响应错误数据结构
 */
interface ApiErrorResponse {
  message?: string | string[]
  statusCode?: number
  error?: string
}

/**
 * 从错误对象中提取用户友好的错误消息
 * @param error 错误对象
 * @param defaultMessage 默认错误消息
 * @returns 错误消息字符串
 */
export const extractErrorMessage = (
  error: unknown,
  defaultMessage = '操作失败，请稍后重试'
): string => {
  if (!error) return defaultMessage

  const axiosError = error as AxiosError<ApiErrorResponse>

  // 提取响应中的错误消息
  if (axiosError.response?.data?.message) {
    const msg = axiosError.response.data.message
    // 如果是数组，取第一条消息
    return Array.isArray(msg) ? msg[0] || defaultMessage : msg
  }

  // 提取Axios错误消息
  if (axiosError.message) {
    return axiosError.message
  }

  return defaultMessage
}

/**
 * 格式化表单验证错误
 * @param errors 验证错误数组
 * @returns 格式化后的错误消息
 */
export const formatValidationErrors = (errors: string[]): string => {
  if (errors.length === 0) return ''
  if (errors.length === 1) return errors[0] || ''
  return errors.join('；')
}
