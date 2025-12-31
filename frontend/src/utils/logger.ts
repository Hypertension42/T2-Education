/**
 * 统一的日志工具
 * 开发环境输出到console，生产环境可以发送到日志服务
 */

const isDev = import.meta.env.DEV

export const logger = {
  /**
   * 记录错误日志
   */
  error: (message: string, data?: unknown) => {
    if (isDev) {
      console.error(`[ERROR] ${message}`, data || '')
    }
    // TODO: 生产环境可以发送到日志服务
    // sendToLogService('error', message, data)
  },

  /**
   * 记录警告日志
   */
  warn: (message: string, data?: unknown) => {
    if (isDev) {
      console.warn(`[WARN] ${message}`, data || '')
    }
  },

  /**
   * 记录信息日志
   */
  info: (message: string, data?: unknown) => {
    if (isDev) {
      console.log(`[INFO] ${message}`, data || '')
    }
  },

  /**
   * 记录调试日志
   */
  debug: (message: string, data?: unknown) => {
    if (isDev) {
      console.log(`[DEBUG] ${message}`, data || '')
    }
  },
}
