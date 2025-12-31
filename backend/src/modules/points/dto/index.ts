import { IsInt, IsPositive, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { TransactionType } from '../entities/points-transaction.entity';

/**
 * 扣除积分 DTO
 */
export class DeductPointsDto {
  @IsInt()
  @IsPositive()
  amount: number;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsOptional()
  @IsUUID()
  relatedId?: string;

  @IsOptional()
  description?: string;
}

/**
 * 充值积分 DTO
 */
export class RechargePointsDto {
  @IsInt()
  @IsPositive()
  amount: number;

  @IsUUID()
  orderId: string;
}
