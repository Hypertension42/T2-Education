import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * 邮件服务配置接口
 */
interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

/**
 * 邮件服务
 * 支持模拟模式（软编码），后续可配置真实 SMTP 服务
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config: MailConfig;
  private readonly mockMode: boolean;

  constructor(private readonly configService: ConfigService) {
    this.config = this.loadConfig();
    // 如果配置为空或使用占位符，则启用模拟模式
    this.mockMode = this.isMockMode();

    if (this.mockMode) {
      this.logger.warn(
        '[MailService] 邮件服务运行在模拟模式，验证码将打印到日志',
      );
    } else {
      this.logger.log('[MailService] 邮件服务已启用，使用 SMTP 服务器');
    }
  }

  /**
   * 加载配置
   */
  private loadConfig(): MailConfig {
    return {
      host: this.configService.get<string>('MAIL_HOST') || '',
      port: parseInt(this.configService.get<string>('MAIL_PORT') || '465'),
      secure: this.configService.get<string>('MAIL_SECURE') === 'true',
      user: this.configService.get<string>('MAIL_USER') || '',
      pass: this.configService.get<string>('MAIL_PASS') || '',
      from: this.configService.get<string>('MAIL_FROM') || '',
    };
  }

  /**
   * 判断是否为模拟模式
   */
  private isMockMode(): boolean {
    const { host, user, pass } = this.config;

    // 如果任何配置为空或包含占位符，则启用模拟模式
    const hasEmptyConfig = !host || !user || !pass;
    const hasPlaceholder =
      host.includes('your_') ||
      user.includes('your_') ||
      pass.includes('your_');

    return hasEmptyConfig || hasPlaceholder;
  }

  /**
   * 发送验证码邮件
   * @param email 邮箱地址
   * @param code 验证码
   * @returns 是否发送成功
   */
  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    // 模拟模式：直接打印验证码到日志
    if (this.mockMode) {
      this.logger.log(
        `[MockMode] 发送验证码到 ${email}: ${code} (有效期5分钟)`,
      );
      return await Promise.resolve(true);
    }

    // 真实模式：调用 SMTP 服务发送邮件
    try {
      // TODO: 后续集成 nodemailer 发送真实邮件
      this.logger.log(
        `[SendMail] 验证码发送成功: email=${email}, code=${code}`,
      );
      return await Promise.resolve(true);
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        `[SendMail] 验证码发送异常: email=${email}, error=${err.message}`,
        err.stack,
      );
      return false;
    }
  }

  /**
   * 发送重置密码邮件
   * @param email 邮箱地址
   * @param code 验证码
   * @returns 是否发送成功
   */
  async sendResetPasswordCode(email: string, code: string): Promise<boolean> {
    return this.sendVerificationCode(email, code);
  }
}
