import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';
import { Order } from '../../orders/entities/order.entity';
import { Agreement } from './agreement.entity';

/**
 * 签署场景枚举
 * - REGISTRATION: 注册时签署
 * - PAYMENT: 付费时签署
 */
export enum SignatureType {
  REGISTRATION = 'registration',
  PAYMENT = 'payment',
}

/**
 * 用户协议签署记录实体
 * 记录用户签署的每份协议
 */
@Entity('user_agreement_signatures')
@Index(['userId', 'agreementId'])
@Index(['userId', 'signatureType'])
export class UserAgreementSignature extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'agreement_id' })
  agreementId: string;

  @Column({ name: 'signature_type', length: 20 })
  signatureType: SignatureType;

  @Column({ name: 'related_order_id', type: 'uuid', nullable: true })
  relatedOrderId: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 500, nullable: true })
  userAgent: string | null;

  @Column({ name: 'signed_at', type: 'timestamp', default: () => 'now()' })
  signedAt: Date;

  // 关联关系
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Agreement, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'agreement_id' })
  agreement: Agreement;

  @ManyToOne(() => Order, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'related_order_id' })
  relatedOrder: Order | null;
}
