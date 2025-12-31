import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  PointsPackage,
  PaymentOrder,
  OrderStatus,
  PaymentMethod,
} from './entities';
import { PackageResponseDto } from './dto/package-response.dto';
import { CreatePaymentOrderDto, OrderResponseDto } from './dto';
import { IdGenerator } from '../../shared/utils/id-generator';
import {
  CloudDreamPayService,
  PaymentNotifyData,
} from './clouddream-pay.service';
import { PointsService } from '../points/points.service';
import { TransactionType } from '../points/entities/points-transaction.entity';
import { OrdersService } from '../orders/orders.service';

/**
 * 支付服务
 * 核心职责：套餐管理、订单创建、支付处理、退款处理
 */
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectRepository(PointsPackage)
    private readonly packageRepo: Repository<PointsPackage>,
    @InjectRepository(PaymentOrder)
    private readonly orderRepo: Repository<PaymentOrder>,
    private readonly cloudDreamPayService: CloudDreamPayService,
    private readonly pointsService: PointsService,
    private readonly ordersService: OrdersService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 获取所有可用的积分套餐
   * @returns 套餐列表（DTO格式），按价格从高到低排序
   * @description 仅返回启用状态的套餐，公开接口无需登录
   */
  async getAvailablePackages(): Promise<PackageResponseDto[]> {
    const packages = await this.packageRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'DESC' },
    });

    return packages.map((pkg) => this.toResponseDto(pkg));
  }

  /**
   * 根据ID获取套餐详情
   * @param id 套餐UUID
   * @returns 套餐实体
   * @throws {NotFoundException} 当套餐不存在或已禁用时
   */
  async getPackageById(id: string): Promise<PointsPackage> {
    const pkg = await this.packageRepo.findOne({
      where: { id, isActive: true },
    });

    if (!pkg) {
      throw new NotFoundException(`套餐不存在或已禁用: ${id}`);
    }

    return pkg;
  }

  /**
   * 创建订单
   * @param userId 用户ID
   * @param dto 创建订单DTO
   * @param clientIp 用户IP地址
   * @param device 设备类型
   * @returns 订单响应DTO
   * @throws {NotFoundException} 当套餐不存在或已禁用时
   * @description 创建支付订单，检查首充状态，计算积分（首充双倍），生成订单号，设置15分钟过期时间
   */
  async createOrder(
    userId: string,
    dto: CreatePaymentOrderDto,
    clientIp: string,
    device: string,
  ): Promise<OrderResponseDto> {
    this.logger.log(
      `[OrderCreate] User ${userId} creating order for package ${dto.packageId}`,
    );

    // 1. 验证套餐存在且可用
    const pkg = await this.getPackageById(dto.packageId);
    this.logger.log(
      `[OrderCreate] Package found: ${pkg.name}, price: ¥${pkg.price}`,
    );

    // 2. 检查是否首充（查询该用户是否有已支付的订单）
    const paidOrderCount = await this.orderRepo.count({
      where: {
        userId,
        status: OrderStatus.PAID,
      },
    });
    const isFirstCharge = paidOrderCount === 0;
    this.logger.log(
      `[OrderCreate] User ${userId} first charge status: ${isFirstCharge}`,
    );

    // 3. 计算积分（首充且套餐支持首充双倍时，积分翻倍）
    let points = pkg.totalPoints;
    if (isFirstCharge && pkg.firstChargeDouble) {
      points = pkg.totalPoints * 2;
      this.logger.log(
        `[OrderCreate] First charge bonus applied! Points doubled: ${pkg.totalPoints} -> ${points}`,
      );
    }

    // 4. 生成订单号（格式：ORD + UUID（去除连字符））
    const orderNo = this.generateOrderNo();

    // 5. 创建套餐快照（保存订单创建时的套餐信息）
    const packageSnapshot = {
      name: pkg.name,
      price: Number(pkg.price),
      basePoints: pkg.basePoints,
      bonusPoints: pkg.bonusPoints,
      totalPoints: pkg.totalPoints,
      firstChargeDouble: pkg.firstChargeDouble,
    };

    // 6. 设置过期时间（15分钟后）
    const expiredAt = new Date();
    expiredAt.setMinutes(expiredAt.getMinutes() + 15);

    // 7. 创建订单实体
    const order = this.orderRepo.create({
      orderNo,
      userId,
      packageId: pkg.id,
      packageSnapshot,
      amount: Number(pkg.price),
      points,
      isFirstCharge,
      paymentMethod: dto.paymentMethod,
      status: OrderStatus.PENDING,
      expiredAt,
      thirdPartyOrderNo: null, // 等待调用支付API后填充
      paymentUrl: null, // 等待调用支付API后填充
      qrcodeUrl: null, // 等待调用支付API后填充
      paidAt: null,
      cancelledAt: null,
      refundedAt: null,
    });

    // 8. 保存订单到数据库
    const savedOrder = await this.orderRepo.save(order);
    this.logger.log(
      `[OrderCreate] Order created successfully! OrderNo: ${savedOrder.orderNo}, Amount: ¥${savedOrder.amount}, Points: ${savedOrder.points}`,
    );

    // 8.5. 立即创建订单管理记录（即使未付款也能在订单界面看到）
    try {
      await this.ordersService.createFromPaymentOrder(savedOrder);
      this.logger.log(
        `[OrderCreate] 订单管理记录创建成功: ${savedOrder.orderNo}`,
      );
    } catch (error) {
      const err = error as Error;
      // 如果订单已存在，记录警告但不影响主流程
      if (
        err.message.includes('已存在') ||
        err.message.includes('already exists')
      ) {
        this.logger.warn(
          `[OrderCreate] 订单管理记录已存在: ${savedOrder.orderNo}`,
        );
      } else {
        // 其他错误记录详细日志，但不影响支付订单的创建
        this.logger.error(
          `[OrderCreate] 创建订单管理记录失败: ${err.message}`,
          err.stack,
        );
        // 记录订单号，方便后续排查
        this.logger.error(
          `[OrderCreate] 失败的订单信息 - 订单号: ${savedOrder.orderNo}, 用户ID: ${savedOrder.userId}, 金额: ${savedOrder.amount}`,
        );
      }
    }

    // 9. 调用云梦智联支付API获取支付链接
    try {
      // 确定支付方式代码
      let paymentMethodCode = 'alipay';
      if (dto.paymentMethod === PaymentMethod.WECHAT) {
        paymentMethodCode = 'wxpay';
      }

      // 构造异步通知URL
      const notifyUrl = this.getNotifyUrl();

      // 调用支付API
      const payResult = await this.cloudDreamPayService.createPayment({
        orderNo: savedOrder.orderNo,
        productName: `购买积分套餐-${pkg.name}`,
        amount: Number(savedOrder.amount),
        paymentMethod: paymentMethodCode,
        clientIp,
        device,
        notifyUrl,
      });

      if (payResult.code !== 1) {
        throw new Error(payResult.msg || '支付订单创建失败');
      }

      // 更新订单的支付信息
      savedOrder.thirdPartyOrderNo = payResult.trade_no || null;
      savedOrder.paymentUrl = payResult.payurl || null;
      savedOrder.qrcodeUrl = payResult.qrcode || null;
      await this.orderRepo.save(savedOrder);

      this.logger.log(
        `[OrderCreate] Payment created successfully! TradeNo: ${payResult.trade_no}`,
      );
    } catch (error) {
      const err = error as Error;
      this.logger.error('[OrderCreate] Failed to create payment', err.stack);
      throw new BadRequestException(`支付订单创建失败: ${err.message}`);
    }

    // 10. 返回响应DTO
    return this.toOrderResponseDto(savedOrder);
  }

  /**
   * 生成订单号
   * @returns 订单号（格式：ORD + UUID（去除连字符））
   * @private
   * @description 使用 UUID 确保订单号全局唯一，避免高并发场景下的冲突
   */
  private generateOrderNo(): string {
    const uuid = IdGenerator.generate();
    return `ORD${uuid.replace(/-/g, '').toUpperCase()}`;
  }

  /**
   * 获取支付回调通知 URL
   * @private
   */
  private getNotifyUrl(): string {
    const notifyUrl = process.env.PAYMENT_NOTIFY_URL;
    if (!notifyUrl) {
      throw new Error('PAYMENT_NOTIFY_URL 环境变量未配置');
    }
    return notifyUrl;
  }

  /**
   * 处理支付回调通知
   * @param query 回调参数
   * @description 验证签名，更新订单状态，发放积分
   */
  async handlePaymentNotify(query: Record<string, unknown>): Promise<void> {
    this.logger.log('[PaymentNotify] 开始处理支付回调');

    // 1. 验证签名
    const isValid = this.cloudDreamPayService.verifySign(query);
    if (!isValid) {
      this.logger.error('[PaymentNotify] 签名验证失败');
      throw new BadRequestException('签名验证失败');
    }

    // 2. 解析回调数据
    const notifyData = query as unknown as PaymentNotifyData;
    const { out_trade_no, trade_no, trade_status, money } = notifyData;

    this.logger.log(
      `[PaymentNotify] 订单号: ${out_trade_no}, 平台订单号: ${trade_no}, 状态: ${trade_status}, 金额: ${money}`,
    );

    // 3. 查询订单
    const order = await this.orderRepo.findOne({
      where: { orderNo: out_trade_no },
    });

    if (!order) {
      this.logger.error(`[PaymentNotify] 订单不存在: ${out_trade_no}`);
      throw new NotFoundException(`订单不存在: ${out_trade_no}`);
    }

    // 4. 检查订单是否已处理（幂等性检查）
    if (order.status === OrderStatus.PAID) {
      this.logger.warn(
        `[PaymentNotify] 订单已支付，忽略重复通知: ${out_trade_no}`,
      );
      return;
    }

    // 5. 验证金额是否一致
    if (Number(money) !== Number(order.amount)) {
      this.logger.error(
        `[PaymentNotify] 金额不一致 - 订单金额: ${order.amount}, 回调金额: ${money}`,
      );
      throw new BadRequestException('金额不一致');
    }

    // 6. 处理支付成功
    if (trade_status === 'TRADE_SUCCESS') {
      await this.handlePaymentSuccess(order, trade_no);
    }
  }

  /**
   * 处理支付成功（更新订单状态 + 发放积分 + 创建订单管理记录）
   * @param order 订单实体
   * @param tradeNo 平台交易号
   * @private
   * @description 使用数据库事务确保订单状态更新和积分发放的原子性，并在订单管理表中创建记录
   */
  private async handlePaymentSuccess(
    order: PaymentOrder,
    tradeNo: string,
  ): Promise<void> {
    this.logger.log(
      `[PaymentSuccess] 处理支付成功: 订单 ${order.orderNo}, 用户 ${order.userId}`,
    );

    // 使用事务确保订单更新和积分发放的原子性
    await this.dataSource.transaction(async (manager) => {
      // 1. 更新支付订单状态
      order.status = OrderStatus.PAID;
      order.thirdPartyOrderNo = tradeNo;
      order.paidAt = new Date();
      await manager.save(PaymentOrder, order);

      this.logger.log(
        `[PaymentSuccess] 支付订单状态已更新: ${order.orderNo} -> PAID`,
      );

      // 2. 发放积分
      await this.pointsService.recharge(
        order.userId,
        order.points,
        TransactionType.PURCHASE,
        order.id,
        `购买积分套餐-订单号：${order.orderNo}`,
      );

      this.logger.log(
        `[PaymentSuccess] 积分发放成功: 用户 ${order.userId} +${order.points} 积分`,
      );
    });

    // 3. 在订单管理表中创建订单记录（在事务外执行，避免事务嵌套问题）
    try {
      await this.ordersService.createFromPaymentOrder(order);
      this.logger.log(
        `[PaymentSuccess] 订单管理记录创建成功: ${order.orderNo}`,
      );
    } catch (error) {
      const err = error as Error;
      // 如果订单已存在或其他错误，记录日志但不影响主流程
      this.logger.error(
        `[PaymentSuccess] 创建订单管理记录失败: ${err.message}`,
        err.stack,
      );
    }

    this.logger.log(`[PaymentSuccess] 事务提交成功: ${order.orderNo}`);
  }

  /**
   * 根据订单号查询订单
   * @param orderNo 订单号
   * @param userId 用户ID（用于权限验证）
   * @returns 订单响应DTO
   * @throws {NotFoundException} 当订单不存在时
   * @description 查询用户的订单详情，用于支付结果页面查询订单状态
   */
  async getOrderByNo(
    orderNo: string,
    userId: string,
  ): Promise<OrderResponseDto> {
    this.logger.log(`[OrderQuery] 查询订单: ${orderNo}, 用户: ${userId}`);

    const order = await this.orderRepo.findOne({
      where: { orderNo, userId },
    });

    if (!order) {
      this.logger.error(`[OrderQuery] 订单不存在: ${orderNo}`);
      throw new NotFoundException(`订单不存在: ${orderNo}`);
    }

    this.logger.log(
      `[OrderQuery] 订单查询成功: ${orderNo}, 状态: ${order.status}`,
    );
    return this.toOrderResponseDto(order);
  }

  /**
   * 将 Entity 转换为响应 DTO
   * @param pkg 套餐实体
   * @returns 套餐响应DTO
   * @private
   */
  private toResponseDto(pkg: PointsPackage): PackageResponseDto {
    return {
      id: pkg.id,
      name: pkg.name,
      price: Number(pkg.price),
      basePoints: pkg.basePoints,
      bonusPoints: pkg.bonusPoints,
      totalPoints: pkg.totalPoints,
      firstChargeDouble: pkg.firstChargeDouble,
      isRecommended: pkg.isRecommended,
      isHot: pkg.isHot,
      sortOrder: pkg.sortOrder,
    };
  }

  /**
   * 将订单实体转换为响应 DTO
   * @param order 订单实体
   * @returns 订单响应DTO
   * @private
   */
  private toOrderResponseDto(order: PaymentOrder): OrderResponseDto {
    return {
      id: order.id,
      orderNo: order.orderNo,
      amount: Number(order.amount),
      points: order.points,
      isFirstCharge: order.isFirstCharge,
      paymentMethod: order.paymentMethod,
      status: order.status,
      paymentUrl: order.paymentUrl,
      qrcodeUrl: order.qrcodeUrl,
      thirdPartyOrderNo: order.thirdPartyOrderNo,
      expiredAt: order.expiredAt.toISOString(),
      packageSnapshot: order.packageSnapshot,
      createdAt: order.createdAt.toISOString(),
    };
  }
}
