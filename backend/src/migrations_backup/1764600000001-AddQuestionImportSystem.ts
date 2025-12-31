import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 题目导入系统数据库迁移
 * 基于 temp_db1 的实际表结构创建
 *
 * 包含:
 * 1. question_import_batches 表 - 题目导入批次
 * 2. question_import_items 表 - 题目导入明细
 */
export class AddQuestionImportSystem1764600000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. 创建题目导入批次表
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "question_import_batches" (
        "id" uuid NOT NULL,
        "admin_id" uuid NOT NULL,
        "subject_id" uuid,
        "name" varchar(200) NOT NULL,
        "source_type" varchar(20) NOT NULL,
        "source_file_path" varchar(500),
        "source_file_name" varchar(200),
        "raw_content" text,
        "ocr_result" text,
        "parsed_content" text,
        "status" varchar(20) NOT NULL DEFAULT 'pending',
        "total_questions" int NOT NULL DEFAULT 0,
        "success_count" int NOT NULL DEFAULT 0,
        "failed_count" int NOT NULL DEFAULT 0,
        "error_message" text,
        "confirmed_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_question_import_batches" PRIMARY KEY ("id")
      )
    `);

    // 2. 创建索引
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qib_admin" ON "question_import_batches" ("admin_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qib_status" ON "question_import_batches" ("status")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qib_created" ON "question_import_batches" ("created_at")
    `);

    // 3. 创建外键: question_import_batches.admin_id -> users.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_import_batches" ADD CONSTRAINT "FK_qib_admin"
        FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 4. 创建外键: question_import_batches.subject_id -> subjects.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_import_batches" ADD CONSTRAINT "FK_qib_subject"
        FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE SET NULL;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 5. 创建题目导入明细表
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "question_import_items" (
        "id" uuid NOT NULL,
        "batch_id" uuid NOT NULL,
        "sequence" int NOT NULL,
        "type" varchar(20),
        "content" text NOT NULL,
        "options" jsonb,
        "answer" jsonb,
        "explanation" text,
        "difficulty" varchar(20),
        "knowledge_point_ids" jsonb,
        "knowledge_point_names" jsonb,
        "raw_text" text,
        "status" varchar(20) NOT NULL DEFAULT 'pending',
        "is_valid" boolean NOT NULL DEFAULT true,
        "validation_errors" jsonb,
        "question_id" uuid,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_question_import_items" PRIMARY KEY ("id")
      )
    `);

    // 6. 创建索引
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qii_batch" ON "question_import_items" ("batch_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qii_batch_sequence" ON "question_import_items" ("batch_id", "sequence")
    `);

    // 7. 创建外键: question_import_items.batch_id -> question_import_batches.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_import_items" ADD CONSTRAINT "FK_qii_batch"
        FOREIGN KEY ("batch_id") REFERENCES "question_import_batches"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 8. 创建外键: question_import_items.question_id -> questions.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_import_items" ADD CONSTRAINT "FK_qii_question"
        FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE SET NULL;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 回滚顺序: 先删除外键 -> 再删除索引 -> 最后删除表

    // 1. 删除 question_import_items 外键
    await queryRunner.query(
      `ALTER TABLE "question_import_items" DROP CONSTRAINT "FK_qii_question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_import_items" DROP CONSTRAINT "FK_qii_batch"`,
    );

    // 2. 删除 question_import_items 索引
    await queryRunner.query(`DROP INDEX "IDX_qii_batch_sequence"`);
    await queryRunner.query(`DROP INDEX "IDX_qii_batch"`);

    // 3. 删除 question_import_items 表
    await queryRunner.query(`DROP TABLE "question_import_items"`);

    // 4. 删除 question_import_batches 外键
    await queryRunner.query(
      `ALTER TABLE "question_import_batches" DROP CONSTRAINT "FK_qib_subject"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_import_batches" DROP CONSTRAINT "FK_qib_admin"`,
    );

    // 5. 删除 question_import_batches 索引
    await queryRunner.query(`DROP INDEX "IDX_qib_created"`);
    await queryRunner.query(`DROP INDEX "IDX_qib_status"`);
    await queryRunner.query(`DROP INDEX "IDX_qib_admin"`);

    // 6. 删除 question_import_batches 表
    await queryRunner.query(`DROP TABLE "question_import_batches"`);
  }
}
