import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../../shared/entities';

/**
 * 积分套餐实体
 * 对应数据库表：points_packages
 */
@Entity('points_packages')
export class PointsPackage extends BaseEntity {
  @Column({ type: 'varchar', length: 50, comment: '套餐名称' })
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, comment: '价格（元）' })
  price: number;

  @Column({ name: 'base_points', type: 'int', comment: '基础积分' })
  basePoints: number;

  @Column({
    name: 'bonus_points',
    type: 'int',
    default: 0,
    comment: '赠送积分',
  })
  bonusPoints: number;

  @Column({ name: 'total_points', type: 'int', comment: '总积分' })
  totalPoints: number;

  @Column({
    name: 'first_charge_double',
    type: 'boolean',
    default: false,
    comment: '是否支持首充双倍',
  })
  firstChargeDouble: boolean;

  @Column({
    name: 'is_recommended',
    type: 'boolean',
    default: false,
    comment: '是否推荐',
  })
  isRecommended: boolean;

  @Column({
    name: 'is_hot',
    type: 'boolean',
    default: false,
    comment: '是否热门',
  })
  isHot: boolean;

  @Column({
    name: 'sort_order',
    type: 'int',
    default: 0,
    comment: '排序（数字越大越靠前）',
  })
  sortOrder: number;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
    comment: '是否启用',
  })
  isActive: boolean;
}
