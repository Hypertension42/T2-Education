import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';

/**
 * 协议代码枚举
 * - USER_SERVICE: 用户服务协议
 * - PRIVACY_POLICY: 隐私政策
 * - PAYMENT_SERVICE: 付费服务协议
 */
export enum AgreementCode {
  USER_SERVICE = 'user_service',
  PRIVACY_POLICY = 'privacy_policy',
  PAYMENT_SERVICE = 'payment_service',
}

/**
 * 协议实体
 * 存储协议内容，支持版本管理
 */
@Entity('agreements')
@Index(['code', 'version'], { unique: true })
@Index(['code', 'isActive'])
export class Agreement extends BaseEntity {
  @Column({ length: 50 })
  code: AgreementCode;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ length: 20 })
  version: string;

  @Column({ name: 'is_required', default: true })
  isRequired: boolean;

  @Column({ name: 'is_active', default: false })
  isActive: boolean;

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date | null;
}
