import request from './index'
import type {
  Agreement,
  AgreementCode,
  SignAgreementDto,
  CheckSignatureResponse,
  CreateAgreementDto,
  UpdateAgreementDto,
  SignatureType,
} from '@/types/api'

// ==================== 用户端 API ====================

/**
 * 获取指定协议的当前生效版本
 * @param codes 协议代码数组
 */
export const getActiveAgreements = (codes: AgreementCode[]) => {
  return request.get<{ data: Agreement[] }>(
    `/agreements/active?codes=${codes.join(',')}`
  )
}

/**
 * 签署协议（付费场景使用）
 * 注册场景的签署在注册接口中一并处理
 */
export const signAgreements = (data: SignAgreementDto) => {
  return request.post<{ success: boolean; signedCount: number }>(
    '/agreements/sign',
    data
  )
}

/**
 * 检查用户是否已签署最新版本协议
 * @param codes 协议代码数组
 * @param signatureType 签署场景（可选）
 * @param orderId 关联订单ID（付费场景可选）
 */
export const checkSignatureStatus = (
  codes: AgreementCode[],
  signatureType?: SignatureType,
  orderId?: string
) => {
  const params = new URLSearchParams()
  params.append('codes', codes.join(','))
  if (signatureType) params.append('signatureType', signatureType)
  if (orderId) params.append('orderId', orderId)
  return request.get<CheckSignatureResponse>(`/agreements/check?${params}`)
}

// ==================== 管理端 API ====================

/**
 * 获取所有协议列表（含历史版本）
 */
export const getAllAgreements = () => {
  return request.get<{ data: Agreement[] }>('/admin/agreements')
}

/**
 * 获取协议详情
 */
export const getAgreementById = (id: string) => {
  return request.get<{ data: Agreement }>(`/admin/agreements/${id}`)
}

/**
 * 创建新协议
 */
export const createAgreement = (data: CreateAgreementDto) => {
  return request.post<{ data: Agreement }>('/admin/agreements', data)
}

/**
 * 更新协议（仅草稿状态可更新）
 */
export const updateAgreement = (id: string, data: UpdateAgreementDto) => {
  return request.put<{ data: Agreement }>(`/admin/agreements/${id}`, data)
}

/**
 * 发布协议（设为当前生效版本）
 */
export const publishAgreement = (id: string) => {
  return request.post<{ data: Agreement }>(`/admin/agreements/${id}/publish`)
}

/**
 * 删除协议（仅草稿状态可删除）
 */
export const deleteAgreement = (id: string) => {
  return request.delete<{ success: boolean }>(`/admin/agreements/${id}`)
}
