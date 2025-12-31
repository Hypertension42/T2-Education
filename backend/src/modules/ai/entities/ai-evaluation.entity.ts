import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';

export enum EvaluationStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * 学习概况数据
 */
export interface LearningOverview {
  totalExams: number;
  totalQuestions: number;
  correctQuestions: number;
  accuracy: number;
  totalTimeSpent: number; // 秒
  avgTimePerQuestion: number; // 秒
  studyDays: number; // 学习天数
}

/**
 * 科目分析数据
 */
export interface SubjectAnalysis {
  subjectId: string;
  subjectName: string;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  avgTimePerQuestion: number;
  wrongCount: number;
  masteryLevel: 'excellent' | 'good' | 'average' | 'weak' | 'critical';
}

/**
 * 难度分析数据
 */
export interface DifficultyAnalysis {
  difficulty: string;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  avgTime: number;
}

/**
 * 错题分析数据
 */
export interface WrongQuestionAnalysis {
  totalWrongCount: number;
  frequentWrongSubjects: Array<{
    subjectId: string;
    subjectName: string;
    wrongCount: number;
  }>;
  frequentWrongDifficulty: Array<{
    difficulty: string;
    wrongCount: number;
  }>;
}

/**
 * 时间分布分析
 */
export interface TimeDistributionAnalysis {
  preferredStudyHours: number[]; // 偏好学习时段
  avgTimeByDifficulty: Array<{
    difficulty: string;
    avgTime: number;
  }>;
  weeklyPattern: Array<{
    dayOfWeek: number;
    count: number;
    totalTime: number;
  }>;
}

/**
 * AI 评估报告
 */
export interface EvaluationReport {
  // 原始数据
  learningOverview: LearningOverview;
  subjectAnalysis: SubjectAnalysis[];
  difficultyAnalysis: DifficultyAnalysis[];
  wrongQuestionAnalysis: WrongQuestionAnalysis;
  timeDistribution: TimeDistributionAnalysis;

  // AI 分析结果
  overallAssessment: string; // 整体评价
  strengthAreas: string[]; // 优势领域
  weaknessAreas: string[]; // 薄弱领域
  studyEfficiencyScore: number; // 学习效率评分 (0-100)
  knowledgeMasteryScore: number; // 知识掌握评分 (0-100)
  improvementSuggestions: string[]; // 改进建议
  studyPlan: string; // 学习计划建议
  encouragement: string; // 鼓励话语
}

@Entity('ai_evaluations')
@Index(['userId', 'createdAt'])
export class AiEvaluation extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({ type: 'jsonb', nullable: true })
  weakPoints: Record<string, any> | null;

  @Column({ type: 'text', nullable: true })
  suggestions: string | null;

  @Column({
    type: 'enum',
    enum: EvaluationStatus,
    default: EvaluationStatus.PENDING,
  })
  status: EvaluationStatus;

  @Column({ name: 'points_cost', type: 'int', default: 50 })
  pointsCost: number;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  /**
   * 完整的评估报告数据
   */
  @Column({ name: 'report_data', type: 'jsonb', nullable: true })
  reportData: EvaluationReport | null;

  /**
   * 评估时的学习数据快照（用于对比）
   */
  @Column({ name: 'snapshot_data', type: 'jsonb', nullable: true })
  snapshotData: {
    totalExams: number;
    totalQuestions: number;
    accuracy: number;
  } | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
