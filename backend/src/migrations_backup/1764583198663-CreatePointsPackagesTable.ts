import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * 创建积分套餐表
 * 用于存储可购买的积分套餐配置（类似原神充值档位）
 */
export class CreatePointsPackagesTable1764583198663 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'points_packages',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
            comment: '主键ID',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '50',
            isNullable: false,
            comment: '套餐名称（如：体验包、月卡套餐、至尊包）',
          },
          {
            name: 'price',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: false,
            comment: '价格（元）',
          },
          {
            name: 'base_points',
            type: 'int',
            isNullable: false,
            comment: '基础积分',
          },
          {
            name: 'bonus_points',
            type: 'int',
            isNullable: false,
            default: 0,
            comment: '赠送积分',
          },
          {
            name: 'total_points',
            type: 'int',
            isNullable: false,
            comment: '总积分（基础+赠送）',
          },
          {
            name: 'first_charge_double',
            type: 'boolean',
            default: false,
            comment: '是否支持首充双倍',
          },
          {
            name: 'is_recommended',
            type: 'boolean',
            default: false,
            comment: '是否推荐套餐',
          },
          {
            name: 'is_hot',
            type: 'boolean',
            default: false,
            comment: '是否热门套餐',
          },
          {
            name: 'sort_order',
            type: 'int',
            default: 0,
            comment: '排序（数字越大越靠前）',
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
            comment: '是否启用',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            comment: '创建时间',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
            comment: '更新时间',
          },
          {
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true,
            comment: '软删除时间',
          },
        ],
      }),
      true,
    );

    // 创建索引：按排序和启用状态查询
    await queryRunner.createIndex(
      'points_packages',
      new TableIndex({
        name: 'idx_points_packages_sort_active',
        columnNames: ['sort_order', 'is_active'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 先删除索引
    await queryRunner.dropIndex(
      'points_packages',
      'idx_points_packages_sort_active',
    );

    // 再删除表
    await queryRunner.dropTable('points_packages');
  }
}
