import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { PaymentMethod } from '../entities/payment-order.entity';

/**
 * 创建支付订单请求 DTO
 */
export class CreatePaymentOrderDto {
  @ApiProperty({
    description: '套餐ID',
    example: '1e1a25d7-11c5-4e83-a4b5-43d5083cc8c3',
  })
  @IsUUID(undefined, { message: '套餐ID格式不正确' })
  @IsNotEmpty({ message: '套餐ID不能为空' })
  packageId: string;

  @ApiProperty({
    description: '支付方式',
    enum: PaymentMethod,
    example: PaymentMethod.WECHAT,
  })
  @IsEnum(PaymentMethod, { message: '支付方式不正确' })
  @IsNotEmpty({ message: '支付方式不能为空' })
  paymentMethod: PaymentMethod;
}
