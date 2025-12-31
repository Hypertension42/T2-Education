import request from './index'

/**
 * 发送邮箱验证码
 * @param email 邮箱地址
 * @param purpose 验证码用途：login | register | reset_password
 */
export const sendMailCode = (email: string, purpose: string) => {
  return request.post<{ success: boolean; message: string }>('/mail/send-code', {
    email,
    purpose,
  })
}

/**
 * 验证邮箱验证码（可选，主要用于测试）
 * @param email 邮箱地址
 * @param code 验证码
 * @param purpose 验证码用途
 */
export const verifyMailCode = (email: string, code: string, purpose: string) => {
  return request.post<{ success: boolean; valid: boolean; message: string }>(
    '/mail/verify-code',
    {
      email,
      code,
      purpose,
    }
  )
}
