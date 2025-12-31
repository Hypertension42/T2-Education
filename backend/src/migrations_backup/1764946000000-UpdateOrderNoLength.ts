import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration: 修改 orders 表的 order_no 字段长度从 32 改为 64
 * 日期: 2025-12-05
 * 原因: 支付订单号格式为 ORD + UUID（去除连字符），长度为 35 个字符，超过原字段长度限制
 */
export class UpdateOrderNoLength1764946000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 修改 order_no 字段长度从 32 改为 64
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "order_no" TYPE VARCHAR(64)`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN "orders"."order_no" IS '订单号（唯一，支持支付订单号格式）'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 恢复 order_no 字段长度为 32
    // 注意：如果已有数据超过 32 个字符，此操作会失败
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "order_no" TYPE VARCHAR(32)`,
    );
  }
}
