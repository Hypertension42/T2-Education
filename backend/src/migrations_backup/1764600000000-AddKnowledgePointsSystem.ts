import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 知识点系统数据库迁移
 * 基于 temp_db1 的实际表结构创建
 *
 * 包含:
 * 1. knowledge_points 表 - 知识点树形结构
 * 2. question_knowledge_points 表 - 题目与知识点关联表
 */
export class AddKnowledgePointsSystem1764600000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. 创建知识点表
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "knowledge_points" (
        "id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        "parent_id" uuid,
        "name" varchar(100) NOT NULL,
        "description" text,
        "sort_order" int NOT NULL DEFAULT 0,
        "level" int NOT NULL DEFAULT 1,
        "path" varchar(500),
        "question_count" int NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_knowledge_points" PRIMARY KEY ("id")
      )
    `);

    // 2. 创建索引
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_knowledge_points_subject" ON "knowledge_points" ("subject_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_knowledge_points_parent" ON "knowledge_points" ("parent_id")
    `);

    // 3. 创建唯一索引（同一科目下，同一父节点下的知识点名称唯一）
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_knowledge_points_subject_name_parent"
      ON "knowledge_points" ("subject_id", "name", COALESCE("parent_id", '00000000-0000-0000-0000-000000000000'::uuid))
    `);

    // 4. 创建外键: knowledge_points.subject_id -> subjects.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "knowledge_points" ADD CONSTRAINT "FK_knowledge_points_subject"
        FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 5. 创建外键: knowledge_points.parent_id -> knowledge_points.id (自关联)
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "knowledge_points" ADD CONSTRAINT "FK_knowledge_points_parent"
        FOREIGN KEY ("parent_id") REFERENCES "knowledge_points"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 6. 创建题目-知识点关联表
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "question_knowledge_points" (
        "question_id" uuid NOT NULL,
        "knowledge_point_id" uuid NOT NULL,
        "created_at" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "PK_question_knowledge_points" PRIMARY KEY ("question_id", "knowledge_point_id")
      )
    `);

    // 7. 创建索引
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qkp_question" ON "question_knowledge_points" ("question_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_qkp_knowledge_point" ON "question_knowledge_points" ("knowledge_point_id")
    `);

    // 8. 创建外键: question_knowledge_points.question_id -> questions.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_knowledge_points" ADD CONSTRAINT "FK_qkp_question"
        FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 9. 创建外键: question_knowledge_points.knowledge_point_id -> knowledge_points.id
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "question_knowledge_points" ADD CONSTRAINT "FK_qkp_knowledge_point"
        FOREIGN KEY ("knowledge_point_id") REFERENCES "knowledge_points"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 回滚顺序: 先删除外键 -> 再删除索引 -> 最后删除表

    // 1. 删除 question_knowledge_points 外键
    await queryRunner.query(
      `ALTER TABLE "question_knowledge_points" DROP CONSTRAINT "FK_qkp_knowledge_point"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question_knowledge_points" DROP CONSTRAINT "FK_qkp_question"`,
    );

    // 2. 删除 question_knowledge_points 索引
    await queryRunner.query(`DROP INDEX "IDX_qkp_knowledge_point"`);
    await queryRunner.query(`DROP INDEX "IDX_qkp_question"`);

    // 3. 删除 question_knowledge_points 表
    await queryRunner.query(`DROP TABLE "question_knowledge_points"`);

    // 4. 删除 knowledge_points 外键
    await queryRunner.query(
      `ALTER TABLE "knowledge_points" DROP CONSTRAINT "FK_knowledge_points_parent"`,
    );
    await queryRunner.query(
      `ALTER TABLE "knowledge_points" DROP CONSTRAINT "FK_knowledge_points_subject"`,
    );

    // 5. 删除 knowledge_points 索引
    await queryRunner.query(
      `DROP INDEX "IDX_knowledge_points_subject_name_parent"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_knowledge_points_parent"`);
    await queryRunner.query(`DROP INDEX "IDX_knowledge_points_subject"`);

    // 6. 删除 knowledge_points 表
    await queryRunner.query(`DROP TABLE "knowledge_points"`);
  }
}
