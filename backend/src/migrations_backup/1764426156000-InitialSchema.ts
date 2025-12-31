import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764426156000 implements MigrationInterface {
  name = 'InitialSchema1764426156000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 检查表是否已存在，如果存在则跳过（兼容已有数据库）
    const usersTableExists = await queryRunner.hasTable('users');
    if (usersTableExists) {
      return; // 表已存在，跳过整个 migration
    }

    // 用户表
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL,
        "username" varchar(50) NOT NULL,
        "email" varchar(100) NOT NULL,
        "password" varchar NOT NULL,
        "role" varchar NOT NULL DEFAULT 'student',
        "status" varchar NOT NULL DEFAULT 'active',
        "full_name" varchar(100),
        "avatar" varchar(500),
        "last_login_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_username" UNIQUE ("username"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_users_username" ON "users" ("username")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_users_email" ON "users" ("email")
    `);

    // 科目表
    await queryRunner.query(`
      CREATE TABLE "subjects" (
        "id" uuid NOT NULL,
        "name" varchar(100) NOT NULL,
        "description" text,
        "question_count" int NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_subjects" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_subjects_name" UNIQUE ("name")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_subjects_name" ON "subjects" ("name")
    `);

    // 题目表
    await queryRunner.query(`
      CREATE TABLE "questions" (
        "id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        "type" varchar NOT NULL,
        "content" text NOT NULL,
        "options" jsonb NOT NULL,
        "answer" jsonb NOT NULL,
        "explanation" text,
        "difficulty" varchar NOT NULL DEFAULT 'medium',
        "answer_count" int NOT NULL DEFAULT 0,
        "correct_count" int NOT NULL DEFAULT 0,
        "source_file" varchar(500),
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_questions" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_questions_subject_id" ON "questions" ("subject_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "questions"
      ADD CONSTRAINT "FK_questions_subject"
      FOREIGN KEY ("subject_id") REFERENCES "subjects"("id")
      ON DELETE CASCADE
    `);

    // 答题记录表
    await queryRunner.query(`
      CREATE TABLE "answers" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "user_answer" jsonb NOT NULL,
        "is_correct" boolean NOT NULL,
        "time_spent" int,
        "points_cost" int NOT NULL DEFAULT 1,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_answers" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_answers_user_question" ON "answers" ("user_id", "question_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "answers"
      ADD CONSTRAINT "FK_answers_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "answers"
      ADD CONSTRAINT "FK_answers_question"
      FOREIGN KEY ("question_id") REFERENCES "questions"("id")
      ON DELETE CASCADE
    `);

    // 错题集表
    await queryRunner.query(`
      CREATE TABLE "wrong_questions" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "wrong_count" int NOT NULL DEFAULT 1,
        "last_wrong_at" timestamp NOT NULL DEFAULT now(),
        "is_mastered" boolean NOT NULL DEFAULT false,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_wrong_questions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_wrong_questions_user_question" UNIQUE ("user_id", "question_id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_wrong_questions_user" ON "wrong_questions" ("user_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "wrong_questions"
      ADD CONSTRAINT "FK_wrong_questions_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "wrong_questions"
      ADD CONSTRAINT "FK_wrong_questions_question"
      FOREIGN KEY ("question_id") REFERENCES "questions"("id")
      ON DELETE CASCADE
    `);

    // 积分账户表
    await queryRunner.query(`
      CREATE TABLE "points_accounts" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "balance" int NOT NULL DEFAULT 0,
        "total_earned" int NOT NULL DEFAULT 0,
        "total_spent" int NOT NULL DEFAULT 0,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_points_accounts" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_points_accounts_user" UNIQUE ("user_id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_points_accounts_user" ON "points_accounts" ("user_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "points_accounts"
      ADD CONSTRAINT "FK_points_accounts_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

    // 积分交易表
    await queryRunner.query(`
      CREATE TABLE "points_transactions" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "type" varchar NOT NULL,
        "amount" int NOT NULL,
        "balance" int NOT NULL,
        "status" varchar NOT NULL DEFAULT 'success',
        "description" text,
        "related_id" uuid,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_points_transactions" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_points_transactions_user_created" ON "points_transactions" ("user_id", "created_at")
    `);

    await queryRunner.query(`
      ALTER TABLE "points_transactions"
      ADD CONSTRAINT "FK_points_transactions_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

    // 订单表
    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid NOT NULL,
        "order_no" varchar(32) NOT NULL,
        "user_id" uuid NOT NULL,
        "type" varchar NOT NULL,
        "amount" decimal(10,2) NOT NULL,
        "points" int NOT NULL,
        "status" varchar NOT NULL DEFAULT 'pending',
        "payment_method" varchar,
        "transaction_no" varchar(64),
        "paid_at" timestamp,
        "cancelled_at" timestamp,
        "refunded_at" timestamp,
        "remark" text,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_orders" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_orders_order_no" UNIQUE ("order_no")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_orders_user_created" ON "orders" ("user_id", "created_at")
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_orders_order_no" ON "orders" ("order_no")
    `);

    await queryRunner.query(`
      ALTER TABLE "orders"
      ADD CONSTRAINT "FK_orders_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE RESTRICT
    `);

    // AI评估表
    await queryRunner.query(`
      CREATE TABLE "ai_evaluations" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "weak_points" jsonb,
        "suggestions" text,
        "status" varchar NOT NULL DEFAULT 'pending',
        "points_cost" int NOT NULL DEFAULT 10,
        "completed_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        "deleted_at" timestamp,
        CONSTRAINT "PK_ai_evaluations" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_ai_evaluations_user_created" ON "ai_evaluations" ("user_id", "created_at")
    `);

    await queryRunner.query(`
      ALTER TABLE "ai_evaluations"
      ADD CONSTRAINT "FK_ai_evaluations_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ai_evaluations" DROP CONSTRAINT "FK_ai_evaluations_user"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_ai_evaluations_user_created"`);
    await queryRunner.query(`DROP TABLE "ai_evaluations"`);

    await queryRunner.query(
      `ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_user"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_orders_order_no"`);
    await queryRunner.query(`DROP INDEX "IDX_orders_user_created"`);
    await queryRunner.query(`DROP TABLE "orders"`);

    await queryRunner.query(
      `ALTER TABLE "points_transactions" DROP CONSTRAINT "FK_points_transactions_user"`,
    );
    await queryRunner.query(
      `DROP INDEX "IDX_points_transactions_user_created"`,
    );
    await queryRunner.query(`DROP TABLE "points_transactions"`);

    await queryRunner.query(
      `ALTER TABLE "points_accounts" DROP CONSTRAINT "FK_points_accounts_user"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_points_accounts_user"`);
    await queryRunner.query(`DROP TABLE "points_accounts"`);

    await queryRunner.query(
      `ALTER TABLE "wrong_questions" DROP CONSTRAINT "FK_wrong_questions_question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "wrong_questions" DROP CONSTRAINT "FK_wrong_questions_user"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_wrong_questions_user"`);
    await queryRunner.query(`DROP TABLE "wrong_questions"`);

    await queryRunner.query(
      `ALTER TABLE "answers" DROP CONSTRAINT "FK_answers_question"`,
    );
    await queryRunner.query(
      `ALTER TABLE "answers" DROP CONSTRAINT "FK_answers_user"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_answers_user_question"`);
    await queryRunner.query(`DROP TABLE "answers"`);

    await queryRunner.query(
      `ALTER TABLE "questions" DROP CONSTRAINT "FK_questions_subject"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_questions_subject_id"`);
    await queryRunner.query(`DROP TABLE "questions"`);

    await queryRunner.query(`DROP INDEX "IDX_subjects_name"`);
    await queryRunner.query(`DROP TABLE "subjects"`);

    await queryRunner.query(`DROP INDEX "IDX_users_email"`);
    await queryRunner.query(`DROP INDEX "IDX_users_username"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
