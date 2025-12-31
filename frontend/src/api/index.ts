import axios, { type AxiosRequestConfig, type AxiosError } from 'axios'
import { handleAuthError } from '@/utils/auth-handler'

// 自定义 axios 实例类型，响应拦截器返回 data
interface Api {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
}

// 错误响应类型
interface ErrorResponse {
  message?: string
  statusCode?: number
}

const instance = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}${import.meta.env.VITE_API_PREFIX || '/api'}`,
  timeout: 120000, // 2分钟超时，适应AI分析等耗时操作
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // 调试：打印登录请求
    if (config.url?.includes('/auth/login')) {
      console.log('登录请求:', {
        url: config.url,
        method: config.method,
        data: config.data,
        headers: config.headers,
      })
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器
instance.interceptors.response.use(
  (response) => {
    // 调试：打印登录响应
    if (response.config.url?.includes('/auth/login')) {
      console.log('登录响应:', {
        status: response.status,
        data: response.data,
      })
    }
    return response.data
  },
  (error: AxiosError<ErrorResponse>) => {
    const status = error.response?.status
    const message = error.response?.data?.message

    // 调试：打印登录错误
    if (error.config?.url?.includes('/auth/login')) {
      console.error('登录错误:', {
        status,
        message,
        response: error.response?.data,
        requestData: error.config.data,
      })
    }

    console.error('API Error:', error.response?.data || error.message)

    // 处理认证和权限错误
    if (status === 401 || status === 403) {
      handleAuthError(status, message)
    }

    return Promise.reject(error)
  }
)

const api = instance as unknown as Api

export default api
