import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { Question, QuestionType, QuestionDifficulty } from './question.entity';
import { QuestionImportBatch } from './question-import-batch.entity';

/**
 * 导入项状态
 */
export enum ImportItemStatus {
  PENDING = 'pending', // 待处理
  EDITED = 'edited', // 已编辑
  CONFIRMED = 'confirmed', // 已确认入库
  SKIPPED = 'skipped', // 跳过
  FAILED = 'failed', // 入库失败
}

/**
 * AI 分析状态
 */
export enum AiAnalysisStatus {
  PENDING = 'pending', // 待分析
  ANALYZING = 'analyzing', // 分析中
  COMPLETED = 'completed', // 分析完成
  FAILED = 'failed', // 分析失败
}

/**
 * 试题导入项实体
 * 存储单个解析出的题目信息（临时数据）
 */
@Entity('question_import_items')
@Index(['batchId'])
@Index(['batchId', 'sequence'])
export class QuestionImportItem extends BaseEntity {
  @Column({ name: 'batch_id' })
  batchId: string;

  @Column({ type: 'int' })
  sequence: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  type: QuestionType | null;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  options: Record<string, string> | null;

  @Column({ type: 'jsonb', nullable: true })
  answer: string[] | null;

  @Column({ type: 'text', nullable: true })
  explanation: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  difficulty: QuestionDifficulty | null;

  @Column({ name: 'knowledge_point_ids', type: 'jsonb', nullable: true })
  knowledgePointIds: string[] | null;

  @Column({ name: 'knowledge_point_names', type: 'jsonb', nullable: true })
  knowledgePointNames: string[] | null;

  @Column({ name: 'raw_text', type: 'text', nullable: true })
  rawText: string | null;

  @Column({ type: 'varchar', length: 20, default: ImportItemStatus.PENDING })
  status: ImportItemStatus;

  @Column({ name: 'is_valid', type: 'boolean', default: true })
  isValid: boolean;

  @Column({ name: 'validation_errors', type: 'jsonb', nullable: true })
  validationErrors: string[] | null;

  @Column({ name: 'question_id', nullable: true })
  questionId: string | null;

  @Column({
    name: 'ai_analysis_status',
    type: 'varchar',
    length: 20,
    default: AiAnalysisStatus.PENDING,
  })
  aiAnalysisStatus: AiAnalysisStatus;

  @Column({ name: 'ai_analysis_error', type: 'text', nullable: true })
  aiAnalysisError: string | null;

  // 关联：所属批次
  @ManyToOne(() => QuestionImportBatch, (batch) => batch.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'batch_id' })
  batch: QuestionImportBatch;

  // 关联：创建的正式题目（确认后）
  @ManyToOne(() => Question, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'question_id' })
  question: Question | null;
}
