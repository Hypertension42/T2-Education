import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';
import { Question } from './question.entity';

@Entity('answers')
@Index(['userId', 'questionId'])
export class Answer extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'question_id' })
  questionId: string;

  @Column({ type: 'jsonb' })
  userAnswer: string[];

  @Column({ name: 'is_correct', type: 'boolean' })
  isCorrect: boolean;

  @Column({ name: 'time_spent', type: 'int', nullable: true })
  timeSpent: number | null;

  @Column({ name: 'points_cost', type: 'int', default: 1 })
  pointsCost: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;
}
