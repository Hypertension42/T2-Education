import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { User } from '../../users/entities/user.entity';
import { PointsPackage } from './points-package.entity';

/**
 * 订单状态枚举
 */
export enum OrderStatus {
  PENDING = 'pending', // 待支付
  PAID = 'paid', // 已支付
  CANCELLED = 'cancelled', // 已取消
  EXPIRED = 'expired', // 已过期
  REFUNDED = 'refunded', // 已退款
}

/**
 * 支付方式枚举
 */
export enum PaymentMethod {
  WECHAT = 'wechat', // 微信支付
  ALIPAY = 'alipay', // 支付宝（预留）
}

/**
 * 支付类型枚举
 */
export enum PaymentType {
  NATIVE = 'NATIVE', // 扫码支付
  JSAPI = 'JSAPI', // 小程序支付
  H5 = 'H5', // H5支付
}

/**
 * 套餐快照类型
 * 保存订单创建时的套餐信息，防止套餐修改影响历史订单
 */
export interface PackageSnapshot {
  /** 套餐名称 */
  name: string;
  /** 价格（元） */
  price: number;
  /** 基础积分 */
  basePoints: number;
  /** 赠送积分 */
  bonusPoints: number;
  /** 总积分 */
  totalPoints: number;
  /** 是否支持首充双倍 */
  firstChargeDouble: boolean;
}

/**
 * 支付订单实体
 * 对应数据库表：payment_orders
 */
@Entity('payment_orders')
export class PaymentOrder extends BaseEntity {
  @Column({
    name: 'order_no',
    type: 'varchar',
    length: 64,
    unique: true,
    comment: '订单号',
  })
  orderNo: string;

  @Column({ name: 'user_id', type: 'uuid', comment: '用户ID' })
  userId: string;

  @Column({ name: 'package_id', type: 'uuid', comment: '套餐ID' })
  packageId: string;

  @Column({
    name: 'package_snapshot',
    type: 'jsonb',
    comment: '套餐快照（保存订单创建时的套餐信息）',
  })
  packageSnapshot: PackageSnapshot;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    comment: '应付金额（元）',
  })
  amount: number;

  @Column({ type: 'int', comment: '积分数量' })
  points: number;

  @Column({
    name: 'is_first_charge',
    type: 'boolean',
    default: false,
    comment: '是否首充',
  })
  isFirstCharge: boolean;

  @Column({
    name: 'payment_method',
    type: 'varchar',
    length: 20,
    comment: '支付方式',
  })
  paymentMethod: PaymentMethod;

  @Column({ type: 'varchar', length: 20, comment: '订单状态' })
  status: OrderStatus;

  @Column({
    name: 'third_party_order_no',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: '第三方支付平台订单号',
  })
  thirdPartyOrderNo: string | null;

  @Column({
    name: 'payment_url',
    type: 'text',
    nullable: true,
    comment: '支付跳转URL',
  })
  paymentUrl: string | null;

  @Column({
    name: 'qrcode_url',
    type: 'text',
    nullable: true,
    comment: '支付二维码URL',
  })
  qrcodeUrl: string | null;

  @Column({
    name: 'paid_at',
    type: 'timestamp',
    nullable: true,
    comment: '支付时间',
  })
  paidAt: Date | null;

  @Column({ name: 'expired_at', type: 'timestamp', comment: '过期时间' })
  expiredAt: Date;

  @Column({
    name: 'cancelled_at',
    type: 'timestamp',
    nullable: true,
    comment: '取消时间',
  })
  cancelledAt: Date | null;

  @Column({
    name: 'refunded_at',
    type: 'timestamp',
    nullable: true,
    comment: '退款时间',
  })
  refundedAt: Date | null;

  // 关联用户
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // 关联套餐
  @ManyToOne(() => PointsPackage, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'package_id' })
  package: PointsPackage;
}
