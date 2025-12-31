import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import axios from 'axios';

/**
 * 云梦智联支付配置接口
 */
interface CloudDreamPayConfig {
  /** 商户ID */
  merchantId: string;
  /** 商户密钥 */
  merchantKey: string;
  /** 支付网关基础地址 */
  gatewayUrl: string;
  /** 页面跳转通知地址 */
  returnUrl: string;
  /** 订单超时时间（分钟） */
  orderTimeoutMinutes: number;
}

/**
 * 支付下单请求参数
 */
export interface CreatePaymentParams {
  /** 商户订单号 */
  orderNo: string;
  /** 商品名称 */
  productName: string;
  /** 商品金额（元） */
  amount: number;
  /** 支付方式 (alipay/wxpay) */
  paymentMethod: string;
  /** 用户IP地址 */
  clientIp: string;
  /** 设备类型 (pc/mobile/wechat/alipay) */
  device: string;
  /** 异步通知地址 */
  notifyUrl: string;
  /** 业务扩展参数（可选） */
  param?: string;
}

/**
 * 支付下单响应
 */
export interface CreatePaymentResponse {
  /** 返回状态码，1为成功 */
  code: number;
  /** 返回信息 */
  msg: string;
  /** 支付订单号 */
  trade_no?: string;
  /** 支付跳转url（跳转支付） */
  payurl?: string;
  /** 二维码链接（扫码支付） */
  qrcode?: string;
  /** 小程序跳转url */
  urlscheme?: string;
}

/**
 * 支付回调通知数据
 */
export interface PaymentNotifyData {
  /** 商户ID */
  pid: string;
  /** 云梦智联订单号 */
  trade_no: string;
  /** 商户订单号 */
  out_trade_no: string;
  /** 支付方式 */
  type: string;
  /** 商品名称 */
  name: string;
  /** 商品金额 */
  money: string;
  /** 支付状态（TRADE_SUCCESS为成功） */
  trade_status: string;
  /** 业务扩展参数 */
  param?: string;
  /** 签名字符串 */
  sign: string;
  /** 签名类型 */
  sign_type: string;
}

/**
 * 订单查询响应
 */
export interface QueryOrderResponse {
  /** 返回状态码，1为成功 */
  code: number;
  /** 返回信息 */
  msg: string;
  /** 云梦智联订单号 */
  trade_no?: string;
  /** 商户订单号 */
  out_trade_no?: string;
  /** 第三方订单号 */
  api_trade_no?: string;
  /** 支付方式 */
  type?: string;
  /** 商户ID */
  pid?: number;
  /** 创建订单时间 */
  addtime?: string;
  /** 完成交易时间 */
  endtime?: string;
  /** 商品名称 */
  name?: string;
  /** 商品金额 */
  money?: string;
  /** 支付状态（1为支付成功，0为未支付） */
  status?: number;
  /** 业务扩展参数 */
  param?: string;
  /** 支付者账号 */
  buyer?: string;
}

/**
 * 云梦智联支付服务
 * 核心职责：封装云梦智联支付 API，提供统一下单、支付回调验证、订单查询等功能
 */
@Injectable()
export class CloudDreamPayService {
  private readonly logger = new Logger(CloudDreamPayService.name);
  private readonly config: CloudDreamPayConfig;

  constructor(private readonly configService: ConfigService) {
    this.config = this.loadConfig();
    this.logger.log('[CloudDreamPay] 云梦智联支付服务初始化成功');
  }

  /**
   * 加载云梦智联支付配置
   * @private
   */
  private loadConfig(): CloudDreamPayConfig {
    const merchantId = this.configService.get<string>('PAYMENT_MERCHANT_ID');
    const merchantKey = this.configService.get<string>('PAYMENT_MERCHANT_KEY');
    const gatewayUrl = this.configService.get<string>(
      'PAYMENT_GATEWAY_URL',
      'https://pay.clouddreamai.com',
    );
    const returnUrl = this.configService.get<string>(
      'PAYMENT_RETURN_URL',
      'http://localhost:5173/payment/result',
    );
    const orderTimeoutMinutes = this.configService.get<number>(
      'PAYMENT_ORDER_TIMEOUT_MINUTES',
      15,
    );

    // 验证必填配置（开发环境可选）
    if (!merchantId || !merchantKey) {
      this.logger.warn(
        '[CloudDreamPay] 支付配置不完整，支付功能将不可用。如需使用支付功能，请配置 PAYMENT_MERCHANT_ID 和 PAYMENT_MERCHANT_KEY',
      );
    } else {
      this.logger.log('[CloudDreamPay] 配置加载成功');
    }
    return {
      merchantId: merchantId || '',
      merchantKey: merchantKey || '',
      gatewayUrl,
      returnUrl,
      orderTimeoutMinutes,
    };
  }

