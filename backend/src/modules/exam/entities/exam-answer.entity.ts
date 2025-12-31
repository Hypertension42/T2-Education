import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { Question } from '../../questions/entities/question.entity';
import { ExamSession } from './exam-session.entity';

/**
 * 考试答题记录实体
 */
@Entity('exam_answers')
@Index(['examSessionId'])
@Index(['questionId'])
@Index(['examSessionId', 'questionId'], { unique: true })
export class ExamAnswer extends BaseEntity {
  @Column({ name: 'exam_session_id' })
  examSessionId: string;

  @Column({ name: 'question_id' })
  questionId: string;

  /** 题目序号（从1开始） */
  @Column({ type: 'int' })
  sequence: number;

  /** 用户答案 */
  @Column({ name: 'user_answer', type: 'jsonb', nullable: true })
  userAnswer: string[] | null;

  /** 是否正确 */
  @Column({ name: 'is_correct', type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  /** 得分 */
  @Column({ type: 'int', default: 0 })
  score: number;

  /** 该题满分 */
  @Column({ name: 'max_score', type: 'int' })
  maxScore: number;

  /** 答题用时（秒） */
  @Column({ name: 'time_spent', type: 'int', default: 0 })
  timeSpent: number;

  /** 是否已作答 */
  @Column({ name: 'is_answered', type: 'boolean', default: false })
  isAnswered: boolean;

  /** 是否已添加到错题本 */
  @Column({ name: 'added_to_wrong_book', type: 'boolean', default: false })
  addedToWrongBook: boolean;

  // 关联
  @ManyToOne(() => ExamSession, (session) => session.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'exam_session_id' })
  examSession: ExamSession;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;
}
