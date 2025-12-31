import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: 添加 deleted_at 列到 payment_orders 表
 * 日期: 2025-01-03
 * 原因: PaymentOrder Entity 继承 BaseEntity，需要 deleted_at 列支持软删除
 */
export class AddDeletedAtToPaymentOrders1764759690513 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 添加 deleted_at 列
    await queryRunner.query(
      `ALTER TABLE "payment_orders" ADD "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN "payment_orders"."deleted_at" IS '软删除时间'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除 deleted_at 列
    await queryRunner.query(
      `ALTER TABLE "payment_orders" DROP COLUMN "deleted_at"`,
    );
  }
}
