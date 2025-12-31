import {
  Injectable,
  Logger,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, IsNull } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  SmsVerificationCode,
  CodePurpose,
} from './entities/sms-verification-code.entity';
import { SmsService } from './sms.service';

/**
 * 短信验证码业务服务
 * 负责验证码的生成、发送、验证和清理
 */
@Injectable()
export class SmsVerificationService {
  private readonly logger = new Logger(SmsVerificationService.name);

  constructor(
    @InjectRepository(SmsVerificationCode)
    private readonly codeRepo: Repository<SmsVerificationCode>,
    private readonly smsService: SmsService,
  ) {}

  /**
   * 发送验证码
   * @param phone 手机号
   * @param purpose 用途
   * @param ipAddress 请求IP
   */
  async sendCode(
    phone: string,
    purpose: CodePurpose,
    ipAddress: string,
  ): Promise<void> {
    // 1. 频率限制检查：同一手机号1分钟内只能发送1次
    await this.checkPhoneRateLimit(phone, purpose);

    // 2. IP 限制检查：同一IP 1小时内最多发送10次
    await this.checkIpRateLimit(ipAddress);

    // 3. 生成6位随机数字验证码
    const code = this.generateCode();

    // 4. 计算过期时间（5分钟后）
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // 5. 保存到数据库
    const verificationCode = this.codeRepo.create({
      phone,
      code,
      purpose,
      expiresAt,
      ipAddress,
      verified: false,
    });
    await this.codeRepo.save(verificationCode);

    // 6. 调用短信服务发送验证码
    const success = await this.smsService.sendVerificationCode(phone, code);

    if (!success) {
      this.logger.error(
        `[SendCode] 短信发送失败: phone=${phone}, purpose=${purpose}`,
      );
      throw new BadRequestException('验证码发送失败，请稍后重试');
    }

    this.logger.log(
      `[SendCode] 验证码发送成功: phone=${phone}, purpose=${purpose}, expiresAt=${expiresAt.toISOString()}`,
    );
  }

  /**
   * 验证验证码
   * @param phone 手机号
   * @param code 验证码
   * @param purpose 用途
   * @returns 是否验证成功
   */
  async verifyCode(
    phone: string,
    code: string,
    purpose: CodePurpose,
  ): Promise<boolean> {
    // 1. 查询未验证的验证码
    const verificationCode = await this.codeRepo.findOne({
      where: {
        phone,
        code,
        purpose,
        verified: false,
        deletedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC', // 获取最新的验证码
      },
    });

    // 2. 验证码不存在
    if (!verificationCode) {
      this.logger.warn(
        `[VerifyCode] 验证码不存在或已使用: phone=${phone}, code=${code}, purpose=${purpose}`,
      );
      return false;
    }

    // 3. 检查是否过期
    if (new Date() > verificationCode.expiresAt) {
      this.logger.warn(
        `[VerifyCode] 验证码已过期: phone=${phone}, code=${code}, expiresAt=${verificationCode.expiresAt.toISOString()}`,
      );
      return false;
    }

    // 4. 验证成功，标记为已验证
    verificationCode.verified = true;
    verificationCode.verifiedAt = new Date();
    await this.codeRepo.save(verificationCode);

    this.logger.log(
      `[VerifyCode] 验证码验证成功: phone=${phone}, purpose=${purpose}`,
    );
    return true;
  }

  /**
   * 检查手机号发送频率限制
   * 同一手机号1分钟内只能发送1次
   */
  private async checkPhoneRateLimit(
    phone: string,
    purpose: CodePurpose,
  ): Promise<void> {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);

    const recentCode = await this.codeRepo.findOne({
      where: {
        phone,
        purpose,
        createdAt: MoreThan(oneMinuteAgo),
        deletedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    if (recentCode) {
      const waitSeconds = Math.ceil(
        (recentCode.createdAt.getTime() + 60 * 1000 - Date.now()) / 1000,
      );
      this.logger.warn(
        `[RateLimit] 手机号发送频率超限: phone=${phone}, waitSeconds=${waitSeconds}`,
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
      this.logger.warn(
        `[RateLimit] IP发送频率超限: ip=${ipAddress}, count=${count}`,
      );
      throw new HttpException(
        '发送次数过多，请1小时后再试',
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
   * 清理过期验证码（定时任务）
   * 每10分钟执行一次
   */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async cleanExpiredCodes(): Promise<void> {
    const now = new Date();

    // 软删除过期的验证码
    const result = await this.codeRepo
      .createQueryBuilder()
      .softDelete()
      .where('expires_at < :now', { now })
      .andWhere('deleted_at IS NULL')
      .execute();

    if (result.affected && result.affected > 0) {
      this.logger.log(
        `[CleanExpired] 清理过期验证码: count=${result.affected}`,
      );
    }
  }
}
