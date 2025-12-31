import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 初始化积分套餐数据
 * 参考原神充值策略：6元、30元、98元、198元、328元、648元
 */
export class SeedPointsPackages1764583198667 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO points_packages
        (name, price, base_points, bonus_points, total_points, first_charge_double, is_recommended, is_hot, sort_order, is_active)
      VALUES
        -- 体验包：6元 = 60积分
        ('体验包', 6.00, 60, 0, 60, false, false, false, 10, true),

        -- 月卡套餐：30元 = 300+30积分（推荐）
        ('月卡套餐', 30.00, 300, 30, 330, false, true, false, 20, true),

        -- 进阶包：98元 = 980+198积分（首充双倍）
        ('进阶包', 98.00, 980, 198, 1178, true, false, false, 30, true),

        -- 精英包：198元 = 1980+598积分（首充双倍）
        ('精英包', 198.00, 1980, 598, 2578, true, false, false, 40, true),

        -- 学霸包：328元 = 3280+1312积分（首充双倍）
        ('学霸包', 328.00, 3280, 1312, 4592, true, false, false, 50, true),

        -- 至尊包：648元 = 6480+3240积分（首充双倍+热门）
        ('至尊包', 648.00, 6480, 3240, 9720, true, false, true, 60, true)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除所有套餐数据
    await queryRunner.query(`DELETE FROM points_packages`);
  }
}
