import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 添加考试系统相关表
 * - exam_sessions: 考试会话表
 * - exam_answers: 考试答题记录表
 */
export class AddExamSystem1764800000000 implements MigrationInterface {
  name = 'AddExamSystem1764800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 创建考试会话状态枚举（如果不存在）
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "exam_session_status_enum" AS ENUM (
          'in_progress',
          'completed',
          'abandoned'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // 创建考试会话表（如果不存在）
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "exam_sessions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        
        "user_id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        "name" varchar(200) NOT NULL,
        
        -- 考试配置
        "config" jsonb NOT NULL DEFAULT '{}',
        
        -- 题目ID列表（按顺序）
        "question_ids" jsonb NOT NULL DEFAULT '[]',
        
        -- 分值配置：每道题的分值 { questionId: score }
        "score_config" jsonb NOT NULL DEFAULT '{}',
        
        -- 总分
        "total_score" int NOT NULL DEFAULT 100,
        
        -- 状态
        "status" "exam_session_status_enum" NOT NULL DEFAULT 'in_progress',
        
        -- 计时（秒）
        "time_limit" int,
        "time_spent" int DEFAULT 0,
        
        -- 成绩
        "score" int,
        "correct_count" int DEFAULT 0,
        "wrong_count" int DEFAULT 0,
        
        -- 完成时间
        "started_at" TIMESTAMP NOT NULL DEFAULT now(),
        "completed_at" TIMESTAMP,
        
        CONSTRAINT "PK_exam_sessions" PRIMARY KEY ("id")
      )
    `);

    // 创建考试答题记录表（如果不存在）
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "exam_answers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        
        "exam_session_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "sequence" int NOT NULL,
        
        -- 用户答案
        "user_answer" jsonb,
        
        -- 是否正确
        "is_correct" boolean,
        
        -- 得分
        "score" int DEFAULT 0,
        "max_score" int NOT NULL,
        
        -- 答题用时（秒）
        "time_spent" int DEFAULT 0,
        
        -- 是否已作答
        "is_answered" boolean NOT NULL DEFAULT false,
        
        -- 是否已添加到错题本
        "added_to_wrong_book" boolean NOT NULL DEFAULT false,
        
        CONSTRAINT "PK_exam_answers" PRIMARY KEY ("id")
      )
    `);

    // 添加索引（如果不存在）
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_user_id" ON "exam_sessions" ("user_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_subject_id" ON "exam_sessions" ("subject_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_sessions_status" ON "exam_sessions" ("status")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_answers_exam_session_id" ON "exam_answers" ("exam_session_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_exam_answers_question_id" ON "exam_answers" ("question_id")
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_answers_session_question" ON "exam_answers" ("exam_session_id", "question_id")
    `);

    // 添加外键约束（如果不存在）
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_sessions" ADD CONSTRAINT "FK_exam_sessions_user_id"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_sessions" ADD CONSTRAINT "FK_exam_sessions_subject_id"
        FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_answers" ADD CONSTRAINT "FK_exam_answers_exam_session_id"
        FOREIGN KEY ("exam_session_id") REFERENCES "exam_sessions"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_answers" ADD CONSTRAINT "FK_exam_answers_question_id"
        FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 删除外键约束
    await queryRunner.query(
      `ALTER TABLE "exam_answers" DROP CONSTRAINT "FK_exam_answers_question_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_answers" DROP CONSTRAINT "FK_exam_answers_exam_session_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_sessions" DROP CONSTRAINT "FK_exam_sessions_subject_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_sessions" DROP CONSTRAINT "FK_exam_sessions_user_id"`,
    );

    // 删除索引
    await queryRunner.query(`DROP INDEX "IDX_exam_answers_session_question"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_answers_question_id"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_answers_exam_session_id"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_sessions_status"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_sessions_subject_id"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_sessions_user_id"`);

    // 删除表
    await queryRunner.query(`DROP TABLE "exam_answers"`);
    await queryRunner.query(`DROP TABLE "exam_sessions"`);

    // 删除枚举
    await queryRunner.query(`DROP TYPE "exam_session_status_enum"`);
  }
}
