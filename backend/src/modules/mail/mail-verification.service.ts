import {
  Injectable,
  Logger,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, IsNull, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  MailVerificationCode,
  CodePurpose,
} from './entities/mail-verification-code.entity';
import { MailService } from './mail.service';

/**
 * 邮件验证码业务服务
 * 负责验证码的生成、发送、验证和清理
 */
@Injectable()
export class MailVerificationService {
  private readonly logger = new Logger(MailVerificationService.name);

  constructor(
    @InjectRepository(MailVerificationCode)
    private readonly codeRepo: Repository<MailVerificationCode>,
    private readonly mailService: MailService,
  ) {}

  /**
   * 发送验证码
   * @param email 邮箱地址
   * @param purpose 用途
   * @param ipAddress 请求IP
   */
  async sendCode(
    email: string,
    purpose: CodePurpose,
    ipAddress: string,
  ): Promise<void> {
    // 1. 频率限制检查：同一邮箱1分钟内只能发送1次
    await this.checkEmailRateLimit(email, purpose);

    // 2. IP 限制检查：同一IP 1小时内最多发送10次
    await this.checkIpRateLimit(ipAddress);

    // 3. 生成6位随机数字验证码
    const code = this.generateCode();

    // 4. 计算过期时间（5分钟后）
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // 5. 保存到数据库
    const verificationCode = this.codeRepo.create({
      email,
      code,
      purpose,
      expiresAt,
      ipAddress,
      verified: false,
    });
    await this.codeRepo.save(verificationCode);

    // 6. 调用邮件服务发送验证码
    const success = await this.mailService.sendVerificationCode(email, code);

    if (!success) {
      this.logger.error(
        `[SendCode] 邮件发送失败: email=${email}, purpose=${purpose}`,
      );
      throw new BadRequestException('验证码发送失败，请稍后重试');
    }

    this.logger.log(
      `[SendCode] 验证码发送成功: email=${email}, purpose=${purpose}, expiresAt=${expiresAt.toISOString()}`,
    );
  }

  /**
   * 验证验证码
   * @param email 邮箱地址
   * @param code 验证码
   * @param purpose 用途
   * @returns 是否验证成功
   */
  async verifyCode(
    email: string,
    code: string,
    purpose: CodePurpose,
  ): Promise<boolean> {
    // 1. 查询未验证的验证码
    const verificationCode = await this.codeRepo.findOne({
      where: {
        email,
        code,
        purpose,
        verified: false,
        deletedAt: IsNull(),
      },
      order: { createdAt: 'DESC' },
    });

    // 2. 验证码不存在
    if (!verificationCode) {
      this.logger.warn(
        `[VerifyCode] 验证码不存在: email=${email}, code=${code}, purpose=${purpose}`,
      );
      return false;
    }

    // 3. 验证码已过期
    if (verificationCode.expiresAt < new Date()) {
      this.logger.warn(
        `[VerifyCode] 验证码已过期: email=${email}, code=${code}, expiresAt=${verificationCode.expiresAt.toISOString()}`,
      );
      return false;
    }

    // 4. 标记为已验证
    verificationCode.verified = true;
    verificationCode.verifiedAt = new Date();
    await this.codeRepo.save(verificationCode);

    this.logger.log(
      `[VerifyCode] 验证码验证成功: email=${email}, purpose=${purpose}`,
    );
    return true;
  }

  /**
   * 检查邮箱发送频率限制
   * 同一邮箱1分钟内只能发送1次
   */
  private async checkEmailRateLimit(
    email: string,
    purpose: CodePurpose,
  ): Promise<void> {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);

    const recentCode = await this.codeRepo.findOne({
      where: {
        email,
        purpose,
        createdAt: MoreThan(oneMinuteAgo),
        deletedAt: IsNull(),
      },
      order: { createdAt: 'DESC' },
    });

    if (recentCode) {
      const waitSeconds = Math.ceil(
        (recentCode.createdAt.getTime() + 60 * 1000 - Date.now()) / 1000,
      );
      throw new HttpException(
        `发送过于频繁，请 ${waitSeconds} 秒后再试`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * 检查 IP 发送频率限制
   * 同一IP 1小时内最多发送10次
   */
  private async checkIpRateLimit(ipAddress: string): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const count = await this.codeRepo.count({
      where: {
        ipAddress,
        createdAt: MoreThan(oneHourAgo),
        deletedAt: IsNull(),
      },
    });

    if (count >= 10) {
      throw new HttpException(
        '发送次数过多，请稍后再试',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * 生成6位随机数字验证码
   */
  private generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * 定时清理过期验证码
   * 每天凌晨2点执行，删除7天前的验证码
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupExpiredCodes(): Promise<void> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const result = await this.codeRepo.softDelete({
      createdAt: LessThan(sevenDaysAgo),
    });

    this.logger.log(
      `[CleanupExpiredCodes] 清理过期验证码完成，删除 ${result.affected || 0} 条记录`,
    );
  }
}
