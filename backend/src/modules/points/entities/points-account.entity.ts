import { Entity, Column, OneToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';

@Entity('points_accounts')
export class PointsAccount extends BaseEntity {
  @Column({ name: 'user_id', unique: true })
  @Index()
  userId: string;

  @Column({ type: 'int', default: 0 })
  balance: number;

  @Column({ name: 'total_earned', type: 'int', default: 0 })
  totalEarned: number;

  @Column({ name: 'total_spent', type: 'int', default: 0 })
  totalSpent: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
