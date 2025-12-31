import { Entity, Column, ManyToOne, JoinColumn, Index, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';
import { Question } from './question.entity';

@Entity('wrong_questions')
@Unique(['userId', 'questionId'])
@Index(['userId'])
export class WrongQuestion extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'question_id' })
  questionId: string;

  @Column({ name: 'wrong_count', type: 'int', default: 1 })
  wrongCount: number;

  @Column({ name: 'last_wrong_at', type: 'timestamp', default: () => 'NOW()' })
  lastWrongAt: Date;

  @Column({ name: 'is_mastered', type: 'boolean', default: false })
  isMastered: boolean;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: Question;
}
