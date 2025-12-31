import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';

@Entity('subjects')
export class Subject extends BaseEntity {
  @Column({ unique: true, length: 100 })
  @Index()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'question_count', type: 'int', default: 0 })
  questionCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
