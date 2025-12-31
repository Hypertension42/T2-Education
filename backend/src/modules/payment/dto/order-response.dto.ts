import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod } from '../entities/payment-order.entity';
import type { PackageSnapshot } from '../entities/payment-order.entity';

/**
 * 订单响应 DTO
 */
export class OrderResponseDto {
  @ApiProperty({
    description: '订单ID',
    example: '1e1a25d7-11c5-4e83-a4b5-43d5083cc8c3',
  })
  id: string;

  @ApiProperty({
    description: '订单号',
    example: 'ORD202501011234567890',
  })
  orderNo: string;

  @ApiProperty({
    description: '应付金额（元）',
    example: 30.0,
    type: Number,
  })
  amount: number;

  @ApiProperty({
    description: '积分数量',
    example: 660,
  })
  points: number;

  @ApiProperty({
    description: '是否首充',
    example: true,
  })
  isFirstCharge: boolean;

  @ApiProperty({
    description: '支付方式',
    enum: PaymentMethod,
    example: PaymentMethod.WECHAT,
  })
  paymentMethod: PaymentMethod;

  @ApiProperty({
    description: '订单状态',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ApiProperty({
    description: '支付跳转URL',
    example: 'https://pay.clouddreamai.com/pay?order=xxx',
    required: false,
  })
  paymentUrl?: string | null;

  @ApiProperty({
    description: '支付二维码URL',
    example: 'https://pay.clouddreamai.com/qrcode?order=xxx',
    required: false,
  })
  qrcodeUrl?: string | null;

  @ApiProperty({
    description: '第三方支付平台订单号',
    example: '2025010112345678',
    required: false,
  })
  thirdPartyOrderNo?: string | null;

  @ApiProperty({
    description: '过期时间（ISO 8601格式）',
    example: '2025-01-01T12:30:00Z',
  })
  expiredAt: string;

  @ApiProperty({
    description: '套餐快照（订单创建时的套餐信息）',
    example: {
      name: '月卡套餐',
      price: 30.0,
      basePoints: 300,
      bonusPoints: 30,
      totalPoints: 330,
      firstChargeDouble: true,
    },
  })
  packageSnapshot: PackageSnapshot;

  @ApiProperty({
    description: '创建时间（ISO 8601格式）',
    example: '2025-01-01T12:15:00Z',
  })
  createdAt: string;
}
