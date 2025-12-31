import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

/**
 * 查询套餐列表 DTO
 */
export class QueryPackagesDto {
  @ApiProperty({
    description: '页码',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiProperty({
    description: '每页数量',
    example: 20,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({
    description: '是否启用',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * 创建套餐 DTO
 */
export class CreatePackageDto {
  @ApiProperty({
    description: '套餐名称',
    example: '体验包',
  })
  @IsString()
  @MaxLength(50)
  name: string;

  @ApiProperty({
    description: '价格（元）',
    example: 6.0,
  })
  @IsNumber()
  @Min(0.01)
  price: number;

  @ApiProperty({
    description: '基础积分',
    example: 60,
  })
  @IsNumber()
  @Min(1)
  basePoints: number;

  @ApiProperty({
    description: '赠送积分',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  bonusPoints?: number;

  @ApiProperty({
    description: '是否支持首充双倍',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  firstChargeDouble?: boolean;

  @ApiProperty({
    description: '是否推荐',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;

  @ApiProperty({
    description: '是否热门',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isHot?: boolean;

  @ApiProperty({
    description: '排序（数字越大越靠前）',
    example: 10,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;

  @ApiProperty({
    description: '是否启用',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/**
 * 更新套餐 DTO
 */
export class UpdatePackageDto extends PartialType(CreatePackageDto) {}
