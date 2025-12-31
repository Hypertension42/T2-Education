import { IsInt, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * 创建订单 DTO
 * 注意：此接口仅用于简单的订单创建，实际支付流程应使用 POST /api/payment/orders
 */
export class CreateOrderDto {
  @ApiProperty({
    description: '积分数量',
    example: 1000,
    minimum: 1,
    maximum: 100000,
  })
  @IsInt()
  @Min(1)
  @Max(100000)
  points: number;
}
