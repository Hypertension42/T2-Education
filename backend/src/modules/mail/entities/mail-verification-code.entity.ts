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
 * 邮件验证码实体
 * 用于存储和验证邮箱验证码
 */
@Entity('mail_verification_codes')
export class MailVerificationCode extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  @Index()
  email: string;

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
