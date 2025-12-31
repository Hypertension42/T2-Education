import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
} from './entities/order.entity';
import { PointsService } from '../points/points.service';
import { TransactionType } from '../points/entities/points-transaction.entity';
import { CreateOrderDto, QueryOrderDto } from './dto';
import {
  PaymentOrder,
  PaymentMethod as PaymentOrderPaymentMethod,
  OrderStatus as PaymentOrderStatus,
} from '../payment/entities/payment-order.entity';

/**
 * 订单服务
 * 处理订单创建、支付、取消等业务逻辑
 */
@Injectable()
export class OrdersService {
  // 积分与金额的兑换比例：1元 = 10积分
  private readonly POINTS_PER_YUAN = 10;
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    private readonly pointsService: PointsService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * 生成订单号
   */
  private generateOrderNo(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD${timestamp}${random}`;
  }

  /**
   * 计算订单金额（积分 -> 人民币）
   */
  private calculateAmount(points: number): number {
    return points / this.POINTS_PER_YUAN;
  }

  /**
   * 创建订单
   */
  async create(userId: string, dto: CreateOrderDto): Promise<Order> {
    const order = this.orderRepo.create({
      orderNo: this.generateOrderNo(),
      userId,
      type: OrderType.POINTS_PURCHASE,
      points: dto.points,
      amount: this.calculateAmount(dto.points),
      status: OrderStatus.PENDING,
    });

    return this.orderRepo.save(order);
  }

  /**
   * 获取用户订单列表
   */
  async findByUser(
    userId: string,
    query: QueryOrderDto,
  ): Promise<{ data: Order[]; total: number }> {
    const { page = 1, limit = 20, status } = query;

    const where: { userId: string; status?: OrderStatus } = { userId };
    if (status) {
      where.status = status;
    }

    const [data, total] = await this.orderRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  /**
   * 获取订单详情
   */
  async findOne(id: string, userId: string): Promise<Order> {
    const order = await this.orderRepo.findOne({
      where: { id, userId },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    return order;
  }

  /**
   * 获取订单详情（通过订单号）
   */
  async findByOrderNo(orderNo: string, userId: string): Promise<Order> {
    const order = await this.orderRepo.findOne({
      where: { orderNo, userId },
    });

    if (!order) {
      throw new NotFoundException('订单不存在');
    }

    return order;
  }

  /**
   * 支付订单（模拟支付成功）
   */
  async pay(id: string, userId: string, transactionNo: string): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new NotFoundException('订单不存在');
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException('订单状态不允许支付');
      }

      // 更新订单状态
      order.status = OrderStatus.PAID;
      order.paymentMethod = PaymentMethod.WECHAT;
      order.transactionNo = transactionNo;
      order.paidAt = new Date();
      await manager.save(Order, order);

      // 充值积分
      await this.pointsService.recharge(
        userId,
        order.points,
        TransactionType.PURCHASE,
        order.id,
        `购买积分：${order.points}积分`,
      );

      return order;
    });
  }

  /**
   * 取消订单
   */
  async cancel(id: string, userId: string): Promise<Order> {
    const order = await this.findOne(id, userId);

    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('只能取消待支付的订单');
    }

    order.status = OrderStatus.CANCELLED;
    order.cancelledAt = new Date();

    return this.orderRepo.save(order);
  }

  /**
   * 退款订单
   */
  async refund(id: string, userId: string, remark?: string): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new NotFoundException('订单不存在');
      }

      if (order.status !== OrderStatus.PAID) {
        throw new BadRequestException('只能退款已支付的订单');
      }

      // 检查积分余额是否足够退款
      const hasBalance = await this.pointsService.checkBalance(
        userId,
        order.points,
      );
      if (!hasBalance) {
        throw new BadRequestException('积分余额不足，无法退款');
      }

      // 扣除积分
      await this.pointsService.deduct(
        userId,
        order.points,
        TransactionType.REFUND,
        order.id,
        `订单退款：${order.points}积分`,
      );

      // 更新订单状态
      order.status = OrderStatus.REFUNDED;
      order.refundedAt = new Date();
      order.remark = remark || '用户申请退款';
      await manager.save(Order, order);

      return order;
    });
  }

  /**
   * 从支付订单创建订单记录
   * @param paymentOrder 支付订单实体
   * @returns 创建的订单实体
   * @description 支付成功后，在 orders 表中创建订单记录，用于订单管理
   */
  async createFromPaymentOrder(paymentOrder: PaymentOrder): Promise<Order> {
    this.logger.log(
      `[CreateFromPaymentOrder] 从支付订单创建订单: ${paymentOrder.orderNo}`,
    );

    // 检查是否已存在相同订单号的订单（幂等性检查）
    const existingOrder = await this.orderRepo.findOne({
      where: { orderNo: paymentOrder.orderNo },
    });

    if (existingOrder) {
      this.logger.warn(
        `[CreateFromPaymentOrder] 订单已存在，跳过创建: ${paymentOrder.orderNo}`,
      );
      return existingOrder;
    }

    // 映射支付方式（目前 Order 实体只支持微信支付，支付宝时设为 null）
    let paymentMethod: PaymentMethod | null = null;
    if (paymentOrder.paymentMethod === PaymentOrderPaymentMethod.WECHAT) {
      paymentMethod = PaymentMethod.WECHAT;
    } else if (
      paymentOrder.paymentMethod === PaymentOrderPaymentMethod.ALIPAY
    ) {
      // Order 实体目前只支持微信支付，支付宝时 paymentMethod 为 null
      // 但订单记录仍然创建，以便在订单界面显示
      this.logger.log(
        `[CreateFromPaymentOrder] 支付宝支付订单，paymentMethod 设为 null: ${paymentOrder.orderNo}`,
      );
    }

    // 映射订单状态
    let orderStatus: OrderStatus;
    switch (paymentOrder.status) {
      case PaymentOrderStatus.PAID:
        orderStatus = OrderStatus.PAID;
        break;
      case PaymentOrderStatus.CANCELLED:
        orderStatus = OrderStatus.CANCELLED;
        break;
      case PaymentOrderStatus.REFUNDED:
        orderStatus = OrderStatus.REFUNDED;
        break;
      case PaymentOrderStatus.PENDING:
      case PaymentOrderStatus.EXPIRED:
      default:
        orderStatus = OrderStatus.PENDING;
        break;
    }

    // 创建订单实体
    const order = this.orderRepo.create({
      orderNo: paymentOrder.orderNo,
      userId: paymentOrder.userId,
      type: OrderType.POINTS_PURCHASE,
      amount: Number(paymentOrder.amount),
      points: paymentOrder.points,
      status: orderStatus,
      paymentMethod,
      transactionNo: paymentOrder.thirdPartyOrderNo,
      paidAt: paymentOrder.paidAt,
      cancelledAt: paymentOrder.cancelledAt,
      refundedAt: paymentOrder.refundedAt,
      remark: paymentOrder.isFirstCharge
        ? `首充订单-套餐：${paymentOrder.packageSnapshot.name}`
        : `套餐：${paymentOrder.packageSnapshot.name}`,
    });

    try {
      const savedOrder = await this.orderRepo.save(order);
      this.logger.log(
        `[CreateFromPaymentOrder] 订单创建成功: ${savedOrder.orderNo}, 状态: ${savedOrder.status}`,
      );
      return savedOrder;
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        `[CreateFromPaymentOrder] 保存订单失败: ${err.message}`,
        err.stack,
      );
      // 如果是唯一约束冲突（订单已存在），返回已存在的订单
      if (
        err.message.includes('duplicate key') ||
        err.message.includes('UNIQUE constraint')
      ) {
        const existingOrder = await this.orderRepo.findOne({
          where: { orderNo: paymentOrder.orderNo },
        });
        if (existingOrder) {
          this.logger.warn(
            `[CreateFromPaymentOrder] 订单已存在（唯一约束冲突）: ${paymentOrder.orderNo}`,
          );
          return existingOrder;
        }
      }
      throw err;
    }
  }
}
