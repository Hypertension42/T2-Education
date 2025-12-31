import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
  Query,
  Req,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { PaymentService } from './payment.service';
import { PackageListResponseDto } from './dto/package-response.dto';
import { CreatePaymentOrderDto, OrderResponseDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

/**
 * 支付控制器
 * @description 处理支付相关的HTTP请求
 */
@ApiTags('支付')
@Controller('payment')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  /**
   * 获取积分套餐列表
   * @description 获取所有启用的积分套餐，按价格从高到低排序。公开接口，无需登录。
   * @returns 套餐列表
   */
  @Get('packages')
  @ApiOperation({
    summary: '获取积分套餐列表',
    description:
      '获取所有启用的积分套餐，按价格从高到低排序。公开接口，无需登录。',
  })
  @ApiResponse({
    status: 200,
    description: '获取成功',
    type: PackageListResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: '服务器内部错误',
  })
  async getPackages(): Promise<PackageListResponseDto> {
    const data = await this.paymentService.getAvailablePackages();
    return { data };
  }

  /**
   * 创建订单
   * @description 创建支付订单，需要用户登录。自动检测首充状态并计算积分。
   * @returns 订单信息（包含支付链接或二维码）
   */
  @Post('orders')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '创建订单',
    description:
      '创建支付订单，需要用户登录。自动检测首充状态并计算积分（首充双倍）。订单有效期15分钟。',
  })
  @ApiResponse({
    status: 201,
    description: '订单创建成功',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: '请求参数错误',
  })
  @ApiResponse({
    status: 401,
    description: '未授权（未登录或token无效）',
  })
  @ApiResponse({
    status: 404,
    description: '套餐不存在或已禁用',
  })
  @ApiResponse({
    status: 500,
    description: '服务器内部错误',
  })
  async createOrder(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePaymentOrderDto,
    @Req() req: Request,
  ): Promise<{ data: OrderResponseDto }> {
    // 获取用户IP
    const clientIp = this.getClientIp(req);

    // 获取设备类型
    const device = this.getDeviceType(req);

    const result = await this.paymentService.createOrder(
      userId,
      dto,
      clientIp,
      device,
    );
    return { data: result };
  }

  /**
   * 查询订单状态
   * @description 根据订单号查询订单详情，用于支付结果页面
   * @returns 订单详情
   */
  @Get('orders/:orderNo')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '查询订单状态',
    description:
      '根据订单号查询订单详情，用于支付结果页面查询订单状态。需要用户登录。',
  })
  @ApiResponse({
    status: 200,
    description: '查询成功',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '未授权（未登录或token无效）',
  })
  @ApiResponse({
    status: 404,
    description: '订单不存在',
  })
  async getOrderByNo(
    @Param('orderNo') orderNo: string,
    @CurrentUser('id') userId: string,
  ): Promise<OrderResponseDto> {
    return this.paymentService.getOrderByNo(orderNo, userId);
  }

  /**
   * 支付回调通知
   * @description 接收云梦智联支付异步通知，验证签名后处理订单状态
   * @returns 纯文本 "success"
   */
  @Get('notify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '支付回调通知',
    description:
      '接收云梦智联支付异步通知，验证签名后处理订单状态。此接口由支付平台服务器调用，无需认证。',
  })
  @ApiResponse({
    status: 200,
    description: '处理成功，返回纯文本 "success"',
  })
  @ApiResponse({
    status: 400,
    description: '签名验证失败',
  })
  async handlePaymentNotify(
    @Query() query: Record<string, unknown>,
  ): Promise<string> {
    this.logger.log('[PaymentNotify] 收到支付回调通知');

    try {
      // 处理支付回调
      await this.paymentService.handlePaymentNotify(query);

      this.logger.log('[PaymentNotify] 回调处理成功');

      // 返回纯文本 "success"（云梦智联要求）
      return 'success';
    } catch (error) {
      const err = error as Error;
      this.logger.error('[PaymentNotify] 回调处理失败', err.stack);

      // 返回失败（云梦智联会重试）
      return 'fail';
    }
  }

  /**
   * 获取客户端IP地址
   * @param req Express Request 对象
   * @private
   */
  private getClientIp(req: Request): string {
    // 优先使用 X-Forwarded-For（支持代理和负载均衡）
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = (forwarded as string).split(',');
      return ips[0].trim();
    }

    // 使用 X-Real-IP
    const realIp = req.headers['x-real-ip'];
    if (realIp) {
      return realIp as string;
    }

    // 使用 socket 地址
    return req.socket.remoteAddress || '127.0.0.1';
  }

  /**
   * 根据 User-Agent 判断设备类型
   * @param req Express Request 对象
   * @private
   */
  private getDeviceType(req: Request): string {
    const ua = (req.headers['user-agent'] || '').toLowerCase();

    // 判断设备类型
    if (ua.includes('micromessenger')) {
      return 'wechat'; // 微信内浏览器
    }
    if (ua.includes('alipay')) {
      return 'alipay'; // 支付宝客户端
    }
    if (ua.includes('qq/')) {
      return 'qq'; // 手机QQ内浏览器
    }
    if (
      ua.includes('mobile') ||
      ua.includes('android') ||
      ua.includes('iphone')
    ) {
      return 'mobile'; // 手机浏览器
    }

    return 'pc'; // 电脑浏览器
  }
}
