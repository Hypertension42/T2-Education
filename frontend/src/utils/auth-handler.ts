/**
 * 认证错误处理工具
 * 避免循环依赖，独立处理认证相关的错误
 */

// 用于防抖的标志，避免多次跳转
let isRedirecting = false

/**
 * 处理认证和权限错误
 * - 401: 未授权，清除 token 并跳转登录页
 * - 403: 权限不足，提示并跳转用户端首页
 */
export const handleAuthError = (status: number, message?: string) => {
  if (status === 401) {
    // 如果正在答题页面，不立即跳转，让用户可以继续答题
    const currentPath = window.location.pathname
    if (currentPath.startsWith('/exam') && !currentPath.includes('/result')) {
      console.warn('答题过程中认证失败，暂不跳转')
      return
    }

    // 防止重复跳转
    if (isRedirecting) return
    isRedirecting = true

    // 未授权：清除登录状态，跳转登录页
    localStorage.removeItem('token')

    // 跳转到登录页
    if (currentPath !== '/login' && currentPath !== '/register') {
      window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`
    }
  } else if (status === 403) {
    // 权限不足：提示并跳转用户端首页
    alert(message || '权限不足，无法访问此功能')

    // 如果在管理员页面，跳转回用户端首页
    if (window.location.pathname.startsWith('/admin')) {
      window.location.href = '/'
    }
  }
}
