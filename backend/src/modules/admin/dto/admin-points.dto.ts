import {
  IsUUID,
  IsInt,
  IsPositive,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 赠送积分 DTO
 */
export class GiftPointsDto {
  @ApiProperty({
    description: '目标用户ID',
    example: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: '赠送积分数量',
    example: 1000,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({
    description: '赠送原因/备注',
    example: '测试账号充值',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}

/**
 * 扣除积分 DTO
 */
export class DeductPointsDto {
  @ApiProperty({
    description: '目标用户ID',
    example: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: '扣除积分数量',
    example: 100,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  amount: number;

  @ApiPropertyOptional({
    description: '扣除原因/备注',
    example: '违规扣除',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}

/**
 * 用户积分信息响应 DTO
 */
export class UserPointsInfoDto {
  @ApiProperty({ description: '用户ID' })
  userId: string;

  @ApiProperty({ description: '用户名' })
  username: string;

  @ApiProperty({ description: '当前余额' })
  balance: number;

  @ApiProperty({ description: '累计获得' })
  totalEarned: number;

  @ApiProperty({ description: '累计消费' })
  totalSpent: number;
}
