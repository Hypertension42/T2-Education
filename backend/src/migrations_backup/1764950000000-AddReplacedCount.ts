import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReplacedCount1764950000000 implements MigrationInterface {
  name = 'AddReplacedCount1764950000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 添加 replaced_count 字段到 exam_sessions 表
    await queryRunner.query(`
      ALTER TABLE "exam_sessions" 
      ADD COLUMN IF NOT EXISTS "replaced_count" integer NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "exam_sessions" DROP COLUMN IF EXISTS "replaced_count"
    `);
  }
}
