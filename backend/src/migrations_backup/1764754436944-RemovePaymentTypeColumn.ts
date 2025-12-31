import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: 删除 payment_type 列
 * 日期: 2025-01-03
 * 原因: 云梦智联支付不需要区分支付类型，移除微信支付遗留字段
 */
export class RemovePaymentTypeColumn1764754436944 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 删除 payment_type 列
    await queryRunner.query(
      `ALTER TABLE "payment_orders" DROP COLUMN "payment_type"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 恢复 payment_type 列
    await queryRunner.query(
      `ALTER TABLE "payment_orders" ADD "payment_type" varchar(20) NOT NULL DEFAULT 'native'`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN "payment_orders"."payment_type" IS '支付类型'`,
    );
  }
}
