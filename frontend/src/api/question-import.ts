import api from './index'
import type {
  ImportBatch,
  ImportBatchDetail,
  ImportItem,
  CreateTextImportDto,
  UpdateImportItemDto,
  ConfirmImportDto,
  PaginatedResponse,
} from '@/types/question-import'

/**
 * 试题导入 API
 */

// ==================== 批次管理 ====================

/**
 * 上传文件创建导入批次
 */
export async function uploadFile(
  file: File,
  name?: string,
  subjectId?: string
): Promise<{ data: ImportBatch }> {
  const formData = new FormData()
  formData.append('file', file)
  if (name) formData.append('name', name)
  if (subjectId) formData.append('subjectId', subjectId)

  return api.post('/admin/question-import/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/**
 * 文本输入创建导入批次
 */
export async function createTextBatch(
  dto: CreateTextImportDto
): Promise<{ data: ImportBatch }> {
  return api.post('/admin/question-import/text', dto)
}

/**
 * 获取导入批次列表
 */
export async function getBatches(params?: {
  page?: number
  limit?: number
  status?: string
  subjectId?: string
}): Promise<{ data: PaginatedResponse<ImportBatch> }> {
  return api.get('/admin/question-import/batches', { params })
}

/**
 * 获取批次详情
 */
export async function getBatchDetail(id: string): Promise<{ data: ImportBatchDetail }> {
  return api.get(`/admin/question-import/batches/${id}`)
}

/**
 * 更新批次信息
 */
export async function updateBatch(
  id: string,
  data: { name?: string; subjectId?: string }
): Promise<{ data: ImportBatch }> {
  return api.put(`/admin/question-import/batches/${id}`, data)
}

/**
 * 删除批次
 */
export async function deleteBatch(id: string): Promise<{ success: boolean }> {
  return api.delete(`/admin/question-import/batches/${id}`)
}

// ==================== 导入项管理 ====================

/**
 * 获取导入项详情
 */
export async function getItem(id: string): Promise<{ data: ImportItem }> {
  return api.get(`/admin/question-import/items/${id}`)
}

/**
 * 更新导入项
 */
export async function updateItem(
  id: string,
  dto: UpdateImportItemDto
): Promise<{ data: ImportItem }> {
  return api.put(`/admin/question-import/items/${id}`, dto)
}

/**
 * 跳过导入项
 */
export async function skipItem(id: string): Promise<{ data: ImportItem }> {
  return api.put(`/admin/question-import/items/${id}/skip`)
}

// ==================== 解析与入库 ====================

/**
 * 触发 OCR 识别
 */
export async function triggerOcr(batchId: string): Promise<{ message: string; batchId: string }> {
  return api.post(`/admin/question-import/batches/${batchId}/ocr`)
}

/**
 * 触发 AI 解析
 */
export async function triggerParse(batchId: string): Promise<{ message: string; batchId: string }> {
  return api.post(`/admin/question-import/batches/${batchId}/parse`)
}

/**
 * 一键处理（OCR + 解析）
 */
export async function triggerProcess(batchId: string): Promise<{ message: string; batchId: string }> {
  return api.post(`/admin/question-import/batches/${batchId}/process`)
}

/**
 * 确认入库
 */
export async function confirmImport(
  batchId: string,
  dto: ConfirmImportDto
): Promise<{
  data: {
    successCount: number
    failedCount: number
    errors: Array<{ sequence: number; error: string }>
  }
}> {
  return api.post(`/admin/question-import/batches/${batchId}/confirm`, dto)
}

// ==================== 知识点相关 ====================

/**
 * 获取知识点树
 */
export async function getKnowledgePointTree(
  subjectId: string
): Promise<{ data: KnowledgePointTreeNode[] }> {
  return api.get(`/admin/knowledge-points/tree/${subjectId}`)
}

/**
 * 知识点树节点
 */
export interface KnowledgePointTreeNode {
  id: string
  name: string
  description: string | null
  level: number
  questionCount: number
  children: KnowledgePointTreeNode[]
}
