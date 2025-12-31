import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';

/**
 * 验证码用途枚举
 */
export enum CodePurpose {
  LOGIN = 'login', // 登录
  REGISTER = 'register', // 注册
  RESET_PASSWORD = 'reset_password', // 重置密码
}

/**
 * 短信验证码实体
 * 用于存储和验证手机验证码
 */
@Entity('sms_verification_codes')
export class SmsVerificationCode extends BaseEntity {
  @Column({ type: 'varchar', length: 20 })
  @Index()
  phone: string;

  @Column({ type: 'varchar', length: 6 })
  code: string;

  @Column({ type: 'enum', enum: CodePurpose })
  @Index()
  purpose: CodePurpose;

  @Column({ name: 'expires_at', type: 'timestamp' })
  @Index()
  expiresAt: Date;

  @Column({ type: 'boolean', default: false })
  @Index()
  verified: boolean;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt: Date | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;
}
