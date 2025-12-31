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
import { Subject } from '../../questions/entities/subject.entity';
import { ExamAnswer } from './exam-answer.entity';

/**
 * 考试会话状态
 */
export enum ExamSessionStatus {
  IN_PROGRESS = 'in_progress', // 进行中
  COMPLETED = 'completed', // 已完成
  ABANDONED = 'abandoned', // 已放弃
}

/**
 * 考试配置接口
 */
export interface ExamConfig {
  /** 题目数量配置 { easy: 5, medium: 10, hard: 5 } */
  difficultyDistribution?: Record<string, number>;
  /** 知识点ID列表 */
  knowledgePointIds?: string[];
  /** 题型配置 */
  questionTypes?: string[];
  /** 是否随机排序 */
  shuffleQuestions?: boolean;
  /** 每题分值（如果不指定则平均分配） */
  pointsPerQuestion?: number;
}

/**
 * 考试会话实体
 */
@Entity('exam_sessions')
@Index(['userId'])
@Index(['subjectId'])
@Index(['status'])
export class ExamSession extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'subject_id' })
  subjectId: string;

  @Column({ length: 200 })
  name: string;

  /** 考试配置 */
  @Column({ type: 'jsonb', default: {} })
  config: ExamConfig;

  /** 题目ID列表（按顺序） */
  @Column({ name: 'question_ids', type: 'jsonb', default: [] })
  questionIds: string[];

  /** 分值配置：{ questionId: score } */
  @Column({ name: 'score_config', type: 'jsonb', default: {} })
  scoreConfig: Record<string, number>;

  /** 总分 */
  @Column({ name: 'total_score', type: 'int', default: 100 })
  totalScore: number;

  /** 状态 */
  @Column({
    type: 'enum',
    enum: ExamSessionStatus,
    default: ExamSessionStatus.IN_PROGRESS,
  })
  status: ExamSessionStatus;

  /** 时间限制（秒） */
  @Column({ name: 'time_limit', type: 'int', nullable: true })
  timeLimit: number | null;

  /** 已用时间（秒） */
  @Column({ name: 'time_spent', type: 'int', default: 0 })
  timeSpent: number;

  /** 得分 */
  @Column({ type: 'int', nullable: true })
  score: number | null;

  /** 答对题数 */
  @Column({ name: 'correct_count', type: 'int', default: 0 })
  correctCount: number;

  /** 答错题数 */
  @Column({ name: 'wrong_count', type: 'int', default: 0 })
  wrongCount: number;

  /** 已换题次数 */
  @Column({ name: 'replaced_count', type: 'int', default: 0 })
  replacedCount: number;

  /** 开始时间 */
  @Column({ name: 'started_at', type: 'timestamp', default: () => 'now()' })
  startedAt: Date;

  /** 完成时间 */
  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  // 关联
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject: Subject;

  @OneToMany(() => ExamAnswer, (answer) => answer.examSession)
  answers: ExamAnswer[];
}
