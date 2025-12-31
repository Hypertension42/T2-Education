import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 添加答题记录系统相关表和字段
 * - answer_change_logs: 答案修改日志表，记录用户每次答案变更
 * - exam_answers 新增AI评估相关字段
 *
 * 为AI评估功能准备数据基础
 */
export class AddAnswerRecordSystem1764900000000 implements MigrationInterface {
  name = 'AddAnswerRecordSystem1764900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 创建答案变更类型枚举（如果不存在）
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "answer_change_type_enum" AS ENUM (
          'select',
          'deselect', 
          'change',
          'clear'
        );
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 创建答案修改日志表（如果不存在）
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "answer_change_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        
        "exam_answer_id" uuid NOT NULL,
        "exam_session_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        
        -- 变更类型
        "change_type" "answer_change_type_enum" NOT NULL,
        
        -- 变更前的答案
        "previous_answer" jsonb,
        
        -- 变更后的答案
        "new_answer" jsonb,
        
        -- 变更时距开始答题的时间（毫秒）
        "time_offset_ms" int NOT NULL DEFAULT 0,
        
        -- 变更时距上次操作的间隔（毫秒），用于分析犹豫时间
        "interval_since_last_change_ms" int,
        
        -- 该题的累计答题时长（毫秒）
        "cumulative_time_ms" int NOT NULL DEFAULT 0,
        
        -- 设备/客户端信息（可选，用于多端分析）
        "client_info" jsonb,
        
        CONSTRAINT "PK_answer_change_logs" PRIMARY KEY ("id")
      )
    `);

    // 为exam_answers表添加AI评估相关字段（如果不存在）
    await queryRunner.query(`
      ALTER TABLE "exam_answers"
      ADD COLUMN IF NOT EXISTS "first_answer" jsonb,
      ADD COLUMN IF NOT EXISTS "change_count" int NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "first_answer_time_ms" int,
      ADD COLUMN IF NOT EXISTS "last_change_time_ms" int,
      ADD COLUMN IF NOT EXISTS "total_hesitation_time_ms" int DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "confidence_indicators" jsonb DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS "answer_pattern" varchar(50),
      ADD COLUMN IF NOT EXISTS "ai_analysis_data" jsonb DEFAULT '{}'
    `);

    // 添加注释说明字段用途
    await queryRunner.query(`
      COMMENT ON COLUMN "exam_answers"."first_answer" IS '首次作答的答案，用于分析答案修改行为';
      COMMENT ON COLUMN "exam_answers"."change_count" IS '答案修改次数，频繁修改可能表示不确定';
      COMMENT ON COLUMN "exam_answers"."first_answer_time_ms" IS '首次作答时间（毫秒），快速作答可能表示确定或猜测';
      COMMENT ON COLUMN "exam_answers"."last_change_time_ms" IS '最后一次修改答案的时间（毫秒）';
      COMMENT ON COLUMN "exam_answers"."total_hesitation_time_ms" IS '总犹豫时间（毫秒），基于操作间隔计算';
      COMMENT ON COLUMN "exam_answers"."confidence_indicators" IS '置信度指标JSON，包含各维度评估数据';
      COMMENT ON COLUMN "exam_answers"."answer_pattern" IS '作答模式：quick_correct/slow_correct/changed_to_correct/changed_to_wrong等';
      COMMENT ON COLUMN "exam_answers"."ai_analysis_data" IS 'AI分析数据存储，供后续评估使用'
    `);

    // 添加索引（如果不存在）
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_answer_change_logs_exam_answer_id" ON "answer_change_logs" ("exam_answer_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_answer_change_logs_exam_session_id" ON "answer_change_logs" ("exam_session_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_answer_change_logs_question_id" ON "answer_change_logs" ("question_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_answer_change_logs_created_at" ON "answer_change_logs" ("created_at")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_answers_answer_pattern" ON "exam_answers" ("answer_pattern")
    `);

    // 添加外键约束（如果不存在）
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "answer_change_logs" ADD CONSTRAINT "FK_answer_change_logs_exam_answer_id"
        FOREIGN KEY ("exam_answer_id") REFERENCES "exam_answers"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "answer_change_logs" ADD CONSTRAINT "FK_answer_change_logs_exam_session_id"
        FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "answer_change_logs" ADD CONSTRAINT "FK_answer_change_logs_question_id"
        FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除外键约束
    await queryRunner.query(
      `ALTER TABLE "answer_change_logs" DROP CONSTRAINT "FK_answer_change_logs_question_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "answer_change_logs" DROP CONSTRAINT "FK_answer_change_logs_exam_session_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "answer_change_logs" DROP CONSTRAINT "FK_answer_change_logs_exam_answer_id"`,
    );

    // 删除索引
    await queryRunner.query(`DROP INDEX "IDX_exam_answers_answer_pattern"`);
    await queryRunner.query(`DROP INDEX "IDX_answer_change_logs_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_answer_change_logs_question_id"`);
    await queryRunner.query(
      `DROP INDEX "IDX_answer_change_logs_exam_session_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_answer_change_logs_exam_answer_id"`,
    );

    // 删除exam_answers表新增的字段
    await queryRunner.query(`
      ALTER TABLE "exam_answers"
      DROP COLUMN "ai_analysis_data",
      DROP COLUMN "answer_pattern",
      DROP COLUMN "confidence_indicators",
      DROP COLUMN "total_hesitation_time_ms",
      DROP COLUMN "last_change_time_ms",
      DROP COLUMN "first_answer_time_ms",
      DROP COLUMN "change_count",
      DROP COLUMN "first_answer"
    `);

    // 删除答案修改日志表
    await queryRunner.query(`DROP TABLE "answer_change_logs"`);

    // 删除枚举类型
    await queryRunner.query(`DROP TYPE "answer_change_type_enum"`);
  }
}
