import { ApiProperty } from '@nestjs/swagger';

/**
 * 积分套餐响应 DTO
 */
export class PackageResponseDto {
  @ApiProperty({
    description: '套餐ID',
    example: '1e1a25d7-11c5-4e83-a4b5-43d5083cc8c3',
  })
  id: string;

  @ApiProperty({
    description: '套餐名称',
    example: '月卡套餐',
  })
  name: string;

  @ApiProperty({
    description: '价格（元）',
    example: 30.0,
    type: Number,
  })
  price: number;

  @ApiProperty({
    description: '基础积分',
    example: 300,
  })
  basePoints: number;

  @ApiProperty({
    description: '赠送积分',
    example: 30,
  })
  bonusPoints: number;

  @ApiProperty({
    description: '总积分',
    example: 330,
  })
  totalPoints: number;

  @ApiProperty({
    description: '是否支持首充双倍',
    example: false,
  })
  firstChargeDouble: boolean;

  @ApiProperty({
    description: '是否推荐',
    example: true,
  })
  isRecommended: boolean;

  @ApiProperty({
    description: '是否热门',
    example: false,
  })
  isHot: boolean;

  @ApiProperty({
    description: '排序（数字越大越靠前）',
    example: 20,
  })
  sortOrder: number;
}

/**
 * 套餐列表响应 DTO
 */
export class PackageListResponseDto {
  @ApiProperty({
    description: '套餐列表',
    type: [PackageResponseDto],
  })
  data: PackageResponseDto[];
}
