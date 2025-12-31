import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';
import { Subject } from './subject.entity';
import { QuestionImportItem } from './question-import-item.entity';

/**
 * 导入来源类型
 */
export enum ImportSourceType {
  PDF = 'pdf',
  IMAGE = 'image',
  TEXT = 'text',
}

/**
 * 导入批次状态
 */
export enum ImportBatchStatus {
  PENDING = 'pending', // 待处理
  UPLOADING = 'uploading', // 文件上传中
  OCR_PROCESSING = 'ocr_processing', // OCR 识别中
  PARSING = 'parsing', // 规则解析中
  AI_ANALYZING = 'ai_analyzing', // AI 智能分析中
  PARSED = 'parsed', // 解析完成，待确认
  CONFIRMED = 'confirmed', // 已确认入库
  FAILED = 'failed', // 处理失败
}

/**
 * 试题导入批次实体
 * 记录每次导入操作的信息
 */
@Entity('question_import_batches')
@Index(['adminId'])
@Index(['status'])
@Index(['createdAt'])
export class QuestionImportBatch extends BaseEntity {
  @Column({ name: 'admin_id' })
  adminId: string;

  @Column({ name: 'subject_id', nullable: true })
  subjectId: string | null;

  @Column({ length: 200 })
  name: string;

  @Column({ name: 'source_type', type: 'varchar', length: 20 })
  sourceType: ImportSourceType;

  @Column({
    name: 'source_file_path',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  sourceFilePath: string | null;

  @Column({
    name: 'source_file_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  sourceFileName: string | null;

  @Column({ name: 'raw_content', type: 'text', nullable: true })
  rawContent: string | null;

  @Column({ name: 'ocr_result', type: 'text', nullable: true })
  ocrResult: string | null;

  @Column({ name: 'parsed_content', type: 'text', nullable: true })
  parsedContent: string | null;

  @Column({ type: 'varchar', length: 20, default: ImportBatchStatus.PENDING })
  status: ImportBatchStatus;

  @Column({ name: 'total_questions', type: 'int', default: 0 })
  totalQuestions: number;

  @Column({ name: 'success_count', type: 'int', default: 0 })
  successCount: number;

  @Column({ name: 'failed_count', type: 'int', default: 0 })
  failedCount: number;

  @Column({ name: 'ai_analyzed_count', type: 'int', default: 0 })
  aiAnalyzedCount: number;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
  confirmedAt: Date | null;

  // 关联：操作管理员
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'admin_id' })
  admin: User;

  // 关联：目标科目
  @ManyToOne(() => Subject, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subject_id' })
  subject: Subject | null;

  // 关联：导入项列表
  @OneToMany(() => QuestionImportItem, (item) => item.batch)
  items: QuestionImportItem[];
}
