import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import axios from 'axios';

/**
 * 阿里云短信配置接口
 */
interface AliyunSmsConfig {
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateCode: string;
  region: string;
}

/**
 * 阿里云短信 API 响应接口
 */
interface AliyunSmsResponse {
  Code: string;
  Message: string;
  RequestId: string;
  BizId?: string;
}

/**
 * 短信服务
 * 封装阿里云短信 API，支持模拟模式
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly config: AliyunSmsConfig;
  private readonly mockMode: boolean;

  constructor(private readonly configService: ConfigService) {
    this.config = this.loadConfig();
    // 如果配置为空或使用占位符，则启用模拟模式
    this.mockMode = this.isMockMode();

    if (this.mockMode) {
      this.logger.warn(
        '[SmsService] 短信服务运行在模拟模式，验证码将打印到日志',
      );
    } else {
      this.logger.log('[SmsService] 短信服务已启用，使用阿里云短信 API');
    }
  }

  /**
   * 加载配置
   */
  private loadConfig(): AliyunSmsConfig {
    return {
      accessKeyId: this.configService.get<string>('SMS_ACCESS_KEY_ID') || '',
      accessKeySecret:
        this.configService.get<string>('SMS_ACCESS_KEY_SECRET') || '',
      signName: this.configService.get<string>('SMS_SIGN_NAME') || '',
      templateCode: this.configService.get<string>('SMS_TEMPLATE_CODE') || '',
      region: this.configService.get<string>('SMS_REGION') || 'cn-hangzhou',
    };
  }

  /**
   * 判断是否为模拟模式
   */
  private isMockMode(): boolean {
    const { accessKeyId, accessKeySecret, signName, templateCode } =
      this.config;

    // 如果任何配置为空或包含占位符，则启用模拟模式
    const hasEmptyConfig =
      !accessKeyId || !accessKeySecret || !signName || !templateCode;
    const hasPlaceholder =
      accessKeyId.includes('your_') ||
      accessKeySecret.includes('your_') ||
      signName.includes('your_') ||
      templateCode.includes('your_');

    return hasEmptyConfig || hasPlaceholder;
  }

  /**
   * 发送验证码短信
   * @param phone 手机号
   * @param code 验证码
   * @returns 是否发送成功
   */
  async sendVerificationCode(phone: string, code: string): Promise<boolean> {
    // 模拟模式：直接打印验证码到日志
    if (this.mockMode) {
      this.logger.log(
        `[MockMode] 发送验证码到 ${phone}: ${code} (有效期5分钟)`,
      );
      return true;
    }

    // 真实模式：调用阿里云短信 API
    try {
      const response = await this.sendSms(phone, code);

      if (response.Code === 'OK') {
        this.logger.log(
          `[SendSms] 验证码发送成功: phone=${phone}, bizId=${response.BizId}`,
        );
        return true;
      } else {
        this.logger.error(
          `[SendSms] 验证码发送失败: phone=${phone}, code=${response.Code}, message=${response.Message}`,
        );
        return false;
      }
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        `[SendSms] 验证码发送异常: phone=${phone}, error=${err.message}`,
        err.stack,
      );
      return false;
    }
  }

  /**
   * 调用阿里云短信 API
   * 使用 POP API 签名方式
   */
  private async sendSms(
    phone: string,
    code: string,
  ): Promise<AliyunSmsResponse> {
    const timestamp = new Date().toISOString();
    const nonce = this.generateNonce();

    // 构造请求参数
    const params: Record<string, string> = {
      AccessKeyId: this.config.accessKeyId,
      Action: 'SendSms',
      Format: 'JSON',
      PhoneNumbers: phone,
      RegionId: this.config.region,
      SignName: this.config.signName,
      SignatureMethod: 'HMAC-SHA1',
      SignatureNonce: nonce,
      SignatureVersion: '1.0',
      TemplateCode: this.config.templateCode,
      TemplateParam: JSON.stringify({ code }),
      Timestamp: timestamp,
      Version: '2017-05-25',
    };

    // 生成签名
    const signature = this.generateSignature(params);
    params.Signature = signature;

    // 发送 HTTP 请求
    const url = `https://dysmsapi.aliyuncs.com/`;
    const response = await axios.get<AliyunSmsResponse>(url, {
      params,
      timeout: 10000, // 10秒超时
    });

    return response.data;
  }

  /**
   * 生成随机 Nonce
   */
  private generateNonce(): string {
    return Math.random().toString(36).substring(2, 15) + Date.now().toString();
  }

  /**
   * 生成阿里云 API 签名
   * 签名算法：HMAC-SHA1
   */
  private generateSignature(params: Record<string, string>): string {
    // 1. 按参数名 ASCII 码排序
    const sortedKeys = Object.keys(params).sort();

    // 2. 构造规范化请求字符串
    const canonicalizedQueryString = sortedKeys
      .map((key) => {
        return `${this.percentEncode(key)}=${this.percentEncode(params[key])}`;
      })
      .join('&');

    // 3. 构造待签名字符串
    const stringToSign = `GET&${this.percentEncode('/')}&${this.percentEncode(canonicalizedQueryString)}`;

    // 4. 计算签名
    const hmac = crypto.createHmac('sha1', this.config.accessKeySecret + '&');
    hmac.update(stringToSign);
    const signature = hmac.digest('base64');

    return signature;
  }

  /**
   * URL 编码（符合阿里云规范）
   */
  private percentEncode(value: string): string {
    return encodeURIComponent(value)
      .replace(/!/g, '%21')
      .replace(/'/g, '%27')
      .replace(/\(/g, '%28')
      .replace(/\)/g, '%29')
      .replace(/\*/g, '%2A');
  }
}