  /**
   * 生成 MD5 签名
   * @param params 待签名的参数对象
   * @returns MD5 签名字符串（小写）
   * @description 签名算法：
   * 1. 将所有参数按照参数名ASCII码从小到大排序
   * 2. 拼接成 a=b&c=d&e=f 格式
   * 3. sign = md5(排序后的参数 + KEY)
   * 注意：sign、sign_type、和空值不参与签名
   */
  private generateSign(params: Record<string, unknown>): string {
    // 1. 过滤掉 sign、sign_type、和空值
    const filteredParams: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      if (
        key !== 'sign' &&
        key !== 'sign_type' &&
        value !== undefined &&
        value !== null &&
        value !== ''
      ) {
        // 确保将值转换为字符串，对象类型使用 JSON.stringify
        let stringValue: string;
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean'
        ) {
          stringValue = String(value);
        } else {
          stringValue = JSON.stringify(value);
        }
        filteredParams[key] = stringValue;
      }
    }

    // 2. 按照参数名ASCII码排序
    const sortedKeys = Object.keys(filteredParams).sort();

    // 3. 拼接成 a=b&c=d&e=f 格式
    const signStr =
      sortedKeys.map((key) => `${key}=${filteredParams[key]}`).join('&') +
      this.config.merchantKey;

    // 4. MD5 加密，结果为小写
    const sign = crypto.createHash('md5').update(signStr, 'utf8').digest('hex');

    this.logger.debug(`[CloudDreamPay] 签名字符串: ${signStr}`);
    this.logger.debug(`[CloudDreamPay] 签名结果: ${sign}`);

    return sign;
  }

  /**
   * 验证支付回调签名
   * @param params 回调参数
   * @returns 是否验证通过
   */
  verifySign(params: Record<string, unknown>): boolean {
    const receivedSign = params.sign as string;
    if (!receivedSign) {
      this.logger.error('[CloudDreamPay] 回调参数中缺少签名');
      return false;
    }

    const calculatedSign = this.generateSign(params);
    const isValid = receivedSign === calculatedSign;

    if (isValid) {
      this.logger.log('[CloudDreamPay] 签名验证通过');
    } else {
      this.logger.error(
        `[CloudDreamPay] 签名验证失败 - 接收: ${receivedSign}, 计算: ${calculatedSign}`,
      );
    }

    return isValid;
  }

  /**
   * 创建支付订单（API接口支付）
   * @param params 支付参数
   * @returns 支付响应（包含支付链接或二维码）
   */
  async createPayment(
    params: CreatePaymentParams,
  ): Promise<CreatePaymentResponse> {
    this.logger.log(
      `[CloudDreamPay] 创建支付订单 - 订单号: ${params.orderNo}, 金额: ${params.amount}`,
    );

    // 1. 构造请求参数
    const requestParams: Record<string, unknown> = {
      pid: this.config.merchantId,
      type: params.paymentMethod,
      out_trade_no: params.orderNo,
      notify_url: params.notifyUrl,
      return_url: this.config.returnUrl,
      name: params.productName,
      money: params.amount.toFixed(2),
      clientip: params.clientIp,
      device: params.device,
      sign_type: 'MD5',
    };

    // 添加可选参数
    if (params.param) {
      requestParams.param = params.param;
    }

    // 2. 生成签名
    requestParams.sign = this.generateSign(requestParams);

    // 3. 发起 POST 请求
    try {
      const url = `${this.config.gatewayUrl}/mapi.php`;
      const response = await axios.post<CreatePaymentResponse>(
        url,
        new URLSearchParams(requestParams as Record<string, string>).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 10000, // 10秒超时
        },
      );

      this.logger.log(
        `[CloudDreamPay] 支付订单创建成功 - 响应: ${JSON.stringify(response.data)}`,
      );

      return response.data;
    } catch (error) {
      const err = error as Error;
      this.logger.error('[CloudDreamPay] 支付订单创建失败', err.stack);
      throw new Error(`云梦智联支付下单失败: ${err.message}`);
    }
  }

  /**
   * 查询订单状态
   * @param orderNo 商户订单号
   * @returns 订单查询结果
   */
  async queryOrder(orderNo: string): Promise<QueryOrderResponse> {
    this.logger.log(`[CloudDreamPay] 查询订单 - 订单号: ${orderNo}`);

    try {
      const url = `${this.config.gatewayUrl}/api.php`;
      const params = {
        act: 'order',
        pid: this.config.merchantId,
        key: this.config.merchantKey,
        out_trade_no: orderNo,
      };

      const response = await axios.get<QueryOrderResponse>(url, {
        params,
        timeout: 10000,
      });

      this.logger.log(
        `[CloudDreamPay] 订单查询成功 - 响应: ${JSON.stringify(response.data)}`,
      );

      return response.data;
    } catch (error) {
      const err = error as Error;
      this.logger.error('[CloudDreamPay] 订单查询失败', err.stack);
      throw new Error(`订单查询失败: ${err.message}`);
    }
  }
}
