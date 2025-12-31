import {
  IsString,
  IsOptional,
  IsUUID,
  IsEnum,
  IsArray,
  IsBoolean,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ImportSourceType,
  ImportBatchStatus,
} from '../entities/question-import-batch.entity';
import { ImportItemStatus } from '../entities/question-import-item.entity';
import { QuestionType, QuestionDifficulty } from '../entities/question.entity';

// ==================== 导入批次 DTO ====================

/**
 * 创建导入批次 DTO（文本直接输入）
 */
export class CreateTextImportDto {
  @ApiProperty({ description: '批次名称' })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ description: '目标科目ID' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiProperty({ description: '试题文本内容（Markdown格式）' })
  @IsString()
  rawContent: string;
}

/**
 * 查询导入批次 DTO
 */
export class QueryImportBatchesDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: '每页数量', default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ description: '状态筛选', enum: ImportBatchStatus })
  @IsOptional()
  @IsEnum(ImportBatchStatus)
  status?: ImportBatchStatus;

  @ApiPropertyOptional({ description: '科目ID筛选' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;
}

/**
 * 更新导入批次 DTO
 */
export class UpdateImportBatchDto {
  @ApiPropertyOptional({ description: '批次名称' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ description: '目标科目ID' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;
}

// ==================== 导入项 DTO ====================

/**
 * 更新导入项 DTO（人工编辑单个题目）
 */
export class UpdateImportItemDto {
  @ApiPropertyOptional({ description: '题目类型', enum: QuestionType })
  @IsOptional()
  @IsEnum(QuestionType)
  type?: QuestionType;

  @ApiPropertyOptional({ description: '题目内容' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({
    description: '选项',
    example: { A: '选项A', B: '选项B' },
  })
  @IsOptional()
  options?: Record<string, string>;

  @ApiPropertyOptional({ description: '正确答案', example: ['A'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  answer?: string[];

  @ApiPropertyOptional({ description: '解析' })
  @IsOptional()
  @IsString()
  explanation?: string;

  @ApiPropertyOptional({ description: '难度', enum: QuestionDifficulty })
  @IsOptional()
  @IsEnum(QuestionDifficulty)
  difficulty?: QuestionDifficulty;

  @ApiPropertyOptional({ description: '知识点ID列表' })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  knowledgePointIds?: string[];

  @ApiPropertyOptional({ description: '是否有效' })
  @IsOptional()
  @IsBoolean()
  isValid?: boolean;
}

/**
 * 批量更新导入项状态 DTO
 */
export class BatchUpdateItemsStatusDto {
  @ApiProperty({ description: '导入项ID列表' })
  @IsArray()
  @IsUUID('all', { each: true })
  itemIds: string[];

  @ApiProperty({ description: '目标状态', enum: ImportItemStatus })
  @IsEnum(ImportItemStatus)
  status: ImportItemStatus;
}

// ==================== 解析相关 DTO ====================

/**
 * 触发 OCR 识别 DTO
 */
export class TriggerOcrDto {
  @ApiProperty({ description: '批次ID' })
  @IsUUID()
  batchId: string;
}

/**
 * 触发 AI 解析 DTO
 */
export class TriggerParseDto {
  @ApiProperty({ description: '批次ID' })
  @IsUUID()
  batchId: string;

  @ApiPropertyOptional({ description: '默认科目ID（用于知识点匹配）' })
  @IsOptional()
  @IsUUID()
  subjectId?: string;
}

/**
 * 确认入库 DTO
 */
export class ConfirmImportDto {
  @ApiPropertyOptional({
    description: '要入库的导入项ID列表（空则入库所有有效项）',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  itemIds?: string[];

  @ApiPropertyOptional({
    description: '目标科目ID（autoClassify为true时可不填）',
  })
  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @ApiPropertyOptional({
    description: '是否启用自动分类（根据题目内容自动识别科目和知识点）',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  autoClassify?: boolean;
}

// ==================== 响应类型 ====================

/**
 * 导入批次摘要（列表展示）
 */
export interface ImportBatchSummary {
  id: string;
  name: string;
  sourceType: ImportSourceType;
  sourceFileName: string | null;
  status: ImportBatchStatus;
  totalQuestions: number;
  successCount: number;
  failedCount: number;
  subjectId: string | null;
  subjectName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 导入批次详情（包含导入项）
 */
export interface ImportBatchDetail {
  id: string;
  name: string;
  sourceType: ImportSourceType;
  sourceFileName: string | null;
  sourceFilePath: string | null;
  rawContent: string | null;
  ocrResult: string | null;
  parsedContent: string | null;
  status: ImportBatchStatus;
  totalQuestions: number;
  successCount: number;
  failedCount: number;
  aiAnalyzedCount: number;
  errorMessage: string | null;
  subjectId: string | null;
  subjectName: string | null;
  adminId: string;
  adminName: string;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: ImportItemDetail[];
}

/**
 * AI 分析状态
 */
export type AiAnalysisStatus = 'pending' | 'analyzing' | 'completed' | 'failed';

/**
 * 导入项详情
 */
export interface ImportItemDetail {
  id: string;
  sequence: number;
  type: QuestionType | null;
  content: string;
  options: Record<string, string> | null;
  answer: string[] | null;
  explanation: string | null;
  difficulty: QuestionDifficulty | null;
  knowledgePointIds: string[] | null;
  knowledgePointNames: string[] | null;
  rawText: string | null;
  status: ImportItemStatus;
  isValid: boolean;
  validationErrors: string[] | null;
  questionId: string | null;
  aiAnalysisStatus: AiAnalysisStatus;
  aiAnalysisError: string | null;
  createdAt: Date;
  updatedAt: Date;
}
