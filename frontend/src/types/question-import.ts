/**
 * 试题导入相关类型定义
 */

// ==================== 枚举类型 ====================

export type ImportSourceType = 'pdf' | 'image' | 'text'

export type ImportBatchStatus =
  | 'pending'
  | 'uploading'
  | 'ocr_processing'
  | 'parsing'
  | 'ai_analyzing'
  | 'parsed'
  | 'confirmed'
  | 'failed'

export type AiAnalysisStatus = 'pending' | 'analyzing' | 'completed' | 'failed'

export type ImportItemStatus = 'pending' | 'edited' | 'confirmed' | 'skipped' | 'failed'

export type QuestionType = 'single_choice' | 'multiple_choice'

export type QuestionDifficulty = 'easy' | 'medium' | 'hard'

// ==================== 实体类型 ====================

/**
 * 导入批次（列表摘要）
 */
export interface ImportBatch {
  id: string
  name: string
  sourceType: ImportSourceType
  sourceFileName: string | null
  status: ImportBatchStatus
  totalQuestions: number
  successCount: number
  failedCount: number
  aiAnalyzedCount: number
  subjectId: string | null
  subjectName: string | null
  createdAt: string
  updatedAt: string
}

/**
 * 导入批次详情
 */
export interface ImportBatchDetail extends ImportBatch {
  sourceFilePath: string | null
  rawContent: string | null
  ocrResult: string | null
  parsedContent: string | null
  errorMessage: string | null
  adminId: string
  adminName: string
  confirmedAt: string | null
  items: ImportItem[]
}

/**
 * 导入项（单个解析出的题目）
 */
export interface ImportItem {
  id: string
  sequence: number
  type: QuestionType | null
  content: string
  options: Record<string, string> | null
  answer: string[] | null
  explanation: string | null
  difficulty: QuestionDifficulty | null
  knowledgePointIds: string[] | null
  knowledgePointNames: string[] | null
  rawText: string | null
  status: ImportItemStatus
  isValid: boolean
  validationErrors: string[] | null
  questionId: string | null
  aiAnalysisStatus: AiAnalysisStatus
  aiAnalysisError: string | null
  createdAt: string
  updatedAt: string
}

// ==================== DTO 类型 ====================

/**
 * 创建文本导入批次
 */
export interface CreateTextImportDto {
  name: string
  subjectId?: string
  rawContent: string
}

/**
 * 更新导入项
 */
export interface UpdateImportItemDto {
  type?: QuestionType
  content?: string
  options?: Record<string, string>
  answer?: string[]
  explanation?: string
  difficulty?: QuestionDifficulty
  knowledgePointIds?: string[]
  isValid?: boolean
}

/**
 * 确认入库
 */
export interface ConfirmImportDto {
  itemIds?: string[]
  subjectId?: string
  /** 是否启用自动分类（根据题目内容自动识别科目和知识点） */
  autoClassify?: boolean
}

// ==================== 通用类型 ====================

/**
 * 分页响应
 */
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ==================== 状态显示配置 ====================

/**
 * 批次状态显示配置
 */
export const BATCH_STATUS_CONFIG: Record<
  ImportBatchStatus,
  { label: string; color: string; bgColor: string }
> = {
  pending: { label: '待处理', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  uploading: { label: '上传中', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  ocr_processing: { label: 'OCR识别中', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  parsing: { label: '解析中', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  ai_analyzing: { label: 'AI分析中', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  parsed: { label: '待确认', color: 'text-green-600', bgColor: 'bg-green-100' },
  confirmed: { label: '已入库', color: 'text-emerald-600', bgColor: 'bg-emerald-100' },
  failed: { label: '失败', color: 'text-red-600', bgColor: 'bg-red-100' },
}

/**
 * AI 分析状态显示配置
 */
export const AI_ANALYSIS_STATUS_CONFIG: Record<
  AiAnalysisStatus,
  { label: string; color: string; bgColor: string; icon: string }
> = {
  pending: { label: '待分析', color: 'text-gray-500', bgColor: 'bg-gray-100', icon: 'clock' },
  analyzing: { label: '分析中', color: 'text-purple-600', bgColor: 'bg-purple-100', icon: 'loader' },
  completed: { label: '已完成', color: 'text-green-600', bgColor: 'bg-green-100', icon: 'check' },
  failed: { label: '失败', color: 'text-red-600', bgColor: 'bg-red-100', icon: 'x' },
}

/**
 * 导入项状态显示配置
 */
export const ITEM_STATUS_CONFIG: Record<
  ImportItemStatus,
  { label: string; color: string; bgColor: string }
> = {
  pending: { label: '待确认', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  edited: { label: '已编辑', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  confirmed: { label: '已入库', color: 'text-green-600', bgColor: 'bg-green-100' },
  skipped: { label: '已跳过', color: 'text-orange-600', bgColor: 'bg-orange-100' },
  failed: { label: '失败', color: 'text-red-600', bgColor: 'bg-red-100' },
}

/**
 * 题目类型显示配置
 */
export const QUESTION_TYPE_CONFIG: Record<QuestionType, { label: string }> = {
  single_choice: { label: '单选题' },
  multiple_choice: { label: '多选题' },
}

/**
 * 难度显示配置
 */
export const DIFFICULTY_CONFIG: Record<
  QuestionDifficulty,
  { label: string; color: string }
> = {
  easy: { label: '简单', color: 'text-green-600' },
  medium: { label: '中等', color: 'text-yellow-600' },
  hard: { label: '困难', color: 'text-red-600' },
}
